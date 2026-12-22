import test from "node:test";
import assert from "node:assert/strict";

import { makeRng, makeRuntimeRng, runtimeSeed } from "../js/engine/rng.js";
import { freshProgress, sanitizeProgress, setLadder } from "../js/engine/progress.js";
import { generateRace, generateSession, checkTask } from "../js/engine/tasks.js";
import { generateBergetappe, generateLeTour, BERG_COUNT, TOUR_COUNT } from "../js/engine/climb.js";
import { generateGeld, checkGeld, SHOP_ITEMS } from "../js/engine/geld.js";
import { generateLadderTask } from "../js/engine/ladder.js";
import { MODULE_IDS, TRACK } from "../js/engine/skills.js";
import { taskSignature, createSeen } from "../js/engine/signature.js";
import { wallOk } from "../js/engine/mauern.js";
import { greedy, changeCents, splitCents } from "../js/engine/geld.js";

function signatures(tasks) {
  return tasks.map(taskSignature);
}

function uniqueCount(tasks) {
  return new Set(signatures(tasks)).size;
}

function blob(task) {
  return JSON.stringify(task);
}

function geldProgress(high = false) {
  const progress = freshProgress();
  progress.rappenOn = true;
  if (high) {
    for (const id of MODULE_IDS) setLadder(progress, id, id === "rechnen" ? 8 : 3);
  }
  return progress;
}

function answerOk(task) {
  if (task.type === "wall") return wallOk(task.grid);
  if (task.module === "geld") {
    if (task.type === "pay") return checkGeld(task, { coins: task.solution });
    if (task.type === "shop") {
      const affordable = (task.items || []).filter((it) => it.cents <= task.budgetCents);
      if (!affordable.length) return false;
      return affordable.every((item) => {
        if (task.mode === "exact") {
          const coins = greedy(item.cents, task.bank);
          return Boolean(coins) && checkGeld(task, { itemId: item.id, coins });
        }
        const change = changeCents(task.paidCents, item.cents);
        if (change == null) return false;
        if (task.unit === "fr") return checkGeld(task, { itemId: item.id, value: String(change / 100) });
        const parts = splitCents(change);
        return checkGeld(task, { itemId: item.id, a: String(parts.fr), b: String(parts.rp) });
      });
    }
    if (task.type === "pair" || task.unit === "pair") {
      return checkGeld(task, { a: task.answerA, b: task.answerB });
    }
    if (task.type === "choice") return checkGeld(task, { choice: task.answer });
    return checkGeld(task, { value: task.answer });
  }
  if (task.type === "pair" || task.unit === "pair") {
    return checkTask(task, { a: String(task.answerA), b: String(task.answerB) });
  }
  if (task.type === "choice" || task.type === "pick" || task.type === "audit") {
    return checkTask(task, { choice: task.answer, value: task.real != null ? String(task.real) : undefined });
  }
  if (task.type === "build") return checkTask(task, { tens: task.answerA, ones: task.answerB });
  if (task.answer != null) return checkTask(task, { value: String(task.answer) });
  return true;
}

test("runtime seeds use crypto entropy and consecutive draws differ", () => {
  const seeds = new Set(Array.from({ length: 12 }, () => runtimeSeed()));
  assert.ok(seeds.size >= 10, `seeds ${seeds.size}`);
  const a = makeRuntimeRng();
  const b = makeRuntimeRng();
  const seqA = Array.from({ length: 8 }, () => a.int(1, 1000));
  const seqB = Array.from({ length: 8 }, () => b.int(1, 1000));
  assert.notDeepEqual(seqA, seqB);
  const seeded = makeRng(42);
  assert.equal(seeded.int(1, 1), 1);
});

test("Franken und Rappen races, climbs and training rounds have no duplicate tasks", () => {
  for (const high of [false, true]) {
    const progress = geldProgress(high);
    for (let seed = 0; seed < 16; seed++) {
      const race = generateRace(progress, "geld", makeRng(`geld-race-${high}-${seed}`));
      assert.equal(race.length, 10);
      assert.equal(uniqueCount(race), race.length, `race ${high} ${seed} ${signatures(race)}`);
      const berg = generateBergetappe(progress, "geld", makeRng(`geld-berg-${high}-${seed}`));
      assert.equal(berg.length, BERG_COUNT);
      assert.equal(uniqueCount(berg), berg.length, `berg ${high} ${seed}`);
      const train = generateSession(progress, makeRng(`geld-train-${high}-${seed}`), { module: "geld", count: 8 });
      assert.equal(uniqueCount(train), train.length, `train ${high} ${seed}`);
      for (const task of [...race, ...berg, ...train]) {
        assert.equal(/ß/.test(blob(task)), false);
        if (task.module === "geld") assert.equal(answerOk(task), true, task.prompt);
      }
    }
  }
});

test("Franken und Rappen shows varied amounts, items and prompts", () => {
  const prompts = new Set();
  const prices = new Set();
  const items = new Set();
  const shops = new Set();
  for (let i = 0; i < 80; i++) {
    for (const skill of ["change-fr", "shop-fr", "change-rp", "shop-rp", "convert-rp", "pay-fr"]) {
      const task = generateGeld(skill, (i % 3) + 1, makeRng(`var-${skill}-${i}`));
      prompts.add(task.prompt);
      if (task.priceCents) prices.add(task.priceCents);
      if (task.budgetCents) prices.add(task.budgetCents);
      for (const item of task.items || []) {
        items.add(item.id);
        prices.add(item.cents);
      }
      if (task.prompt) {
        for (const name of ["Veloladen", "Bäckerei", "Kiosk", "Marktstand", "Quartierladen"]) {
          if (task.prompt.includes(name)) shops.add(name);
        }
        assert.equal(/im Bäckerei|im Marktstand/.test(task.prompt), false, task.prompt);
      }
    }
    const ladderShop = generateLadderTask("geld", 3, makeRng(`lad-shop-${i}`), { kind: "shop" });
    prompts.add(ladderShop.prompt);
    for (const item of ladderShop.items || []) {
      items.add(item.id);
      prices.add(item.cents);
    }
  }
  assert.ok(SHOP_ITEMS.length >= 24, `catalog ${SHOP_ITEMS.length}`);
  assert.ok(prompts.size >= 40, `prompts ${prompts.size}`);
  assert.ok(prices.size >= 25, `prices ${prices.size}`);
  assert.ok(items.size >= 12, `items ${items.size}`);
  assert.ok(shops.size >= 3, `shops ${[...shops]}`);
});

test("every stage avoids duplicate tasks in Rennen and Bergetappe", () => {
  for (const high of [false, true]) {
    const progress = geldProgress(high);
    for (const moduleId of MODULE_IDS) {
      for (let seed = 0; seed < 10; seed++) {
        const race = generateRace(progress, moduleId, makeRng(`race-${moduleId}-${high}-${seed}`));
        assert.equal(race.length, 10);
        assert.equal(uniqueCount(race), race.length, `race ${moduleId} high=${high} seed=${seed}`);
      }
    }
    for (const stop of TRACK) {
      for (let seed = 0; seed < 8; seed++) {
        const berg = generateBergetappe(progress, stop.id, makeRng(`berg-${stop.id}-${high}-${seed}`));
        assert.equal(berg.length, 15);
        assert.equal(uniqueCount(berg), berg.length, `berg ${stop.id} high=${high} seed=${seed}`);
      }
    }
  }
});

test("Le Tour has no duplicate task signatures", () => {
  const progress = geldProgress(true);
  for (let seed = 0; seed < 12; seed++) {
    const tasks = generateLeTour(progress, makeRng(`tour-unique-${seed}`));
    assert.equal(tasks.length, TOUR_COUNT);
    assert.equal(uniqueCount(tasks), tasks.length, `tour seed ${seed}`);
    for (const task of tasks) assert.equal(/ß/.test(blob(task)), false);
  }
});

test("training avoids recently seen signatures across consecutive rounds", () => {
  const progress = geldProgress(true);
  const recent = [];
  for (let round = 0; round < 4; round++) {
    const seen = createSeen(recent);
    const tasks = generateSession(progress, makeRng(`train-hist-${round}`), {
      module: "geld",
      count: 8,
      seen,
      recent,
    });
    const sigs = signatures(tasks);
    assert.equal(new Set(sigs).size, sigs.length);
    for (const sig of sigs) {
      assert.equal(recent.includes(sig), false, `round ${round} repeated ${sig}`);
      recent.push(sig);
    }
  }
});

test("consecutive runtime races are not stuck on one sequence", () => {
  const progress = geldProgress(true);
  const a = generateRace(progress, "geld", makeRuntimeRng()).map((task) => taskSignature(task)).join("||");
  const b = generateRace(progress, "geld", makeRuntimeRng()).map((task) => taskSignature(task)).join("||");
  const c = generateRace(progress, "rechnen", makeRuntimeRng()).map((task) => taskSignature(task)).join("||");
  const d = generateRace(progress, "rechnen", makeRuntimeRng()).map((task) => taskSignature(task)).join("||");
  assert.notEqual(a, b);
  assert.notEqual(c, d);
});

test("old rennstrecke-progress-v1 saves stay readable after the anti-repeat work", () => {
  const old = {
    v: 1,
    nickname: "Luz",
    points: 64,
    skills: { "count-fr": { level: 2, recent: [true, true], seen: 5, correct: 4 } },
    ladderReached: { geld: 2 },
  };
  const cleaned = sanitizeProgress(old);
  assert.equal(cleaned.nickname, "Luz");
  assert.equal(cleaned.points, 64);
  assert.equal(cleaned.skills["count-fr"].level, 2);
  assert.equal(cleaned.ladderReached.geld, 2);
  assert.equal(cleaned.v, 1);
});
