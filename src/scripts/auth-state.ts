export type AccountSession = {
  token: string;
  user: { id: string; name: string; email: string; picture: string };
};

const sessionKey = "openlearning:session:v1";

export function readSession(): AccountSession | null {
  try {
    const raw = sessionStorage.getItem(sessionKey);
    if (!raw) return null;
    const value = JSON.parse(raw) as AccountSession;
    if (typeof value?.token !== "string" || typeof value?.user?.id !== "string") return null;
    return value;
  } catch {
    return null;
  }
}

export function saveSession(session: AccountSession): boolean {
  try {
    sessionStorage.setItem(sessionKey, JSON.stringify(session));
    window.dispatchEvent(new Event("openlearning:session-change"));
    return true;
  } catch {
    return false;
  }
}

export function clearSession(): void {
  try { sessionStorage.removeItem(sessionKey); } catch { /* Storage may be blocked. */ }
  window.dispatchEvent(new Event("openlearning:session-change"));
}
