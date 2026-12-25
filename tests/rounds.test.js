import test from "node:test";
import assert from "node:assert/strict";
import { backupPayload, readBackupText } from "../js/storage.js";
import { freshProgress, noteAnswer, noteSession, noteTest, sanitizeProgress } from "../js/engine/progress.js";
import { formatRoundWhen } from "../js/engine/format.js";
import { formatStageAccuracy } from "../js/engine/stats.js";
import {
  bumpStageTally,
  noteRound,
  previewStageRounds,
  roundKindLabel,
  roundsForStage,
  unassignedStageNotes,
} from "../js/engine/rounds.js";

const NOW = new Date(2026, 11, 24, 16, 10, 0).getTime();

function addAnswers(progress, rows) {
  for (const row of rows) {
    noteAnswer(progress, row.skill, row.correct, 10, {
      module: row.module,
      stage: row.stage,
      mode: row.mode,
      at: row.at,
      round: row.round,
      task: row.task || "Aufgabe",
      given: "1",
      expected: "1",
    });
  }
}

test("per-stage grouping keeps counts and percentages for the latest rounds", () => {
  const progress = freshProgress(NOW);
  const byStage = {};
  bumpStageTally(byStage, "rechnen", true);
  bumpStageTally(byStage, "rechnen", true);
  bumpStageTally(byStage, "rechnen", false);
  noteRound(progress, {
    id: "rtrain1",
    startedAt: NOW - 60000,
    at: NOW,
    mode: "train",
    module: "rechnen",
    stage: "rechnen",
    planned: 3,
    answered: 3,
    correct: 2,
    finished: true,
    byStage,
  });
  const rounds = roundsForStage(progress, "rechnen");
  assert.equal(rounds.length, 1);
  assert.equal(rounds[0].correct, 2);
  assert.equal(rounds[0].total, 3);
  assert.equal(formatStageAccuracy(rounds[0].correct, rounds[0].total), "66.7 %");
  assert.equal(roundKindLabel(rounds[0]), "Training");
  assert.equal(formatRoundWhen(NOW), "24.12., 16:10");
  assert.equal(roundsForStage(progress, "minus").length, 0);
  assert.equal(roundsForStage(progress, "geld").length, 0);
});

test("mixed training credits each stage only with that stage's answers", () => {
  const progress = freshProgress(NOW);
  const byStage = {};
  bumpStageTally(byStage, "rechnen", true);
  bumpStageTally(byStage, "rechnen", false);
  bumpStageTally(byStage, "geld", true);
  bumpStageTally(byStage, "stellenwert", true);
  bumpStageTally(byStage, "stellenwert", true);
  noteRound(progress, {
    id: "rmix1",
    startedAt: NOW - 120000,
    at: NOW,
    mode: "train",
    module: "mix",
    stage: "mix",
    planned: 5,
    answered: 5,
    correct: 4,
    finished: true,
    byStage,
  });
  const plus = roundsForStage(progress, "rechnen")[0];
  const geld = roundsForStage(progress, "geld")[0];
  const place = roundsForStage(progress, "stellenwert")[0];
  assert.equal(plus.correct, 1);
  assert.equal(plus.total, 2);
  assert.equal(formatStageAccuracy(plus.correct, plus.total), "50 %");
  assert.equal(plus.mixed, true);
  assert.equal(roundKindLabel(plus), "Training (gemischt)");
  assert.equal(geld.correct, 1);
  assert.equal(geld.total, 1);
  assert.equal(place.correct, 2);
  assert.equal(place.total, 2);
  assert.equal(roundsForStage(progress, "minus").length, 0);
});

test("early stop counts only answered tasks and stays recognisable", () => {
  const progress = freshProgress(NOW);
  const byStage = {};
  bumpStageTally(byStage, "zeit", true);
  bumpStageTally(byStage, "zeit", false);
  bumpStageTally(byStage, "zeit", true);
  noteRound(progress, {
    id: "rstop1",
    startedAt: NOW - 30000,
    at: NOW,
    mode: "race",
    module: "zeit",
    stage: "zeit",
    planned: 10,
    answered: 3,
    correct: 2,
    finished: false,
    byStage,
  });
  const round = roundsForStage(progress, "zeit")[0];
  assert.equal(round.total, 3);
  assert.equal(round.correct, 2);
  assert.equal(round.finished, false);
  assert.equal(formatStageAccuracy(round.correct, round.total), "66.7 %");
  assert.equal(roundKindLabel(round), "Rennen");
});

test("races stay separate from training and climbs stay labelled as Bergetappe", () => {
  const progress = freshProgress(NOW);
  noteRound(progress, {
    id: "rrace1",
    startedAt: NOW - 200000,
    at: NOW - 100000,
    mode: "race",
    module: "mal",
    stage: "mal",
    planned: 10,
    answered: 10,
    correct: 8,
    finished: true,
    byStage: { mal: { correct: 8, total: 10 } },
  });
  noteRound(progress, {
    id: "rberg1",
    startedAt: NOW - 80000,
    at: NOW - 10000,
    mode: "berg",
    module: "mal",
    stage: "mal",
    planned: 15,
    answered: 15,
    correct: 13,
    finished: true,
    byStage: { mal: { correct: 13, total: 15 } },
  });
  noteRound(progress, {
    id: "rtour1",
    startedAt: NOW - 5000,
    at: NOW,
    mode: "tour",
    module: "mix",
    stage: "tour",
    planned: 25,
    answered: 25,
    correct: 20,
    finished: true,
    byStage: { tour: { correct: 20, total: 25 }, mal: { correct: 2, total: 3 } },
  });
  const rounds = roundsForStage(progress, "mal");
  assert.deepEqual(rounds.map((row) => [row.mode, row.correct, row.total]), [
    ["berg", 13, 15],
    ["race", 8, 10],
  ]);
  assert.equal(roundKindLabel(rounds[0]), "Bergetappe");
  assert.equal(roundKindLabel(rounds[1]), "Rennen");
  assert.equal(formatStageAccuracy(8, 10), "80 %");
});

test("old saves without roundLog rebuild reliable rounds and skip unassignable ones", () => {
  const start = NOW - 20 * 60 * 1000;
  const old = {
    v: 1,
    nickname: "Fahrer",
    points: 40,
    sessions: [
      { at: start + 50000, ms: 20000, module: "geld", mode: "train", correct: 3, total: 4 },
      { at: start + 120000, ms: 30000, module: "mix", mode: "train", correct: 3, total: 4 },
      { at: start + 200000, ms: 25000, module: "rechnen", mode: "race", correct: 8, total: 10 },
    ],
    tests: [
      { at: start + 200000, module: "rechnen", correct: 8, total: 10, place: 2, medal: "silver" },
      { at: start + 20 * 60 * 1000, module: "rechnen", correct: 7, total: 10, place: 2, medal: "silver" },
      { at: start + 500000, module: "lesen", correct: 9, total: 10, place: 1, medal: "gold" },
    ],
    bergRuns: [{ at: start + 300000, stage: "geld", module: "geld", correct: 13, total: 15, won: true }],
    answerLog: [
      { at: start + 40000, module: "geld", ladder: 1, skill: "count-fr", correct: true, mode: "train", stage: "geld", task: "Fr", given: "1", expected: "1" },
      { at: start + 42000, module: "geld", ladder: 1, skill: "count-fr", correct: true, mode: "train", stage: "geld", task: "Fr", given: "2", expected: "2" },
      { at: start + 44000, module: "geld", ladder: 1, skill: "count-fr", correct: false, mode: "train", stage: "geld", task: "Fr", given: "3", expected: "4" },
      { at: start + 46000, module: "geld", ladder: 1, skill: "count-fr", correct: true, mode: "train", stage: "geld", task: "Fr", given: "5", expected: "5" },
      { at: start + 100000, module: "rechnen", ladder: 1, skill: "add-nocross", correct: true, mode: "train", stage: "rechnen", task: "2+2", given: "4", expected: "4" },
      { at: start + 102000, module: "geld", ladder: 1, skill: "pay-fr", correct: true, mode: "train", stage: "geld", task: "zahlen", given: "1", expected: "1" },
      { at: start + 104000, module: "rechnen", ladder: 1, skill: "sub-nocross", correct: false, mode: "train", stage: "minus", task: "5-2", given: "1", expected: "3" },
      { at: start + 106000, module: "stellenwert", ladder: 1, skill: "read-rods", correct: true, mode: "train", stage: "stellenwert", task: "23", given: "23", expected: "23" },
      { at: start + 180000, module: "rechnen", ladder: 1, skill: "add-cross", correct: true, mode: "race", stage: "rechnen", task: "8+5", given: "13", expected: "13" },
      { at: start + 182000, module: "rechnen", ladder: 1, skill: "add-cross", correct: true, mode: "race", stage: "rechnen", task: "9+6", given: "15", expected: "15" },
      { at: start + 184000, module: "rechnen", ladder: 1, skill: "add-tens", correct: false, mode: "race", stage: "rechnen", task: "20+10", given: "20", expected: "30" },
      { at: start + 186000, module: "rechnen", ladder: 1, skill: "add-nocross", correct: true, mode: "race", stage: "rechnen", task: "1+1", given: "2", expected: "2" },
      { at: start + 188000, module: "rechnen", ladder: 1, skill: "add-nocross", correct: true, mode: "race", stage: "rechnen", task: "2+3", given: "5", expected: "5" },
      { at: start + 190000, module: "rechnen", ladder: 1, skill: "add-cross", correct: true, mode: "race", stage: "rechnen", task: "7+6", given: "13", expected: "13" },
      { at: start + 192000, module: "rechnen", ladder: 1, skill: "add-tens", correct: true, mode: "race", stage: "rechnen", task: "10+10", given: "20", expected: "20" },
      { at: start + 194000, module: "rechnen", ladder: 1, skill: "add-cross", correct: true, mode: "race", stage: "rechnen", task: "8+8", given: "16", expected: "16" },
      { at: start + 196000, module: "rechnen", ladder: 1, skill: "add-nocross", correct: false, mode: "race", stage: "rechnen", task: "4+4", given: "7", expected: "8" },
      { at: start + 198000, module: "rechnen", ladder: 1, skill: "add-cross", correct: true, mode: "race", stage: "rechnen", task: "9+4", given: "13", expected: "13" },
    ],
  };
  const cleaned = sanitizeProgress(old);
  assert.equal(cleaned.roundLog.length, 0);
  const geldTrain = roundsForStage(cleaned, "geld").filter((row) => row.mode === "train");
  const geldOnly = geldTrain.find((row) => row.total === 4);
  const geldMixed = geldTrain.find((row) => row.mixed);
  assert.equal(geldOnly.correct, 3);
  assert.equal(geldOnly.total, 4);
  assert.equal(geldMixed.correct, 1);
  assert.equal(geldMixed.total, 1);
  const mixedPlus = roundsForStage(cleaned, "rechnen").find((row) => row.mode === "train");
  assert.equal(mixedPlus.correct, 1);
  assert.equal(mixedPlus.total, 1);
  assert.equal(mixedPlus.mixed, true);
  const minus = roundsForStage(cleaned, "minus").find((row) => row.mode === "train");
  assert.equal(minus.correct, 0);
  assert.equal(minus.total, 1);
  const race = roundsForStage(cleaned, "rechnen").find((row) => row.mode === "race");
  assert.equal(race.correct, 8);
  assert.equal(race.total, 10);
  assert.equal(roundsForStage(cleaned, "minus").some((row) => row.mode === "race"), false);
  const berg = roundsForStage(cleaned, "geld").find((row) => row.mode === "berg");
  assert.equal(berg.correct, 13);
  assert.equal(berg.total, 15);
  const lesenRace = roundsForStage(cleaned, "lesen").find((row) => row.mode === "race");
  assert.equal(lesenRace.correct, 9);
  assert.equal(lesenRace.total, 10);
  const notes = unassignedStageNotes(cleaned, "rechnen");
  assert.equal(notes.length, 1);
  assert.match(notes[0], /nicht sicher/);
  assert.equal(unassignedStageNotes(cleaned, "lesen").length, 0);
});

test("recorded rounds are not counted twice with rebuilt sessions or answers", () => {
  const progress = freshProgress(NOW);
  addAnswers(progress, [
    { at: NOW - 8000, module: "sprung", stage: "sprung", mode: "train", skill: "jump-up", correct: true, round: "rdup1" },
    { at: NOW - 4000, module: "sprung", stage: "sprung", mode: "train", skill: "jump-up", correct: false, round: "rdup1" },
  ]);
  noteSession(progress, { at: NOW, ms: 10000, module: "sprung", mode: "train", correct: 1, total: 2 });
  noteRound(progress, {
    id: "rdup1",
    startedAt: NOW - 10000,
    at: NOW,
    mode: "train",
    module: "sprung",
    stage: "sprung",
    planned: 2,
    answered: 2,
    correct: 1,
    finished: true,
    byStage: { sprung: { correct: 1, total: 2 } },
  });
  const rounds = roundsForStage(sanitizeProgress(JSON.parse(JSON.stringify(progress))), "sprung");
  assert.equal(rounds.length, 1);
  assert.equal(rounds[0].correct, 1);
  assert.equal(rounds[0].total, 2);
});

test("backup round trip keeps old fields and the new round log", () => {
  const progress = freshProgress(NOW);
  progress.nickname = "Fahrer";
  progress.points = 55;
  addAnswers(progress, [
    { at: NOW - 2000, module: "lesen", stage: "lesen", mode: "race", skill: "read-q", correct: true, round: "rback1" },
  ]);
  noteTest(progress, { module: "lesen", correct: 1, total: 10, at: NOW });
  noteRound(progress, {
    id: "rback1",
    startedAt: NOW - 5000,
    at: NOW,
    mode: "race",
    module: "lesen",
    stage: "lesen",
    planned: 10,
    answered: 1,
    correct: 1,
    finished: false,
    byStage: { lesen: { correct: 1, total: 1 } },
  });
  const payload = backupPayload(progress);
  const restored = readBackupText(JSON.stringify(payload));
  assert.equal(restored.nickname, "Fahrer");
  assert.equal(restored.points, progress.points);
  assert.equal(restored.answerLog.length, 1);
  assert.equal(restored.answerLog[0].round, "rback1");
  assert.equal(restored.roundLog.length, 1);
  assert.equal(restored.roundLog[0].finished, false);
  assert.equal(roundsForStage(restored, "lesen")[0].total, 1);
  const old = readBackupText(JSON.stringify(backupPayload(sanitizeProgress({
    v: 1,
    nickname: "Fahrer",
    points: 12,
    sessions: [{ at: NOW, ms: 4000, module: "laenge", mode: "train", correct: 3, total: 4 }],
  }))));
  assert.equal(old.points, 12);
  assert.equal(old.roundLog.length, 0);
  const rebuilt = roundsForStage(old, "laenge");
  assert.equal(rebuilt.length, 1);
  assert.equal(rebuilt[0].correct, 3);
  assert.equal(rebuilt[0].total, 4);
});

test("preview shows about five trainings and five races, then older rounds", () => {
  const rounds = [];
  for (let i = 0; i < 7; i++) {
    rounds.push({ at: NOW - i * 1000, mode: "train", correct: 1, total: 1, finished: true });
    rounds.push({ at: NOW - i * 1000 - 500, mode: "race", correct: 8, total: 10, finished: true });
  }
  rounds.sort((a, b) => b.at - a.at);
  const preview = previewStageRounds(rounds, false);
  assert.equal(preview.shown.filter((row) => row.mode === "train").length, 5);
  assert.equal(preview.shown.filter((row) => row.mode === "race").length, 5);
  assert.equal(preview.older, 4);
  assert.equal(previewStageRounds(rounds, true).shown.length, 14);
});
