import { clearSession, readSession, saveSession, type AccountSession } from "./auth-state";
import {
  freshProgress, readAccountProgress, readProgress, readSyncMeta,
  writeAccountProgress, writeSyncMeta, type LearnerProgress,
} from "./progress";

type CloudProgress = { version: number; progress: LearnerProgress | null };
export type SyncStatus = "signed-out" | "checking" | "synced" | "saving" | "offline" | "conflict" | "expired";

const rawApi = (import.meta.env.PUBLIC_API_URL ?? "").trim();
export const googleClientId = (import.meta.env.PUBLIC_GOOGLE_CLIENT_ID ?? "").trim();

function apiOrigin(): string | null {
  try {
    const url = new URL(rawApi);
    const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if ((url.protocol !== "https:" && !(isLocal && url.protocol === "http:")) || url.username || url.password) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export const accountConfigured = Boolean(apiOrigin());
export const googleConfigured = Boolean(accountConfigured && /^[a-z0-9_-]+\.apps\.googleusercontent\.com$/i.test(googleClientId) && !googleClientId.startsWith("your-"));
let status: SyncStatus = readSession() ? "checking" : "signed-out";
let timer: number | undefined;
let saving = false;
const githubStateKey = "openlearning:github-state:v1";
const githubNoticeKey = "openlearning:github-notice:v1";

export function beginGitHubSignIn(): void {
  const origin = apiOrigin();
  if (!origin) throw new Error("The account service is unavailable.");
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const state = btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  sessionStorage.setItem(githubStateKey, state);
  const start = new URL("/api/auth/github/start", origin);
  start.searchParams.set("state", state);
  window.location.assign(start.href);
}

export function takeGitHubAuthNotice(): string {
  try {
    const notice = sessionStorage.getItem(githubNoticeKey) ?? "";
    sessionStorage.removeItem(githubNoticeKey);
    return notice;
  } catch { return ""; }
}

function restoreGitHubSessionFromRedirect(): void {
  const fragment = window.location.hash;
  if (!fragment) return;
  const params = new URLSearchParams(fragment.slice(1));
  const state = params.get("github_state");
  const error = params.get("github_error");
  if (!state && !error) return;

  // The session token is short-lived and arrives in the URL fragment so it is
  // never sent in an HTTP request. Remove it before any other page code runs.
  window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  let expected = "";
  try {
    expected = sessionStorage.getItem(githubStateKey) ?? "";
    sessionStorage.removeItem(githubStateKey);
  } catch { /* Storage can be unavailable in hardened browser contexts. */ }
  const notice = (text: string) => {
    try { sessionStorage.setItem(githubNoticeKey, text); } catch { /* Best effort only. */ }
  };
  if (!state || !expected || state !== expected) {
    notice("GitHub sign-in could not be verified. Please try again.");
    return;
  }
  if (error) {
    notice("GitHub sign-in was cancelled or could not be completed. Please try again.");
    return;
  }

  const token = params.get("github_token") ?? "";
  const user = {
    id: params.get("github_id") ?? "",
    name: params.get("github_name") ?? "",
    email: params.get("github_email") ?? "",
    picture: params.get("github_picture") ?? "",
  };
  if (!token || token.length > 8192 || !user.id || user.id.length > 200 || user.name.length > 120 || user.email.length > 254 || (user.picture && (!user.picture.startsWith("https://") || user.picture.length > 2048))) {
    notice("GitHub returned an incomplete sign-in response. Please try again.");
    return;
  }
  void establishSession(Promise.resolve({ token, user })).catch(() => {
    notice("GitHub sign-in could not be completed. Please try again.");
  });
}

function setStatus(next: SyncStatus) {
  status = next;
  window.dispatchEvent(new CustomEvent("openlearning:sync-change", { detail: next }));
}

export function readSyncStatus(): SyncStatus {
  return status;
}

export class RequestError extends Error {
  constructor(public status: number) { super("Account request failed"); }
}

async function request<T>(path: string, options: { method?: string; token?: string; body?: unknown; timeoutMs?: number } = {}): Promise<T> {
  const origin = apiOrigin();
  if (!origin) throw new RequestError(0);
  const abort = new AbortController();
  const timeout = window.setTimeout(() => abort.abort(), options.timeoutMs ?? 12000);
  try {
    const response = await fetch(origin + path, {
      method: options.method ?? "GET",
      headers: {
        ...(options.token ? { Authorization: "Bearer " + options.token } : {}),
        ...(options.body ? { "Content-Type": "application/json" } : {}),
      },
      ...(options.body ? { body: JSON.stringify(options.body) } : {}),
      signal: abort.signal,
    });
    if (!response.ok) throw new RequestError(response.status);
    return await response.json() as T;
  } finally {
    window.clearTimeout(timeout);
  }
}

function stateAfterError(error: unknown): SyncStatus {
  return error instanceof RequestError && error.status === 401 ? "expired" : "offline";
}

function applyRemote(id: string, remote: CloudProgress): boolean {
  const meta = readSyncMeta(id);
  const local = readAccountProgress(id);
  const same = remote.progress && JSON.stringify(local) === JSON.stringify(remote.progress);
  if (meta.dirty && !same && meta.version !== remote.version) {
    writeSyncMeta(id, { ...meta, conflict: true });
    setStatus("conflict");
    return false;
  }
  if (meta.dirty && !same) {
    writeSyncMeta(id, { ...meta, conflict: false });
    return true;
  }
  return writeAccountProgress(id, remote.progress ?? freshProgress(), { version: remote.version, dirty: false });
}

async function establishSession(sessionRequest: Promise<AccountSession>): Promise<void> {
  setStatus("checking");
  try {
    const session = await sessionRequest;
    if (!session?.token || !session.user?.id) throw new Error("Invalid account response");
    const remote = await request<CloudProgress>("/api/progress", { token: session.token });
    const keptLocal = applyRemote(session.user.id, remote);
    if (!keptLocal && !readSyncMeta(session.user.id).conflict) throw new Error("Browser storage is unavailable");
    if (!saveSession(session)) throw new Error("Browser storage is unavailable");
    window.dispatchEvent(new CustomEvent("dishastack:progress-change"));
    const meta = readSyncMeta(session.user.id);
    if (meta.conflict) setStatus("conflict");
    else if (meta.dirty) scheduleSync();
    else setStatus("synced");
    window.dispatchEvent(new Event("openlearning:sign-in-complete"));
  } catch (error) {
    if (!readSession()) setStatus("signed-out");
    throw error;
  }
}

export async function accountCapabilities(): Promise<{ google: boolean; email: boolean; github: boolean }> {
  return request("/api/auth");
}

export function signInWithGoogle(credential: string): Promise<void> {
  return establishSession(request<AccountSession>("/api/auth", { method: "POST", body: { credential } }));
}

export function signInWithEmail(email: string, password: string): Promise<void> {
  return establishSession(request<AccountSession>("/api/auth", { method: "POST", body: { action: "email-login", email, password } }));
}

export async function requestEmailLink(action: "email-register" | "email-reset-request", email: string): Promise<void> {
  await request("/api/auth", { method: "POST", body: { action, email }, timeoutMs: 32000 });
}

export function completeEmailRegistration(token: string, password: string): Promise<void> {
  return establishSession(request<AccountSession>("/api/auth", { method: "POST", body: { action: "email-complete", token, password } }));
}

export async function resetEmailPassword(token: string, password: string): Promise<void> {
  await request("/api/auth", { method: "POST", body: { action: "email-reset", token, password } });
}

export async function refreshCloudProgress(): Promise<void> {
  const session = readSession();
  if (!session || !accountConfigured) return;
  setStatus("checking");
  try {
    const remote = await request<CloudProgress>("/api/progress", { token: session.token });
    if (readSession()?.user.id !== session.user.id) return;
    const keptLocal = applyRemote(session.user.id, remote);
    if (!keptLocal && !readSyncMeta(session.user.id).conflict) throw new Error("Browser storage is unavailable");
    const meta = readSyncMeta(session.user.id);
    if (meta.conflict) setStatus("conflict");
    else if (meta.dirty) scheduleSync();
    else setStatus("synced");
  } catch (error) {
    setStatus(stateAfterError(error));
  }
}

export function scheduleSync(): void {
  const session = readSession();
  if (!session || !accountConfigured) return;
  const meta = readSyncMeta(session.user.id);
  if (meta.conflict) { setStatus("conflict"); return; }
  if (meta.dirty) setStatus("saving");
  if (timer !== undefined) window.clearTimeout(timer);
  timer = window.setTimeout(() => { timer = undefined; void syncNow(); }, 600);
}

async function syncNow(): Promise<void> {
  const session = readSession();
  if (!session || !accountConfigured || saving) return;
  const meta = readSyncMeta(session.user.id);
  if (!meta.dirty) { setStatus("synced"); return; }
  if (meta.conflict) { setStatus("conflict"); return; }
  const progress = readProgress();
  const snapshot = JSON.stringify(progress);
  saving = true;
  setStatus("saving");
  try {
    const saved = await request<{ version: number }>("/api/progress", {
      method: "PUT", token: session.token, body: { version: meta.version, progress },
    });
    if (readSession()?.user.id !== session.user.id) return;
    const changed = JSON.stringify(readProgress()) !== snapshot;
    writeSyncMeta(session.user.id, { version: saved.version, dirty: changed });
    if (changed) scheduleSync();
    else setStatus("synced");
  } catch (error) {
    if (readSession()?.user.id !== session.user.id) return;
    if (error instanceof RequestError && error.status === 409) {
      writeSyncMeta(session.user.id, { ...readSyncMeta(session.user.id), conflict: true });
      setStatus("conflict");
    } else {
      setStatus(stateAfterError(error));
    }
  } finally {
    saving = false;
  }
}

export async function resolveConflict(choice: "cloud" | "device"): Promise<void> {
  const session = readSession();
  if (!session) return;
  setStatus("checking");
  try {
    const remote = await request<CloudProgress>("/api/progress", { token: session.token });
    if (readSession()?.user.id !== session.user.id) return;
    if (choice === "cloud") {
      if (!writeAccountProgress(session.user.id, remote.progress ?? freshProgress(), { version: remote.version, dirty: false })) throw new Error("Browser storage is unavailable");
      setStatus("synced");
    } else {
      writeSyncMeta(session.user.id, { version: remote.version, dirty: true, conflict: false });
      scheduleSync();
    }
  } catch (error) {
    setStatus(stateAfterError(error));
  }
}

export function signOut(): void {
  if (timer !== undefined) window.clearTimeout(timer);
  clearSession();
  setStatus("signed-out");
  window.dispatchEvent(new CustomEvent("dishastack:progress-change"));
}

window.addEventListener("dishastack:progress-change", () => {
  const session = readSession();
  if (session && readSyncMeta(session.user.id).dirty) scheduleSync();
});
window.addEventListener("online", () => {
  if (readSession()) void refreshCloudProgress();
});
window.addEventListener("storage", (event) => {
  const session = readSession();
  if (session && event.key?.startsWith("openlearning:")) scheduleSync();
});
restoreGitHubSessionFromRedirect();
if (readSession() && accountConfigured) void refreshCloudProgress();
