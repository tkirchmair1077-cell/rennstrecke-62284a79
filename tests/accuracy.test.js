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
