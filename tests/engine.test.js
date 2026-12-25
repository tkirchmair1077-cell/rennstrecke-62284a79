import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { makeRng } from "../js/engine/rng.js";
import { SKILLS, MODULES } from "../js/engine/skills.js";
import { crossesAdd, crossesSub, validArith, generateRechnen } from "../js/engine/rechnen.js";
import { generateWall, wallOk, canFill, checkBrick, emptyCells, subtractionOf, wallSolvable } from "../js/engine/mauern.js";
import { canonical, valueOf, checkBuild, generateStellenwert, sameValue } from "../js/engine/stellenwert.js";
import {
  moneyValue,
  formatMoney,
  greedy,
  changeCents,
  splitCents,
  generateGeld,
  checkGeld,
  PIECES,
} from "../js/engine/geld.js";
import {
  freshProgress,
  isWeak,
  planSkills,
  mixCounts,
  noteAnswer,
  placeFor,
  rappenUnlocked,
  sanitizeProgress,
  activeLadder,
  setLadder,
  clearLadderPin,
  isWeakAt,
  helmetFor,
  noteTest,
  wornJersey,
} from "../js/engine/progress.js";
import { generateTask, generateSession, generateRace, checkTask, checkWallBrick, parseWhole } from "../js/engine/tasks.js";
import { generateLadderTask, generateSubtractionWall, formatDecimalFrancs } from "../js/engine/ladder.js";
import { validMal } from "../js/engine/mal.js";
import { validZeit } from "../js/engine/zeit.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

test("mix is about half weak spots", () => {
  assert.deepEqual(mixCounts(8), { weak: 4, current: 2, review: 2 });
  assert.deepEqual(mixCounts(10), { weak: 5, current: 3, review: 2 });
});

test("place thresholds", () => {
  assert.equal(placeFor(10).medal, "gold");
  assert.equal(placeFor(9).place, 1);
  assert.equal(placeFor(8).medal, "silver");
  assert.equal(placeFor(7).place, 2);
  assert.equal(placeFor(6).medal, "bronze");
  assert.equal(placeFor(5).place, 3);
  assert.equal(placeFor(4).medal, "finisher");
  assert.equal(placeFor(0).label, "Ziel erreicht, weiter trainieren");
});

test("fresh sessions put about half the tasks on weak skills and include subtraction", () => {
  let weakHits = 0;
  let total = 0;
  let sessionsWithSub = 0;
  for (let s = 0; s < 80; s++) {
    const rng = makeRng(1000 + s);
    const progress = freshProgress();
    const ids = planSkills(progress, rng, { count: 8 });
    assert.equal(ids.length, 8);
    const weak = ids.filter((id) => isWeak(progress, id)).length;
    weakHits += weak;
    total += ids.length;
    if (ids.some((id) => SKILLS[id].op === "sub")) sessionsWithSub += 1;
    assert.ok(ids.some((id) => SKILLS[id].module === "mauern"));
    assert.ok(weak >= 4, `weak count ${weak}`);
  }
  const ratio = weakHits / total;
  assert.ok(ratio >= 0.45 && ratio <= 0.6, `ratio ${ratio}`);
  assert.equal(sessionsWithSub, 80);
});

test("rechnen race has 10 tasks and at least 4 subtraction skills", () => {
  const progress = freshProgress();
  for (let s = 0; s < 20; s++) {
    const rng = makeRng(50 + s);
    const ids = planSkills(progress, rng, { module: "rechnen", race: true, count: 10 });
    assert.equal(ids.length, 10);
    const subs = ids.filter((id) => SKILLS[id].op === "sub").length;
    assert.ok(subs >= 4, `subs ${subs}`);
    assert.ok(ids.every((id) => SKILLS[id].module === "rechnen"));
  }
});

test("arithmetic tasks add exactly two numbers and check answers", () => {
  const skills = Object.keys(SKILLS).filter((id) => SKILLS[id].module === "rechnen");
  for (const skill of skills) {
    for (const level of [1, 2, 3]) {
      for (let i = 0; i < 40; i++) {
        const rng = makeRng(`${skill}-${level}-${i}`);
        const task = generateRechnen(skill, level, rng);
        assert.equal(validArith(task), true, skill);
        assert.equal(task.operands.length, 2);
        assert.ok(task.result >= 0 && task.result <= 100);
        assert.equal(checkTask(task, { value: String(task.answer) }), true);
        assert.equal(checkTask(task, { value: String(task.answer + 1) }), false);
        assert.equal(checkTask(task, { value: "" }), false);
        assert.equal(checkTask(task, { value: "x" }), false);
        if (skill.includes("nocross") && task.op === "+") assert.equal(crossesAdd(task.a, task.b), false);
        if (skill === "add-cross") assert.equal(crossesAdd(task.a, task.b), true);
        if (skill === "sub-cross") assert.equal(crossesSub(task.a, task.b), true);
        if (skill === "sub-nocross") assert.equal(crossesSub(task.a, task.b), false);
        if (skill === "add-tens" || skill === "sub-tens") {
          assert.equal(task.a % 10, 0);
          assert.equal(task.b % 10, 0);
        }
        assert.equal(/ß/.test(task.prompt), false);
      }
    }
  }
});

test("number walls only sum two bricks and stay within 100", () => {
  for (const skill of ["wall-3", "wall-4"]) {
    for (const level of [1, 2, 3]) {
      for (let i = 0; i < 25; i++) {
        const rng = makeRng(`wall-${skill}-${level}-${i}`);
        const task = generateWall(skill, level, rng, {});
        assert.equal(wallOk(task.grid), true);
        assert.equal(task.grid.length, skill === "wall-4" ? 4 : 3);
        const filled = task.grid.map((row) => row.map(() => false));
        const open = emptyCells(task, filled);
        assert.ok(open.length >= 1);
        for (const [r, c] of open) {
          if (canFill(task, filled, r, c)) {
            assert.equal(checkBrick(task, r, c, task.grid[r][c]), true);
            assert.equal(checkWallBrick(task, r, c, task.grid[r][c]), true);
            assert.equal(checkBrick(task, r, c, task.grid[r][c] + 1), false);
          }
        }
        if (skill === "wall-4") {
          assert.equal(task.given.length, 4);
          for (const row of task.given) assert.equal(row.filter(Boolean).length, 1);
          assert.equal(wallSolvable(task), true);
        }
        const race = generateWall(skill, level, rng, { race: true });
        assert.equal(wallOk(race.grid), true);
        if (skill === "wall-4") {
          for (const row of race.given) assert.equal(row.filter(Boolean).length, 1);
          assert.equal(wallSolvable(race), true);
        } else {
          assert.equal(emptyCells(race, race.grid.map((row) => row.map(() => false))).length, 1);
        }
      }
    }
  }
});

test("place value rebundle and canonical build", () => {
  assert.deepEqual(canonical(47), { tens: 4, ones: 7 });
  assert.equal(valueOf(2, 13), 33);
  assert.equal(sameValue(33, 2, 13), true);
  assert.equal(checkBuild(33, 3, 3), true);
  assert.equal(checkBuild(33, 2, 13), false);
  assert.equal(checkBuild(47, 4, 7), true);

  for (const skill of ["read-rods", "split", "rebundle", "compare-num", "build"]) {
    for (const level of [1, 2, 3]) {
      for (let i = 0; i < 20; i++) {
        const rng = makeRng(`pv-${skill}-${level}-${i}`);
        const task = generateStellenwert(skill, level, rng);
        assert.equal(/ß/.test(task.prompt), false);
        if (task.type === "rods" || task.type === "rebundle") {
          assert.equal(valueOf(task.tens, task.ones), task.answer);
          assert.ok(task.answer <= 100);
          assert.equal(checkTask(task, { value: String(task.answer) }), true);
          assert.equal(checkTask(task, { value: String(task.answer + 3) }), false);
        }
        if (task.type === "rods" || task.type === "rebundle") {
          assert.ok(task.ones <= 10, `${skill} shows ${task.ones} loose ones`);
        }
        if (task.type === "rebundle") {
          assert.equal(task.ones, 10);
          assert.equal(task.answerA, canonical(task.answer).tens);
          assert.equal(task.answerB, canonical(task.answer).ones);
        }
        if (task.type === "choice") {
          assert.ok(task.left.ones <= 10 && task.right.ones <= 10);
        }
        if (task.type === "build") {
          assert.ok(task.startOnes <= 10);
        }
        if (task.type === "pair") {
          assert.equal(task.answerA * 10 + task.answerB, task.number);
          assert.equal(checkTask(task, { a: String(task.answerA), b: String(task.answerB) }), true);
          assert.equal(checkTask(task, { a: "1", b: "1" }), task.answerA === 1 && task.answerB === 1);
        }
        if (task.type === "build") {
          assert.equal(checkTask(task, { tens: task.answerA, ones: task.answerB }), true);
          assert.equal(checkBuild(task.target, task.answerA, task.answerB), true);
          assert.ok(task.startOnes <= 10);
        }
        if (task.type === "choice") {
          const lv = valueOf(task.left.tens, task.left.ones);
          const rv = valueOf(task.right.tens, task.right.ones);
          const expect = lv === rv ? "equal" : lv > rv ? "left" : "right";
          assert.equal(task.answer, expect);
          assert.equal(checkTask(task, { choice: task.answer }), true);
          assert.equal(checkTask(task, { choice: "nope" }), false);
        }
      }
    }
  }
  for (const level of [2, 3]) {
    for (let i = 0; i < 20; i++) {
      const task = generateLadderTask("stellenwert", level, makeRng(`bundle-ladder-${level}-${i}`));
      assert.ok(task.ones <= 10, `ladder ${level} has ${task.ones} ones`);
    }
  }
});

test("money count, pay, change, convert", () => {
  assert.equal(formatMoney(0), "0 Fr.");
  assert.equal(formatMoney(100), "1 Fr.");
  assert.equal(formatMoney(250), "2 Fr. 50 Rp.");
  assert.equal(formatMoney(5), "5 Rp.");
  assert.equal(formatMoney(320), "3 Fr. 20 Rp.");
  assert.equal(changeCents(1000, 400), 600);
  assert.equal(changeCents(200, 150), 50);
  assert.equal(changeCents(100, 250), null);
  assert.deepEqual(splitCents(250), { fr: 2, rp: 50 });
  assert.equal(moneyValue(["fr1", "rp50", "rp20"]), 170);
  const made = greedy(600, ["fr1", "fr2", "fr5"]);
  assert.equal(moneyValue(made), 600);
  assert.equal(greedy(80, ["rp10", "rp20", "rp50"]).reduce((s, id) => s + PIECES.find((p) => p.id === id).cents, 0), 80);
  assert.equal(greedy(3, ["fr1"]), null);

  const francSkills = ["recognize-fr", "count-fr", "pay-fr", "change-fr", "shop-fr", "compare-fr"];
  const rpSkills = ["recognize-rp", "count-rp", "convert-rp", "change-rp", "shop-rp"];
  for (const skill of [...francSkills, ...rpSkills]) {
    for (const level of [1, 2, 3]) {
      for (let i = 0; i < 12; i++) {
        const rng = makeRng(`geld-${skill}-${level}-${i}`);
        const task = generateGeld(skill, level, rng);
        assert.equal(/ß/.test(JSON.stringify(task.prompt)), false);
        assert.equal(/ß/.test(task.prompt), false);
        if (task.type === "pay") {
          assert.equal(moneyValue(task.solution), task.priceCents);
          assert.equal(checkGeld(task, { coins: task.solution }), true);
          assert.equal(checkGeld(task, { coins: [] }), false);
          assert.equal(checkGeld(task, { coins: [...task.solution, "fr1"] }), false);
        }
        if (task.type === "change" && task.unit === "fr") {
          assert.equal(task.answer * 100, changeCents(task.paidCents, task.priceCents));
          assert.equal(checkGeld(task, { value: task.answer }), true);
          assert.equal(checkGeld(task, { value: task.answer + 1 }), false);
        }
        if (task.type === "change" && task.unit === "pair") {
          const parts = splitCents(changeCents(task.paidCents, task.priceCents));
          assert.equal(task.answerA, parts.fr);
          assert.equal(task.answerB, parts.rp);
          assert.equal(checkGeld(task, { a: parts.fr, b: parts.rp }), true);
        }
        if (task.type === "count" && task.unit === "fr") {
          assert.equal(task.answer * 100, moneyValue(task.pieces));
          assert.equal(task.cents % 100, 0);
          assert.equal(checkGeld(task, { value: task.answer }), true);
        }
        if (task.type === "count" && task.unit === "pair") {
          assert.equal(task.answerA * 100 + task.answerB, moneyValue(task.pieces));
          assert.equal(checkGeld(task, { a: task.answerA, b: task.answerB }), true);
        }
        if (task.type === "recognize") {
          const cents = PIECES.find((p) => p.id === task.pieceId).cents;
          if (task.unit === "fr") assert.equal(task.answer, cents / 100);
          else assert.equal(task.answer, cents);
          assert.equal(checkGeld(task, { value: task.answer }), true);
        }
        if (task.type === "shop") {
          assert.ok(task.items.length >= 2);
          const affordable = task.items.filter((it) => it.cents <= task.budgetCents);
          const pricey = task.items.filter((it) => it.cents > task.budgetCents);
          assert.ok(affordable.length >= 1);
          assert.ok(pricey.length >= 1);
          const item = affordable[0];
          if (task.mode === "exact") {
            const coins = greedy(item.cents, task.bank);
            assert.ok(coins, `cannot pay ${item.cents} with ${task.bank}`);
            assert.equal(checkGeld(task, { itemId: item.id, coins }), true);
            assert.equal(checkGeld(task, { itemId: pricey[0].id, coins: greedy(pricey[0].cents, task.bank) || [] }), false);
          } else {
            const change = changeCents(task.paidCents, item.cents);
            assert.ok(change > 0);
            if (task.unit === "fr") {
              assert.equal(checkGeld(task, { itemId: item.id, value: change / 100 }), true);
            } else {
              const parts = splitCents(change);
              assert.equal(checkGeld(task, { itemId: item.id, a: parts.fr, b: parts.rp }), true);
            }
          }
        }
        if (task.type === "number") {
          assert.equal(checkGeld(task, { value: task.answer }), true);
          assert.equal(task.answer, task.fromCents);
        }
        if (task.type === "pair" && task.skill === "convert-rp") {
          assert.equal(task.answerA * 100 + task.answerB, task.fromCents);
          assert.equal(checkGeld(task, { a: task.answerA, b: task.answerB }), true);
        }
        if (task.type === "choice" && task.skill === "compare-fr") {
          const lc = moneyValue(task.left.pieces);
          const rc = moneyValue(task.right.pieces);
          const expect = lc === rc ? "equal" : lc > rc ? "left" : "right";
          assert.equal(task.answer, expect);
          assert.equal(checkGeld(task, { choice: task.answer }), true);
        }
      }
    }
  }
});

test("1 Fr. is 100 Rp. and half a franc is 50 Rp.", () => {
  const rng = makeRng(7);
  let sawHundred = false;
  for (let i = 0; i < 30; i++) {
    const task = generateGeld("convert-rp", 1, makeRng(i + 3));
    if (task.answer === 100) sawHundred = true;
  }
  assert.equal(sawHundred, true);
  const half = PIECES.find((p) => p.id === "rp50");
  assert.equal(half.cents, 50);
  assert.equal(half.label, "½ Fr.");
  assert.equal(rng.int(1, 1), 1);
});

test("rappen stays locked until francs are practised or a parent switches it on", () => {
  const progress = freshProgress();
  assert.equal(rappenUnlocked(progress), false);
  const ids = planSkills(progress, makeRng(1), { module: "geld", count: 8 });
  assert.ok(ids.every((id) => !SKILLS[id].rappen));
  for (let i = 0; i < 12; i++) noteAnswer(progress, "count-fr", true, 1000);
  assert.equal(rappenUnlocked(progress), true);
  const later = planSkills(progress, makeRng(2), { module: "geld", race: true, count: 10 });
  assert.ok(later.filter((id) => SKILLS[id].rappen).length >= 3);
  progress.rappenHide = true;
  assert.equal(rappenUnlocked(progress), false);
});

test("level moves after 4 of 5 correct and after 2 misses", () => {
  const progress = freshProgress();
  for (const ok of [true, true, true, true, false]) noteAnswer(progress, "add-cross", ok, 500);
  assert.equal(progress.skills["add-cross"].level, 2);
  noteAnswer(progress, "sub-cross", true, 100);
  noteAnswer(progress, "sub-cross", true, 100);
  progress.skills["sub-cross"].level = 2;
  noteAnswer(progress, "sub-cross", false, 100);
  noteAnswer(progress, "sub-cross", false, 100);
  assert.equal(progress.skills["sub-cross"].level, 1);
  noteAnswer(progress, "sub-cross", false, 100);
  noteAnswer(progress, "sub-cross", false, 100);
  assert.equal(progress.skills["sub-cross"].level, 1);
  assert.ok(progress.points > 0);
  assert.ok(progress.jerseys.includes("climber"));
});

test("leader jersey at level 3 and helmets follow points", () => {
  const progress = freshProgress();
  progress.skills["add-tens"] = {
    level: 2,
    recent: [],
    hitWindow: [true, true, true, true],
    missStreak: 0,
    seen: 8,
    correct: 8,
    pinned: false,
    timeMs: 0,
  };
  noteAnswer(progress, "add-tens", true, 100);
  assert.equal(progress.skills["add-tens"].level, 3);
  assert.ok(progress.jerseys.includes("leader"));
  assert.equal(helmetFor(0), "green");
  assert.equal(helmetFor(80), "blue");
  assert.equal(helmetFor(200), "orange");
  assert.equal(helmetFor(400), "gold");
});

test("sanitize drops junk and keeps a backup readable", () => {
  const progress = freshProgress();
  progress.nickname = "Mia";
  progress.points = 40;
  noteAnswer(progress, "read-rods", false, 1000);
  const cleaned = sanitizeProgress(JSON.parse(JSON.stringify(progress)));
  assert.equal(cleaned.nickname, "Mia");
  assert.equal(cleaned.points, progress.points);
  assert.equal(cleaned.skills["read-rods"].seen, 1);
  const nasty = sanitizeProgress({ nickname: "<b>Hallo</b>", points: -5, skills: { nope: { level: 9 } } });
  assert.equal(nasty.nickname, "bHallob");
  assert.equal(nasty.points, 0);
  assert.equal(nasty.skills.nope, undefined);
});

test("session and race generators return solvable tasks", () => {
  const progress = freshProgress();
  const session = generateSession(progress, makeRng(9), { count: 8 });
  assert.equal(session.length, 8);
  assert.ok(session.some((t) => t.module === "rechnen" && t.op === "-"));
  const race = generateRace(progress, "stellenwert", makeRng(11));
  assert.equal(race.length, 10);
  assert.ok(race.every((t) => t.race));
  assert.ok(race.filter((t) => t.module === "stellenwert").length >= 9);
  assert.ok(race.some((t) => t.op === "-"));
  const money = generateRace(progress, "geld", makeRng(12));
  assert.equal(money.length, 10);
  assert.ok(money.every((t) => !SKILLS[t.skill].rappen));
});

test("parseWhole rejects junk", () => {
  assert.equal(parseWhole("07"), 7);
  assert.equal(parseWhole(""), null);
  assert.equal(parseWhole("4 Fr."), null);
  assert.equal(parseWhole("-3"), null);
  assert.equal(parseWhole(12), 12);
});

test("missing-brick walls are solved with one subtraction of two numbers", () => {
  for (let i = 0; i < 40; i++) {
    const rng = makeRng(`subwall-${i}`);
    const task = generateSubtractionWall(rng, {});
    assert.equal(wallOk(task.grid), true);
    assert.equal(task.ladder, 3);
    const base = task.grid.length - 1;
    const hiddenBase = task.given[base].some((given) => !given);
    const hiddenUpper = task.given.slice(0, base).some((row) => row.some((given) => !given));
    assert.equal(hiddenBase, true);
    assert.equal(hiddenUpper, true);
    const filled = task.grid.map((row) => row.map(() => false));
    let guard = 0;
    while (emptyCells(task, filled).length && guard < 20) {
      const cell = emptyCells(task, filled).find(([r, c]) => canFill(task, filled, r, c));
      assert.ok(cell, "wall must stay solvable");
      const [r, c] = cell;
      if (r === base) {
        const sub = subtractionOf(task, r, c);
        assert.ok(sub);
        assert.equal(sub.parent - sub.sibling, task.grid[r][c]);
        assert.equal(sub.answer, task.grid[r][c]);
      } else {
        assert.equal(task.grid[r][c], task.grid[r + 1][c] + task.grid[r + 1][c + 1]);
      }
      assert.equal(checkBrick(task, r, c, task.grid[r][c]), true);
      filled[r][c] = true;
      guard += 1;
    }
    assert.equal(emptyCells(task, filled).length, 0);
  }
});

test("Fr. and Rp. change from 5, 10 or 20 francs", () => {
  assert.equal(formatDecimalFrancs(350), "Fr. 3.50");
  assert.equal(formatDecimalFrancs(500), "5 Fr.");
  assert.equal(formatDecimalFrancs(80), "Fr. 0.80");
  for (let i = 0; i < 30; i++) {
    const rng = makeRng(`change-rp-${i}`);
    const task = generateLadderTask("geld", 3, rng, { kind: "change" });
    assert.ok([500, 1000, 2000].includes(task.paidCents));
    assert.equal(task.priceCents % 5, 0);
    assert.notEqual(task.priceCents % 100, 0);
    assert.ok(task.priceCents < task.paidCents);
    const change = changeCents(task.paidCents, task.priceCents);
    assert.equal(task.answerA * 100 + task.answerB, change);
    assert.equal(checkGeld(task, { a: task.answerA, b: task.answerB }), true);
    assert.equal(checkGeld(task, { a: task.answerA, b: (task.answerB + 5) % 100 }), false);
    assert.match(task.prompt, /Fr\. \d+\.\d{2}/);
    assert.match(task.prompt, /mit (5|10|20) Fr/);
    assert.equal(/ß/.test(task.prompt), false);
    const shop = generateLadderTask("geld", 3, rng, { kind: "shop" });
    const affordable = shop.items.filter((item) => item.cents <= shop.budgetCents);
    assert.ok(affordable.length >= 1);
    assert.ok(shop.items.some((item) => item.cents > shop.budgetCents));
    assert.ok(affordable.every((item) => item.cents % 5 === 0 && item.cents % 100 !== 0));
    const pay = generateLadderTask("geld", 2, rng, { kind: "pay" });
    assert.equal(pay.priceCents % 5, 0);
    assert.notEqual(pay.priceCents % 100, 0);
    assert.equal(moneyValue(pay.solution), pay.priceCents);
    assert.equal(checkGeld(pay, { coins: pay.solution }), true);
  }
});

test("ladder unlocks on 7 of the last 8 and can be pinned", () => {
  const progress = freshProgress();
  assert.equal(activeLadder(progress, "rechnen"), 1);
  for (let i = 0; i < 7; i++) noteAnswer(progress, "add-nocross", true, 200, { ladder: 1, module: "rechnen" });
  assert.equal(activeLadder(progress, "rechnen"), 1);
  noteAnswer(progress, "add-nocross", true, 200, { ladder: 1, module: "rechnen" });
  assert.equal(activeLadder(progress, "rechnen"), 2);
  setLadder(progress, "rechnen", 7);
  assert.equal(activeLadder(progress, "rechnen"), 7);
  for (let i = 0; i < 8; i++) noteAnswer(progress, "sub-cross", true, 200, { ladder: 2, module: "rechnen" });
  assert.equal(activeLadder(progress, "rechnen"), 7);
  clearLadderPin(progress, "rechnen");
  assert.equal(activeLadder(progress, "rechnen"), 2);
  for (let i = 0; i < 4; i++) noteAnswer(progress, "add-tens", false, 200, { ladder: 2, module: "rechnen" });
  assert.equal(isWeakAt(progress, "add-tens", 2), true);
  assert.equal(isWeak(progress, "add-tens"), false);
});

test("higher rungs keep two-number sums and subtraction gaps", () => {
  for (let i = 0; i < 20; i++) {
    const rng = makeRng(`gap-${i}`);
    const task = generateLadderTask("rechnen", 7, rng, { op: "sub" });
    assert.equal(task.blank, "b");
    assert.equal(task.op, "-");
    assert.equal(task.operands.length, 2);
    assert.equal(task.a - task.answer, task.result);
    assert.ok(task.a >= 40);
    assert.match(task.prompt, /− \? =/);
    assert.equal(checkTask(task, { value: String(task.answer) }), true);
    assert.equal(checkTask(task, { value: String(task.answer + 1) }), false);
    const story = generateLadderTask("rechnen", 8, rng, { op: "add" });
    assert.equal(story.type, "story");
    assert.equal(story.operands.length, 2);
    assert.equal(story.a + story.b, story.result);
    assert.equal(/ß/.test(story.prompt), false);
    assert.equal(checkTask(story, { value: String(story.result) }), true);
  }
  const progress = freshProgress();
  progress.ladderReached.mauern = 3;
  const walls = generateSession(progress, makeRng(4), { module: "mauern", count: 6 });
  assert.ok(walls.every((task) => task.ladder === 3 && task.type === "wall"));
  assert.ok(walls.every((task) => task.given[task.grid.length - 1].includes(false)));
});

test("no eszett and no personal names in the app source", () => {
  const banned = ["ß", "Elias", "Kirchmair", "Thomas"];
  const files = walk(root).filter((p) => /\.(js|css|html|md|txt|webmanifest|json)$/.test(p) && !p.includes(`${path.sep}tests${path.sep}`));
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    for (const word of banned) {
      assert.equal(text.includes(word), false, `${file} contains ${word}`);
    }
  }
});

test("service worker lists real files and the new cache", () => {
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.match(sw, /rennstrecke-v15/);
  assert.match(sw, /cache: "reload"/);
  assert.match(sw, /cache: "no-cache"/);
  assert.match(sw, /nunito-800\.woff2/);
  assert.match(sw, /skipWaiting/);
  assert.match(sw, /clients\.claim/);
  assert.match(sw, /NETWORK_MS = 3000/);
  assert.match(sw, /networkFirst/);
  assert.match(sw, /cacheFirst/);
  const app = fs.readFileSync(path.join(root, "js/app.js"), "utf8");
  assert.match(app, /controllerchange/);
  assert.match(app, /reg\.update\(\)/);
  assert.match(app, /visibilitychange/);
  assert.match(app, /rennstrecke-sw-reload/);
  assert.match(app, /updateViaCache: "none"/);
  assert.match(app, /Version \$\{APP_VERSION\}|loadNewVersion/);
  const storage = fs.readFileSync(path.join(root, "js/storage.js"), "utf8");
  assert.match(storage, /rennstrecke-progress-v1/);
  const body = sw.slice(sw.indexOf("const ASSETS"), sw.indexOf("];"));
  const rels = [...body.matchAll(/"(\.\/[^"]*)"/g)].map((m) => m[1]);
  assert.ok(rels.includes("./"));
  assert.ok(rels.includes("./index.html"));
  assert.ok(rels.includes("./js/engine/mal.js?v=15"));
  assert.ok(rels.includes("./js/engine/zeit.js?v=15"));
  for (const rel of rels) {
    if (rel === "./") continue;
    const file = path.join(root, rel.slice(2).split("?")[0]);
    assert.equal(fs.existsSync(file), true, rel);
  }
  const shipped = walk(root).filter((file) => /\/js\/.+\.js$/.test(file) || file.endsWith(`${path.sep}css${path.sep}app.css`));
  for (const file of shipped) {
    const rel = `./${path.relative(root, file).split(path.sep).join("/")}`;
    assert.ok(rels.includes(rel) || rels.includes(`${rel}?v=15`), rel);
  }
});

test("a perfect test stores a rainbow jersey without dropping older fields", () => {
  const progress = freshProgress();
  progress.jerseys = ["leader", "climber"];
  progress.points = 40;
  const perfect = noteTest(progress, { module: "rechnen", correct: 10, total: 10 });
  assert.equal(perfect.rainbow, true);
  assert.equal(perfect.place, 1);
  assert.equal(progress.rainbows, 1);
  assert.equal(wornJersey(progress), "rainbow");
  const again = noteTest(progress, { module: "mal", correct: 10, total: 10 });
  assert.equal(again.rainbows, 2);
  const miss = noteTest(progress, { module: "zeit", correct: 9, total: 10 });
  assert.equal(miss.rainbow, false);
  assert.equal(progress.rainbows, 2);
  assert.deepEqual(progress.jerseys, ["leader", "climber"]);
  assert.ok(progress.points > 40);
  const saved = sanitizeProgress(JSON.parse(JSON.stringify(progress)));
  assert.equal(saved.rainbows, 2);
  assert.equal(saved.tests.filter((row) => row.rainbow).length, 2);
  assert.equal(saved.tests.at(-1).module, "zeit");
});

test("old saves keep their keys and default the new fields", () => {
  const old = {
    v: 1,
    nickname: "Luz",
    points: 87,
    jerseys: ["climber", "leader", "nope"],
    medals: { rechnen: "bronze" },
    skills: {
      "add-nocross": { level: 2, recent: [true, false], seen: 6, correct: 5, timeMs: 4000 },
    },
    ladderReached: { rechnen: 2, mauern: 1, stellenwert: 1, geld: 1 },
    tests: [{ at: 1700000000000, module: "rechnen", correct: 7, total: 10, place: 2, medal: "silver" }],
  };
  const cleaned = sanitizeProgress(old);
  assert.equal(cleaned.nickname, "Luz");
  assert.equal(cleaned.points, 87);
  assert.deepEqual(cleaned.jerseys, ["climber", "leader"]);
  assert.equal(cleaned.rainbows, 0);
  assert.equal(cleaned.skills["add-nocross"].level, 2);
  assert.equal(cleaned.skills["add-nocross"].seen, 6);
  assert.equal(cleaned.ladderReached.rechnen, 2);
  assert.equal(cleaned.ladderReached.mal, 1);
  assert.equal(cleaned.ladderReached.zeit, 1);
  assert.equal(cleaned.tests[0].rainbow, false);
  assert.equal(cleaned.medals.rechnen, "bronze");
  const legacy = sanitizeProgress({ jerseys: ["rainbow", "rainbow", "leader"], rainbows: 1 });
  assert.equal(legacy.rainbows, 2);
  assert.deepEqual(legacy.jerseys, ["leader"]);
});

test("rows 2, 5 and 10 stay inside 100 with packed groups", () => {
  for (let i = 0; i < 40; i++) {
    const rng = makeRng(`mal-${i}`);
    for (const skill of ["skip-count", "double-half", "times-groups", "times-row"]) {
      for (const level of [1, 2, 3]) {
        const task = generateTask(skill, level, rng);
        assert.equal(validMal(task), true, `${skill} ${level}`);
        assert.equal(/ß/.test(task.prompt), false);
        assert.equal(checkTask(task, task.type === "pair" ? { a: task.answerA, b: task.answerB } : { value: String(task.answer) }), true);
        if (task.showGroups) {
          assert.ok(task.per <= 10);
          assert.ok(task.groups <= 10);
          assert.equal(task.groups * task.per, task.answer);
        }
      }
    }
    const ladder = generateLadderTask("mal", 3, rng);
    assert.equal(ladder.ladder, 3);
    assert.equal(validMal(ladder), true);
    assert.equal(checkTask(ladder, { value: String(ladder.answer + 1) }), false);
  }
});

test("clock tasks are full hours, one hour later, or half hours", () => {
  for (let i = 0; i < 30; i++) {
    const rng = makeRng(`zeit-${i}`);
    for (const skill of ["clock-hour", "clock-later", "clock-half", "clock-digital"]) {
      const task = generateTask(skill, (i % 3) + 1, rng);
      assert.equal(validZeit(task), true, skill);
      assert.equal(/ß/.test(task.prompt), false);
      if (task.type === "pair") {
        assert.equal(checkTask(task, { a: String(task.answerA), b: String(task.answerB) }), true);
        assert.equal(checkTask(task, { a: String(task.answerA), b: "0" }), false);
      } else if (task.type === "pick") {
        assert.equal(checkTask(task, { choice: task.answer }), true);
      } else {
        assert.equal(checkTask(task, { value: String(task.answer) }), true);
      }
    }
    const later = generateLadderTask("zeit", 2, rng);
    assert.equal(later.showMinute, 0);
    assert.ok(later.skill === "clock-later" || later.skill === "clock-digital");
    const half = generateLadderTask("zeit", 3, rng);
    assert.equal(half.showMinute, 30);
    if (half.skill === "clock-half") assert.equal(half.answerB, 30);
  }
});

test("training stories appear before the last rung and races stay plain", () => {
  let stories = 0;
  for (let i = 0; i < 40; i++) {
    const rng = makeRng(`story-${i}`);
    const task = generateLadderTask("rechnen", 5, rng, { op: "add", race: false });
    assert.equal(task.operands.length, 2);
    assert.equal(task.a + task.b, task.result);
    if (task.type === "story") stories += 1;
    const race = generateLadderTask("rechnen", 6, rng, { op: "sub", race: true });
    assert.notEqual(race.type, "story");
    assert.equal(race.a - race.b, race.result);
  }
  assert.ok(stories > 0);
});

test("mixed rounds favour plus, minus and place value and keep a subtraction", () => {
  const progress = freshProgress();
  const ids = planSkills(progress, makeRng(3), { count: 8 });
  const rechnen = ids.filter((id) => SKILLS[id].module === "rechnen").length;
  const place = ids.filter((id) => SKILLS[id].module === "stellenwert").length;
  assert.ok(rechnen >= 4);
  assert.ok(place >= 2);
  assert.ok(ids.some((id) => SKILLS[id].op === "sub"));
  const plus = planSkills(progress, makeRng(4), { module: "rechnen", focus: "add", count: 8 });
  assert.ok(plus.some((id) => SKILLS[id].op === "sub"));
  assert.ok(plus.filter((id) => SKILLS[id].op === "add").length >= 4);
});

test("new sheet tasks stay inside the rules", () => {
  for (let i = 0; i < 20; i++) {
    const rng = makeRng(`sheet-${i}`);
    for (const skill of ["jump-up", "jump-down"]) {
      const task = generateTask(skill, (i % 3) + 1, rng);
      assert.equal(task.operands.length, 2);
      assert.equal(checkTask(task, { value: String(task.answer) }), true);
      assert.equal(/ß/.test(task.prompt), false);
    }
    const audit = generateTask(i % 2 ? "audit-sub" : "audit-add", 2, rng);
    assert.equal(audit.operands.length, 2);
    assert.equal(checkTask(audit, { choice: audit.answer }), true);
    assert.equal(checkTask(audit, { value: String(audit.real) }), true);
    const odd = generateTask("odd-term", 2, rng);
    assert.equal(odd.operands.length, 2);
    assert.equal(checkTask(odd, { choice: odd.answer }), true);
    const read = generateTask("read-q", (i % 3) + 1, rng);
    assert.ok(read.text.length <= 700);
    assert.equal(checkTask(read, { choice: read.answer }), true);
    assert.equal(/ß/.test(read.text + read.prompt), false);
  }
  assert.equal(freshProgress().sound, false);
});

test("metre and centimetre tasks have one answer and a subtraction in the set", () => {
  const progress = freshProgress();
  const ids = planSkills(progress, makeRng("laenge-set"), { module: "laenge", count: 8 });
  assert.ok(ids.some((id) => SKILLS[id].op === "sub"));
  for (let i = 0; i < 30; i++) {
    const rng = makeRng(`laenge-${i}`);
    for (const skill of ["len-add", "len-sub", "len-convert", "len-unit", "len-compare"]) {
      const task = generateTask(skill, (i % 3) + 1, rng);
      assert.equal(/ß/.test(task.prompt), false);
      if (task.type === "number") {
        assert.equal(checkTask(task, { value: String(task.answer) }), true);
        assert.equal(checkTask(task, { value: String(task.answer + 1) }), false);
        if (task.op === "-") assert.ok(task.a > task.b);
      } else if (task.type === "pair") {
        assert.equal(checkTask(task, { a: String(task.answerA), b: String(task.answerB) }), true);
        assert.equal(checkTask(task, { a: String(task.answerA), b: String(task.answerB + 1) }), false);
      } else {
        assert.equal(task.choices.filter((choice) => choice.id === task.answer).length, 1);
        assert.equal(checkTask(task, { choice: task.answer }), true);
        assert.equal(checkTask(task, { choice: "nope" }), false);
      }
    }
  }
  const old = sanitizeProgress({ points: 12, jerseys: ["leader"], ladderReached: { rechnen: 2 } });
  assert.equal(old.points, 12);
  assert.equal(old.ladderReached.laenge, 1);
  assert.ok(old.jerseys.includes("leader"));
});

test("whole-franc tasks stay within a 20 franc note", () => {
  for (let i = 0; i < 25; i++) {
    const rng = makeRng(`note-${i}`);
    const seen = generateTask("recognize-fr", 3, rng);
    assert.notEqual(seen.pieceId, "fr50");
    assert.ok(seen.answer <= 20);
    const change = generateTask("change-fr", 3, rng);
    assert.ok(change.paidCents <= 2000);
    assert.notEqual(change.payPiece, "fr50");
    assert.equal(checkTask(change, { value: String(change.answer) }), true);
  }
});

function walk(dir) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}
