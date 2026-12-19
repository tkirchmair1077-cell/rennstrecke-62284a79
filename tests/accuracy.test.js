import test from "node:test";
import assert from "node:assert/strict";
import {
  accuracyPercent,
  accuracyTone,
  formatStageAccuracy,
  reconstructStageAcc,
  stageAccuracy,
} from "../js/engine/stats.js";
import { freshProgress, noteAnswer, sanitizeProgress } from "../js/engine/progress.js";

test("ampel thresholds use the exact ratio and stay neutral without answers", () => {
  assert.equal(accuracyTone(0, 0), "neutral");
  assert.equal(formatStageAccuracy(0, 0), "–");
  assert.equal(accuracyPercent(0, 0), null);

  assert.equal(accuracyTone(69, 100), "red");
  assert.equal(accuracyTone(699, 1000), "red");
  assert.ok(Math.abs(accuracyPercent(699, 1000) - 69.9) < 1e-9);
  assert.equal(formatStageAccuracy(699, 1000), "69.9 %");

  assert.equal(accuracyTone(70, 100), "yellow");
  assert.equal(accuracyTone(700, 1000), "yellow");
  assert.equal(accuracyPercent(700, 1000), 70);
  assert.equal(formatStageAccuracy(700, 1000), "70 %");
  assert.equal(accuracyTone(78, 100), "yellow");
  assert.equal(accuracyTone(85, 100), "yellow");
  assert.equal(accuracyTone(850, 1000), "yellow");
  assert.equal(accuracyPercent(850, 1000), 85);
  assert.equal(formatStageAccuracy(85, 100), "85 %");

  assert.equal(accuracyTone(851, 1000), "green");
  assert.ok(Math.abs(accuracyPercent(851, 1000) - 85.1) < 1e-9);
  assert.equal(formatStageAccuracy(851, 1000), "85.1 %");
  assert.equal(accuracyTone(86, 100), "green");
  assert.equal(accuracyTone(100, 100), "green");
});

test("training stays separate from rennen and bergetappe counts as rennen", () => {
  const progress = freshProgress();
  noteAnswer(progress, "add-nocross", true, 10, { module: "rechnen", stage: "rechnen", mode: "train" });
  noteAnswer(progress, "add-nocross", false, 10, { module: "rechnen", stage: "rechnen", mode: "train" });
  noteAnswer(progress, "add-cross", true, 10, { module: "rechnen", stage: "rechnen", mode: "race" });
  noteAnswer(progress, "add-cross", true, 10, { module: "rechnen", stage: "rechnen", mode: "berg" });
  noteAnswer(progress, "add-cross", false, 10, { module: "rechnen", stage: "rechnen", mode: "berg" });
  noteAnswer(progress, "sub-nocross", true, 10, { module: "rechnen", stage: "minus", mode: "race" });
  noteAnswer(progress, "count-fr", true, 10, { module: "geld", stage: "tour", mode: "tour" });

  const acc = stageAccuracy(progress);
  assert.deepEqual(acc.rechnen.train, { correct: 1, total: 2 });
  assert.deepEqual(acc.rechnen.race, { correct: 2, total: 3 });
  assert.deepEqual(acc.minus.race, { correct: 1, total: 1 });
  assert.equal(acc.minus.train.total, 0);
  assert.deepEqual(acc.tour.race, { correct: 1, total: 1 });
  assert.equal(acc.geld.race.total, 0);
  assert.equal(progress.answerLog.at(-2).mode, "race");
  assert.equal(progress.answerLog.at(-1).mode, "tour");
});

test("old rennstrecke-progress-v1 payloads reconstruct training and rennen", () => {
  const now = 1_700_000_000_000;
  const old = {
    v: 1,
    nickname: "Luz",
    points: 40,
    skills: {
      "add-nocross": { level: 1, recent: [true, false], seen: 2, correct: 1, timeMs: 20 },
    },
    sessions: [
      { at: now + 5000, ms: 4000, module: "rechnen", mode: "train", correct: 1, total: 2 },
      { at: now + 20000, ms: 8000, module: "rechnen", mode: "race", correct: 8, total: 10 },
      { at: now + 40000, ms: 9000, module: "rechnen", mode: "berg", correct: 13, total: 15 },
    ],
    tests: [{ at: now + 20000, module: "geld", correct: 9, total: 10, place: 1, medal: "gold" }],
    bergRuns: [{ at: now + 40000, stage: "rechnen", module: "rechnen", correct: 13, total: 15, won: true }],
    leTourRuns: [{ at: now + 20 * 60 * 1000, correct: 20, total: 25, place: 3 }],
    answerLog: [
      { at: now + 2000, module: "rechnen", ladder: 1, skill: "add-nocross", correct: true, task: "2 + 2 =", given: "4", expected: "4" },
      { at: now + 4000, module: "rechnen", ladder: 1, skill: "add-nocross", correct: false, task: "3 + 3 =", given: "5", expected: "6" },
      { at: now + 14000, module: "rechnen", ladder: 1, skill: "add-cross", correct: true, task: "8 + 5 =", given: "13", expected: "13" },
      { at: now + 18000, module: "rechnen", ladder: 1, skill: "add-cross", correct: true, task: "9 + 6 =", given: "15", expected: "15" },
      { at: now + 33000, module: "rechnen", ladder: 1, skill: "add-tens", correct: true, task: "20 + 10 =", given: "30", expected: "30" },
      { at: now + 36000, module: "rechnen", ladder: 1, skill: "add-tens", correct: false, task: "30 + 10 =", given: "20", expected: "40" },
      { at: now + 50000, module: "rechnen", ladder: 1, skill: "sub-nocross", correct: true, task: "9 - 4 =", given: "5", expected: "5" },
    ],
  };

  const cleaned = sanitizeProgress(old);
  assert.equal(cleaned.nickname, "Luz");
  assert.equal(cleaned.points, 40);
  assert.equal(cleaned.answerLog.length, 7);
  assert.equal(cleaned.stageAcc.rechnen.train.total, 2);
  assert.equal(cleaned.stageAcc.rechnen.train.correct, 1);
  assert.equal(cleaned.stageAcc.rechnen.race.total, 4);
  assert.equal(cleaned.stageAcc.rechnen.race.correct, 3);
  assert.equal(cleaned.stageAcc.minus.train.total, 1);
  assert.equal(cleaned.stageAcc.geld.race.correct, 9);
  assert.equal(cleaned.stageAcc.geld.race.total, 10);
  assert.equal(cleaned.stageAcc.tour.race.correct, 20);
  assert.equal(cleaned.stageAcc.tour.race.total, 25);

  const again = sanitizeProgress(JSON.parse(JSON.stringify(cleaned)));
  assert.deepEqual(again.stageAcc.rechnen, cleaned.stageAcc.rechnen);
  assert.deepEqual(again.stageAcc.tour, cleaned.stageAcc.tour);

  const reconstructed = reconstructStageAcc(sanitizeProgress({ ...old, stageAcc: undefined }));
  assert.equal(reconstructed.rechnen.race.total, 4);
});

test("MVP saves without answerLog still show training and race percentages", () => {
  // Shape written by the first Rennstrecke MVP: skills, tests, sessions, bestCorrect.
  const mvp = {
    v: 1,
    nickname: "Fahrer",
    points: 120,
    medals: { rechnen: "silver", geld: "gold" },
    bestCorrect: { rechnen: 8, geld: 9 },
    skills: {
      "add-nocross": { level: 2, recent: [true, true, false, true], seen: 20, correct: 17, timeMs: 2000 },
      "sub-nocross": { level: 1, recent: [true, false], seen: 10, correct: 6, timeMs: 900 },
      "count-fr": { level: 2, recent: [true, true], seen: 12, correct: 11, timeMs: 800 },
    },
    tests: [
      { at: 1700000001000, module: "rechnen", correct: 8, total: 10, place: 2, medal: "silver" },
      { at: 1700000002000, module: "geld", correct: 9, total: 10, place: 1, medal: "gold" },
    ],
    sessions: [
      { at: 1700000000000, ms: 8000, module: "rechnen", mode: "train", correct: 7, total: 8 },
      { at: 1700000001000, ms: 9000, module: "rechnen", mode: "race", correct: 8, total: 10 },
      { at: 1700000002000, ms: 7000, module: "geld", mode: "race", correct: 9, total: 10 },
    ],
  };
  const cleaned = sanitizeProgress(mvp);
  assert.equal(cleaned.stageAcc.rechnen.race.total, 10);
  assert.equal(cleaned.stageAcc.rechnen.race.correct, 8);
  assert.equal(cleaned.stageAcc.minus.race.total, 10);
  assert.equal(formatStageAccuracy(cleaned.stageAcc.rechnen.race.correct, cleaned.stageAcc.rechnen.race.total), "80 %");
  assert.equal(accuracyTone(cleaned.stageAcc.rechnen.race.correct, cleaned.stageAcc.rechnen.race.total), "yellow");
  assert.ok(cleaned.stageAcc.rechnen.train.total > 0);
  assert.notEqual(formatStageAccuracy(cleaned.stageAcc.rechnen.train.correct, cleaned.stageAcc.rechnen.train.total), "–");
  assert.equal(cleaned.stageAcc.minus.train.correct, 6);
  assert.equal(cleaned.stageAcc.minus.train.total, 10);
  assert.equal(formatStageAccuracy(cleaned.stageAcc.minus.train.correct, cleaned.stageAcc.minus.train.total), "60 %");
  assert.equal(accuracyTone(cleaned.stageAcc.minus.train.correct, cleaned.stageAcc.minus.train.total), "red");
  assert.equal(cleaned.stageAcc.geld.race.correct, 9);
  assert.equal(accuracyTone(cleaned.stageAcc.geld.race.correct, cleaned.stageAcc.geld.race.total), "green");
  assert.notEqual(formatStageAccuracy(cleaned.stageAcc.geld.train.correct, cleaned.stageAcc.geld.train.total), "–");
  assert.equal(accuracyTone(cleaned.stageAcc.geld.train.correct, cleaned.stageAcc.geld.train.total), "green");
  assert.equal(stageAccuracy(cleaned).geld.race.total, 10);
});

test("ladder-era saves use lanes and ladderLog when Stufe 2 answers never incremented skills.seen", () => {
  const ladderEra = {
    v: 1,
    points: 80,
    skills: {
      "add-nocross": { level: 3, recent: [true], seen: 4, correct: 3, timeMs: 400 },
    },
    ladderReached: { rechnen: 2 },
    ladderLog: {
      rechnen: {
        1: { recent: [true, true, false, true], seen: 4, correct: 3 },
        2: { recent: [true, true, true, false], seen: 16, correct: 14 },
      },
    },
    lanes: {
      "add-nocross@2": { recent: [true, true, false], seen: 16, correct: 14 },
    },
    tests: [{ at: 1700000100000, module: "rechnen", correct: 9, total: 10, place: 1, medal: "gold" }],
    bestCorrect: { rechnen: 9 },
    sessions: [
      { at: 1700000090000, ms: 6000, module: "rechnen", mode: "train", correct: 7, total: 8 },
      { at: 1700000100000, ms: 8000, module: "rechnen", mode: "race", correct: 9, total: 10 },
    ],
  };
  const cleaned = sanitizeProgress(ladderEra);
  assert.ok(cleaned.stageAcc.rechnen.train.total >= 10);
  assert.equal(cleaned.stageAcc.rechnen.race.correct, 9);
  assert.equal(cleaned.stageAcc.rechnen.race.total, 10);
  assert.equal(accuracyTone(cleaned.stageAcc.rechnen.race.correct, cleaned.stageAcc.rechnen.race.total), "green");
  assert.notEqual(formatStageAccuracy(cleaned.stageAcc.rechnen.train.correct, cleaned.stageAcc.rechnen.train.total), "–");
});

test("v9 berg and tour history fills race stats, and empty v10 stageAcc is rebuilt", () => {
  const v9 = {
    v: 1,
    points: 200,
    skills: {
      "clock-hour": { level: 1, recent: [true, true, true], seen: 10, correct: 9, timeMs: 500 },
    },
    tests: [{ at: 1700000200000, module: "zeit", correct: 7, total: 10, place: 2, medal: "silver" }],
    bergRuns: [{ at: 1700000210000, stage: "zeit", module: "zeit", correct: 13, total: 15, won: true }],
    bergBest: { zeit: 13 },
    leTourRuns: [{ at: 1700000220000, correct: 18, total: 25, place: 0 }],
    leTourBestCorrect: 18,
    sessions: [
      { at: 1700000200000, ms: 8000, module: "zeit", mode: "race", correct: 7, total: 10 },
      { at: 1700000210000, ms: 9000, module: "zeit", mode: "berg", correct: 13, total: 15 },
      { at: 1700000220000, ms: 12000, module: "mix", mode: "tour", correct: 18, total: 25 },
    ],
    answerLog: [
      { at: 1699999000000, module: "zeit", ladder: 1, skill: "clock-hour", correct: true, task: "Uhr", given: "3", expected: "3" },
      { at: 1699999001000, module: "zeit", ladder: 1, skill: "clock-hour", correct: true, task: "Uhr", given: "4", expected: "4" },
      { at: 1699999002000, module: "zeit", ladder: 1, skill: "clock-hour", correct: false, task: "Uhr", given: "5", expected: "6" },
    ],
  };
  const cleaned = sanitizeProgress(v9);
  assert.equal(cleaned.stageAcc.zeit.train.total, 3);
  assert.equal(cleaned.stageAcc.zeit.race.total, 25);
  assert.equal(cleaned.stageAcc.zeit.race.correct, 20);
  assert.equal(formatStageAccuracy(cleaned.stageAcc.zeit.race.correct, cleaned.stageAcc.zeit.race.total), "80 %");
  assert.equal(accuracyTone(cleaned.stageAcc.zeit.race.correct, cleaned.stageAcc.zeit.race.total), "yellow");
  assert.equal(cleaned.stageAcc.tour.race.correct, 18);
  assert.equal(cleaned.stageAcc.tour.race.total, 25);
  assert.equal(accuracyTone(18, 25), "yellow");

  const frozen = sanitizeProgress({
    ...v9,
    stageAcc: {
      zeit: { train: { correct: 0, total: 0 }, race: { correct: 0, total: 0 } },
      tour: { race: { correct: 0, total: 0 } },
    },
  });
  assert.equal(frozen.stageAcc.zeit.race.total, 25);
  assert.equal(formatStageAccuracy(frozen.stageAcc.zeit.train.correct, frozen.stageAcc.zeit.train.total), "66.7 %");
  assert.equal(accuracyTone(frozen.stageAcc.zeit.train.correct, frozen.stageAcc.zeit.train.total), "red");
  assert.equal(frozen.stageAcc.tour.race.total, 25);
});
