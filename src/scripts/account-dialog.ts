import { onPageLoad } from "../utils/page-lifecycle";
import { readSession } from "./auth-state";
import { readSyncStatus } from "./cloud-sync";

onPageLoad((signal) => {
  const dialog = document.querySelector<HTMLDialogElement>("[data-account-dialog]");
  if (!dialog || typeof dialog.showModal !== "function") return;

  const account = dialog.querySelector<HTMLElement>("[data-account]");
  const landing = document.querySelector<HTMLElement>(".landing");
  const searchLine = landing?.querySelector<HTMLElement>(".landing-search-line");
  const searchInput = landing?.querySelector<HTMLInputElement>("#landing-query");
  let trigger: HTMLElement | null = null;
  let animation: Animation | undefined;
  let closing = false;

  const motionAllowed = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const transformFromSearch = () => {
    if (!searchLine) return "scale(.96)";
    const source = searchLine.getBoundingClientRect();
    const target = dialog.getBoundingClientRect();
    if (!source.width || !target.width || !target.height) return "scale(.96)";
    const x = source.left + source.width / 2 - target.left - target.width / 2;
    const y = source.top + source.height / 2 - target.top - target.height / 2;
    return `translate(${x}px, ${y}px) scale(${source.width / target.width}, ${source.height / target.height})`;
  };

  const animate = (opening: boolean) => {
    animation?.cancel();
    if (!motionAllowed() || typeof dialog.animate !== "function") return undefined;
    const origin = transformFromSearch();
    const collapsed = { opacity: .15, transform: origin, borderRadius: "3px" };
    const expanded = { opacity: 1, transform: "none", borderRadius: "10px" };
    animation = dialog.animate(opening ? [collapsed, expanded] : [expanded, collapsed], {
      duration: opening ? 420 : 280,
      easing: "cubic-bezier(.22, .8, .25, 1)",
    });
    return animation;
  };

  const reset = (restoreFocus: boolean) => {
    if (dialog.open) dialog.close();
    landing?.removeAttribute("data-account-open");
    closing = false;
    if (restoreFocus) {
      const fallback = document.querySelector<HTMLElement>("[data-dashboard-gate]:not([hidden]) [data-open-account], [data-dashboard]:not([hidden]) [data-dashboard-focus]");
      const visibleTrigger = trigger?.getClientRects().length ? trigger : null;
      (searchInput ?? visibleTrigger ?? fallback)?.focus();
    }
  };

  const close = async () => {
    if (!dialog.open || closing) return;
    closing = true;
    const effect = animate(false);
    if (effect) await effect.finished.catch(() => {});
    if (!signal.aborted) reset(true);
  };

  document.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[data-account-link], a[data-open-account], a[data-open-learning]") : null;
    if (!link || dialog.open) return;
    if (link.hasAttribute("data-open-learning") && readSession() && readSyncStatus() !== "expired") return;
    event.preventDefault();
    event.stopPropagation();
    trigger = link;
    dialog.showModal();
    landing?.setAttribute("data-account-open", "");
    account?.dispatchEvent(new Event("openlearning:account-open"));
    animate(true);
  }, { capture: true, signal });

  dialog.querySelectorAll<HTMLButtonElement>("[data-dialog-close]").forEach((button) => {
    button.addEventListener("click", () => { void close(); });
  });
  dialog.addEventListener("cancel", (event) => { event.preventDefault(); void close(); });
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) void close();
  });
  signal.addEventListener("abort", () => { animation?.cancel(); reset(false); }, { once: true });
});
