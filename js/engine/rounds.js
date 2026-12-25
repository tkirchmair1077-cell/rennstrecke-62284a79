/** Per-stage round history. New rounds are stored exactly; older ones are rebuilt only when the data is reliable. */

import { TRACK } from "./skills.js?v=15";
import { inferMode, stageOfAnswer } from "./stats.js?v=15";

const STAGE_IDS = TRACK.map((stop) => stop.id);
const ROUND_MODES = new Set(["train", "race", "berg", "tour"]);
const ROUND_CAP = 200;
const MATCH_SLACK_MS = 2500;
const RACE_WINDOW_MS = 8 * 60 * 1000;
const BERG_WINDOW_MS = 10 * 60 * 1000;
const CLUSTER_GAP_MS = 4 * 60 * 1000;
const PLANNED = { race: 10, berg: 15, tour: 25 };
const PREVIEW_TRAIN = 5;
const PREVIEW_RACE = 5;
const PREVIEW_BERG = 5;

export function plannedCount(mode, fallback = 0) {
  return PLANNED[mode] || fallback;
}

export function newRoundId(now = Date.now()) {
  return `r${now.toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function clampCount(n, max = 100) {
  const x = Number(n);
  if (!Number.isInteger(x) || x < 0) return 0;
  return Math.min(max, x);
}

function clipId(value) {
  const text = String(value ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 40);
  return text || "";
}

function sanitizeCell(raw) {
  const total = clampCount(raw?.total, 40);
  const correct = Math.min(total, clampCount(raw?.correct, 40));
  return { correct, total };
}

function sanitizeByStage(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const id of [...STAGE_IDS, "tour"]) {
    if (!raw[id]) continue;
    const cell = sanitizeCell(raw[id]);
    if (cell.total > 0) out[id] = cell;
  }
  return out;
}

export function sanitizeRoundLog(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-ROUND_CAP).map((row) => {
    const mode = ROUND_MODES.has(row?.mode) ? row.mode : "train";
    const byStage = sanitizeByStage(row?.byStage);
    const answered = clampCount(row?.answered, 40);
    const planned = clampCount(row?.planned, 40) || plannedCount(mode, answered);
    const correct = Math.min(answered, clampCount(row?.correct, 40));
    const stage = row?.stage === "mix" || row?.stage === "tour" || STAGE_IDS.includes(row?.stage)
      ? row.stage
      : (mode === "tour" ? "tour" : "mix");
    return {
      id: clipId(row?.id) || newRoundId(Number(row?.at) || Date.now()),
      startedAt: Number.isFinite(Number(row?.startedAt)) ? Number(row.startedAt) : (Number(row?.at) || Date.now()),
      at: Number.isFinite(Number(row?.at)) ? Number(row.at) : Date.now(),
      mode,
      module: typeof row?.module === "string" ? row.module.slice(0, 20) : "mix",
      stage,
      planned,
      answered,
      correct,
      finished: row?.finished !== false && answered >= planned,
      byStage,
    };
  }).filter((row) => row.answered > 0 || Object.keys(row.byStage).length > 0);
}

export function noteRound(progress, round) {
  if (!progress || typeof progress !== "object") return [];
  const next = sanitizeRoundLog([round])[0];
  if (!next) return progress.roundLog || [];
  if (!Array.isArray(progress.roundLog)) progress.roundLog = [];
  const existing = progress.roundLog.findIndex((row) => row.id === next.id);
  if (existing >= 0) progress.roundLog[existing] = next;
  else progress.roundLog.push(next);
  if (progress.roundLog.length > ROUND_CAP) {
    progress.roundLog.splice(0, progress.roundLog.length - ROUND_CAP);
  }
  return progress.roundLog;
}

export function bumpStageTally(byStage, stage, correct) {
  const id = stage === "tour" || STAGE_IDS.includes(stage) ? stage : null;
  if (!id) return byStage;
  if (!byStage[id]) byStage[id] = { correct: 0, total: 0 };
  byStage[id].total += 1;
  if (correct) byStage[id].correct += 1;
  return byStage;
}

function moduleHasOneStage(moduleId) {
  return TRACK.filter((stop) => stop.module === moduleId).length === 1;
}

function stageForModule(moduleId) {
  const stops = TRACK.filter((stop) => stop.module === moduleId);
  return stops.length === 1 ? stops[0].id : null;
}

function answerStage(answer) {
  return stageOfAnswer(answer);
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

function sessionWindow(session) {
  return {
    start: (session.at || 0) - (session.ms || 0) - MATCH_SLACK_MS,
    end: (session.at || 0) + MATCH_SLACK_MS,
  };
}

function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart <= bEnd && bStart <= aEnd;
}

function recordedCoversTime(recorded, at, mode) {
  return recorded.some((round) => {
    if (mode && round.mode !== mode) return false;
    return at >= round.startedAt - MATCH_SLACK_MS && at <= round.at + MATCH_SLACK_MS;
  });
}

function recordedCoversSession(recorded, session) {
  const win = sessionWindow(session);
  return recorded.some((round) => round.mode === session.mode && overlaps(win.start, win.end, round.startedAt, round.at));
}

function tallyAnswers(answers) {
  const byStage = {};
  let correct = 0;
  for (const answer of answers) {
    const stage = answerStage(answer);
    bumpStageTally(byStage, stage, Boolean(answer.correct));
    if (answer.correct) correct += 1;
  }
  return { byStage, correct, answered: answers.length };
}

function mixedRound(round) {
  if (round.module === "mix" || round.stage === "mix") return true;
  const stages = Object.keys(round.byStage || {}).filter((id) => id !== "tour");
  return stages.length > 1;
}

function sliceForStage(round, stageId) {
  const cell = round.byStage?.[stageId];
  if (!cell || cell.total <= 0) return null;
  if (round.mode === "tour" || stageId === "tour") return null;
  return {
    id: round.id,
    at: round.at,
    startedAt: round.startedAt,
    mode: round.mode,
    mixed: mixedRound(round),
    finished: round.finished !== false,
    planned: round.planned,
    correct: cell.correct,
    total: cell.total,
    source: round.source || "recorded",
  };
}

function sessionAnswers(progress, session, used) {
  const win = sessionWindow(session);
  const rows = [];
  (progress.answerLog || []).forEach((answer, index) => {
    if (used.has(index)) return;
    if (answer.at < win.start || answer.at > win.end) return;
    if (session.mode === "tour") {
      rows.push({ answer, index });
      return;
    }
    if (session.module && session.module !== "mix" && answer.module && answer.module !== session.module) return;
    rows.push({ answer, index });
  });
  return rows;
}

function markUsed(used, rows) {
  for (const row of rows) used.add(row.index);
}

function finishFlag(mode, answered, planned, recordedFinished) {
  if (recordedFinished === false) return false;
  if (mode === "train") return recordedFinished !== false;
  const expect = planned || plannedCount(mode, answered);
  return answered >= expect;
}

function reconstructFromSessions(progress, recorded, used) {
  const out = [];
  for (const session of progress.sessions || []) {
    if (session.mode === "tour") continue;
    if (recordedCoversSession(recorded, session)) continue;
    const matched = sessionAnswers(progress, session, used);
    if (matched.length) {
      markUsed(used, matched);
      const answers = matched.map((row) => row.answer);
      const tallied = tallyAnswers(answers);
      const planned = session.mode === "train" ? Math.max(session.total || 0, tallied.answered) : plannedCount(session.mode, session.total);
      const finished = finishFlag(session.mode, session.total || tallied.answered, planned, session.mode === "train" ? true : (session.total || 0) >= planned);
      out.push({
        id: `s${session.at}`,
        startedAt: (session.at || 0) - (session.ms || 0),
        at: session.at,
        mode: session.mode === "race" || session.mode === "berg" ? session.mode : "train",
        module: session.module || "mix",
        stage: session.module === "mix" ? "mix" : (stageForModule(session.module) || "mix"),
        planned,
        answered: tallied.answered,
        correct: tallied.correct,
        finished,
        byStage: tallied.byStage,
        source: "answers",
      });
      continue;
    }
    if (session.module === "mix") continue;
    if (session.mode === "berg") continue;
    const stage = stageForModule(session.module);
    if (!stage) continue;
    const answered = clampCount(session.total, 40);
    if (!answered) continue;
    const planned = session.mode === "race" ? 10 : answered;
    out.push({
      id: `s${session.at}`,
      startedAt: (session.at || 0) - (session.ms || 0),
      at: session.at,
      mode: session.mode === "race" ? "race" : "train",
      module: session.module,
      stage,
      planned,
      answered,
      correct: Math.min(answered, clampCount(session.correct, 40)),
      finished: session.mode === "race" ? answered >= 10 : true,
      byStage: { [stage]: { correct: Math.min(answered, clampCount(session.correct, 40)), total: answered } },
      source: "session",
    });
  }
  return out;
}

function reconstructFromTests(progress, existing, used) {
  const out = [];
  for (const test of progress.tests || []) {
    if (existing.some((round) => round.mode === "race" && Math.abs((round.at || 0) - (test.at || 0)) <= RACE_WINDOW_MS && (round.module === test.module || round.module === "mix"))) {
      continue;
    }
    const answers = [];
    (progress.answerLog || []).forEach((answer, index) => {
      if (used.has(index)) return;
      if (answer.module !== test.module) return;
      if (answer.at < (test.at || 0) - RACE_WINDOW_MS || answer.at > (test.at || 0) + MATCH_SLACK_MS) return;
      const mode = inferMode(progress, answer);
      if (mode !== "race" && answer.mode && answer.mode !== "race") return;
      if (!answer.mode && mode !== "race") return;
      answers.push({ answer, index });
    });
    if (answers.length) {
      markUsed(used, answers);
      const tallied = tallyAnswers(answers.map((row) => row.answer));
      out.push({
        id: `t${test.at}`,
        startedAt: (test.at || 0) - RACE_WINDOW_MS,
        at: test.at,
        mode: "race",
        module: test.module,
        stage: stageForModule(test.module) || "mix",
        planned: 10,
        answered: tallied.answered,
        correct: tallied.correct,
        finished: tallied.answered >= 10,
        byStage: tallied.byStage,
        source: "answers",
      });
      continue;
    }
    const stage = stageForModule(test.module);
    if (!stage) continue;
    out.push({
      id: `t${test.at}`,
      startedAt: test.at,
      at: test.at,
      mode: "race",
      module: test.module,
      stage,
      planned: 10,
      answered: 10,
      correct: clampCount(test.correct, 10),
      finished: true,
      byStage: { [stage]: { correct: clampCount(test.correct, 10), total: 10 } },
      source: "test",
    });
  }
  return out;
}

function reconstructFromBerg(progress, existing, used) {
  const out = [];
  for (const run of progress.bergRuns || []) {
    if (!STAGE_IDS.includes(run.stage)) continue;
    (progress.answerLog || []).forEach((answer, index) => {
      if (used.has(index)) return;
      if (answer.at < (run.at || 0) - BERG_WINDOW_MS || answer.at > (run.at || 0) + MATCH_SLACK_MS) return;
      const stage = answerStage(answer);
      if (stage !== run.stage && answer.module !== run.module) return;
      if (answer.mode && answer.mode !== "berg") return;
      used.add(index);
    });
    if (existing.some((round) => round.mode === "berg" && Math.abs((round.at || 0) - (run.at || 0)) <= BERG_WINDOW_MS && round.byStage?.[run.stage])) {
      continue;
    }
    const total = clampCount(run.total, 15) || 15;
    const correct = Math.min(total, clampCount(run.correct, 15));
    out.push({
      id: `b${run.at}`,
      startedAt: run.at,
      at: run.at,
      mode: "berg",
      module: run.module,
      stage: run.stage,
      planned: 15,
      answered: total,
      correct,
      finished: total >= 15,
      byStage: { [run.stage]: { correct, total } },
      source: "berg",
    });
  }
  return out;
}

function leftoverMode(progress, answer) {
  if (answer?.mode === "train" || answer?.mode === "race" || answer?.mode === "berg") return answer.mode;
  return null;
}

function reconstructLeftovers(progress, recorded, used) {
  const rows = [];
  (progress.answerLog || []).forEach((answer, index) => {
    if (used.has(index)) return;
    if (answer.mode === "tour" || answer.stage === "tour") return;
    if (answer.round && recorded.some((round) => round.id === answer.round)) {
      used.add(index);
      return;
    }
    if (recordedCoversTime(recorded, answer.at)) {
      used.add(index);
      return;
    }
    const mode = leftoverMode(progress, answer);
    if (!mode) return;
    rows.push({ answer, index, mode });
  });
  rows.sort((a, b) => a.answer.at - b.answer.at);
  const groups = [];
  for (const row of rows) {
    const last = groups[groups.length - 1];
    if (last && last.mode === row.mode && row.answer.at - last.at <= CLUSTER_GAP_MS) {
      last.rows.push(row);
      last.at = row.answer.at;
    } else {
      groups.push({ mode: row.mode, at: row.answer.at, startedAt: row.answer.at, rows: [row] });
    }
  }
  return groups.map((group) => {
    markUsed(used, group.rows);
    const answers = group.rows.map((row) => row.answer);
    const tallied = tallyAnswers(answers);
    const planned = group.mode === "train" ? tallied.answered : plannedCount(group.mode, tallied.answered);
    return {
      id: `a${group.startedAt}`,
      startedAt: group.startedAt,
      at: group.at,
      mode: group.mode,
      module: answers.every((row) => row.module === answers[0].module) ? answers[0].module : "mix",
      stage: Object.keys(tallied.byStage).length === 1 ? Object.keys(tallied.byStage)[0] : "mix",
      planned,
      answered: tallied.answered,
      correct: tallied.correct,
      finished: group.mode === "train" ? true : tallied.answered >= planned,
      byStage: tallied.byStage,
      source: "answers",
    };
  });
}

function allRounds(progress) {
  const recorded = sanitizeRoundLog(progress?.roundLog).map((round) => ({ ...round, source: "recorded" }));
  const used = new Set();
  (progress?.answerLog || []).forEach((answer, index) => {
    if (answer.round && recorded.some((round) => round.id === answer.round)) used.add(index);
    else if (recordedCoversTime(recorded, answer.at, answer.mode)) used.add(index);
  });
  const fromSessions = reconstructFromSessions(progress || {}, recorded, used);
  const soFar = recorded.concat(fromSessions);
  const fromTests = reconstructFromTests(progress || {}, soFar, used);
  const withTests = soFar.concat(fromTests);
  const fromBerg = reconstructFromBerg(progress || {}, withTests, used);
  const withBerg = withTests.concat(fromBerg);
  const leftovers = reconstructLeftovers(progress || {}, recorded, used);
  return withBerg.concat(leftovers).sort((a, b) => b.at - a.at);
}

export function roundsForStage(progress, stageId) {
  if (!STAGE_IDS.includes(stageId)) return [];
  return allRounds(progress)
    .map((round) => sliceForStage(round, stageId))
    .filter(Boolean);
}

export function previewStageRounds(rounds, expanded = false) {
  const list = rounds || [];
  if (expanded) return { shown: list, older: 0 };
  let train = 0;
  let race = 0;
  let berg = 0;
  const picked = [];
  for (const round of list) {
    if (round.mode === "train" && train < PREVIEW_TRAIN) {
      picked.push(round);
      train += 1;
    } else if (round.mode === "race" && race < PREVIEW_RACE) {
      picked.push(round);
      race += 1;
    } else if (round.mode === "berg" && berg < PREVIEW_BERG) {
      picked.push(round);
      berg += 1;
    }
  }
  picked.sort((a, b) => b.at - a.at);
  return { shown: picked, older: Math.max(0, list.length - picked.length) };
}

export function unassignedStageNotes(progress, stageId) {
  const notes = [];
  if (stageId !== "rechnen" && stageId !== "minus") return notes;
  const rounds = allRounds(progress);
  let races = 0;
  for (const test of progress?.tests || []) {
    if (test.module !== "rechnen") continue;
    const covered = rounds.some((round) => round.mode === "race" && Math.abs((round.at || 0) - (test.at || 0)) <= RACE_WINDOW_MS && (round.byStage?.rechnen || round.byStage?.minus));
    if (!covered) races += 1;
  }
  if (races === 1) notes.push("Ein älteres Rennen auf Plus und Minus lässt sich nicht sicher dieser Strecke zuordnen.");
  else if (races > 1) notes.push(`${races} ältere Rennen auf Plus und Minus lassen sich nicht sicher dieser Strecke zuordnen.`);
  return notes;
}

export function roundKindLabel(round) {
  if (round?.mode === "race") return "Rennen";
  if (round?.mode === "berg") return "Bergetappe";
  if (round?.mixed) return "Training (gemischt)";
  return "Training";
}

export { ROUND_CAP, PREVIEW_TRAIN, PREVIEW_RACE };
