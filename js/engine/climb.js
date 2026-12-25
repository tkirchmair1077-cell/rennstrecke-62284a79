/** Bergetappe and Le Tour: generation and strict placement rules. */

import { generateTask } from "./tasks.js?v=15";
import { generateLadderTask, ladderMax } from "./ladder.js?v=15";
import { SKILLS, TRACK, stationById, skillsForModule } from "./skills.js?v=15";
import { rappenUnlocked } from "./progress.js?v=15";
import { createSeen, rememberTask, taskSignature } from "./signature.js?v=15";
import { ensureZeitDigital } from "./zeit.js?v=15";

export const BERG_COUNT = 15;
export const TOUR_COUNT = 25;

export function bergWins(correct, total = BERG_COUNT) {
  const n = Number(correct) || 0;
  const t = Number(total) || 0;
  return t > 0 && n / t > 0.85;
}

export function tourResult(correct, total = TOUR_COUNT) {
  const n = Number(correct) || 0;
  const t = Number(total) || 0;
  const pct = t > 0 ? n / t : 0;
  if (pct > 0.9) {
    return {
      place: 1,
      label: "1. Platz",
      podium: true,
      gelbesTrikot: true,
      gelberHelm: true,
    };
  }
  if (pct > 0.8) {
    return {
      place: 2,
      label: "2. Platz",
      podium: true,
      gelbesTrikot: false,
      gelberHelm: false,
    };
  }
  if (pct > 0.75) {
    return {
      place: 3,
      label: "3. Platz",
      podium: true,
      gelbesTrikot: false,
      gelberHelm: false,
    };
  }
  return {
    place: 0,
    label: "Noch kein Podest",
    podium: false,
    gelbesTrikot: false,
    gelberHelm: false,
  };
}

/** Non-decreasing climb score for task index 0..14. */
export function bergStep(index, maxLadder) {
  const i = Math.max(0, Math.min(BERG_COUNT - 1, index | 0));
  const max = Math.max(1, maxLadder | 0);
  const ladder = Math.min(max, 1 + Math.floor((i * max) / BERG_COUNT));
  const skillLevel = 1 + Math.min(2, Math.floor(i / 5));
  return {
    climb: i + 1,
    ladder,
    skillLevel,
    difficulty: ladder * 10 + skillLevel,
  };
}

function poolFor(progress, stop) {
  const rappen = rappenUnlocked(progress);
  let ids = skillsForModule(stop.module, { rappen });
  if (stop.focus === "add") ids = ids.filter((id) => SKILLS[id].op === "add");
  if (stop.focus === "sub") ids = ids.filter((id) => SKILLS[id].op === "sub");
  return ids.length ? ids : skillsForModule(stop.module, { rappen });
}

function pickSkill(progress, stop, rng, { preferSub = false } = {}) {
  const pool = poolFor(progress, stop);
  if (preferSub) {
    const subs = pool.filter((id) => SKILLS[id].op === "sub");
    if (subs.length) return rng.pick(subs);
  }
  return rng.pick(pool);
}

function stamp(task, extra) {
  task.race = true;
  if (!task.ladder) task.ladder = extra.ladder || 1;
  task.climb = extra.climb;
  task.difficulty = extra.difficulty;
  task.stage = extra.stage;
  if (extra.tourBand) task.tourBand = extra.tourBand;
  return task;
}

function canUseLadder(progress, moduleId, ladder) {
  if (ladder <= 1) return false;
  if (moduleId === "geld" && !rappenUnlocked(progress)) return false;
  return true;
}

function opFor(stop, rng) {
  if (stop.focus === "sub") return "sub";
  if (stop.focus === "add") return "add";
  if (stop.module === "rechnen") return rng.chance(0.5) ? "sub" : "add";
  return null;
}

function realizeClimb(progress, stop, rng, step, { preferSub = false, tourBand = null, usedLesen = null } = {}) {
  const useLadder = canUseLadder(progress, stop.module, step.ladder);
  let task;
  if (useLadder) {
    const op = opFor(stop, rng);
    task = generateLadderTask(stop.module, step.ladder, rng, {
      op: op || undefined,
      race: true,
      usedLesen,
    });
  } else {
    const skillId = pickSkill(progress, stop, rng, { preferSub });
    let level = stop.module === "geld" && !rappenUnlocked(progress)
      ? Math.max(step.skillLevel, tourBand === "hard" ? 3 : tourBand === "medium" ? 2 : step.skillLevel)
      : step.skillLevel;
    if (stop.module === "lesen" && tourBand) level = Math.max(2, tourBand === "hard" ? 3 : 2);
    task = generateTask(skillId, level, rng, { race: true, usedLesen });
    task.ladder = 1;
  }
  return stamp(task, {
    climb: step.climb,
    ladder: task.ladder || step.ladder,
    difficulty: step.difficulty,
    stage: stop.id,
    tourBand,
  });
}

function realizeUniqueClimb(progress, stop, rng, step, opts, seen) {
  let last = null;
  for (let i = 0; i < 56; i++) {
    const trialUsed = opts.usedLesen instanceof Set ? new Set(opts.usedLesen) : opts.usedLesen;
    const task = realizeClimb(progress, stop, rng, step, { ...opts, usedLesen: trialUsed });
    last = task;
    const sig = taskSignature(task);
    if (!seen.has(sig)) {
      rememberTask(seen, task);
      if (task.passageId && opts.usedLesen instanceof Set) opts.usedLesen.add(task.passageId);
      return task;
    }
  }
  rememberTask(seen, last);
  if (last?.passageId && opts.usedLesen instanceof Set) opts.usedLesen.add(last.passageId);
  return last;
}

function needsSubtraction(stop) {
  if (stop.focus === "add") return false;
  if (stop.focus === "sub") return true;
  return stop.module === "rechnen" || stop.module === "sprung" || stop.module === "laenge" || stop.module === "fehler";
}

function taskHasSub(task) {
  if (!task) return false;
  if (task.op === "-" || task.op === "−") return true;
  if (SKILLS[task.skill]?.op === "sub") return true;
  if (task.skill === "story-sub" || task.skill === "missing-sub") return true;
  if (task.module === "mauern" && (task.ladder || 1) >= 3) return true;
  return false;
}

export function generateBergetappe(progress, stageId, rng, opts = {}) {
  const stop = stationById(stageId);
  if (!stop) throw new Error(`unknown stage ${stageId}`);
  const max = ladderMax(stop.module);
  const tasks = [];
  const usedLesen = opts.usedLesen instanceof Set ? opts.usedLesen : new Set();
  const seen = opts.seen instanceof Set ? opts.seen : createSeen(opts.recent);
  for (let i = 0; i < BERG_COUNT; i++) {
    const step = bergStep(i, max);
    const preferSub = needsSubtraction(stop) && (stop.focus === "sub" || i % 3 === 2);
    tasks.push(realizeUniqueClimb(progress, stop, rng, step, { preferSub, usedLesen }, seen));
  }
  if (needsSubtraction(stop) && !tasks.some(taskHasSub)) {
    const step = bergStep(BERG_COUNT - 1, max);
    const previous = taskSignature(tasks[BERG_COUNT - 1]);
    seen.delete(previous);
    tasks[BERG_COUNT - 1] = realizeUniqueClimb(progress, stop, rng, step, { preferSub: true, usedLesen }, seen);
  }
  if (stop.module === "zeit") ensureZeitDigital(tasks, rng, 4);
  return tasks;
}

function tourBandFor(rng) {
  return rng.chance(0.5) ? "hard" : "medium";
}

function tourStep(progress, stop, band) {
  const max = ladderMax(stop.module);
  const lockedGeld = stop.module === "geld" && !rappenUnlocked(progress);
  if (lockedGeld || max <= 1) {
    const skillLevel = band === "hard" ? 3 : 2;
    return { climb: 0, ladder: 1, skillLevel, difficulty: skillLevel };
  }
  if (band === "hard") {
    return { climb: 0, ladder: max, skillLevel: 3, difficulty: max * 10 + 3 };
  }
  const mid = Math.max(2, Math.ceil(max / 2));
  return { climb: 0, ladder: Math.min(max, mid), skillLevel: 2, difficulty: mid * 10 + 2 };
}

function tourSlots(rng) {
  const stages = TRACK.map((stop) => stop.id);
  const slots = [];
  while (slots.length < TOUR_COUNT) slots.push(...rng.shuffle(stages));
  slots.length = TOUR_COUNT;
  return rng.shuffle(slots);
}

export function generateLeTour(progress, rng, opts = {}) {
  const slots = tourSlots(rng);
  const usedLesen = opts.usedLesen instanceof Set ? opts.usedLesen : new Set();
  const seen = opts.seen instanceof Set ? opts.seen : createSeen(opts.recent);
  const tasks = slots.map((stageId) => {
    const stop = stationById(stageId);
    const band = tourBandFor(rng);
    const step = tourStep(progress, stop, band);
    const preferSub = needsSubtraction(stop) && (stop.focus === "sub" || rng.chance(0.45));
    return realizeUniqueClimb(progress, stop, rng, step, { preferSub, tourBand: band, usedLesen }, seen);
  });
  if (!tasks.some(taskHasSub)) {
    const minus = stationById("minus");
    const step = tourStep(progress, minus, "hard");
    const previous = taskSignature(tasks[tasks.length - 1]);
    seen.delete(previous);
    tasks[tasks.length - 1] = realizeUniqueClimb(progress, minus, rng, step, { preferSub: true, tourBand: "hard", usedLesen }, seen);
  }
  if (tasks.some((task) => task.module === "zeit")) ensureZeitDigital(tasks, rng, 1);
  return tasks;
}

export function bergJerseyCount(progress) {
  const bag = progress?.bergJerseys;
  if (!bag || typeof bag !== "object") return 0;
  return TRACK.filter((stop) => bag[stop.id]).length;
}

export function hasBergJersey(progress, stageId) {
  return Boolean(progress?.bergJerseys?.[stageId]);
}

export function noteBerg(progress, result) {
  const stage = result.stage;
  const total = result.total || BERG_COUNT;
  const correct = result.correct || 0;
  const won = bergWins(correct, total);
  progress.bergJerseys = progress.bergJerseys || {};
  progress.bergBest = progress.bergBest || {};
  progress.bergRuns = Array.isArray(progress.bergRuns) ? progress.bergRuns : [];
  if (won && stage) progress.bergJerseys[stage] = true;
  const best = progress.bergBest[stage] || 0;
  if (correct > best) progress.bergBest[stage] = correct;
  progress.bergRuns.push({
    at: result.at || Date.now(),
    stage,
    module: result.module || stage,
    correct,
    total,
    won,
  });
  if (progress.bergRuns.length > 40) progress.bergRuns.shift();
  const bonus = won ? 40 : 10;
  progress.points += bonus;
  return { won, bonus, bergJerseys: bergJerseyCount(progress) };
}

export function noteTour(progress, result) {
  const total = result.total || TOUR_COUNT;
  const correct = result.correct || 0;
  const placed = tourResult(correct, total);
  progress.leTourRuns = Array.isArray(progress.leTourRuns) ? progress.leTourRuns : [];
  progress.leTourRuns.push({
    at: result.at || Date.now(),
    correct,
    total,
    place: placed.place,
    gelbesTrikot: placed.gelbesTrikot,
    gelberHelm: placed.gelberHelm,
  });
  if (progress.leTourRuns.length > 40) progress.leTourRuns.shift();
  if (correct > (progress.leTourBestCorrect || 0)) progress.leTourBestCorrect = correct;
  if (placed.place > 0) {
    const prev = progress.leTourBestPlace || 0;
    if (!prev || placed.place < prev) progress.leTourBestPlace = placed.place;
  }
  if (placed.gelbesTrikot) progress.gelbesTrikot = true;
  if (placed.gelberHelm) progress.gelberHelm = true;
  const bonus = placed.place === 1 ? 80 : placed.place === 2 ? 50 : placed.place === 3 ? 30 : 10;
  progress.points += bonus;
  return { ...placed, bonus };
}
