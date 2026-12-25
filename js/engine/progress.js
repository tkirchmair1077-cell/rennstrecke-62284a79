/** Progress model. Everything stays on the device; this module is pure. */

import { SKILLS, skillsForModule, MODULES, MODULE_IDS, TRACK } from "./skills.js?v=15";
import { ladderMax } from "./ladder.js?v=15";
import { emptyStageAcc, mergeStageAcc, noteStageAcc, reconstructStageAcc, stageOfAnswer } from "./stats.js?v=15";
import { sanitizeRoundLog } from "./rounds.js?v=15";

const STAGE_IDS = TRACK.map((stop) => stop.id);
const SESSION_MODES = new Set(["race", "berg", "tour"]);

export const WEAK_LINE = 0.75;
export const PARENT_ANSWER = 19;

const MEDAL_RANK = { finisher: 1, bronze: 2, silver: 3, gold: 4 };

export function freshProgress(now = Date.now()) {
  return {
    v: 1,
    nickname: "",
    sound: false,
    points: 0,
    streak: 0,
    bestStreak: 0,
    jerseys: [],
    rainbows: 0,
    medals: {},
    bestCorrect: {},
    tests: [],
    skills: {},
    sessions: [],
    totalMs: 0,
    lastBackupAt: null,
    rappenOn: false,
    rappenHide: false,
    ladderReached: emptyLadders(),
    ladderPin: {},
    ladderLog: {},
    lanes: {},
    answerLog: [],
    bergJerseys: {},
    bergBest: {},
    bergRuns: [],
    leTourBestPlace: 0,
    leTourBestCorrect: 0,
    gelbesTrikot: false,
    gelberHelm: false,
    leTourRuns: [],
    stageAcc: emptyStageAcc(),
    stageAccRev: 2,
    roundLog: [],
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
  base.sound = raw.sound === true;
  base.points = clampInt(raw.points, 0, 1_000_000, 0);
  base.streak = clampInt(raw.streak, 0, 10000, 0);
  base.bestStreak = clampInt(raw.bestStreak, 0, 10000, 0);
  const rawJerseys = Array.isArray(raw.jerseys) ? raw.jerseys : [];
  base.jerseys = rawJerseys.filter((j) => j === "leader" || j === "climber");
  const legacyRainbows = rawJerseys.filter((j) => j === "rainbow").length;
  base.rainbows = Math.max(clampInt(raw.rainbows, 0, 10000, 0), legacyRainbows);
  base.totalMs = clampInt(raw.totalMs, 0, 1e12, 0);
  base.lastBackupAt = Number.isFinite(raw.lastBackupAt) ? raw.lastBackupAt : null;
  base.rappenOn = Boolean(raw.rappenOn);
  base.rappenHide = Boolean(raw.rappenHide);
  base.ladderReached = sanitizeLadders(raw.ladderReached);
  base.ladderPin = sanitizePins(raw.ladderPin);
  base.ladderLog = sanitizeLog(raw.ladderLog);
  base.lanes = sanitizeLanes(raw.lanes);
  base.answerLog = sanitizeAnswers(raw.answerLog);
  base.createdAt = Number.isFinite(raw.createdAt) ? raw.createdAt : base.createdAt;
  for (const id of Object.keys(SKILLS)) {
    if (raw.skills && raw.skills[id]) base.skills[id] = sanitizeSkill(raw.skills[id]);
  }
  if (raw.medals && typeof raw.medals === "object") {
    for (const key of MODULE_IDS) {
      const medal = raw.medals[key];
      if (MEDAL_RANK[medal]) base.medals[key] = medal;
    }
  }
  if (raw.bestCorrect && typeof raw.bestCorrect === "object") {
    for (const key of MODULE_IDS) {
      base.bestCorrect[key] = clampInt(raw.bestCorrect[key], 0, 10, 0);
    }
  }
  if (Array.isArray(raw.tests)) {
    base.tests = raw.tests.slice(-40).map((t) => ({
      at: Number(t.at) || Date.now(),
      module: MODULE_IDS.includes(t.module) ? t.module : "rechnen",
      correct: clampInt(t.correct, 0, 10, 0),
      total: 10,
      place: clampInt(t.place, 0, 3, 0),
      medal: MEDAL_RANK[t.medal] ? t.medal : "finisher",
      rainbow: Boolean(t.rainbow),
    }));
  }
  if (Array.isArray(raw.sessions)) {
    base.sessions = raw.sessions.slice(-80).map((s) => ({
      at: Number(s.at) || Date.now(),
      ms: clampInt(s.ms, 0, 3600000, 0),
      module: typeof s.module === "string" ? s.module.slice(0, 20) : "mix",
      mode: SESSION_MODES.has(s.mode) ? s.mode : "train",
      correct: clampInt(s.correct, 0, 30, 0),
      total: clampInt(s.total, 0, 30, 0),
    }));
  }
  base.bergJerseys = sanitizeBergMap(raw.bergJerseys, true);
  base.bergBest = sanitizeBergMap(raw.bergBest, false);
  base.bergRuns = sanitizeBergRuns(raw.bergRuns);
  base.leTourBestPlace = clampInt(raw.leTourBestPlace, 0, 3, 0);
  base.leTourBestCorrect = clampInt(raw.leTourBestCorrect, 0, 25, 0);
  base.gelbesTrikot = Boolean(raw.gelbesTrikot);
  base.gelberHelm = Boolean(raw.gelberHelm);
  base.leTourRuns = sanitizeTourRuns(raw.leTourRuns);
  if (base.gelbesTrikot || base.gelberHelm) {
    base.gelbesTrikot = true;
    base.gelberHelm = true;
    if (!base.leTourBestPlace) base.leTourBestPlace = 1;
  }
  base.stageAcc = mergeStageAcc(raw.stageAcc, reconstructStageAcc(base));
  base.stageAccRev = 2;
  base.roundLog = sanitizeRoundLog(raw.roundLog);
  return base;
}

function sanitizeBergMap(raw, asFlag) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const id of STAGE_IDS) {
    if (asFlag) {
      if (raw[id]) out[id] = true;
    } else if (raw[id] != null) {
      out[id] = clampInt(raw[id], 0, 15, 0);
    }
  }
  return out;
}

function sanitizeBergRuns(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-40).map((row) => ({
    at: Number(row?.at) || Date.now(),
    stage: STAGE_IDS.includes(row?.stage) ? row.stage : "rechnen",
    module: MODULE_IDS.includes(row?.module) ? row.module : "rechnen",
    correct: clampInt(row?.correct, 0, 15, 0),
    total: 15,
    won: Boolean(row?.won),
  }));
}

function sanitizeTourRuns(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-40).map((row) => ({
    at: Number(row?.at) || Date.now(),
    correct: clampInt(row?.correct, 0, 25, 0),
    total: 25,
    place: clampInt(row?.place, 0, 3, 0),
    gelbesTrikot: Boolean(row?.gelbesTrikot),
    gelberHelm: Boolean(row?.gelberHelm),
  }));
}

function emptyLadders() {
  return Object.fromEntries(MODULE_IDS.map((id) => [id, 1]));
}

function sanitizeLadders(raw) {
  const out = emptyLadders();
  if (!raw || typeof raw !== "object") return out;
  for (const id of MODULE_IDS) out[id] = clampInt(raw[id], 1, ladderMax(id), 1);
  return out;
}

function sanitizePins(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const id of MODULE_IDS) {
    if (raw[id] == null || raw[id] === "") continue;
    out[id] = clampInt(raw[id], 1, ladderMax(id), 1);
  }
  return out;
}

function sanitizeLog(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const id of MODULE_IDS) {
    const bucket = raw[id];
    if (!bucket || typeof bucket !== "object") continue;
    out[id] = {};
    for (const key of Object.keys(bucket)) {
      const level = clampInt(Number(key), 1, ladderMax(id), 0);
      if (!level) continue;
      const cell = bucket[key];
      const recent = Array.isArray(cell?.recent) ? cell.recent.filter((x) => typeof x === "boolean").slice(-8) : [];
      out[id][level] = {
        recent,
        seen: clampInt(cell?.seen, 0, 100000, recent.length),
        correct: clampInt(cell?.correct, 0, 100000, recent.filter(Boolean).length),
      };
    }
  }
  return out;
}

function sanitizeLanes(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const key of Object.keys(raw)) {
    const match = /^([a-z0-9-]+)@(\d+)$/.exec(key);
    if (!match || !SKILLS[match[1]]) continue;
    const cell = raw[key];
    const recent = Array.isArray(cell?.recent) ? cell.recent.filter((x) => typeof x === "boolean").slice(-10) : [];
    out[key] = {
      recent,
      seen: clampInt(cell?.seen, 0, 100000, recent.length),
      correct: clampInt(cell?.correct, 0, 100000, 0),
    };
  }
  return out;
}

const ANSWER_CAP = 2000;

function clipText(value, max) {
  return String(value ?? "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}

function sanitizeAnswers(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-ANSWER_CAP).map((row) => {
    const next = {
      at: Number.isFinite(Number(row?.at)) ? Number(row.at) : Date.now(),
      module: MODULE_IDS.includes(row?.module) ? row.module : "rechnen",
      ladder: clampInt(row?.ladder, 1, 8, 1),
      skill: clipText(row?.skill, 40),
      correct: Boolean(row?.correct),
      task: clipText(row?.task, 180),
      given: clipText(row?.given, 80),
      expected: clipText(row?.expected, 80),
    };
    if (row?.mode === "train" || row?.mode === "race" || row?.mode === "berg" || row?.mode === "tour") next.mode = row.mode;
    if (row?.stage === "tour" || STAGE_IDS.includes(row?.stage)) next.stage = row.stage;
    const roundId = String(row?.round ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 40);
    if (roundId) next.round = roundId;
    return next;
  });
}

function appendAnswer(progress, entry) {
  if (!Array.isArray(progress.answerLog)) progress.answerLog = [];
  progress.answerLog.push(entry);
  if (progress.answerLog.length > ANSWER_CAP) {
    progress.answerLog.splice(0, progress.answerLog.length - ANSWER_CAP);
  }
}

export function activeLadder(progress, moduleId) {
  const max = ladderMax(moduleId);
  const pin = progress?.ladderPin?.[moduleId];
  if (Number.isInteger(pin)) return Math.min(max, Math.max(1, pin));
  let reached = progress?.ladderReached?.[moduleId] || 1;
  if (moduleId === "geld" && rappenUnlocked(progress)) reached = Math.max(reached, 2);
  return Math.min(max, Math.max(1, reached));
}

export function setLadder(progress, moduleId, level) {
  const next = clampInt(level, 1, ladderMax(moduleId), 1);
  progress.ladderPin = progress.ladderPin || {};
  progress.ladderPin[moduleId] = next;
  return next;
}

export function clearLadderPin(progress, moduleId) {
  if (progress.ladderPin) delete progress.ladderPin[moduleId];
}

export function isWeakAt(progress, skillId, ladder) {
  if (!ladder || ladder <= 1) return isWeak(progress, skillId);
  const lane = progress.lanes?.[`${skillId}@${ladder}`];
  if (!lane || lane.seen < 4 || !lane.recent.length) return false;
  return lane.recent.filter(Boolean).length / lane.recent.length < WEAK_LINE;
}

export function levelStat(progress, moduleId, level) {
  return progress.ladderLog?.[moduleId]?.[level] || progress.ladderLog?.[moduleId]?.[String(level)] || null;
}

export function weakestLevel(progress, moduleId, active) {
  let best = active;
  let bestAcc = 1;
  for (let level = 1; level <= active; level++) {
    const stat = levelStat(progress, moduleId, level);
    if (!stat || stat.seen < 4 || !stat.recent.length) continue;
    const acc = stat.recent.filter(Boolean).length / stat.recent.length;
    if (acc < WEAK_LINE && acc < bestAcc) {
      best = level;
      bestAcc = acc;
    }
  }
  return best;
}

function logLadder(progress, moduleId, level, correct) {
  if (!MODULES.some((mod) => mod.id === moduleId)) return;
  progress.ladderLog = progress.ladderLog || {};
  progress.ladderLog[moduleId] = progress.ladderLog[moduleId] || {};
  const cell = progress.ladderLog[moduleId][level] || { recent: [], seen: 0, correct: 0 };
  cell.seen += 1;
  if (correct) cell.correct += 1;
  cell.recent.push(Boolean(correct));
  if (cell.recent.length > 8) cell.recent.shift();
  progress.ladderLog[moduleId][level] = cell;
  const pin = progress.ladderPin?.[moduleId];
  const reached = progress.ladderReached?.[moduleId] || 1;
  if (Number.isInteger(pin)) return;
  if (level === reached && cell.recent.length === 8 && cell.recent.filter(Boolean).length >= 7 && reached < ladderMax(moduleId)) {
    progress.ladderReached[moduleId] = reached + 1;
  }
}

function logLane(progress, skillId, level, correct) {
  progress.lanes = progress.lanes || {};
  const key = `${skillId}@${level}`;
  const lane = progress.lanes[key] || { recent: [], seen: 0, correct: 0 };
  lane.seen += 1;
  if (correct) lane.correct += 1;
  lane.recent.push(Boolean(correct));
  if (lane.recent.length > 10) lane.recent.shift();
  progress.lanes[key] = lane;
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

export function wornJersey(progress) {
  if ((progress?.rainbows || 0) > 0) return "rainbow";
  if (progress?.gelbesTrikot) return "yellow";
  if (progress?.jerseys?.includes("leader")) return "leader";
  if (progress?.jerseys?.includes("climber")) return "climber";
  return "none";
}

export function helmetFor(points) {
  if (points >= 400) return "gold";
  if (points >= 200) return "orange";
  if (points >= 80) return "blue";
  return "green";
}

export function helmetWorn(progress) {
  if (progress?.gelberHelm) return "yellow";
  return helmetFor(progress?.points || 0);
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
    if (opts.focus === "add" && meta.op !== "add") return false;
    if (opts.focus === "sub" && meta.op !== "sub") return false;
    if (meta.rappen && !rappen) return false;
    return true;
  });
  if (!pool.length) pool = skillsForModule(moduleId || "rechnen", { rappen });
  if (!moduleId && !opts.focus) return planCourse(progress, rng, pool, count, rappen);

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
    const minSub = opts.focus === "sub" ? count : opts.race && moduleId === "rechnen" ? 4 : moduleId === "rechnen" ? 3 : 1;
    const inModule = Object.keys(SKILLS).filter((id) => SKILLS[id].op === "sub" && SKILLS[id].module === moduleId && !(SKILLS[id].rappen && !rappenUnlocked(progress)));
    const subs = inModule.length ? inModule : Object.keys(SKILLS).filter((id) => SKILLS[id].op === "sub" && !SKILLS[id].rappen);
    ensureFromTail(picked, rng, weakZone, (id) => SKILLS[id].op === "sub", subs, minSub);
  } else if (moduleId !== "mauern") {
    const inModule = Object.keys(SKILLS).filter((id) => SKILLS[id].op === "sub" && SKILLS[id].module === moduleId && !SKILLS[id].rappen);
    const subs = inModule.length ? inModule : Object.keys(SKILLS).filter((id) => SKILLS[id].op === "sub" && !SKILLS[id].rappen);
    ensureFromTail(picked, rng, 0, (id) => SKILLS[id].op === "sub", subs, 1);
  }
  if (moduleId === "zeit") {
    const digital = pool.filter((id) => id === "clock-digital");
    const classic = pool.filter((id) => id !== "clock-digital");
    const minDigital = count >= 10 ? 3 : 2;
    if (digital.length) ensureFromTail(picked, rng, 0, (id) => id === "clock-digital", digital, minDigital);
    if (classic.length) ensureFromTail(picked, rng, 0, (id) => id !== "clock-digital", classic, Math.max(2, count - minDigital - 1));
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

function planCourse(progress, rng, pool, count, rappen) {
  const rec = pool.filter((id) => SKILLS[id].module === "rechnen");
  const place = pool.filter((id) => SKILLS[id].module === "stellenwert");
  const other = pool.filter((id) => SKILLS[id].module !== "rechnen" && SKILLS[id].module !== "stellenwert");
  const walls = pool.filter((id) => SKILLS[id].module === "mauern");
  const subs = Object.keys(SKILLS).filter((id) => SKILLS[id].op === "sub" && !(SKILLS[id].rappen && !rappen));
  if (count === 8 && rec.length && place.length && walls.length) {
    const weakRec = rec.filter((id) => isWeak(progress, id));
    const weakPlace = place.filter((id) => isWeak(progress, id));
    const restRec = rec.filter((id) => !isWeak(progress, id));
    const restPlace = place.filter((id) => !isWeak(progress, id));
    return [
      ...fill(rng, weakRec.filter((id) => SKILLS[id].op === "sub"), 2),
      ...fill(rng, weakRec.filter((id) => SKILLS[id].op !== "sub"), 1),
      ...fill(rng, weakPlace.length ? weakPlace : place, 1),
      ...fill(rng, restRec.length ? restRec : rec, 1),
      ...fill(rng, restPlace.length ? restPlace : place, 1),
      rng.pick(walls),
      rng.pick(other.length ? other : pool),
    ];
  }
  const nRec = Math.round(count * 0.5);
  const nPlace = Math.round(count * 0.25);
  const picked = [
    ...biased(progress, rng, rec, nRec),
    ...biased(progress, rng, place, nPlace),
    ...fill(rng, other.length ? other : pool, count - nRec - nPlace),
  ];
  while (picked.length < count) picked.push(rng.pick(pool));
  picked.length = count;
  ensureFromTail(picked, rng, 0, (id) => SKILLS[id].op === "sub", subs, count >= 10 ? 3 : 2);
  if (walls.length && !picked.some((id) => SKILLS[id].module === "mauern")) {
    const idx = picked.findIndex((id) => SKILLS[id].module !== "rechnen" && SKILLS[id].module !== "stellenwert");
    if (idx >= 0) picked[idx] = rng.pick(walls);
  }
  return picked;
}

function biased(progress, rng, list, n) {
  const weak = list.filter((id) => isWeak(progress, id));
  const nWeak = Math.ceil(n / 2);
  return [
    ...fill(rng, weak.length ? weak : list, Math.min(n, nWeak)),
    ...fill(rng, list, Math.max(0, n - nWeak)),
  ];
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

function awardPoints(progress, correct) {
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
  return { levelChange: 0, points, jerseys: [], streak: progress.streak };
}

export function noteAnswer(progress, skillId, correct, ms, meta) {
  const ladder = Number(meta?.ladder) || 0;
  const moduleId = meta?.module || SKILLS[skillId]?.module;
  const mode = meta?.mode === "race" || meta?.mode === "berg" || meta?.mode === "tour" ? meta.mode : "train";
  const stage = mode === "tour" ? "tour" : stageOfAnswer({ stage: meta?.stage, skill: skillId, module: moduleId });
  appendAnswer(progress, {
    at: Number.isFinite(Number(meta?.at)) ? Number(meta.at) : Date.now(),
    module: MODULE_IDS.includes(moduleId) ? moduleId : "rechnen",
    ladder: clampInt(ladder || 1, 1, 8, 1),
    skill: clipText(skillId, 40),
    correct: Boolean(correct),
    task: clipText(meta?.task, 180),
    given: clipText(meta?.given, 80),
    expected: clipText(meta?.expected, 80),
    mode,
    stage,
  });
  const roundId = String(meta?.round ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 40);
  if (roundId) progress.answerLog[progress.answerLog.length - 1].round = roundId;
  noteStageAcc(progress, stage, mode, correct);
  if (ladder > 1) {
    const state = ensureSkill(progress, skillId);
    const capped = Math.max(0, Math.min(ms || 0, 180000));
    state.timeMs += capped;
    progress.totalMs += capped;
    logLane(progress, skillId, ladder, correct);
    logLadder(progress, moduleId, ladder, correct);
    return awardPoints(progress, correct);
  }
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

  const awarded = awardPoints(progress, correct);
  const points = awarded.points;

  if (ladder === 1 && moduleId) logLadder(progress, moduleId, 1, correct);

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
  const total = result.total || 10;
  const placed = placeFor(result.correct, total);
  const perfect = total > 0 && result.correct === total;
  if (perfect) progress.rainbows = (progress.rainbows || 0) + 1;
  const row = {
    at: result.at || Date.now(),
    module: result.module,
    correct: result.correct,
    total,
    place: placed.place,
    medal: placed.medal,
    rainbow: perfect,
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
  return { ...placed, bonus, rainbow: perfect, rainbows: progress.rainbows || 0 };
}

export function noteSession(progress, session) {
  progress.sessions.push({
    at: session.at || Date.now(),
    ms: Math.max(0, Math.min(session.ms || 0, 3600000)),
    module: session.module || "mix",
    mode: SESSION_MODES.has(session.mode) ? session.mode : "train",
    correct: session.correct || 0,
    total: session.total || 0,
  });
  if (progress.sessions.length > 80) progress.sessions.shift();
  if (!SESSION_MODES.has(session.mode)) progress.points += 15;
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
