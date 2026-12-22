/** Stable fingerprints so rounds can skip recently seen exercises. */

const RECENT_KEY = "rennstrecke-recent-sigs-v1";
export const RECENT_WINDOW = 60;

function pileKey(side) {
  if (!side) return "";
  if (Array.isArray(side.pieces)) return side.pieces.slice().sort().join(",");
  if (side.tens != null) return `${side.tens}z${side.ones}`;
  if (side.number != null) return String(side.number);
  return "";
}

export function taskSignature(task) {
  if (!task) return "";
  const items = Array.isArray(task.items)
    ? task.items.map((item) => `${item.id}:${item.cents}`).sort().join(",")
    : "";
  const choices = Array.isArray(task.choices)
    ? task.choices.map((choice) => `${choice.id}:${choice.label}`).join(",")
    : "";
  return [
    task.module || "",
    task.skill || "",
    task.type || "",
    task.ladder || 1,
    task.prompt || "",
    task.text || "",
    task.passageId || "",
    task.pieceId || "",
    Array.isArray(task.pieces) ? task.pieces.slice().sort().join(",") : "",
    task.priceCents ?? "",
    task.paidCents ?? "",
    task.budgetCents ?? "",
    items,
    task.a ?? "",
    task.b ?? "",
    task.result ?? "",
    task.answer ?? "",
    task.answerA ?? "",
    task.answerB ?? "",
    task.shown ?? "",
    task.n ?? "",
    task.step ?? "",
    Array.isArray(task.sequence) ? task.sequence.join(",") : "",
    task.blankAt ?? "",
    task.showHour ?? "",
    task.showMinute ?? "",
    task.tens ?? "",
    task.ones ?? "",
    task.number ?? "",
    task.target ?? "",
    pileKey(task.left),
    pileKey(task.right),
    task.grid ? JSON.stringify(task.grid) : "",
    task.given ? JSON.stringify(task.given) : "",
    choices,
    task.metres ?? "",
    task.cm ?? "",
    task.unit || "",
    task.mode || "",
  ].join("|");
}

export function createSeen(recent) {
  const seen = new Set();
  if (recent instanceof Set) {
    for (const sig of recent) if (sig) seen.add(sig);
  } else if (Array.isArray(recent)) {
    for (const sig of recent) if (sig) seen.add(sig);
  }
  return seen;
}

export function rememberTask(seen, task) {
  if (!(seen instanceof Set) || !task) return "";
  const sig = taskSignature(task);
  if (sig) seen.add(sig);
  return sig;
}

export function loadRecentSignatures() {
  try {
    const raw = globalThis.localStorage?.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((sig) => typeof sig === "string" && sig).slice(-RECENT_WINDOW);
  } catch {
    return [];
  }
}

export function saveRecentSignatures(list) {
  try {
    const next = (Array.isArray(list) ? list : []).filter((sig) => typeof sig === "string" && sig).slice(-RECENT_WINDOW);
    globalThis.localStorage?.setItem(RECENT_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export function pushRecentSignatures(signatures) {
  const merged = [...loadRecentSignatures(), ...(signatures || [])];
  return saveRecentSignatures(merged);
}
