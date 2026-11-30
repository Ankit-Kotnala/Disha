/** Animate the decorative search prompt without changing the input's value. */
export function setupPromptMotion(root: HTMLElement, input: HTMLInputElement, signal: AbortSignal): () => void {
  const slots = root.querySelectorAll<HTMLElement>(".landing-prompt-text");
  if (slots.length !== 2 || !window.matchMedia || typeof slots[0].animate !== "function") return () => {};
  let active = slots[0], incoming = slots[1];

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
  const interval = 85, pressDuration = 450, turnPause = 180, transitionDuration = 420;
  const postWavePause = 900, minimumDisplayTime = 6600;
  let current = 0, generation = 0, running = false, composing = false;
  let timer: number | undefined;
  let animations: Animation[] = [];

  const allowed = () => !signal.aborted && preference.matches && !document.hidden && !composing
    && input.value.length === 0 && !landing?.hasAttribute("data-account-open");
  const stop = () => {
    running = false;
    generation++;
    if (timer !== undefined) window.clearTimeout(timer);
    timer = undefined;
    animations.forEach((animation) => animation.cancel());
    animations = [];
    active.hidden = false;
    incoming.hidden = true;
    incoming.style.removeProperty("opacity");
  };
  const render = (slot: HTMLElement, value: string) => {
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
    slot.replaceChildren(fragment);
  };
  const cycle = () => {
    if (!allowed()) { stop(); return; }
    const keys = [...active.querySelectorAll<HTMLElement>(".landing-prompt-key")];
    if (!keys.length) { stop(); return; }
    // Prepare the next line while hidden so switching never rebuilds visible text.
    if (prompts.length > 1) render(incoming, prompts[(current + 1) % prompts.length]);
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
      incoming.style.opacity = "0";
      incoming.hidden = false;
      const options: KeyframeAnimationOptions = { duration: transitionDuration, easing: "cubic-bezier(.22, .75, .25, 1)", fill: "forwards" };
      const outgoingMotion = active.animate([
        { transform: "translateY(0)" },
        { transform: "translateY(-100%)" },
      ], options);
      const incomingMotion = incoming.animate([
        { opacity: 1, transform: "translateY(100%)" },
        { opacity: 1, transform: "translateY(0)" },
      ], options);
      animations = [outgoingMotion, incomingMotion];
      const transitionGeneration = generation;
      void Promise.all([outgoingMotion.finished, incomingMotion.finished]).then(() => {
        if (transitionGeneration !== generation) return;
        if (!allowed()) { stop(); return; }
        active.hidden = true;
        incoming.style.removeProperty("opacity");
        outgoingMotion.cancel();
        incomingMotion.cancel();
        [active, incoming] = [incoming, active];
        current = (current + 1) % prompts.length;
        animations = [];
        cycle();
      }).catch(() => {
        // Pausing or unmounting cancels the transition; recover if it failed unexpectedly.
        if (transitionGeneration === generation) stop();
      });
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
