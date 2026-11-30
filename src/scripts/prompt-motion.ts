/** Animate the decorative search prompt without changing the input's value. */
export function setupPromptMotion(root: HTMLElement, input: HTMLInputElement, signal: AbortSignal): () => void {
  const text = root.querySelector<HTMLElement>(".landing-prompt-text");
  if (!text || !window.matchMedia || typeof text.animate !== "function") return () => {};

  let prompts: string[];
  try {
    const value: unknown = JSON.parse(root.dataset.prompts ?? "[]");
    prompts = Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.length > 0) : [];
  } catch {
    prompts = [];
  }
  if (!prompts.length) return () => {};

  const preference = window.matchMedia("(prefers-reduced-motion: no-preference)");
  const landing = root.closest<HTMLElement>(".landing");
  const press: Keyframe[] = [
    { transform: "translateY(0) scaleY(1)", offset: 0 },
    { transform: "translateY(3px) scaleY(.96)", offset: .35 },
    { transform: "translateY(-1px) scaleY(1.01)", offset: .72 },
    { transform: "translateY(0) scaleY(1)", offset: 1 },
  ];
  const interval = 85, pressDuration = 450, turnPause = 180, fadeDuration = 270;
  const postWavePause = 900, minimumDisplayTime = 6600;
  let current = 0, running = false, composing = false;
  let timer: number | undefined;
  let animations: Animation[] = [];

  const allowed = () => !signal.aborted && preference.matches && !document.hidden && !composing
    && input.value.length === 0 && !landing?.hasAttribute("data-account-open");
  const stop = () => {
    running = false;
    if (timer !== undefined) window.clearTimeout(timer);
    timer = undefined;
    animations.forEach((animation) => animation.cancel());
    animations = [];
  };
  const render = (value: string) => {
    const fragment = document.createDocumentFragment();
    for (const character of Array.from(value)) {
      if (character === " ") fragment.append("\u00a0");
      else {
        const key = document.createElement("span");
        key.className = "landing-prompt-key";
        key.textContent = character;
        fragment.append(key);
      }
    }
    text.replaceChildren(fragment);
  };
  const cycle = () => {
    if (!allowed()) { stop(); return; }
    const keys = [...text.querySelectorAll<HTMLElement>(".landing-prompt-key")];
    if (!keys.length) { stop(); return; }
    const waveDuration = (keys.length - 1) * interval + pressDuration;
    const returnStart = waveDuration + turnPause;
    animations = keys.flatMap((key, index) => [
      key.animate(press, { duration: pressDuration, delay: index * interval, easing: "cubic-bezier(.35, 0, .25, 1)", fill: "none" }),
      key.animate(press, { duration: pressDuration, delay: returnStart + (keys.length - 1 - index) * interval, easing: "cubic-bezier(.35, 0, .25, 1)", fill: "none" }),
    ]);
    const endOfReturn = returnStart + waveDuration;
    timer = window.setTimeout(() => {
      if (!allowed()) { stop(); return; }
      animations = [];
      if (prompts.length === 1) { cycle(); return; }
      const fade = text.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fadeDuration, easing: "ease-out", fill: "forwards" });
      animations = [fade];
      timer = window.setTimeout(() => {
        if (!allowed()) { stop(); return; }
        current = (current + 1) % prompts.length;
        render(prompts[current]);
        fade.cancel();
        animations = [text.animate([{ opacity: 0 }, { opacity: 1 }], { duration: fadeDuration, easing: "ease-in" })];
        timer = window.setTimeout(() => { animations = []; cycle(); }, fadeDuration);
      }, fadeDuration);
    }, Math.max(endOfReturn + postWavePause, minimumDisplayTime));
  };
  const refresh = () => {
    if (!allowed()) { if (running) stop(); return; }
    if (!running) { running = true; cycle(); }
  };

  input.addEventListener("input", refresh, { signal });
  input.addEventListener("search", refresh, { signal });
  input.addEventListener("compositionstart", () => { composing = true; stop(); }, { signal });
  input.addEventListener("compositionend", () => { composing = false; refresh(); }, { signal });
  document.addEventListener("visibilitychange", refresh, { signal });
  window.addEventListener("pageshow", refresh, { signal });
  window.addEventListener("pagehide", stop, { signal });
  preference.addEventListener("change", refresh, { signal });
  const observer = landing ? new MutationObserver(refresh) : undefined;
  if (landing) observer?.observe(landing, { attributes: true, attributeFilter: ["data-account-open"] });
  signal.addEventListener("abort", () => { stop(); observer?.disconnect(); }, { once: true });
  refresh();
  return refresh;
}
