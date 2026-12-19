import test from "node:test";
import assert from "node:assert/strict";

import { makeRng } from "../js/engine/rng.js";
import { TRACK } from "../js/engine/skills.js";
import { freshProgress, sanitizeProgress, wornJersey, helmetWorn } from "../js/engine/progress.js";
import { checkTask } from "../js/engine/tasks.js";
import { wallOk } from "../js/engine/mauern.js";
import { greedy, changeCents, splitCents } from "../js/engine/geld.js";
import {
  BERG_COUNT,
  TOUR_COUNT,
  bergWins,
  tourResult,
  generateBergetappe,
  generateLeTour,
  noteBerg,
  noteTour,
  bergJerseyCount,
} from "../js/engine/climb.js";

function answerOf(task) {
  if (task.type === "wall") return wallOk(task.grid);
  if (task.type === "pair" || task.unit === "pair") {
    return checkTask(task, { a: String(task.answerA), b: String(task.answerB), coins: task.solution, itemId: task.items?.[0]?.id });
  }
  if (task.type === "choice" || task.type === "pick" || task.type === "audit") {
    return checkTask(task, { choice: task.answer, value: task.real != null ? String(task.real) : undefined });
  }
  if (task.type === "build") return checkTask(task, { tens: task.answerA, ones: task.answerB });
  if (task.type === "pay") {
    return checkTask(task, { coins: task.solution });
  }
  if (task.type === "shop") {
    const affordable = (task.items || []).filter((it) => it.cents <= task.budgetCents);
    if (!affordable.length) return false;
    return affordable.every((item) => {
      if (task.mode === "exact") {
        const coins = greedy(item.cents, task.bank);
        return Boolean(coins) && checkTask(task, { itemId: item.id, coins });
      }
      const change = changeCents(task.paidCents, item.cents);
      if (change == null) return false;
      if (task.unit === "fr") return checkTask(task, { itemId: item.id, value: String(change / 100) });
      const parts = splitCents(change);
      return checkTask(task, { itemId: item.id, a: String(parts.fr), b: String(parts.rp) });
    });
  }
  if (task.answer != null) return checkTask(task, { value: String(task.answer) });
  return false;
}

test("Bergetappe awards the polka jersey strictly above 85 percent", () => {
  assert.equal(bergWins(12, 15), false);
  assert.equal(12 / 15 > 0.85, false);
  assert.equal(bergWins(13, 15), true);
  assert.equal(13 / 15 > 0.85, true);
  assert.equal(bergWins(15, 15), true);
  assert.equal(bergWins(0, 15), false);
});

test("Bergetappe builds 15 tasks with non-decreasing difficulty on every stage", () => {
  const progress = freshProgress();
  for (const stop of TRACK) {
    for (let seed = 0; seed < 8; seed++) {
      const tasks = generateBergetappe(progress, stop.id, makeRng(`${stop.id}-${seed}`));
      assert.equal(tasks.length, BERG_COUNT, stop.id);
      assert.equal(tasks.length, 15);
      for (let i = 0; i < tasks.length; i++) {
        const task = tasks[i];
        assert.equal(task.climb, i + 1);
        assert.equal(typeof task.difficulty, "number");
        assert.equal(/ß/.test(String(task.prompt || "") + String(task.text || "")), false);
        assert.equal(answerOf(task), true, `${stop.id} task ${i + 1} ${task.skill} ${task.prompt}`);
        if (i > 0) {
          assert.ok(task.difficulty >= tasks[i - 1].difficulty, `${stop.id} difficulty dropped at ${i + 1}`);
        }
      }
      assert.ok(tasks[0].difficulty < tasks[tasks.length - 1].difficulty, `${stop.id} climb is not progressive`);
      if (stop.id === "minus" || stop.module === "sprung" || stop.module === "laenge" || stop.module === "fehler") {
        assert.ok(tasks.some((task) => task.op === "-" || task.op === "−" || task.skill?.includes("sub") || task.skill === "jump-down" || task.skill === "len-sub" || task.skill === "audit-sub"), `${stop.id} needs subtraction`);
      }
    }
  }
});

test("Le Tour placement is strict at 75, 80 and 90 percent", () => {
  assert.equal(tourResult(18, 25).place, 0);
  assert.equal(18 / 25 > 0.75, false);
  assert.equal(tourResult(19, 25).place, 3);
  assert.equal(19 / 25 > 0.75, true);
  assert.equal(tourResult(20, 25).place, 3);
  assert.equal(20 / 25 > 0.8, false);
  assert.equal(tourResult(21, 25).place, 2);
  assert.equal(21 / 25 > 0.8, true);
  assert.equal(tourResult(22, 25).place, 2);
  assert.equal(22 / 25 > 0.9, false);
  assert.equal(tourResult(23, 25).place, 1);
  assert.equal(23 / 25 > 0.9, true);
  assert.equal(tourResult(24, 25).place, 1);
  assert.equal(tourResult(25, 25).place, 1);
  assert.equal(tourResult(23, 25).gelbesTrikot, true);
  assert.equal(tourResult(23, 25).gelberHelm, true);
  assert.equal(tourResult(22, 25).gelbesTrikot, false);
  assert.equal(tourResult(19, 25).gelberHelm, false);
});

test("Le Tour samples 25 medium or hard tasks across the stages", () => {
  const progress = freshProgress();
  for (let seed = 0; seed < 12; seed++) {
    const tasks = generateLeTour(progress, makeRng(`tour-${seed}`));
    assert.equal(tasks.length, TOUR_COUNT);
    assert.equal(tasks.length, 25);
    const stages = new Set(tasks.map((task) => task.stage));
    assert.ok(stages.size >= 8, `spread ${[...stages]}`);
    for (const task of tasks) {
      assert.ok(task.tourBand === "medium" || task.tourBand === "hard", task.tourBand);
      assert.equal(task.race, true);
      assert.equal(/ß/.test(String(task.prompt || "") + String(task.text || "")), false);
      assert.equal(answerOf(task), true, `${task.stage} ${task.skill} ${task.prompt}`);
    }
    assert.ok(tasks.some((task) => task.op === "-" || task.op === "−" || String(task.skill || "").includes("sub") || task.skill === "jump-down" || task.skill === "len-sub"));
  }
});

test("old rennstrecke-progress-v1 saves stay intact and new awards persist", () => {
  const old = {
    v: 1,
    nickname: "Luz",
    points: 87,
    jerseys: ["climber", "leader"],
    medals: { rechnen: "bronze" },
    bestCorrect: { rechnen: 7 },
    tests: [{ at: 1700000000000, module: "rechnen", correct: 7, total: 10, place: 2, medal: "silver" }],
    skills: {
      "add-nocross": { level: 2, recent: [true], seen: 4, correct: 3, timeMs: 1000 },
    },
    ladderReached: { rechnen: 2, mauern: 1, stellenwert: 1, geld: 1 },
  };
  const cleaned = sanitizeProgress(old);
  assert.equal(cleaned.nickname, "Luz");
  assert.equal(cleaned.points, 87);
  assert.deepEqual(cleaned.jerseys, ["climber", "leader"]);
  assert.equal(cleaned.medals.rechnen, "bronze");
  assert.equal(cleaned.bestCorrect.rechnen, 7);
  assert.equal(cleaned.ladderReached.rechnen, 2);
  assert.equal(cleaned.skills["add-nocross"].level, 2);
  assert.deepEqual(cleaned.bergJerseys, {});
  assert.equal(cleaned.leTourBestPlace, 0);
  assert.equal(cleaned.gelbesTrikot, false);
  assert.equal(cleaned.gelberHelm, false);

  const progress = freshProgress();
  progress.points = 40;
  const lose = noteBerg(progress, { stage: "rechnen", module: "rechnen", correct: 12, total: 15 });
  assert.equal(lose.won, false);
  assert.equal(progress.bergJerseys.rechnen, undefined);
  const win = noteBerg(progress, { stage: "rechnen", module: "rechnen", correct: 13, total: 15 });
  assert.equal(win.won, true);
  assert.equal(progress.bergJerseys.rechnen, true);
  assert.equal(progress.bergBest.rechnen, 13);
  assert.equal(bergJerseyCount(progress), 1);

  const third = noteTour(progress, { correct: 19, total: 25 });
  assert.equal(third.place, 3);
  assert.equal(progress.leTourBestPlace, 3);
  assert.equal(progress.gelbesTrikot, false);
  const second = noteTour(progress, { correct: 21, total: 25 });
  assert.equal(second.place, 2);
  assert.equal(progress.leTourBestPlace, 2);
  const first = noteTour(progress, { correct: 23, total: 25 });
  assert.equal(first.place, 1);
  assert.equal(progress.leTourBestPlace, 1);
  assert.equal(progress.gelbesTrikot, true);
  assert.equal(progress.gelberHelm, true);
  assert.equal(wornJersey(progress), "yellow");
  assert.equal(helmetWorn(progress), "yellow");

  const saved = sanitizeProgress(JSON.parse(JSON.stringify(progress)));
  assert.equal(saved.bergJerseys.rechnen, true);
  assert.equal(saved.bergBest.rechnen, 13);
  assert.equal(saved.leTourBestPlace, 1);
  assert.equal(saved.leTourBestCorrect, 23);
  assert.equal(saved.gelbesTrikot, true);
  assert.equal(saved.gelberHelm, true);
  assert.equal(saved.points, progress.points);
  const again = sanitizeProgress(old);
  assert.equal(again.points, 87);
  assert.equal(again.jerseys.includes("leader"), true);
});
