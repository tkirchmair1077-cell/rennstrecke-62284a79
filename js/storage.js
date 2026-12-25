import { freshProgress, sanitizeProgress } from "./engine/progress.js?v=15";

const KEY = "rennstrecke-progress-v1";

export function loadProgress() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshProgress();
    return sanitizeProgress(JSON.parse(raw));
  } catch {
    return freshProgress();
  }
}

export function saveProgress(progress) {
  localStorage.setItem(KEY, JSON.stringify(progress));
}

export function clearProgress() {
  localStorage.removeItem(KEY);
}

export function backupPayload(progress) {
  return {
    app: "rennstrecke",
    version: 1,
    exportedAt: new Date().toISOString(),
    progress,
  };
}

export function downloadBackup(progress) {
  const blob = new Blob([JSON.stringify(backupPayload(progress), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "rennstrecke-sicherung.json";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function readBackupText(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Diese Datei lässt sich nicht lesen.");
  }
  if (!data || data.app !== "rennstrecke" || data.version !== 1 || !data.progress) {
    throw new Error("Diese Datei passt nicht zu Rennstrecke.");
  }
  return sanitizeProgress(data.progress);
}
