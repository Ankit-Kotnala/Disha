import { onPageLoad } from "../utils/page-lifecycle";
import { readSession } from "./auth-state";
import { accountCapabilities, accountConfigured, completeEmailRegistration, RequestError, requestEmailLink, resetEmailPassword, signInWithEmail, signOut } from "./cloud-sync";

type EmailMode = "login" | "register" | "forgot" | "complete" | "reset";
type EmailLink = { mode: "complete" | "reset"; token: string };

export function consumeEmailLink(): EmailLink | null {
  const hash = new URLSearchParams(location.hash.slice(1));
  const register = hash.get("email-register"), reset = hash.get("email-reset");
  if (!register && !reset) return null;
  // Fragment tokens never reach the static server. Remove them immediately so
  // they are not retained in browser history while the account dialog is open.
  history.replaceState(history.state, "", location.pathname + location.search);
  const token = register ?? reset ?? "";
  return /^[A-Za-z0-9_-]{43}$/.test(token) ? { mode: register ? "complete" : "reset", token } : null;
}

function setupEmailAccount(root: HTMLElement, signal: AbortSignal) {
  const form = root.querySelector<HTMLFormElement>("[data-email-form]");
  const fields = root.querySelector<HTMLFieldSetElement>("[data-email-fields]");
  const email = root.querySelector<HTMLInputElement>("[data-email-input]");
  const password = root.querySelector<HTMLInputElement>("[data-password-input]");
  const emailField = root.querySelector<HTMLElement>("[data-email-address]");
  const passwordField = root.querySelector<HTMLElement>("[data-email-password]");
  const toggle = root.querySelector<HTMLButtonElement>("[data-password-toggle]");
  const forgot = root.querySelector<HTMLButtonElement>("[data-email-forgot]");
  const submit = root.querySelector<HTMLButtonElement>("[data-email-submit]");
  const hint = root.querySelector<HTMLElement>("[data-email-hint]");
  const availability = root.querySelector<HTMLElement>("[data-email-availability]");
  const message = root.querySelector<HTMLElement>("[data-email-message]");
  const title = root.querySelector<HTMLElement>("[data-account-dialog-title]");
  if (!form || !fields || !email || !password || !emailField || !passwordField || !toggle || !forgot || !submit || !hint || !availability || !message) return;

  let mode: EmailMode = "login", token = "", ready = false, loading = false, submitting = false;
  const modes = [...root.querySelectorAll<HTMLButtonElement>("[data-email-mode]")];
  const showMessage = (value: string) => { message.textContent = value; message.hidden = !value; };
  const setMode = (next: EmailMode) => {
    mode = next;
    const needsEmail = ["login", "register", "forgot"].includes(mode);
    const needsPassword = ["login", "complete", "reset"].includes(mode);
    emailField.hidden = !needsEmail;
    passwordField.hidden = !needsPassword;
    email.required = needsEmail;
    password.required = needsPassword;
    password.minLength = mode === "complete" || mode === "reset" ? 15 : 1;
    password.autocomplete = mode === "complete" || mode === "reset" ? "new-password" : "current-password";
    password.placeholder = mode === "complete" || mode === "reset" ? "New password" : "Password";
    password.value = "";
    password.type = "password";
    toggle.setAttribute("aria-label", "Show password");
    forgot.hidden = mode !== "login";
    modes.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.emailMode === mode)));
    const titles: Record<EmailMode, string> = { login: "Sign in to OpenLearning", register: "Create your account", forgot: "Reset your password", complete: "Create your password", reset: "Choose a new password" };
    const labels: Record<EmailMode, string> = { login: "Sign in with email", register: "Email me a sign-up link", forgot: "Email me a reset link", complete: "Create account", reset: "Update password" };
    const hints: Record<EmailMode, string> = {
      login: "",
      register: "We’ll email you a link to verify your address and choose a password. Email and Google currently use separate accounts.",
      forgot: "Enter your email and we’ll send a reset link if it’s eligible.",
      complete: "Choose a password with at least 15 characters.",
      reset: "Choose a new password with at least 15 characters.",
    };
    if (title && (!readSession() || mode === "complete" || mode === "reset")) title.textContent = titles[mode];
    submit.textContent = labels[mode];
    hint.textContent = hints[mode];
    hint.hidden = !hints[mode];
    showMessage("");
  };

  const loadAvailability = async () => {
    if (ready || loading || signal.aborted) return;
    if (!accountConfigured) { availability.textContent = "Email sign-in is unavailable until the account service is connected."; return; }
    loading = true;
    availability.hidden = false;
    availability.textContent = "Checking email sign-in…";
    try {
      const capabilities = await accountCapabilities();
      if (signal.aborted) return;
      ready = capabilities.email === true;
      fields.disabled = !ready;
      availability.hidden = ready;
      availability.textContent = ready ? "" : "Email sign-in is not available yet.";
    } catch {
      if (!signal.aborted) availability.textContent = "The account service is unavailable. Please try again later.";
    } finally { loading = false; }
  };

  modes.forEach((button) => button.addEventListener("click", () => {
    token = "";
    root.dispatchEvent(new Event("openlearning:email-action-clear"));
    setMode(button.dataset.emailMode === "register" ? "register" : "login");
    email.focus();
  }, { signal }));
  forgot.addEventListener("click", () => { setMode("forgot"); email.focus(); }, { signal });
  toggle.addEventListener("click", () => {
    password.type = password.type === "password" ? "text" : "password";
    toggle.setAttribute("aria-label", password.type === "password" ? "Show password" : "Hide password");
  }, { signal });
  root.addEventListener("openlearning:email-action", (event) => {
    const detail = (event as CustomEvent<EmailLink>).detail;
    if (!detail || !["complete", "reset"].includes(detail.mode) || !/^[A-Za-z0-9_-]{43}$/.test(detail.token)) return;
    token = detail.token;
    setMode(detail.mode);
    void loadAvailability();
  }, { signal });
  root.closest("dialog")?.addEventListener("close", () => { password.value = ""; password.type = "password"; }, { signal });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!ready || submitting || !form.reportValidity()) return;
    if ((mode === "complete" || mode === "reset") && [...password.value].length < 15) {
      showMessage("Use a password with at least 15 characters.");
      password.focus();
      return;
    }
    const chosenMode = mode, address = email.value.trim(), secret = password.value;
    submitting = true;
    fields.disabled = true;
    showMessage(chosenMode === "login" ? "Signing you in…" : "Please wait…");
    void (async () => {
      try {
        if (chosenMode === "login") await signInWithEmail(address, secret);
        else if (chosenMode === "register" || chosenMode === "forgot") {
          await requestEmailLink(chosenMode === "register" ? "email-register" : "email-reset-request", address);
          showMessage("If the address is eligible, check your email for the next step.");
        } else if (chosenMode === "complete") {
          await completeEmailRegistration(token, secret);
          token = "";
          root.dispatchEvent(new Event("openlearning:email-action-clear"));
        } else {
          await resetEmailPassword(token, secret);
          if (readSession()) signOut();
          token = "";
          root.dispatchEvent(new Event("openlearning:email-action-clear"));
          setMode("login");
          showMessage("Password updated. Sign in with your new password.");
        }
      } catch (error) {
        if (signal.aborted) return;
        if (error instanceof RequestError && error.status === 401) showMessage("Email or password is incorrect.");
        else if (error instanceof RequestError && error.status === 429) showMessage("Too many attempts. Please try again later.");
        else if (error instanceof RequestError && [400, 409].includes(error.status) && ["complete", "reset"].includes(chosenMode)) showMessage("This link can’t be used. Request a new one or try signing in.");
        else if (error instanceof RequestError && error.status === 400) showMessage("Please check your email address and password.");
        else showMessage("The account service couldn’t complete that request. Please try again.");
      } finally {
        password.value = "";
        submitting = false;
        if (!signal.aborted) fields.disabled = !ready;
      }
    })();
  }, { signal });

  setMode("login");
  if (root.hasAttribute("data-account-lazy")) root.addEventListener("openlearning:account-open", () => { void loadAvailability(); }, { signal });
  else {
    void loadAvailability();
    const followLink = () => {
      const link = consumeEmailLink();
      if (link) root.dispatchEvent(new CustomEvent("openlearning:email-action", { detail: link }));
    };
    window.addEventListener("hashchange", followLink, { signal });
    followLink();
  }
}

onPageLoad((signal) => document.querySelectorAll<HTMLElement>("[data-email-form]").forEach((form) => {
  const root = form.closest<HTMLElement>("[data-account]");
  if (root) setupEmailAccount(root, signal);
}));
