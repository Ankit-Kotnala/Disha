import { onPageLoad } from "../utils/page-lifecycle";
import { readSession } from "./auth-state";
import { readSyncStatus } from "./cloud-sync";

onPageLoad((signal) => {
  const render = () => {
    const signedIn = Boolean(readSession()) && readSyncStatus() !== "expired";
    document.querySelectorAll<HTMLElement>("[data-account-link]").forEach((link) => {
      link.textContent = signedIn ? "Account" : "Sign in";
    });
    document.querySelectorAll<HTMLElement>("[data-open-learning]").forEach((link) => {
      link.hidden = !signedIn;
    });
  };
  window.addEventListener("openlearning:session-change", render, { signal });
  window.addEventListener("openlearning:sync-change", render, { signal });
  render();
});
