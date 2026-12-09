/** Progress model. Everything stays on the device; this module is pure. */

import { SKILLS, skillsForModule } from "./skills.js";

export const WEAK_LINE = 0.75;
export const PARENT_ANSWER = 19;

const MEDAL_RANK = { finisher: 1, bronze: 2, silver: 3, gold: 4 };

export function freshProgress(now = Date.now()) {
  return {
    v: 1,
    nickname: "",
    sound: true,
    points: 0,
    streak: 0,
    bestStreak: 0,
    jerseys: [],
    medals: {},
    bestCorrect: {},
    tests: [],
    skills: {},
    sessions: [],
    totalMs: 0,
    lastBackupAt: null,
    rappenOn: false,
    rappenHide: false,
    createdAt: now,
  };
}

export function cleanName(value) {
  const text = String(value ?? "")
    .replace(/[^\p{L}\p{N} \-]/gu, "")
    .trim()
    .slice(0, 12);
  return text;
}

export function displayName(progress) {
  const name = cleanName(progress?.nickname);
  return name || "Fahrer";
}

function clampInt(n, lo, hi, fallback = lo) {
  const x = Number(n);
  if (!Number.isInteger(x)) return fallback;
  return Math.min(hi, Math.max(lo, x));
}

function sanitizeSkill(raw) {
  const recent = Array.isArray(raw?.recent) ? raw.recent.filter((x) => typeof x === "boolean").slice(-10) : [];
  const hitWindow = Array.isArray(raw?.hitWindow) ? raw.hitWindow.filter((x) => typeof x === "boolean").slice(-5) : [];
  return {
    level: clampInt(raw?.level, 1, 3, 1),
    recent,
    hitWindow,
    missStreak: clampInt(raw?.missStreak, 0, 20, 0),
    seen: clampInt(raw?.seen, 0, 100000, 0),
    correct: clampInt(raw?.correct, 0, 100000, 0),
    pinned: Boolean(raw?.pinned),
    timeMs: clampInt(raw?.timeMs, 0, 1e12, 0),
  };
}

export function sanitizeProgress(raw) {
  const base = freshProgress(Number(raw?.createdAt) || Date.now());
  if (!raw || typeof raw !== "object") return base;
  base.nickname = cleanName(raw.nickname);
  base.sound = raw.sound !== false;
  base.points = clampInt(raw.points, 0, 1_000_000, 0);
  base.streak = clampInt(raw.streak, 0, 10000, 0);
  base.bestStreak = clampInt(raw.bestStreak, 0, 10000, 0);
  base.jerseys = Array.isArray(raw.jerseys) ? raw.jerseys.filter((j) => j === "leader" || j === "climber") : [];
  base.totalMs = clampInt(raw.totalMs, 0, 1e12, 0);
  base.lastBackupAt = Number.isFinite(raw.lastBackupAt) ? raw.lastBackupAt : null;
  base.rappenOn = Boolean(raw.rappenOn);
  base.rappenHide = Boolean(raw.rappenHide);
  base.createdAt = Number.isFinite(raw.createdAt) ? raw.createdAt : base.createdAt;
  for (const id of Object.keys(SKILLS)) {
    if (raw.skills && raw.skills[id]) base.skills[id] = sanitizeSkill(raw.skills[id]);
  }
  if (raw.medals && typeof raw.medals === "object") {
    for (const key of ["rechnen", "mauern", "stellenwert", "geld"]) {
      const medal = raw.medals[key];
      if (MEDAL_RANK[medal]) base.medals[key] = medal;
    }
  }
  if (raw.bestCorrect && typeof raw.bestCorrect === "object") {
    for (const key of ["rechnen", "mauern", "stellenwert", "geld"]) {
      base.bestCorrect[key] = clampInt(raw.bestCorrect[key], 0, 10, 0);
    }
  }
  if (Array.isArray(raw.tests)) {
    base.tests = raw.tests.slice(-40).map((t) => ({
      at: Number(t.at) || Date.now(),
      module: ["rechnen", "mauern", "stellenwert", "geld"].includes(t.module) ? t.module : "rechnen",
      correct: clampInt(t.correct, 0, 10, 0),
      total: 10,
      place: clampInt(t.place, 0, 3, 0),
      medal: MEDAL_RANK[t.medal] ? t.medal : "finisher",
    }));
  }
  if (Array.isArray(raw.sessions)) {
    base.sessions = raw.sessions.slice(-80).map((s) => ({
      at: Number(s.at) || Date.now(),
      ms: clampInt(s.ms, 0, 3600000, 0),
      module: typeof s.module === "string" ? s.module.slice(0, 20) : "mix",
      mode: s.mode === "race" ? "race" : "train",
      correct: clampInt(s.correct, 0, 30, 0),
      total: clampInt(s.total, 0, 30, 0),
    }));
  }
  return base;
}

export function ensureSkill(progress, skillId) {
  if (!progress.skills[skillId]) {
    progress.skills[skillId] = {
      level: 1,
      recent: [],
      hitWindow: [],
      missStreak: 0,
      seen: 0,
      correct: 0,
      pinned: false,
      timeMs: 0,
    };
  }
  return progress.skills[skillId];
}

export function accuracyOf(skillState) {
  if (!skillState || !skillState.recent.length) return null;
  const ok = skillState.recent.filter(Boolean).length;
  return ok / skillState.recent.length;
}

export function isWeak(progress, skillId) {
  const meta = SKILLS[skillId];
  if (!meta) return false;
  const state = progress.skills[skillId];
  if (state?.pinned) return true;
  const acc = accuracyOf(state);
  if (state && state.seen >= 4) return acc != null && acc < WEAK_LINE;
  if (meta.weakSeed) return acc == null || acc < 0.85;
  return false;
}

export function levelOf(progress, skillId) {
  return progress.skills[skillId]?.level || 1;
}

export function francCorrect(progress) {
  const ids = ["recognize-fr", "count-fr", "pay-fr", "change-fr", "shop-fr", "compare-fr"];
  return ids.reduce((sum, id) => sum + (progress.skills[id]?.correct || 0), 0);
}

export function rappenUnlocked(progress) {
  if (!progress) return false;
  if (progress.rappenHide) return false;
  if (progress.rappenOn) return true;
  if (progress.medals?.geld) return true;
  return francCorrect(progress) >= 12;
}

export function helmetFor(points) {
  if (points >= 400) return "gold";
  if (points >= 200) return "orange";
  if (points >= 80) return "blue";
  return "green";
}

export function placeFor(correct, total = 10) {
  const n = total === 10 ? correct : Math.round((correct / total) * 10);
  if (n >= 9) return { place: 1, medal: "gold", label: "Platz 1" };
  if (n >= 7) return { place: 2, medal: "silver", label: "Platz 2" };
  if (n >= 5) return { place: 3, medal: "bronze", label: "Platz 3" };
  return { place: 0, medal: "finisher", label: "Ziel erreicht, weiter trainieren" };
}

export function mixCounts(count) {
  const weak = Math.round(count * 0.5);
  const current = Math.round(count * 0.3);
  let review = count - weak - current;
  if (review < 0) review = 0;
  return { weak, current, review };
}

/**
 * About half the tasks come from weak skills.
 * Daily mix always includes subtraction. Rechnen sessions include several.
 * skill ids are ordered weak-first so later swaps keep that half intact.
 */
export function planSkills(progress, rng, opts = {}) {
  const count = opts.count || (opts.race ? 10 : 8);
  const moduleId = opts.module || null;
  const rappen = rappenUnlocked(progress);
  let pool = Object.keys(SKILLS).filter((id) => {
    const meta = SKILLS[id];
    if (moduleId && meta.module !== moduleId) return false;
    if (meta.rappen && !rappen) return false;
    return true;
  });
  if (!pool.length) pool = skillsForModule(moduleId || "rechnen", { rappen });

  const weak = pool.filter((id) => isWeak(progress, id));
  const strong = pool.filter((id) => {
    const state = progress.skills[id];
    const acc = accuracyOf(state);
    return state && state.seen >= 5 && acc != null && acc >= 0.85 && !isWeak(progress, id);
  });
  const current = pool.filter((id) => !weak.includes(id));
  const { weak: nWeak, current: nCurrent, review: nReview } = mixCounts(count);

  const picked = [
    ...fill(rng, weak.length ? weak : current.length ? current : pool, nWeak),
    ...fill(rng, current.length ? current : pool, nCurrent),
    ...fill(rng, strong.length ? strong : current.length ? current : pool, nReview),
  ];
  while (picked.length < count) picked.push(rng.pick(pool));
  picked.length = count;

  const weakZone = nWeak;
  if (!moduleId || moduleId === "rechnen") {
    const minSub = opts.race && moduleId === "rechnen" ? 4 : moduleId === "rechnen" ? 3 : 2;
    ensureFromTail(picked, rng, weakZone, (id) => SKILLS[id].op === "sub", pool.filter((id) => SKILLS[id].op === "sub"), minSub);
  }
  if (!moduleId) {
    const walls = pool.filter((id) => SKILLS[id].module === "mauern");
    if (walls.length && !picked.some((id) => SKILLS[id].module === "mauern")) {
      let idx = -1;
      for (let i = picked.length - 1; i >= weakZone; i--) {
        if (SKILLS[picked[i]]?.op !== "sub") {
          idx = i;
          break;
        }
      }
      if (idx >= 0) picked[idx] = rng.pick(walls);
    }
  }
  if (moduleId === "geld" && opts.race && rappen) {
    ensureFromTail(picked, rng, weakZone, (id) => SKILLS[id].rappen, pool.filter((id) => SKILLS[id].rappen), 3);
  }
  return picked;
}

function fill(rng, list, n) {
  const out = [];
  if (!list.length || n <= 0) return out;
  for (let i = 0; i < n; i++) out.push(rng.pick(list));
  return out;
}

function ensureFromTail(list, rng, weakZone, pred, replacements, min) {
  if (!replacements.length) return;
  let have = list.filter(pred).length;
  for (let i = list.length - 1; i >= weakZone && have < min; i--) {
    if (pred(list[i])) continue;
    list[i] = rng.pick(replacements);
    have++;
  }
}

export function noteAnswer(progress, skillId, correct, ms) {
  const state = ensureSkill(progress, skillId);
  const gained = [];
  state.seen += 1;
  if (correct) state.correct += 1;
  state.recent.push(Boolean(correct));
  if (state.recent.length > 10) state.recent.shift();
  state.timeMs += Math.max(0, Math.min(ms || 0, 180000));
  progress.totalMs += Math.max(0, Math.min(ms || 0, 180000));

  let levelChange = 0;
  if (correct) {
    state.missStreak = 0;
    state.hitWindow.push(true);
  } else {
    state.missStreak += 1;
    state.hitWindow.push(false);
  }
  if (state.hitWindow.length > 5) state.hitWindow.shift();

  if (state.hitWindow.length === 5 && state.hitWindow.filter(Boolean).length >= 4 && state.level < 3) {
    state.level += 1;
    state.hitWindow = [];
    state.missStreak = 0;
    levelChange = 1;
  } else if (state.missStreak >= 2 && state.level > 1) {
    state.level -= 1;
    state.missStreak = 0;
    state.hitWindow = [];
    levelChange = -1;
  }

  let points = 0;
  if (correct) {
    progress.streak += 1;
    points = 10;
    if (progress.streak % 3 === 0) points += 5;
  } else {
    progress.streak = 0;
    points = 2;
  }
  progress.points += points;
  if (progress.streak > progress.bestStreak) progress.bestStreak = progress.streak;

  if (levelChange > 0 && SKILLS[skillId]?.weakSeed && !progress.jerseys.includes("climber")) {
    progress.jerseys.push("climber");
    gained.push("climber");
  }
  if (state.level === 3 && !progress.jerseys.includes("leader")) {
    progress.jerseys.push("leader");
    gained.push("leader");
  }

  return { levelChange, points, jerseys: gained, streak: progress.streak };
}

export function noteTest(progress, result) {
  const placed = placeFor(result.correct, result.total || 10);
  const row = {
    at: result.at || Date.now(),
    module: result.module,
    correct: result.correct,
    total: result.total || 10,
    place: placed.place,
    medal: placed.medal,
  };
  progress.tests.push(row);
  if (progress.tests.length > 40) progress.tests.shift();
  const prev = progress.medals[result.module];
  if (!prev || MEDAL_RANK[placed.medal] >= MEDAL_RANK[prev]) {
    progress.medals[result.module] = placed.medal;
  }
  const best = progress.bestCorrect[result.module] || 0;
  if (result.correct > best) progress.bestCorrect[result.module] = result.correct;
  const bonus = { gold: 50, silver: 30, bronze: 20, finisher: 10 }[placed.medal] || 0;
  progress.points += bonus;
  return { ...placed, bonus };
}

export function noteSession(progress, session) {
  progress.sessions.push({
    at: session.at || Date.now(),
    ms: Math.max(0, Math.min(session.ms || 0, 3600000)),
    module: session.module || "mix",
    mode: session.mode === "race" ? "race" : "train",
    correct: session.correct || 0,
    total: session.total || 0,
  });
  if (progress.sessions.length > 80) progress.sessions.shift();
  if (session.mode !== "race") progress.points += 15;
}

export function todayMs(progress, now = Date.now()) {
  const day = new Date(now).toDateString();
  return (progress.sessions || [])
    .filter((s) => new Date(s.at).toDateString() === day)
    .reduce((sum, s) => sum + s.ms, 0);
}

export function recommendModule(progress) {
  let best = "rechnen";
  let bestN = -1;
  for (const id of Object.keys(SKILLS)) {
    const meta = SKILLS[id];
    if (meta.rappen) continue;
    if (!isWeak(progress, id)) continue;
    const n = Object.keys(SKILLS).filter((other) => SKILLS[other].module === meta.module && !SKILLS[other].rappen && isWeak(progress, other)).length;
    if (n > bestN) {
      bestN = n;
      best = meta.module;
    }
  }
  return best;
}

export function backupDue(progress, now = Date.now()) {
  const fortnight = 14 * 24 * 60 * 60 * 1000;
  if (!progress.lastBackupAt) return (progress.totalMs || 0) > 5 * 60 * 1000;
  return now - progress.lastBackupAt > fortnight;
}
