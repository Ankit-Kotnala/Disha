import { onPageLoad } from "../utils/page-lifecycle";
import { readSession } from "./auth-state";

onPageLoad((signal) => {
  const render = () => {
    document.querySelectorAll<HTMLElement>("[data-account-link]").forEach((link) => {
      link.textContent = readSession() ? "Account" : "Sign in";
    });
  };
  window.addEventListener("openlearning:session-change", render, { signal });
  render();
});
