import { onPageLoad } from "../utils/page-lifecycle";
import { readSession } from "./auth-state";
import { hasGuestProgress, importGuestProgress, readSyncMeta } from "./progress";
import { accountCapabilities, beginGitHubSignIn, googleConfigured, googleClientId, readSyncStatus, signInWithGoogle, signOut, takeGitHubAuthNotice } from "./cloud-sync";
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
  const githubButton = root.querySelector<HTMLButtonElement>("[data-github-signin]");
  const githubAvailability = root.querySelector<HTMLElement>("[data-github-availability]");
  const importWrap = root.querySelector<HTMLElement>("[data-account-import-wrap]");
  const reauth = root.querySelector<HTMLButtonElement>("[data-account-reauth]");
  const title = root.querySelector<HTMLElement>("[data-account-dialog-title]");
  let tokenFlow = false;
  let googleAvailable = false;
  let githubAvailable = false;
  let githubSignInPending = false;
  let githubPendingTimer: number | undefined;
  let githubStatus: "checking" | "not-configured" | "unreachable" = "checking";
  bindSyncControls(root, signal);

  const render = () => {
    const session = readSession();
    if (signedOut) signedOut.hidden = Boolean(session) && !tokenFlow;
    if (signedIn) signedIn.hidden = !session || tokenFlow;
    if (name) name.textContent = session?.user.name || session?.user.email || "your account";
    if (title && !tokenFlow) title.textContent = session ? "Your account" : "Sign in to OpenLearning";
    if (unavailable) unavailable.hidden = googleAvailable;
    if (button) button.hidden = !googleAvailable;
    if (githubButton) githubButton.disabled = !githubAvailable || githubSignInPending;
    if (githubAvailability) {
      githubAvailability.hidden = githubAvailable;
      githubAvailability.textContent = githubStatus === "checking"
        ? "Checking GitHub sign-in…"
        : githubStatus === "not-configured"
          ? "GitHub sign-in is not enabled on the account service yet."
          : "Couldn’t check GitHub sign-in. Check your connection and try again.";
    }
    if (importWrap) importWrap.hidden = !session || !hasGuestProgress();
    if (reauth) reauth.hidden = !session || readSyncStatus() !== "expired";
  };

  const setGitHubPending = (pending: boolean) => {
    githubSignInPending = pending;
    if (githubPendingTimer !== undefined) {
      window.clearTimeout(githubPendingTimer);
      githubPendingTimer = undefined;
    }
    if (pending) {
      githubPendingTimer = window.setTimeout(() => {
        githubPendingTimer = undefined;
        githubSignInPending = false;
        if (message?.textContent === "Connecting to GitHub…") {
          message.textContent = "GitHub sign-in didn’t start. Please try again.";
        }
        render();
      }, 15000);
    }
    render();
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
  githubButton?.addEventListener("click", () => {
    if (!githubAvailable || githubSignInPending || !githubButton) return;
    setGitHubPending(true);
    if (message) message.textContent = "Connecting to GitHub…";
    try { beginGitHubSignIn(); }
    catch {
      setGitHubPending(false);
      if (message) message.textContent = "GitHub sign-in is unavailable. Please try again later.";
    }
  }, { signal });
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    setGitHubPending(false);
    if (message?.textContent === "Connecting to GitHub…") message.textContent = "";
  }, { signal });
  signal.addEventListener("abort", () => {
    if (githubPendingTimer !== undefined) window.clearTimeout(githubPendingTimer);
  }, { once: true });
  window.addEventListener("openlearning:session-change", render, { signal });
  window.addEventListener("openlearning:sync-change", render, { signal });
  root.addEventListener("openlearning:email-action", () => { tokenFlow = true; render(); }, { signal });
  root.addEventListener("openlearning:email-action-clear", () => { tokenFlow = false; render(); }, { signal });
  render();
  const githubNotice = takeGitHubAuthNotice();
  if (githubNotice && message) message.textContent = githubNotice;

  let providersMounted = false;
  const mountProviders = () => {
    if (providersMounted || (!button && !githubButton)) return;
    providersMounted = true;
    void accountCapabilities().then(async (capabilities) => {
      if (signal.aborted) return;
      githubAvailable = Boolean(capabilities.github);
      githubStatus = githubAvailable ? "checking" : "not-configured";
      googleAvailable = Boolean(googleConfigured && capabilities.google);
      render();
      if (!googleAvailable || !button) return;
      try {
        await loadGoogle();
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
        let renderFrame = 0;
        const renderButton = () => {
          if (renderFrame) window.cancelAnimationFrame(renderFrame);
          renderFrame = window.requestAnimationFrame(() => {
            renderFrame = 0;
            if (signal.aborted || button.hidden || !button.isConnected || !window.google?.accounts.id) return;

            // Use the layout width, not getBoundingClientRect(): the account
            // dialog scales in during its entrance animation, so its visual
            // bounding box is briefly narrower than the final layout. GIS
            // keeps that first width, leaving an empty strip at the right edge.
            const availableWidth = button.clientWidth;
            if (availableWidth < 200) return;
            const width = Math.min(400, availableWidth);
            if (width === renderedWidth) return;

            try {
              button.replaceChildren();
              window.google.accounts.id.renderButton(button, {
                type: "standard",
                theme: "outline",
                size: "medium",
                text: "continue_with",
                shape: "rectangular",
                logo_alignment: "center",
                width,
              });
              renderedWidth = width;
            } catch {
              googleAvailable = false;
              render();
              if (!signal.aborted && message) message.textContent = "Google sign-in is unavailable. Please try again later.";
            }
          });
        };
        renderButton();
        if (typeof ResizeObserver !== "undefined") {
          const observer = new ResizeObserver(renderButton);
          observer.observe(button);
          signal.addEventListener("abort", () => observer.disconnect(), { once: true });
        }
        signal.addEventListener("abort", () => window.cancelAnimationFrame(renderFrame), { once: true });
        if (message) message.textContent = "";
      } catch {
        googleAvailable = false;
        render();
        if (!signal.aborted && message) message.textContent = "Google sign-in is unavailable. Please try again later.";
      }
    }).catch(() => {
      providersMounted = false;
      githubStatus = "unreachable";
      googleAvailable = false;
      githubAvailable = false;
      render();
      button?.replaceChildren();
      if (!signal.aborted && message) message.textContent = "Sign-in options could not be loaded. Check your connection and try again.";
    });
  };

  if (root.hasAttribute("data-account-lazy")) root.addEventListener("openlearning:account-open", mountProviders, { signal });
  else mountProviders();
}

onPageLoad((signal) => {
  document.querySelectorAll<HTMLElement>("[data-account]").forEach((root) => setupAccount(root, signal));
});
