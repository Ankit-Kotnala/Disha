import { contentUpdates } from "../data/content-updates";
import { siteUrl } from "../utils/paths";
import { readSession } from "./auth-state";

type NotificationSettings = { followedCourses: string[]; readUpdateIds: string[] };
type RemoteSettings = NotificationSettings & { initialized: boolean };
const emptySettings = (): NotificationSettings => ({ followedCourses: [], readUpdateIds: [] });
const guestKey = "openlearning:notifications:guest:v1";
const contentId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function configuredApiOrigin(): string {
  try {
    const url = new URL((import.meta.env.PUBLIC_API_URL ?? "").trim());
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    return (url.protocol === "https:" || (local && url.protocol === "http:")) && !url.username && !url.password ? url.origin : "";
  } catch { return ""; }
}

const apiOrigin = configuredApiOrigin();
const updates = [...contentUpdates].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
let settings = emptySettings();
let activeStorageKey = guestKey;
let saveTimer: number | undefined;
let saveQueue: Promise<unknown> = Promise.resolve();
let stateRevision = 0;

function accountKey(): string | null {
  const session = readSession();
  return session ? `openlearning:notifications:${encodeURIComponent(session.user.id)}` : null;
}

function pendingKey(key: string): string { return `${key}:pending`; }
function hasPending(key: string): boolean {
  try { return localStorage.getItem(pendingKey(key)) === "1"; }
  catch { return false; }
}
function markPending(key: string): void {
  try { localStorage.setItem(pendingKey(key), "1"); } catch { /* Local persistence is optional. */ }
}
function clearPending(key: string): void {
  try { localStorage.removeItem(pendingKey(key)); } catch { /* Best effort. */ }
}

function cleanSettings(value: unknown): NotificationSettings {
  if (!value || typeof value !== "object" || Array.isArray(value)) return emptySettings();
  const source = value as Partial<NotificationSettings>;
  const clean = (items: unknown, limit: number) => Array.isArray(items)
    ? [...new Set(items.filter((item): item is string => typeof item === "string" && item.length <= 120 && contentId.test(item)))].slice(-limit)
    : [];
  return { followedCourses: clean(source.followedCourses, 1000), readUpdateIds: clean(source.readUpdateIds, 1000) };
}

function stored(key: string): NotificationSettings {
  try { return cleanSettings(JSON.parse(localStorage.getItem(key) ?? "null")); }
  catch { return emptySettings(); }
}

function mergeSettings(...values: NotificationSettings[]): NotificationSettings {
  return {
    followedCourses: [...new Set(values.flatMap((value) => value.followedCourses))].slice(0, 1000),
    readUpdateIds: [...new Set(values.flatMap((value) => value.readUpdateIds))].slice(-1000),
  };
}

function sameSettings(a: NotificationSettings, b: NotificationSettings): boolean {
  return a.followedCourses.join("\n") === b.followedCourses.join("\n") && a.readUpdateIds.join("\n") === b.readUpdateIds.join("\n");
}

function hasSettings(value: NotificationSettings): boolean {
  return value.followedCourses.length > 0 || value.readUpdateIds.length > 0;
}

function visibleUpdates(): typeof updates {
  const followed = new Set(settings.followedCourses);
  return updates.filter((update) => followed.has(update.courseId));
}

function unreadUpdates(): typeof updates {
  const read = new Set(settings.readUpdateIds);
  return visibleUpdates().filter((update) => !read.has(update.id));
}

function setFollowButton(button: HTMLButtonElement): void {
  const courseId = button.dataset.followCourse ?? "";
  if (!contentId.test(courseId)) return;
  const following = settings.followedCourses.includes(courseId);
  button.textContent = following ? "Following updates" : "Notify me about updates";
  button.setAttribute("aria-pressed", String(following));
  const note = document.querySelector<HTMLElement>(`[data-follow-note="${courseId}"]`);
  if (note) note.textContent = following
    ? "You’ll see new lessons and practice for this course in Course updates."
    : "Get an in-app notice when new lessons or practice are added.";
}

function render(): void {
  const unread = unreadUpdates();
  const trigger = document.querySelector<HTMLButtonElement>("[data-notification-trigger]");
  const countBadge = document.querySelector<HTMLElement>("[data-notification-count]");
  if (countBadge) {
    countBadge.textContent = unread.length > 9 ? "9+" : String(unread.length);
    countBadge.hidden = unread.length === 0;
  }
  if (trigger) trigger.setAttribute("aria-label", unread.length ? `Course updates, ${unread.length} unread` : "Course updates");

  const mobileCount = document.querySelector<HTMLElement>("[data-mobile-notification-count]");
  if (mobileCount) {
    mobileCount.textContent = unread.length > 9 ? "9+" : String(unread.length);
    mobileCount.hidden = unread.length === 0;
  }

  const list = document.querySelector<HTMLElement>("[data-notification-list]");
  const markRead = document.querySelector<HTMLButtonElement>("[data-notification-mark-read]");
  if (markRead) markRead.hidden = unread.length === 0;
  if (list) {
    list.replaceChildren();
    const items = visibleUpdates();
    if (items.length === 0) {
      const empty = document.createElement("div");
      empty.className = "notification-empty";
      const heading = document.createElement("strong");
      heading.textContent = settings.followedCourses.length ? "No updates yet." : "Follow a course to stay in the loop.";
      const copy = document.createElement("p");
      copy.textContent = settings.followedCourses.length
        ? "New lessons and practice will show up here when they’re published."
        : "Choose a course and follow its updates. New learning will be easy to find here.";
      empty.append(heading, copy);
      if (!settings.followedCourses.length) {
        const browse = document.createElement("a");
        browse.href = siteUrl("/paths/");
        browse.className = "notification-browse";
        browse.textContent = "Browse courses →";
        empty.append(browse);
      }
      list.append(empty);
    } else {
      const read = new Set(settings.readUpdateIds);
      for (const update of items.slice(0, 30)) {
        const link = document.createElement("a");
        link.className = `notification-item${read.has(update.id) ? " is-read" : " is-unread"}`;
        link.href = siteUrl(update.href);
        link.dataset.notificationId = update.id;
        const meta = document.createElement("span");
        meta.className = "notification-item-meta";
        const course = document.createElement("span");
        course.textContent = update.courseId.replaceAll("-", " ");
        const date = document.createElement("time");
        date.dateTime = update.publishedAt;
        date.textContent = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(`${update.publishedAt}T12:00:00`));
        meta.append(course, date);
        const title = document.createElement("strong");
        title.textContent = update.title;
        const summary = document.createElement("span");
        summary.className = "notification-item-summary";
        summary.textContent = update.summary;
        link.append(meta, title, summary);
        list.append(link);
      }
    }
  }

  document.querySelectorAll<HTMLButtonElement>("[data-follow-course]").forEach(setFollowButton);
}

function saveLocal(): void {
  try { localStorage.setItem(activeStorageKey, JSON.stringify(settings)); }
  catch { /* Browser storage can be unavailable. */ }
}

function changed(): void {
  stateRevision += 1;
  saveLocal();
  render();
  if (activeStorageKey !== guestKey) markPending(activeStorageKey);
  scheduleRemoteSave();
}

async function remoteRequest(method: "GET" | "PUT", token: string, body?: NotificationSettings): Promise<RemoteSettings> {
  if (!apiOrigin) throw new Error("Account service is not configured.");
  const response = await fetch(`${apiOrigin}/api/notifications`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Notification settings could not be synced.");
  const data = await response.json() as Partial<RemoteSettings>;
  return { ...cleanSettings(data), initialized: data.initialized === true };
}

function scheduleRemoteSave(): void {
  const key = accountKey();
  if (!key || !apiOrigin) return;
  markPending(key);
  if (saveTimer) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    const session = readSession();
    if (!session || accountKey() !== key || activeStorageKey !== key) return;
    const snapshot = cleanSettings(settings);
    saveQueue = saveQueue.then(() => remoteRequest("PUT", session.token, snapshot)).then(() => {
      if (activeStorageKey === key && sameSettings(settings, snapshot)) {
        clearPending(key);
        try { localStorage.removeItem(guestKey); } catch { /* Best effort. */ }
      }
      const note = document.querySelector<HTMLElement>("[data-notification-sync-note]");
      if (note && activeStorageKey === key && !hasPending(key)) note.textContent = "Updates are synced to your account.";
    }).catch(() => {
      const note = document.querySelector<HTMLElement>("[data-notification-sync-note]");
      if (note && activeStorageKey === key) note.textContent = "Saved on this device. Account sync will retry when available.";
    });
  }, 350);
}

async function loadAccountSettings(): Promise<void> {
  const session = readSession();
  const key = accountKey();
  if (!session || !key || !apiOrigin) return;
  const guest = stored(guestKey);
  let local = stored(key);
  let localHasPendingChanges = hasPending(key);
  const revisionAtRequest = stateRevision;
  if (hasSettings(guest)) markPending(key);
  settings = local;
  activeStorageKey = key;
  saveLocal();
  render();
  try {
    const remote = await remoteRequest("GET", session.token);
    if (readSession()?.user.id !== session.user.id || activeStorageKey !== key) return;
    if (stateRevision !== revisionAtRequest) {
      local = stored(key);
      localHasPendingChanges = hasPending(key);
    }
    const merged = !remote.initialized
      ? mergeSettings(local, guest, remote)
      : localHasPendingChanges
        ? {
            followedCourses: [...new Set([...local.followedCourses, ...guest.followedCourses])].slice(0, 1000),
            readUpdateIds: [...new Set([...local.readUpdateIds, ...guest.readUpdateIds, ...remote.readUpdateIds])].slice(-1000),
          }
        : mergeSettings(remote, guest);
    settings = merged;
    saveLocal();
    render();
    const revisionAtMerge = stateRevision;
    if (!sameSettings(merged, remote)) {
      markPending(key);
      await remoteRequest("PUT", session.token, merged);
    }
    if (readSession()?.user.id !== session.user.id || activeStorageKey !== key) return;
    if (stateRevision !== revisionAtMerge || !sameSettings(settings, merged)) {
      scheduleRemoteSave();
      return;
    }
    clearPending(key);
    try { localStorage.removeItem(guestKey); } catch { /* Best effort. */ }
    const note = document.querySelector<HTMLElement>("[data-notification-sync-note]");
    if (note) note.textContent = "Updates are synced to your account.";
  } catch {
    const note = document.querySelector<HTMLElement>("[data-notification-sync-note]");
    if (note) note.textContent = "Saved on this device. Account sync will retry when available.";
  }
}

function loadActiveSettings(): void {
  const key = accountKey();
  activeStorageKey = key ?? guestKey;
  settings = stored(activeStorageKey);
  render();
  if (key && apiOrigin) void loadAccountSettings();
  else if (key) {
    const note = document.querySelector<HTMLElement>("[data-notification-sync-note]");
    if (note) note.textContent = "Account sync is unavailable. Your settings are saved on this device.";
  }
  else {
    const note = document.querySelector<HTMLElement>("[data-notification-sync-note]");
    if (note) note.textContent = "Sign in to sync followed courses across devices.";
  }
}

function setPanelOpen(open: boolean): void {
  const trigger = document.querySelector<HTMLButtonElement>("[data-notification-trigger]");
  const panel = document.querySelector<HTMLElement>("[data-notification-panel]");
  if (!trigger || !panel) return;
  panel.hidden = !open;
  trigger.setAttribute("aria-expanded", String(open));
}

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const trigger = event.target.closest<HTMLButtonElement>("[data-notification-trigger]");
  if (trigger) {
    setPanelOpen(document.querySelector<HTMLElement>("[data-notification-panel]")?.hidden ?? true);
    return;
  }
  if (event.target.closest("[data-notification-mark-read]")) {
    settings.readUpdateIds = [...new Set([...settings.readUpdateIds, ...visibleUpdates().map((update) => update.id)])].slice(-1000);
    changed();
    return;
  }
  if (event.target.closest("[data-mobile-notifications]")) {
    document.querySelector(".mobile-menu")?.removeAttribute("open");
    setPanelOpen(true);
    document.querySelector<HTMLButtonElement>("[data-notification-trigger]")?.focus();
    return;
  }
  const follow = event.target.closest<HTMLButtonElement>("[data-follow-course]");
  if (follow) {
    const courseId = follow.dataset.followCourse ?? "";
    if (!contentId.test(courseId)) return;
    if (settings.followedCourses.includes(courseId)) {
      settings.followedCourses = settings.followedCourses.filter((id) => id !== courseId);
    } else {
      settings.followedCourses = [...settings.followedCourses, courseId].slice(0, 1000);
      // Following starts with future updates; don’t surface old release notes as new.
      const currentIds = updates.filter((update) => update.courseId === courseId).map((update) => update.id);
      settings.readUpdateIds = [...new Set([...settings.readUpdateIds, ...currentIds])].slice(-1000);
    }
    changed();
    return;
  }
  const item = event.target.closest<HTMLAnchorElement>("[data-notification-id]");
  if (item?.dataset.notificationId && contentId.test(item.dataset.notificationId) && !settings.readUpdateIds.includes(item.dataset.notificationId)) {
    settings.readUpdateIds = [...settings.readUpdateIds, item.dataset.notificationId].slice(-1000);
    changed();
  }
});

document.addEventListener("pointerdown", (event) => {
  const root = document.querySelector<HTMLElement>("[data-notification-center]");
  if (root && !root.contains(event.target as Node)) setPanelOpen(false);
});
document.addEventListener("keydown", (event) => { if (event.key === "Escape") setPanelOpen(false); });
document.addEventListener("astro:page-load", render);
window.addEventListener("openlearning:session-change", loadActiveSettings);
window.addEventListener("online", () => { if (accountKey() && hasPending(activeStorageKey)) scheduleRemoteSave(); });
loadActiveSettings();
