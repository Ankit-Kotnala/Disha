import { readSession } from "./auth-state";
import { readSyncStatus, resolveConflict, type SyncStatus } from "./cloud-sync";

const messages: Record<SyncStatus, string> = {
  "signed-out": "Progress is saved in this browser.",
  checking: "Checking your account…",
  synced: "Progress is synced to your account.",
  saving: "Saving your progress…",
  offline: "Couldn’t sync right now. Your changes remain on this device.",
  conflict: "Progress differs on another device. Choose a version to continue syncing.",
  expired: "Your sign-in has expired. Sign in again to sync your progress.",
};

export function syncMessage(): string {
  return messages[readSyncStatus()];
}

export function bindSyncControls(root: HTMLElement, signal: AbortSignal): void {
  const render = () => {
    const text = root.querySelector<HTMLElement>("[data-account-sync]");
    const conflict = root.querySelector<HTMLElement>("[data-sync-conflict]");
    if (text) text.textContent = syncMessage();
    if (conflict) conflict.hidden = !readSession() || readSyncStatus() !== "conflict";
  };
  root.querySelector<HTMLButtonElement>("[data-sync-cloud]")?.addEventListener("click", () => {
    if (window.confirm("Replace this device’s account progress with the cloud version?")) void resolveConflict("cloud");
  });
  root.querySelector<HTMLButtonElement>("[data-sync-device]")?.addEventListener("click", () => {
    if (window.confirm("Replace the cloud progress with the version on this device?")) void resolveConflict("device");
  });
  window.addEventListener("openlearning:sync-change", render, { signal });
  window.addEventListener("openlearning:session-change", render, { signal });
  render();
}
