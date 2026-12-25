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

export function formatRoundWhen(ts) {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const hour = String(d.getHours()).padStart(2, "0");
  const minute = String(d.getMinutes()).padStart(2, "0");
  return `${day}.${month}., ${hour}:${minute}`;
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
  if (id === "yellow") return "Gelbes Trikot";
  if (id === "dots") return "Gepunktetes Bergtrikot";
  return id;
}

export function bergLabel(count) {
  const n = Number(count) || 0;
  if (n <= 0) return "";
  if (n === 1) return "Gepunktetes Bergtrikot";
  return `Gepunktete Bergtrikots · ${n}`;
}

export function tourPlaceLabel(place) {
  if (place === 1) return "1. Platz";
  if (place === 2) return "2. Platz";
  if (place === 3) return "3. Platz";
  return "";
}

export function rainbowLabel(count) {
  const n = Number(count) || 0;
  if (n <= 0) return "";
  if (n === 1) return "Regenbogentrikot";
  return `Regenbogentrikot · ${n}`;
}

export function helmetLabel(id) {
  if (id === "yellow") return "Gelber Helm";
  if (id === "gold") return "Goldhelm";
  if (id === "orange") return "Oranger Helm";
  if (id === "blue") return "Blauer Helm";
  return "Grüner Helm";
}
