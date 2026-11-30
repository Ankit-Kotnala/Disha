import { onPageLoad } from "../utils/page-lifecycle";
import { readSession } from "./auth-state";
import { hasGuestProgress, importGuestProgress, readSyncMeta } from "./progress";
import { accountCapabilities, googleConfigured, googleClientId, readSyncStatus, signInWithGoogle, signOut } from "./cloud-sync";
import { bindSyncControls } from "./sync-ui";

declare global {
  interface Window {
    google?: {
      accounts: { id: {
        initialize(options: { client_id: string; callback: (result: { credential: string }) => void }): void;
        renderButton(element: HTMLElement, options: Record<string, string | number>): void;
        disableAutoSelect(): void;
      } };
    };
  }
}

let googleLoader: Promise<void> | undefined;

function loadGoogle(): Promise<void> {
  if (window.google?.accounts.id) return Promise.resolve();
  if (!googleLoader) {
    googleLoader = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => { googleLoader = undefined; reject(new Error("Google sign-in could not load")); };
      document.head.append(script);
    });
  }
  return googleLoader;
}

function setupAccount(root: HTMLElement, signal: AbortSignal) {
  const signedOut = root.querySelector<HTMLElement>("[data-account-signed-out]");
  const signedIn = root.querySelector<HTMLElement>("[data-account-signed-in]");
  const name = root.querySelector<HTMLElement>("[data-account-name]");
  const message = root.querySelector<HTMLElement>("[data-account-message]");
  const unavailable = root.querySelector<HTMLElement>("[data-google-unavailable]");
  const button = root.querySelector<HTMLElement>("[data-google-button]");
  const importWrap = root.querySelector<HTMLElement>("[data-account-import-wrap]");
  const reauth = root.querySelector<HTMLButtonElement>("[data-account-reauth]");
  const title = root.querySelector<HTMLElement>("[data-account-dialog-title]");
  let tokenFlow = false;
  let googleAvailable = false;
  bindSyncControls(root, signal);

  const render = () => {
    const session = readSession();
    if (signedOut) signedOut.hidden = Boolean(session) && !tokenFlow;
    if (signedIn) signedIn.hidden = !session || tokenFlow;
    if (name) name.textContent = session?.user.name || session?.user.email || "your account";
    if (title && !tokenFlow) title.textContent = session ? "Your account" : "Sign in to OpenLearning";
    if (unavailable) unavailable.hidden = googleAvailable;
    if (button) button.hidden = !googleAvailable;
    if (importWrap) importWrap.hidden = !session || !hasGuestProgress();
    if (reauth) reauth.hidden = !session || readSyncStatus() !== "expired";
  };

  root.querySelector<HTMLButtonElement>("[data-account-import]")?.addEventListener("click", () => {
    importGuestProgress();
    if (importWrap) importWrap.hidden = true;
  });
  root.querySelector<HTMLButtonElement>("[data-account-signout]")?.addEventListener("click", () => {
    const session = readSession();
    if (session && readSyncMeta(session.user.id).dirty && !window.confirm("Some account progress is not synced. Sign out anyway? It will stay on this device.")) return;
    window.google?.accounts.id.disableAutoSelect();
    signOut();
  });
  reauth?.addEventListener("click", () => {
    signOut();
    if (message) message.textContent = "Sign in again to continue syncing your progress.";
  });
  window.addEventListener("openlearning:session-change", render, { signal });
  window.addEventListener("openlearning:sync-change", render, { signal });
  root.addEventListener("openlearning:email-action", () => { tokenFlow = true; render(); }, { signal });
  root.addEventListener("openlearning:email-action-clear", () => { tokenFlow = false; render(); }, { signal });
  render();

  let googleMounted = false;
  const mountGoogle = () => {
    if (!googleConfigured || !button || googleMounted) return;
    googleMounted = true;
    if (message) message.textContent = "";
    void accountCapabilities().then((capabilities) => {
      if (!capabilities.google) throw new Error("Google sign-in unavailable");
      if (signal.aborted) return;
      googleAvailable = true;
      render();
      return loadGoogle();
    }).then(() => {
      if (signal.aborted || !window.google?.accounts.id) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: ({ credential }) => {
          if (signal.aborted || !credential) return;
          if (message) message.textContent = "Signing you in…";
          void signInWithGoogle(credential).then(() => {
            if (!signal.aborted && message) message.textContent = "";
          }).catch(() => {
            if (!signal.aborted && message) message.textContent = "Couldn’t sign in right now. Please try again.";
          });
        },
      });
      let renderedWidth = 0;
      const renderButton = () => {
        const width = Math.min(400, button.clientWidth);
        if (!width || width === renderedWidth || signal.aborted || !window.google?.accounts.id) return;
        renderedWidth = width;
        button.replaceChildren();
        window.google.accounts.id.renderButton(button, { type: "standard", theme: "outline", size: "large", text: "continue_with", width: String(width) });
      };
      renderButton();
      if (typeof ResizeObserver !== "undefined") {
        const observer = new ResizeObserver(renderButton);
        observer.observe(button);
        signal.addEventListener("abort", () => observer.disconnect(), { once: true });
      }
      if (message) message.textContent = "";
    }).catch(() => {
      googleMounted = false;
      googleAvailable = false;
      render();
      button.replaceChildren();
      if (!signal.aborted && message) message.textContent = "Google sign-in is unavailable. Please try again later.";
    });
  };

  if (root.hasAttribute("data-account-lazy")) root.addEventListener("openlearning:account-open", mountGoogle, { signal });
  else mountGoogle();
}

onPageLoad((signal) => {
  document.querySelectorAll<HTMLElement>("[data-account]").forEach((root) => setupAccount(root, signal));
});
