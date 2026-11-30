import { onPageLoad } from "../utils/page-lifecycle";
import { readSession } from "./auth-state";
import { readSyncStatus } from "./cloud-sync";
import { consumeEmailLink } from "./email-account";

onPageLoad((signal) => {
  const dialog = document.querySelector<HTMLDialogElement>("[data-account-dialog]");
  if (!dialog || typeof dialog.showModal !== "function") return;

  const account = dialog.querySelector<HTMLElement>("[data-account]");
  const content = dialog.querySelector<HTMLElement>("[data-dialog-content]");
  const landing = document.querySelector<HTMLElement>(".landing");
  const search = landing?.querySelector<HTMLElement>(".landing-search");
  const searchLine = landing?.querySelector<HTMLElement>(".landing-search-line");
  const searchInput = landing?.querySelector<HTMLInputElement>("#landing-query");
  let trigger: HTMLElement | null = null;
  let panelAnimation: Animation | undefined;
  let contentAnimation: Animation | undefined;
  let searchAnimation: Animation | undefined;
  let closing = false;

  const motionAllowed = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cancelAnimations = () => {
    panelAnimation?.cancel();
    contentAnimation?.cancel();
    searchAnimation?.cancel();
    panelAnimation = contentAnimation = searchAnimation = undefined;
  };

  const transformFromSearch = () => {
    if (!searchLine) return "translateY(8px) scale(.97)";
    const source = searchLine.getBoundingClientRect();
    const target = dialog.getBoundingClientRect();
    if (!source.width || !target.width || !target.height) return "scale(.97)";
    const x = source.left + source.width / 2 - target.left - target.width / 2;
    const y = source.top + source.height / 2 - target.top - target.height / 2;
    return `translate(${x}px, ${y}px) scale(${source.width / target.width}, ${source.height / target.height})`;
  };

  const openAnimation = () => {
    cancelAnimations();
    if (!motionAllowed() || typeof dialog.animate !== "function") return;
    const collapsed = { opacity: .45, transform: transformFromSearch(), borderRadius: "6px" };
    panelAnimation = dialog.animate([collapsed, { opacity: 1, transform: "none", borderRadius: getComputedStyle(dialog).borderRadius }], {
      duration: 640,
      easing: "cubic-bezier(.22, .8, .2, 1)",
    });
    if (content && typeof content.animate === "function") {
      contentAnimation = content.animate([
        { opacity: 0, transform: "translateY(8px)", offset: 0 },
        { opacity: 0, transform: "translateY(8px)", offset: .34 },
        { opacity: 1, transform: "none", offset: 1 },
      ], { duration: 600, easing: "ease-out" });
    }
  };

  const reset = (restoreFocus: boolean) => {
    landing?.removeAttribute("data-account-open");
    landing?.removeAttribute("data-account-returning");
    dialog.removeAttribute("data-closing");
    dialog.style.removeProperty("--account-exit-duration");
    if (dialog.open) dialog.close();
    cancelAnimations();
    closing = false;
    if (restoreFocus) {
      const fallback = document.querySelector<HTMLElement>("[data-dashboard-gate]:not([hidden]) [data-open-account], [data-dashboard]:not([hidden]) [data-dashboard-focus]");
      const visibleTrigger = trigger?.getClientRects().length ? trigger : null;
      (searchInput ?? visibleTrigger ?? fallback)?.focus({ preventScroll: true });
    }
  };

  const close = async () => {
    if (!dialog.open || closing) return;
    closing = true;
    const progress = panelAnimation?.playState === "running" ? panelAnimation.effect?.getComputedTiming().progress ?? 1 : 1;
    const current = getComputedStyle(dialog);
    const start = { opacity: current.opacity, transform: current.transform, borderRadius: current.borderRadius };
    const contentOpacity = content ? getComputedStyle(content).opacity : "1";
    cancelAnimations();
    if (!motionAllowed() || typeof dialog.animate !== "function") {
      reset(true);
      return;
    }

    const duration = Math.round(180 + 140 * progress);
    dialog.style.setProperty("--account-exit-duration", `${duration}ms`);
    dialog.setAttribute("data-closing", "");
    panelAnimation = dialog.animate([start, { opacity: 0, transform: transformFromSearch(), borderRadius: "6px" }], {
      duration,
      easing: "cubic-bezier(.22, .7, .2, 1)",
      fill: "forwards",
    });
    if (content && typeof content.animate === "function") {
      contentAnimation = content.animate([{ opacity: contentOpacity }, { opacity: 0 }], {
        duration: Math.min(120, duration),
        easing: "ease-out",
        fill: "forwards",
      });
    }
    if (landing && search && typeof search.animate === "function") {
      landing.setAttribute("data-account-returning", "");
      searchAnimation = search.animate([
        { opacity: 0, offset: 0 },
        { opacity: 0, offset: .35 },
        { opacity: 1, offset: 1 },
      ], { duration, easing: "linear", fill: "forwards" });
    }
    await panelAnimation.finished.catch(() => {});
    if (!signal.aborted) reset(true);
  };

  const open = () => {
    dialog.showModal();
    landing?.setAttribute("data-account-open", "");
    account?.dispatchEvent(new Event("openlearning:account-open"));
    openAnimation();
  };

  document.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[data-account-link], a[data-open-account], a[data-open-learning]") : null;
    if (!link || dialog.open) return;
    if (link.hasAttribute("data-open-learning") && readSession() && readSyncStatus() !== "expired") return;
    event.preventDefault();
    event.stopPropagation();
    trigger = link;
    open();
  }, { capture: true, signal });

  dialog.querySelectorAll<HTMLButtonElement>("[data-dialog-close]").forEach((button) => {
    button.addEventListener("click", () => { void close(); }, { signal });
  });
  dialog.addEventListener("openlearning:return-to-search", () => { void close(); }, { signal });
  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || event.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    void close();
  }, { signal });
  dialog.addEventListener("cancel", (event) => {
    if (!event.cancelable) { reset(true); return; }
    event.preventDefault();
    void close();
  }, { signal });
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) void close();
  }, { signal });
  const openEmailLink = () => {
    const emailLink = consumeEmailLink();
    if (!emailLink) return;
    account?.dispatchEvent(new CustomEvent("openlearning:email-action", { detail: emailLink }));
    if (!dialog.open) open();
  };
  window.addEventListener("hashchange", openEmailLink, { signal });
  openEmailLink();
  signal.addEventListener("abort", () => reset(false), { once: true });
});
