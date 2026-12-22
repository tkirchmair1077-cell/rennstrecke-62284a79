import test from "node:test";
import assert from "node:assert/strict";

import { makeRng } from "../js/engine/rng.js";
import { freshProgress, setLadder } from "../js/engine/progress.js";
import { generateTask, generateRace, checkTask } from "../js/engine/tasks.js";
import { generateLadderTask, LADDERS } from "../js/engine/ladder.js";
import { MODULES, TRACK } from "../js/engine/skills.js";
import { generateBergetappe, generateLeTour, BERG_COUNT } from "../js/engine/climb.js";
import {
  LESEN_PASSAGES,
  LESEN_MAX_CHARS,
  buildLesenTask,
  generateLesen,
  validLesen,
  lesenStats,
} from "../js/engine/lesen.js";

function blobOf(item) {
  return `${item.text} ${item.prompt} ${item.answer} ${(item.wrong || []).join(" ")}`;
}

test("lesen corpus has 40 to 45 passages and at least 12 per level", () => {
  assert.ok(LESEN_PASSAGES.length >= 40 && LESEN_PASSAGES.length <= 45, `count ${LESEN_PASSAGES.length}`);
  const ids = LESEN_PASSAGES.map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const level of [1, 2, 3]) {
    const pool = LESEN_PASSAGES.filter((item) => item.level === level);
    assert.ok(pool.length >= 12, `level ${level} has ${pool.length}`);
  }
});

test("every lesen passage is complete, valid, unique and free of eszett", () => {
  const rng = makeRng("lesen-corpus");
  for (const item of LESEN_PASSAGES) {
    const stats = lesenStats(item);
    const task = buildLesenTask(item, rng);
    assert.equal(task.text, item.text, item.id);
    assert.equal(task.text.includes(item.text), true);
    assert.equal(validLesen(task), true, item.id);
    assert.equal(task.choices.length, item.level === 1 ? 3 : 4, item.id);
    assert.equal(new Set(task.choices.map((choice) => choice.label)).size, task.choices.length, item.id);
    assert.equal(task.choices.some((choice) => choice.id === task.answer), true, item.id);
    assert.equal(checkTask(task, { choice: task.answer }), true, item.id);
    assert.equal(/\u00df/.test(blobOf(item) + task.choices.map((choice) => choice.label).join("")), false, item.id);
    assert.ok(item.text.length <= LESEN_MAX_CHARS, item.id);
    assert.ok(item.prompt.trim().length > 0, item.id);
    if (item.level === 1) {
      assert.ok(stats.sentences >= 3 && stats.sentences <= 4, `${item.id} sentences ${stats.sentences}`);
      assert.ok(stats.words >= 35 && stats.words <= 50, `${item.id} words ${stats.words}`);
    } else if (item.level === 2) {
      assert.ok(stats.sentences >= 4 && stats.sentences <= 5, `${item.id} sentences ${stats.sentences}`);
      assert.ok(stats.words >= 50 && stats.words <= 70, `${item.id} words ${stats.words}`);
    } else {
      assert.ok(stats.sentences >= 5 && stats.sentences <= 6, `${item.id} sentences ${stats.sentences}`);
      assert.ok(stats.words >= 70 && stats.words <= 95, `${item.id} words ${stats.words}`);
    }
  }
});

test("generated lesen tasks keep the full passage and never slice sentences", () => {
  const seen = new Set();
  for (let i = 0; i < 120; i++) {
    const rng = makeRng(`lesen-full-${i}`);
    for (const level of [1, 2, 3]) {
      const task = generateLesen("read-q", level, rng);
      const item = LESEN_PASSAGES.find((row) => row.id === task.passageId);
      assert.ok(item, task.passageId);
      assert.equal(task.level, level);
      assert.equal(task.text, item.text);
      assert.equal(validLesen(task), true);
      seen.add(task.passageId);
    }
    const ladder = generateLadderTask("lesen", (i % 3) + 1, rng);
    const ladderItem = LESEN_PASSAGES.find((row) => row.id === ladder.passageId);
    assert.equal(ladder.text, ladderItem.text);
  }
  assert.ok(seen.size >= 30, `saw ${seen.size} passages`);
});

test("validLesen rejects short, empty, duplicate or invalid reading tasks", () => {
  const rng = makeRng(3);
  const good = generateTask("read-q", 2, rng);
  assert.equal(validLesen(good), true);
  assert.equal(validLesen({ ...good, text: "" }), false);
  assert.equal(validLesen({ ...good, text: "Zu kurz." }), false);
  assert.equal(validLesen({ ...good, text: `${good.text}${"x".repeat(700)}` }), false);
  assert.equal(validLesen({ ...good, prompt: "   " }), false);
  assert.equal(validLesen({ ...good, choices: good.choices.slice(0, 2) }), false);
  assert.equal(validLesen({
    ...good,
    choices: good.choices.map((choice, index) => (index === 1 ? { ...choice, label: good.choices[0].label } : choice)),
  }), false);
  assert.equal(validLesen({ ...good, answer: "zzz" }), false);
});

test("lesen ladder and stage copy name the three real levels", () => {
  assert.deepEqual(LADDERS.lesen.map((step) => step.name), ["Kurze Geschichte", "Genau lesen", "Detektiv-Lesen"]);
  const lesen = MODULES.find((mod) => mod.id === "lesen");
  const stop = TRACK.find((row) => row.id === "lesen");
  assert.match(lesen.blurb, /Geschichte/);
  assert.match(stop.short, /Geschichten/);
  assert.equal(/Ein Satz|Zwei Sätze/.test(JSON.stringify(LADDERS.lesen)), false);
});

test("a 15-task lesen Bergetappe climbs 1 to 2 to 3 with no duplicate passages", () => {
  const progress = freshProgress();
  for (let seed = 0; seed < 24; seed++) {
    const tasks = generateBergetappe(progress, "lesen", makeRng(`berg-lesen-${seed}`));
    assert.equal(tasks.length, BERG_COUNT);
    const ids = tasks.map((task) => task.passageId);
    assert.equal(new Set(ids).size, ids.length, `seed ${seed} duplicates ${ids}`);
    for (let i = 0; i < tasks.length; i++) {
      const task = tasks[i];
      const expected = i < 5 ? 1 : i < 10 ? 2 : 3;
      assert.equal(task.module, "lesen");
      assert.equal(task.level, expected, `seed ${seed} task ${i + 1} level ${task.level}`);
      assert.equal(validLesen(task), true);
      const item = LESEN_PASSAGES.find((row) => row.id === task.passageId);
      assert.equal(task.text, item.text);
      if (i > 0) assert.ok(task.level >= tasks[i - 1].level);
    }
  }
});

test("a 10-task lesen Rennen has no duplicate passages", () => {
  const progress = freshProgress();
  for (let seed = 0; seed < 24; seed++) {
    const tasks = generateRace(progress, "lesen", makeRng(`race-lesen-${seed}`));
    assert.equal(tasks.length, 10);
    const lesen = tasks.filter((task) => task.module === "lesen");
    assert.ok(lesen.length >= 9, `seed ${seed} lesen ${lesen.length}`);
    const ids = lesen.map((task) => task.passageId);
    assert.equal(new Set(ids).size, ids.length, `seed ${seed} duplicates ${ids}`);
    for (const task of lesen) {
      assert.equal(validLesen(task), true);
      const item = LESEN_PASSAGES.find((row) => row.id === task.passageId);
      assert.equal(task.text, item.text);
    }
  }

  const high = freshProgress();
  setLadder(high, "lesen", 3);
  for (let seed = 0; seed < 12; seed++) {
    const tasks = generateRace(high, "lesen", makeRng(`race-lesen-high-${seed}`));
    const lesen = tasks.filter((task) => task.module === "lesen");
    const ids = lesen.map((task) => task.passageId);
    assert.equal(new Set(ids).size, ids.length, `high seed ${seed}`);
  }
});

test("Le Tour lesen tasks come only from levels 2 and 3 with no duplicates", () => {
  const progress = freshProgress();
  for (let seed = 0; seed < 24; seed++) {
    const tasks = generateLeTour(progress, makeRng(`tour-lesen-${seed}`));
    const lesen = tasks.filter((task) => task.module === "lesen");
    assert.ok(lesen.length >= 1, `seed ${seed} has lesen`);
    const ids = lesen.map((task) => task.passageId);
    assert.equal(new Set(ids).size, ids.length, `seed ${seed} duplicates ${ids}`);
    for (const task of lesen) {
      assert.ok(task.level === 2 || task.level === 3, `seed ${seed} level ${task.level}`);
      assert.notEqual(task.level, 1);
      assert.equal(validLesen(task), true);
      const item = LESEN_PASSAGES.find((row) => row.id === task.passageId);
      assert.equal(item.level, task.level);
      assert.equal(task.text, item.text);
    }
  }
});
