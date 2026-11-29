import { onPageLoad } from "../utils/page-lifecycle";
import { readSession } from "./auth-state";
import { hasGuestProgress, importGuestProgress, readSyncMeta } from "./progress";
import { accountConfigured, googleClientId, readSyncStatus, signInWithGoogle, signOut } from "./cloud-sync";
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

onPageLoad((signal) => {
  const root = document.querySelector<HTMLElement>("[data-account]");
  if (!root) return;
  const signedOut = root.querySelector<HTMLElement>("[data-account-signed-out]");
  const signedIn = root.querySelector<HTMLElement>("[data-account-signed-in]");
  const name = root.querySelector<HTMLElement>("[data-account-name]");
  const message = root.querySelector<HTMLElement>("[data-account-message]");
  const unavailable = root.querySelector<HTMLElement>("[data-google-unavailable]");
  const button = root.querySelector<HTMLElement>("[data-google-button]");
  const importWrap = root.querySelector<HTMLElement>("[data-account-import-wrap]");
  const reauth = root.querySelector<HTMLButtonElement>("[data-account-reauth]");
  bindSyncControls(root, signal);

  const render = () => {
    const session = readSession();
    if (signedOut) signedOut.hidden = Boolean(session);
    if (signedIn) signedIn.hidden = !session;
    if (name) name.textContent = session?.user.name || session?.user.email || "your Google account";
    if (unavailable) unavailable.hidden = accountConfigured;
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
  render();

  if (accountConfigured && button) {
    void loadGoogle().then(() => {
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
      window.google.accounts.id.renderButton(button, { theme: "outline", size: "large", text: "continue_with", width: 280 });
    }).catch(() => {
      if (!signal.aborted && message) message.textContent = "Google sign-in couldn’t load. Check your connection and try again.";
    });
  }
});
