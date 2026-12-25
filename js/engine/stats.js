/** Pure totals over the on-device answer log. */

import { MODULES, SKILLS, TRACK } from "./skills.js?v=15";

const STAGE_IDS = TRACK.map((stop) => stop.id);
const ANSWER_MODES = new Set(["train", "race", "berg", "tour"]);
const RACE_MODES = new Set(["race", "berg"]);
const MATCH_SLACK_MS = 2500;
const RACE_WINDOW_MS = 8 * 60 * 1000;
const BERG_WINDOW_MS = 10 * 60 * 1000;
const TOUR_WINDOW_MS = 15 * 60 * 1000;

const DAY = 86400000;

export function startOfDay(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function addDays(midnight, days) {
  const d = new Date(midnight);
  d.setDate(d.getDate() + days);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function tally(list) {
  const rows = list || [];
  const total = rows.length;
  const correct = rows.reduce((sum, row) => sum + (row.correct ? 1 : 0), 0);
  const wrong = total - correct;
  return { total, correct, wrong, pct: total ? correct / total : null };
}

export function summarize(answers, now = Date.now()) {
  const rows = answers || [];
  const today0 = startOfDay(now);
  const tomorrow = addDays(today0, 1);
  const week0 = addDays(today0, -6);
  return {
    all: tally(rows),
    today: tally(rows.filter((row) => row.at >= today0 && row.at < tomorrow)),
    week: tally(rows.filter((row) => row.at >= week0 && row.at < tomorrow)),
  };
}

export function byStage(answers) {
  const rows = answers || [];
  return MODULES.map((mod) => ({
    module: mod.id,
    ...tally(rows.filter((row) => row.module === mod.id)),
  }));
}

export function byStageLevel(answers) {
  const rows = answers || [];
  const seen = new Map();
  for (const row of rows) {
    if (!row.module) continue;
    const ladder = Number(row.ladder) || 1;
    const key = `${row.module}:${ladder}`;
    if (!seen.has(key)) seen.set(key, { module: row.module, ladder, rows: [] });
    seen.get(key).rows.push(row);
  }
  const order = Object.fromEntries(MODULES.map((mod, index) => [mod.id, index]));
  return [...seen.values()]
    .map((bucket) => ({ module: bucket.module, ladder: bucket.ladder, ...tally(bucket.rows) }))
    .sort((a, b) => order[a.module] - order[b.module] || a.ladder - b.ladder);
}

export function dailySeries(answers, now = Date.now(), days = 14) {
  const today0 = startOfDay(now);
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const start = addDays(today0, -i);
    const end = addDays(start, 1);
    const slice = (answers || []).filter((row) => row.at >= start && row.at < end);
    out.push({ at: start, ...tally(slice) });
  }
  return out;
}

export function recentWrong(answers, limit = 20) {
  return (answers || [])
    .filter((row) => !row.correct)
    .slice()
    .sort((a, b) => a.at - b.at)
    .slice(-limit)
    .reverse();
}

export function emptyCell() {
  return { correct: 0, total: 0 };
}

export function emptyStageAcc() {
  const out = {};
  for (const id of STAGE_IDS) out[id] = { train: emptyCell(), race: emptyCell() };
  out.tour = { race: emptyCell() };
  return out;
}

export function accuracyPercent(correct, total) {
  const n = Number(correct) || 0;
  const t = Number(total) || 0;
  if (t <= 0) return null;
  return (n / t) * 100;
}

export function accuracyTone(correct, total) {
  const n = Number(correct) || 0;
  const t = Number(total) || 0;
  if (t <= 0) return "neutral";
  if (n * 100 > 85 * t) return "green";
  if (n * 100 >= 70 * t) return "yellow";
  return "red";
}

export function formatStageAccuracy(correct, total) {
  const pct = accuracyPercent(correct, total);
  if (pct == null) return "–";
  const nearest = Math.round(pct * 10) / 10;
  if (Math.abs(pct - Math.round(pct)) < 1e-9) return `${Math.round(pct)} %`;
  return `${nearest.toFixed(1)} %`;
}

export function stageOfAnswer(row) {
  if (row?.mode === "tour" || row?.stage === "tour") return "tour";
  if (STAGE_IDS.includes(row?.stage)) return row.stage;
  const skill = SKILLS[row?.skill];
  const moduleId = MODULES.some((mod) => mod.id === row?.module) ? row.module : skill?.module;
  if (moduleId === "rechnen") return skill?.op === "sub" ? "minus" : "rechnen";
  const stop = TRACK.find((item) => item.module === moduleId);
  return stop?.id || "rechnen";
}

export function raceMode(mode) {
  return RACE_MODES.has(mode);
}

function clampCount(n) {
  const x = Number(n);
  if (!Number.isInteger(x) || x < 0) return 0;
  return Math.min(100000, x);
}

function sanitizeCell(raw) {
  const total = clampCount(raw?.total);
  const correct = Math.min(total, clampCount(raw?.correct));
  return { correct, total };
}

export function sanitizeStageAcc(raw) {
  const out = emptyStageAcc();
  if (!raw || typeof raw !== "object") return out;
  for (const id of STAGE_IDS) {
    const row = raw[id];
    if (!row || typeof row !== "object") continue;
    out[id] = { train: sanitizeCell(row.train), race: sanitizeCell(row.race) };
  }
  if (raw.tour && typeof raw.tour === "object") out.tour = { race: sanitizeCell(raw.tour.race || raw.tour) };
  return out;
}

export function hasStoredStageAcc(raw) {
  if (!raw || typeof raw !== "object") return false;
  return STAGE_IDS.some((id) => raw[id] && typeof raw[id] === "object") || (raw.tour && typeof raw.tour === "object");
}

function bump(cell, correct) {
  cell.total += 1;
  if (correct) cell.correct += 1;
}

export function noteStageAcc(progress, stage, mode, correct) {
  progress.stageAcc = progress.stageAcc && typeof progress.stageAcc === "object"
    ? sanitizeStageAcc(progress.stageAcc)
    : emptyStageAcc();
  const kind = ANSWER_MODES.has(mode) ? mode : "train";
  if (kind === "tour") {
    bump(progress.stageAcc.tour.race, Boolean(correct));
    return progress.stageAcc;
  }
  const id = STAGE_IDS.includes(stage) ? stage : stageOfAnswer({ stage, skill: "", module: stage });
  if (!progress.stageAcc[id]) progress.stageAcc[id] = { train: emptyCell(), race: emptyCell() };
  bump(raceMode(kind) ? progress.stageAcc[id].race : progress.stageAcc[id].train, Boolean(correct));
  return progress.stageAcc;
}

function closestWindow(items, at, startOf, endOf) {
  let best = null;
  let bestDist = Infinity;
  for (const item of items || []) {
    const start = startOf(item);
    const end = endOf(item);
    if (at < start || at > end) continue;
    const dist = Math.abs(end - at);
    if (dist < bestDist) {
      best = item;
      bestDist = dist;
    }
  }
  return best;
}

function sessionForAnswer(sessions, answer) {
  return closestWindow(
    sessions,
    answer.at,
    (session) => (session.at || 0) - (session.ms || 0) - MATCH_SLACK_MS,
    (session) => (session.at || 0) + MATCH_SLACK_MS,
  );
}

function runForAnswer(runs, answer, windowMs) {
  return closestWindow(
    runs,
    answer.at,
    (run) => (run.at || 0) - windowMs,
    (run) => (run.at || 0) + MATCH_SLACK_MS,
  );
}

export function inferMode(progress, answer) {
  if (ANSWER_MODES.has(answer?.mode)) return answer.mode;
  const session = sessionForAnswer(progress.sessions, answer);
  if (session && ANSWER_MODES.has(session.mode)) {
    if (session.mode === "tour" || session.module === "mix" || session.module === answer.module) return session.mode;
  }
  if (runForAnswer(progress.leTourRuns, answer, TOUR_WINDOW_MS)) return "tour";
  const berg = runForAnswer(progress.bergRuns, answer, BERG_WINDOW_MS);
  if (berg && (!berg.module || berg.module === answer.module)) return "berg";
  const test = runForAnswer(progress.tests, answer, RACE_WINDOW_MS);
  if (test && test.module === answer.module) return "race";
  return "train";
}

function moduleHasOneStage(moduleId) {
  return TRACK.filter((stop) => stop.module === moduleId).length === 1;
}

function addRunTotals(cell, correct, total) {
  const t = Math.max(0, Number(total) || 0);
  const c = Math.min(t, Math.max(0, Number(correct) || 0));
  cell.total += t;
  cell.correct += c;
}

function copyCell(cell) {
  return { correct: cell?.correct || 0, total: cell?.total || 0 };
}

function skillLaneTotals(progress, stageId) {
  const cell = emptyCell();
  for (const [skillId, meta] of Object.entries(SKILLS)) {
    if (stageOfAnswer({ skill: skillId, module: meta.module }) !== stageId) continue;
    const skill = progress?.skills?.[skillId];
    if (skill) addRunTotals(cell, skill.correct, skill.seen);
    for (const [key, lane] of Object.entries(progress?.lanes || {})) {
      if (!key.startsWith(`${skillId}@`)) continue;
      addRunTotals(cell, lane?.correct, lane?.seen);
    }
  }
  return cell;
}

function ladderTotals(progress, moduleId) {
  const cell = emptyCell();
  const bucket = progress?.ladderLog?.[moduleId];
  if (!bucket || typeof bucket !== "object") return cell;
  for (const level of Object.values(bucket)) addRunTotals(cell, level?.correct, level?.seen);
  return cell;
}

function raceHistoryForStage(progress, stop, moduleRaceFromAnswers) {
  const cell = emptyCell();
  for (const run of progress?.bergRuns || []) {
    if (run.stage === stop.id) addRunTotals(cell, run.correct, run.total || 15);
  }
  if (!moduleRaceFromAnswers) {
    const tests = (progress?.tests || []).filter((test) => test.module === stop.module);
    if (tests.length) {
      for (const test of tests) addRunTotals(cell, test.correct, test.total || 10);
    } else {
      for (const session of progress?.sessions || []) {
        if ((session.mode === "race" || session.mode === "berg") && session.module === stop.module) {
          addRunTotals(cell, session.correct, session.total);
        }
      }
    }
    if (cell.total === 0) {
      const best = Number(progress?.bestCorrect?.[stop.module]) || 0;
      if (best > 0) addRunTotals(cell, best, 10);
    }
  }
  if (cell.total === 0) {
    const bergBest = Number(progress?.bergBest?.[stop.id]) || 0;
    if (bergBest > 0) addRunTotals(cell, bergBest, 15);
  }
  return cell;
}

function subtractKnownRace(mixed, race) {
  const total = Math.max(0, mixed.total - race.total);
  const correct = Math.max(0, Math.min(total, mixed.correct - race.correct));
  return { correct, total };
}

export function stageAccTotal(acc) {
  let total = acc?.tour?.race?.total || 0;
  for (const id of STAGE_IDS) {
    total += acc?.[id]?.train?.total || 0;
    total += acc?.[id]?.race?.total || 0;
  }
  return total;
}

export function mergeStageAcc(primary, fallback) {
  const out = emptyStageAcc();
  const left = sanitizeStageAcc(primary);
  const right = sanitizeStageAcc(fallback);
  for (const id of STAGE_IDS) {
    out[id] = {
      train: left[id].train.total >= right[id].train.total ? copyCell(left[id].train) : copyCell(right[id].train),
      race: left[id].race.total >= right[id].race.total ? copyCell(left[id].race) : copyCell(right[id].race),
    };
  }
  out.tour = {
    race: left.tour.race.total >= right.tour.race.total ? copyCell(left.tour.race) : copyCell(right.tour.race),
  };
  return out;
}

export function reconstructStageAcc(progress) {
  const acc = emptyStageAcc();
  const answers = Array.isArray(progress?.answerLog) ? progress.answerLog : [];
  for (const answer of answers) {
    const mode = inferMode(progress, answer);
    const stage = stageOfAnswer({ ...answer, mode });
    if (mode === "tour") {
      bump(acc.tour.race, Boolean(answer.correct));
      continue;
    }
    if (!acc[stage]) continue;
    bump(raceMode(mode) ? acc[stage].race : acc[stage].train, Boolean(answer.correct));
  }

  const raceFromAnswers = Object.fromEntries(MODULES.map((mod) => [
    mod.id,
    TRACK.filter((stop) => stop.module === mod.id).some((stop) => acc[stop.id].race.total > 0),
  ]));

  for (const stop of TRACK) {
    if (acc[stop.id].race.total === 0) {
      acc[stop.id].race = raceHistoryForStage(progress, stop, raceFromAnswers[stop.module]);
    }

    const mixed = skillLaneTotals(progress, stop.id);
    if (mixed.total === 0 && moduleHasOneStage(stop.module)) {
      const ladder = ladderTotals(progress, stop.module);
      mixed.correct = ladder.correct;
      mixed.total = ladder.total;
    }

    const answered = acc[stop.id].train.total + acc[stop.id].race.total;
    const raceIsStageSpecific = raceFromAnswers[stop.module] || moduleHasOneStage(stop.module);
    if (mixed.total > answered) {
      const extraTotal = mixed.total - answered;
      const extraCorrect = Math.max(0, Math.min(extraTotal, mixed.correct - (acc[stop.id].train.correct + acc[stop.id].race.correct)));
      acc[stop.id].train.total += extraTotal;
      acc[stop.id].train.correct += extraCorrect;
    } else if (acc[stop.id].train.total === 0 && mixed.total > 0) {
      acc[stop.id].train = raceIsStageSpecific ? subtractKnownRace(mixed, acc[stop.id].race) : copyCell(mixed);
    }

    if (acc[stop.id].train.total === 0 && moduleHasOneStage(stop.module)) {
      for (const session of progress?.sessions || []) {
        if (session.mode === "train" && session.module === stop.module) {
          addRunTotals(acc[stop.id].train, session.correct, session.total);
        }
      }
    }
  }

  if (acc.tour.race.total === 0) {
    for (const run of progress?.leTourRuns || []) addRunTotals(acc.tour.race, run.correct, run.total || 25);
    if (acc.tour.race.total === 0) {
      for (const session of progress?.sessions || []) {
        if (session.mode === "tour") addRunTotals(acc.tour.race, session.correct, session.total);
      }
    }
    if (acc.tour.race.total === 0 && (Number(progress?.leTourBestCorrect) || 0) > 0) {
      addRunTotals(acc.tour.race, progress.leTourBestCorrect, 25);
    }
  }
  return acc;
}

export function stageAccuracy(progress) {
  const rebuilt = reconstructStageAcc(progress || {});
  if (!hasStoredStageAcc(progress?.stageAcc)) return rebuilt;
  return mergeStageAcc(progress.stageAcc, rebuilt);
}

export function moduleAccuracy(progress, moduleId) {
  const acc = stageAccuracy(progress);
  const train = emptyCell();
  const race = emptyCell();
  for (const stop of TRACK) {
    if (stop.module !== moduleId) continue;
    train.correct += acc[stop.id].train.correct;
    train.total += acc[stop.id].train.total;
    race.correct += acc[stop.id].race.correct;
    race.total += acc[stop.id].race.total;
  }
  return { train, race };
}
