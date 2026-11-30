import { onPageLoad } from "../utils/page-lifecycle";
import { navigate } from "astro:transitions/client";
import { siteUrl } from "../utils/paths";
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
  window.addEventListener("openlearning:sign-in-complete", () => {
    const landing = document.querySelector<HTMLElement>(".landing");
    const dialog = document.querySelector<HTMLDialogElement>("[data-account-dialog]");
    if (landing) {
      if (dialog?.open) dialog.dispatchEvent(new Event("openlearning:return-to-search"));
      else landing.querySelector<HTMLInputElement>("#landing-query")?.focus({ preventScroll: true });
      return;
    }

    // The inline account panel and dialogs on library pages share the same
    // destination. Astro keeps the transition in the current document.
    if (dialog?.open) dialog.close();
    void navigate(siteUrl("/")).then(() => {
      document.querySelector<HTMLInputElement>("#landing-query")?.focus({ preventScroll: true });
    }).catch(() => {
      window.location.assign(siteUrl("/"));
    });
  }, { signal });
  render();
});
