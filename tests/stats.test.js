import test from "node:test";
import assert from "node:assert/strict";
import { summarize, byStage, byStageLevel, dailySeries, recentWrong, startOfDay, addDays } from "../js/engine/stats.js";
import { freshProgress, noteAnswer, sanitizeProgress } from "../js/engine/progress.js";

const NOW = new Date(2026, 11, 9, 15, 0, 0).getTime();

function atOffset(days, hour = 12) {
  const d = new Date(NOW);
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.getTime();
}

function row(partial) {
  return {
    at: NOW,
    module: "rechnen",
    ladder: 1,
    skill: "add-nocross",
    correct: true,
    task: "2 + 2 =",
    given: "4",
    expected: "4",
    ...partial,
  };
}

test("totals split today, last 7 days and all time", () => {
  const answers = [
    row({ at: atOffset(0), correct: true }),
    row({ at: atOffset(0, 8), correct: false }),
    row({ at: atOffset(-6), correct: true }),
    row({ at: atOffset(-7), correct: false }),
    row({ at: atOffset(-20), correct: true }),
  ];
  const stats = summarize(answers, NOW);
  assert.deepEqual(stats.today, { total: 2, correct: 1, wrong: 1, pct: 0.5 });
  assert.deepEqual(stats.week, { total: 3, correct: 2, wrong: 1, pct: 2 / 3 });
  assert.equal(stats.all.total, 5);
  assert.equal(stats.all.correct, 3);
  assert.equal(stats.all.wrong, 2);
  assert.equal(stats.all.pct, 0.6);
  assert.equal(summarize([], NOW).all.pct, null);
  const today0 = startOfDay(NOW);
  assert.ok(atOffset(-6) >= addDays(today0, -6));
  assert.ok(atOffset(-7) < addDays(today0, -6));
});

test("stage and Stufe counts keep a share correct", () => {
  const answers = [
    row({ module: "rechnen", ladder: 1, correct: true }),
    row({ module: "rechnen", ladder: 1, correct: false }),
    row({ module: "rechnen", ladder: 2, correct: true }),
    row({ module: "geld", ladder: 3, correct: false }),
  ];
  const stages = byStage(answers);
  const rechnen = stages.find((item) => item.module === "rechnen");
  const geld = stages.find((item) => item.module === "geld");
  const walls = stages.find((item) => item.module === "mauern");
  assert.equal(rechnen.correct, 2);
  assert.equal(rechnen.wrong, 1);
  assert.equal(rechnen.pct, 2 / 3);
  assert.equal(geld.wrong, 1);
  assert.equal(walls.total, 0);
  assert.equal(walls.pct, null);
  const levels = byStageLevel(answers);
  assert.deepEqual(levels.map((item) => [item.module, item.ladder, item.correct, item.wrong]), [
    ["rechnen", 1, 1, 1],
    ["rechnen", 2, 1, 0],
    ["geld", 3, 0, 1],
  ]);
});

test("14 day chart includes empty days and recent wrong answers are newest first", () => {
  const answers = [
    row({ at: atOffset(-13), correct: false, task: "alt", given: "1", expected: "2" }),
    row({ at: atOffset(-1), correct: true, task: "neu richtig" }),
    row({ at: atOffset(0), correct: false, task: "heute", given: "9", expected: "8" }),
    row({ at: atOffset(-20), correct: false, task: "zu alt" }),
  ];
  const days = dailySeries(answers, NOW, 14);
  assert.equal(days.length, 14);
  assert.equal(days[0].wrong, 1);
  assert.equal(days[0].correct, 0);
  assert.equal(days[13].wrong, 1);
  assert.equal(days[12].correct, 1);
  assert.equal(days[5].total, 0);
  const wrong = recentWrong(answers, 20);
  assert.deepEqual(wrong.map((item) => item.task), ["heute", "alt", "zu alt"]);
  assert.equal(recentWrong(answers, 1)[0].task, "heute");
});

test("answer log is capped, exported through sanitize, and keeps aggregates", () => {
  const progress = freshProgress();
  for (let i = 0; i < 2005; i++) {
    noteAnswer(progress, "count-fr", i % 2 === 0, 10, {
      ladder: 1,
      module: "geld",
      task: `Aufgabe ${i}`,
      given: "1",
      expected: "2",
      at: NOW + i,
    });
  }
  assert.equal(progress.answerLog.length, 2000);
  assert.equal(progress.answerLog[0].task, "Aufgabe 5");
  assert.equal(progress.answerLog.at(-1).task, "Aufgabe 2004");
  assert.equal(progress.skills["count-fr"].seen, 2005);
  assert.equal(progress.skills["count-fr"].correct, 1003);
  const restored = sanitizeProgress(JSON.parse(JSON.stringify(progress)));
  assert.equal(restored.answerLog.length, 2000);
  assert.equal(restored.answerLog.at(-1).expected, "2");
  assert.equal(restored.skills["count-fr"].seen, 2005);
  const junk = sanitizeProgress({ answerLog: [{ task: "<b>Hallo</b>", module: "nope", correct: 1, ladder: 99 }] });
  assert.equal(junk.answerLog[0].module, "rechnen");
  assert.equal(junk.answerLog[0].ladder, 8);
  assert.equal(junk.answerLog[0].task.includes("<"), false);
});
