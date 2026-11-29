/**
 * Astro keeps the JavaScript environment alive between view transitions.
 * Rebind page-specific behavior after each swap and release global listeners
 * before their page is removed.
 */
export function onPageLoad(initialize: (signal: AbortSignal) => void): void {
  let active: AbortController | undefined;
  document.addEventListener("astro:before-swap", () => active?.abort());
  document.addEventListener("astro:page-load", () => {
    active?.abort();
    active = new AbortController();
    initialize(active.signal);
  });
}
