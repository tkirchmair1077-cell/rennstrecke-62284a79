/** Shared formatting helpers (no DOM). */

export function formatMinutes(ms) {
  const n = Number(ms) || 0;
  if (n <= 0) return "0 Min.";
  const m = Math.round(n / 60000);
  if (m < 1) return "unter 1 Min.";
  return `${m} Min.`;
}

export function formatAccuracy(ratio) {
  if (ratio == null) return "neu";
  return `${Math.round(ratio * 100)} %`;
}

export function formatWhen(ts) {
  try {
    return new Intl.DateTimeFormat("de-CH", { dateStyle: "medium", timeStyle: "short" }).format(new Date(ts));
  } catch {
    return "";
  }
}

export function medalLabel(medal) {
  if (medal === "gold") return "Gold";
  if (medal === "silver") return "Silber";
  if (medal === "bronze") return "Bronze";
  if (medal === "finisher") return "Ziel";
  return "";
}

export function jerseyLabel(id) {
  if (id === "leader") return "Führungstrikot";
  if (id === "climber") return "Bergtrikot";
  if (id === "rainbow") return "Regenbogentrikot";
  return id;
}

export function rainbowLabel(count) {
  const n = Number(count) || 0;
  if (n <= 0) return "";
  if (n === 1) return "Regenbogentrikot";
  return `Regenbogentrikot · ${n}`;
}

export function helmetLabel(id) {
  if (id === "gold") return "Goldhelm";
  if (id === "orange") return "Oranger Helm";
  if (id === "blue") return "Blauer Helm";
  return "Grüner Helm";
}
