import { navigate } from "astro:transitions/client";

let loadingTimer: number | undefined;
let loadingOverlay: HTMLElement | undefined;

function clearLearningLoader() {
  if (loadingTimer !== undefined) window.clearTimeout(loadingTimer);
  loadingTimer = undefined;
  loadingOverlay?.remove();
  loadingOverlay = undefined;
}

document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[data-learning-transition]") : null;
  if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
  const destination = new URL(link.href, location.href);
  if (destination.origin !== location.origin) return;

  event.preventDefault();
  event.stopPropagation();
  if (loadingOverlay) return;

  const title = link.dataset.learningTransition?.trim();
  if (!title) return;
  link.style.viewTransitionName = "learning-destination";
  loadingOverlay = document.createElement("div");
  loadingOverlay.className = "learning-loader";
  loadingOverlay.setAttribute("role", "status");
  loadingOverlay.setAttribute("aria-live", "polite");
  const message = document.createElement("p");
  message.className = "learning-loader-title";
  message.textContent = `Opening ${title}`;
  const detail = document.createElement("p");
  detail.className = "learning-loader-detail";
  detail.textContent = "Preparing your learning space";
  const progress = document.createElement("span");
  progress.className = "learning-loader-progress";
  progress.setAttribute("aria-hidden", "true");
  loadingOverlay.append(message, detail, progress);
  document.body.append(loadingOverlay);

  const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 700;
  loadingTimer = window.setTimeout(() => {
    loadingTimer = undefined;
    void navigate(destination.href).catch(() => {
      clearLearningLoader();
      window.location.assign(destination.href);
    });
  }, delay);
}, true);

window.addEventListener("pagehide", clearLearningLoader);
window.addEventListener("popstate", clearLearningLoader);
document.addEventListener("astro:after-swap", clearLearningLoader);

// Static pages cannot see the query at build time; populate it before the
// incoming page is painted so the shared search field transitions smoothly.
document.addEventListener("astro:before-swap", (event) => {
  const navigation = event as Event & { newDocument: Document; to: URL };
  // Only the landing-to-workspace transition needs to wait for the outline.
  // Other page changes keep their shorter, uninterrupted cross-fade.
  const openingWorkspace = Boolean(document.querySelector(".landing") && navigation.newDocument.querySelector(".workspace-surface"));
  document.documentElement.toggleAttribute("data-workspace-opening", openingWorkspace);
  navigation.newDocument.documentElement.toggleAttribute("data-workspace-opening", openingWorkspace);
  const input = navigation.newDocument.querySelector<HTMLInputElement>("[data-filter-search]");
  const query = navigation.to.searchParams.get("q");
  if (input && query !== null) input.value = query;
});
