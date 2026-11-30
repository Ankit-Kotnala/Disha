import { scoreSearch } from "../utils/search-match";
import { onPageLoad } from "../utils/page-lifecycle";
import { setupPromptMotion } from "./prompt-motion";

type Suggestion = {
  title: string;
  type: string;
  context: string;
  href: string;
  external: boolean;
  search: string;
};

onPageLoad((signal) => {
const form = document.querySelector<HTMLFormElement>(".landing-search");
const landing = document.querySelector<HTMLElement>(".landing");
const input = form?.querySelector<HTMLInputElement>("#landing-query");
const prompt = form?.querySelector<HTMLElement>(".landing-prompt");
const clear = form?.querySelector<HTMLButtonElement>(".landing-search-clear");
const results = form?.querySelector<HTMLElement>(".landing-results");
const list = form?.querySelector<HTMLUListElement>("#landing-suggestions");
const noResults = form?.querySelector<HTMLElement>(".landing-no-results");
const completionTip = form?.querySelector<HTMLElement>(".landing-completion-tip");
const predictionLabel = form?.querySelector<HTMLElement>("[data-prediction]");
const statusMessage = form?.querySelector<HTMLElement>("[data-search-status]");
const data = document.querySelector<HTMLScriptElement>("#landing-search-data");
const refreshPrompt = input && prompt ? setupPromptMotion(prompt, input, signal) : () => {};

if (form && input && clear && results && list && noResults && completionTip && predictionLabel && statusMessage && data?.textContent) {
  // If enhancement fails, the original search form still works.
  let entries: Suggestion[] = [];
  try {
    entries = JSON.parse(data.textContent) as Suggestion[];
  } catch {
    entries = [];
  }

  if (entries.length) {
    document.documentElement.classList.add("search-ready");
    if (landing) landing.dataset.navReady = "";
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-controls", list.id);
    input.setAttribute("aria-expanded", "false");

    let options: HTMLAnchorElement[] = [];
    let active = -1;
    let prediction = "";
    let lastValue = input.value;
    let composing = false;
    let searchEngaged = false;
    let valueWatcher: number | undefined;

    const updateNavigation = () => {
      if (landing && searchEngaged) landing.toggleAttribute("data-nav-open", input.value.length === 0);
    };

    const close = () => {
      results.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      active = -1;
      prediction = "";
      predictionLabel.textContent = "";
      completionTip.hidden = true;
      options.forEach((option) => option.setAttribute("aria-selected", "false"));
    };

    const choose = (index: number) => {
      active = index;
      options.forEach((option, position) => option.setAttribute("aria-selected", String(position === active)));
      const selected = options[active];
      if (selected) {
        input.setAttribute("aria-activedescendant", selected.id);
        selected.scrollIntoView({ block: "nearest" });
      }
    };

    const update = () => {
      refreshPrompt();
      lastValue = input.value;
      updateNavigation();
      const query = input.value.trim().toLocaleLowerCase();
      clear.hidden = input.value.length === 0;
      active = -1;
      input.removeAttribute("aria-activedescendant");
      list.replaceChildren();
      options = [];

      if (!query) {
        statusMessage.textContent = "";
        close();
        return;
      }

      const matches = entries
        .map((entry) => ({ entry, score: scoreSearch(query, entry.title, entry.search) }))
        .filter((match): match is { entry: Suggestion; score: number } => match.score !== null)
        .sort((a, b) => a.score - b.score || a.entry.title.localeCompare(b.entry.title))
        .slice(0, 6);

      const isExactTitle = matches.some(({ entry }) => entry.title.toLowerCase() === query);
      prediction = !isExactTitle && input.value.toLowerCase() === query
        ? matches.find(({ entry }) => entry.title.toLowerCase().startsWith(query) && entry.title.length > input.value.length)?.entry.title ?? ""
        : "";
      predictionLabel.textContent = prediction;
      completionTip.hidden = !prediction;

      matches.forEach(({ entry }, index) => {
        const item = document.createElement("li");
        item.setAttribute("role", "presentation");
        const option = document.createElement("a");
        option.className = "landing-suggestion";
        option.id = `landing-option-${index}`;
        option.href = entry.href;
        option.tabIndex = -1;
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", "false");
        option.dataset.searchTitle = entry.title;
        if (!entry.external && /\/(?:paths|learn)\//.test(new URL(option.href).pathname)) {
          option.dataset.learningTransition = entry.title;
        }
        if (!entry.external) {
          option.addEventListener("click", (event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
            options.forEach((item) => { item.style.viewTransitionName = ""; });
            option.style.viewTransitionName = "learning-destination";
          });
        }
        if (entry.external) {
          option.target = "_blank";
          option.rel = "noopener noreferrer";
        }

        const title = document.createElement("span");
        title.className = "suggestion-title";
        title.textContent = entry.title;
        const meta = document.createElement("span");
        meta.className = "suggestion-meta";
        const detail = entry.context === "External resource" ? "External"
          : entry.context.startsWith("Coming soon") ? "Coming soon"
          : entry.context === "Preview course" ? "Preview"
          : "";
        meta.textContent = detail ? `${entry.type} · ${detail}` : entry.type;
        option.append(title, meta);
        item.append(option);
        list.append(item);
        options.push(option);
      });

      const hasMatches = options.length > 0;
      results.hidden = false;
      list.hidden = !hasMatches;
      noResults.hidden = hasMatches;
      input.setAttribute("aria-expanded", String(hasMatches));
      statusMessage.textContent = hasMatches
        ? `${options.length} ${options.length === 1 ? "suggestion" : "suggestions"} available. Use the arrow keys to explore.`
        : "No suggestions found. Press Enter to search the library.";
      if (hasMatches && prediction) statusMessage.textContent += " Press right arrow to complete.";
    };

    const reconcileValue = () => {
      if (input.value === lastValue || composing) return;
      if (document.activeElement === input) {
        update();
      } else {
        refreshPrompt();
        lastValue = input.value;
        updateNavigation();
        clear.hidden = input.value.length === 0;
        statusMessage.textContent = "";
        close();
      }
    };

    const stopWatching = () => {
      if (valueWatcher !== undefined) window.clearInterval(valueWatcher);
      valueWatcher = undefined;
    };

    const startWatching = () => {
      stopWatching();
      searchEngaged = true;
      update();
      // Browser autofill or extensions can change a focused value without an event.
      valueWatcher = window.setInterval(reconcileValue, 250);
    };

    input.addEventListener("input", () => {
      if (composing) updateNavigation();
      else update();
    });
    input.addEventListener("compositionstart", () => {
      composing = true;
      close();
    });
    input.addEventListener("compositionend", () => {
      composing = false;
      if (document.activeElement === input) update();
      else reconcileValue();
    });
    input.addEventListener("focus", startWatching);
    input.addEventListener("blur", stopWatching);
    // Safari's search clear control and restored values can change without an input event.
    input.addEventListener("search", reconcileValue);
    input.addEventListener("change", reconcileValue);
    input.addEventListener("keyup", reconcileValue);
    window.addEventListener("pageshow", () => {
      reconcileValue();
      if (document.activeElement === input && valueWatcher === undefined) startWatching();
    }, { signal });
    window.addEventListener("pagehide", stopWatching, { signal });
    signal.addEventListener("abort", stopWatching, { once: true });
    input.addEventListener("keydown", (event) => {
      if (composing || event.isComposing) return;
      if (event.key === "ArrowRight" && prediction && input.selectionStart === input.value.length && input.selectionEnd === input.value.length) {
        event.preventDefault();
        input.value = prediction;
        input.setSelectionRange(input.value.length, input.value.length);
        update();
      } else if (event.key === "Escape") {
        close();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (results.hidden && input.value.trim()) update();
        if (!options.length) return;
        event.preventDefault();
        const next = event.key === "ArrowDown"
          ? (active + 1) % options.length
          : active <= 0 ? options.length - 1 : active - 1;
        choose(next);
      } else if (event.key === "Enter" && !results.hidden && active >= 0) {
        event.preventDefault();
        options[active]?.click();
      }
    });

    form.addEventListener("submit", (event) => {
      if (composing) return;
      const query = input.value.trim().toLocaleLowerCase();
      const exact = options.find((option) =>
        option.dataset.learningTransition && option.dataset.searchTitle?.toLocaleLowerCase() === query
      );
      if (exact) {
        event.preventDefault();
        exact.click();
      }
    });

    // Keep focus in the combobox until a clicked suggestion has activated.
    list.addEventListener("mousedown", (event) => {
      if (event.button === 0) event.preventDefault();
    });
    form.addEventListener("focusout", (event) => {
      if (event.relatedTarget && !form.contains(event.relatedTarget as Node)) {
        close();
        landing?.removeAttribute("data-nav-open");
      }
    });
    document.addEventListener("pointerdown", (event) => {
      if (event.target instanceof Node && !form.contains(event.target)) {
        close();
        landing?.removeAttribute("data-nav-open");
      }
    }, { signal });
    clear.addEventListener("click", () => {
      input.value = "";
      update();
      input.focus();
    });

    clear.hidden = input.value.length === 0;
    // A learner may already be typing before this lightweight module has loaded.
    if (document.activeElement === input) startWatching();
  }
}
});
