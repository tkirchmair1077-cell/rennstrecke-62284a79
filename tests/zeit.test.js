import test from "node:test";
import assert from "node:assert/strict";
import { makeRng } from "../js/engine/rng.js";
import { freshProgress, sanitizeProgress, setLadder } from "../js/engine/progress.js";
import { generateTask, generateRace, generateSession, checkTask, hintFor } from "../js/engine/tasks.js";
import { generateLadderTask } from "../js/engine/ladder.js";
import { generateBergetappe, generateLeTour } from "../js/engine/climb.js";
import {
  clockHandAngles,
  digitalMatches,
  formatDigital,
  isDigitalZeit,
  parseDigital,
  validZeit,
} from "../js/engine/zeit.js";
import { taskSignature, createSeen } from "../js/engine/signature.js";
import { CLOCK_LAYOUT } from "../js/ui/draw.js";

function levels() {
  return [1, 2, 3];
}

test("digital answers match the hand positions on every Uhr level", () => {
  for (const level of levels()) {
    for (let i = 0; i < 40; i++) {
      const rng = makeRng(`digital-${level}-${i}`);
      const task = level === 1
        ? generateTask("clock-digital", 1, rng)
        : generateLadderTask("zeit", level, rng);
      const digital = task.skill === "clock-digital" ? task : generateTask("clock-digital", level >= 3 ? 3 : 1, rng);
      assert.equal(validZeit(digital), true);
      const angles = clockHandAngles(digital.showHour, digital.showMinute);
      assert.equal(angles.minute, digital.showMinute * 6);
      assert.equal(angles.hour, (digital.showHour % 12) * 30 + digital.showMinute * 0.5);
      if (digital.showMinute === 30) {
        const atHour = (digital.showHour % 12) * 30;
        const atNext = ((digital.showHour % 12) + 1) * 30;
        assert.equal(angles.hour, (atHour + atNext) / 2);
      }
      assert.equal(digital.answer, formatDigital(digital.showHour, digital.showMinute));
      assert.equal(checkTask(digital, { choice: digital.answer }), true);
    }
  }
});

test("multiple choice digital times have exactly one correct option", () => {
  for (let i = 0; i < 50; i++) {
    const task = generateTask("clock-digital", (i % 3) + 1, makeRng(`choice-${i}`));
    const correct = task.choices.filter((choice) => checkTask(task, { choice: choice.id }));
    assert.equal(correct.length, 1);
    assert.equal(correct[0].id, task.answer);
    assert.equal(new Set(task.choices.map((choice) => choice.id)).size, task.choices.length);
    assert.ok(task.choices.length >= 4);
    assert.equal(task.choices.some((choice) => choice.label === task.answer), true);
  }
});

test("typed digital times accept 7:30 and 07:30 and reject a wrong reading", () => {
  assert.deepEqual(parseDigital("7:30"), { hour: 7, minute: 30 });
  assert.deepEqual(parseDigital("07:30"), { hour: 7, minute: 30 });
  assert.deepEqual(parseDigital("7:00"), { hour: 7, minute: 0 });
  assert.deepEqual(parseDigital("07:00"), { hour: 7, minute: 0 });
  const half = {
    module: "zeit",
    skill: "clock-digital",
    type: "pick",
    showHour: 7,
    showMinute: 30,
    answer: "07:30",
    choices: [{ id: "07:30", label: "07:30" }],
  };
  assert.equal(digitalMatches(half, "7:30"), true);
  assert.equal(digitalMatches(half, "07:30"), true);
  assert.equal(checkTask(half, { value: "7:30" }), true);
  assert.equal(checkTask(half, { value: "07:30" }), true);
  assert.equal(checkTask(half, { value: "8:30" }), false);
  assert.equal(checkTask(half, { choice: "08:30" }), false);
  const full = { ...half, showMinute: 0, answer: "07:00" };
  assert.equal(checkTask(full, { value: "7:00" }), true);
  assert.equal(checkTask(full, { value: "07:00" }), true);
});

test("a 10-task Uhr round mixes several digital tasks without dropping the old ones", () => {
  for (const high of [false, true]) {
    const progress = freshProgress();
    if (high) setLadder(progress, "zeit", 3);
    for (let seed = 0; seed < 20; seed++) {
      const race = generateRace(progress, "zeit", makeRng(`uhr-race-${high}-${seed}`));
      assert.equal(race.length, 10);
      const zeitRace = race.filter((task) => task.module === "zeit");
      const digital = zeitRace.filter(isDigitalZeit);
      const classic = zeitRace.filter((task) => !isDigitalZeit(task));
      assert.ok(digital.length >= 3, `digital ${digital.length} seed ${seed} high ${high}`);
      assert.ok(classic.length >= 3, `classic ${classic.length} seed ${seed} high ${high}`);
      assert.ok(digital.length <= 7, `digital crowded ${digital.length}`);
      for (const task of zeitRace) {
        assert.equal(validZeit(task), true, task.skill);
        assert.equal(/ß/.test(task.prompt + JSON.stringify(task.choices || [])), false);
      }
      const train = generateSession(progress, makeRng(`uhr-train-${high}-${seed}`), { module: "zeit", count: 8 });
      const zeitTrain = train.filter((task) => task.module === "zeit");
      assert.ok(zeitTrain.filter(isDigitalZeit).length >= 3);
      assert.ok(zeitTrain.filter((task) => !isDigitalZeit(task)).length >= 2);
    }
  }
});

test("Uhr digital tasks do not repeat inside a race, climb or recent window", () => {
  const progress = freshProgress();
  setLadder(progress, "zeit", 3);
  for (let seed = 0; seed < 12; seed++) {
    const seen = createSeen([]);
    const race = generateRace(progress, "zeit", makeRng(`uhr-unique-${seed}`), { seen });
    const sigs = race.map(taskSignature);
    assert.equal(new Set(sigs).size, sigs.length);
    const berg = generateBergetappe(progress, "zeit", makeRng(`uhr-berg-${seed}`));
    assert.ok(berg.filter(isDigitalZeit).length >= 4);
    assert.equal(new Set(berg.map(taskSignature)).size, berg.length);
    const again = generateRace(progress, "zeit", makeRng(`uhr-unique-b-${seed}`), { recent: sigs });
    const overlap = again.filter((task) => sigs.includes(taskSignature(task)));
    assert.ok(overlap.length < again.length);
  }
  const tour = generateLeTour(freshProgress(), makeRng("uhr-tour"));
  const zeit = tour.filter((task) => task.module === "zeit");
  if (zeit.length) assert.ok(zeit.some(isDigitalZeit));
});

test("hints and old saves stay readable after the digital Uhr tasks", () => {
  const task = generateTask("clock-digital", 3, makeRng("hint-digital"));
  const first = hintFor(task, 1);
  const second = hintFor(task, 2);
  assert.equal(first.includes(task.answer), false);
  assert.match(second, /digitale Zeit/);
  assert.equal(second.includes(task.answer), true);
  assert.equal(/ß/.test(first + second + task.prompt), false);
  const old = sanitizeProgress({
    v: 1,
    nickname: "Fahrer",
    points: 33,
    skills: {
      "clock-hour": { level: 2, recent: [true, false], seen: 4, correct: 3, timeMs: 800 },
    },
    ladderReached: { zeit: 2 },
    answerLog: [
      { at: 1700000000000, module: "zeit", ladder: 1, skill: "clock-hour", correct: true, task: "Uhr", given: "3", expected: "3" },
    ],
  });
  assert.equal(old.points, 33);
  assert.equal(old.skills["clock-hour"].seen, 4);
  assert.equal(old.skills["clock-digital"], undefined);
  assert.equal(old.ladderReached.zeit, 2);
  const mixed = generateSession(freshProgress(), makeRng("mix-uhr"), { count: 8 });
  assert.equal(mixed.length, 8);
});

test("clock hand ends stay inside the number ring", () => {
  const minuteEnd = CLOCK_LAYOUT.minuteLength + CLOCK_LAYOUT.minuteWidth / 2;
  const hourEnd = CLOCK_LAYOUT.hourLength + CLOCK_LAYOUT.hourWidth / 2;
  const numberInner = CLOCK_LAYOUT.numberRadius - CLOCK_LAYOUT.numberSize / 2;
  assert.ok(minuteEnd < numberInner, `minute end ${minuteEnd} reaches numbers at ${numberInner}`);
  assert.ok(hourEnd < numberInner, `hour end ${hourEnd} reaches numbers at ${numberInner}`);
  assert.ok(CLOCK_LAYOUT.minuteLength > CLOCK_LAYOUT.hourLength);
  assert.ok(CLOCK_LAYOUT.minuteWidth < CLOCK_LAYOUT.hourWidth);
  assert.ok(CLOCK_LAYOUT.numberRadius + CLOCK_LAYOUT.numberSize / 2 < CLOCK_LAYOUT.tickMajorInner);
  for (let hour = 1; hour <= 12; hour++) {
    for (const minute of [0, 30]) {
      const angles = clockHandAngles(hour, minute);
      const tip = (length, angle) => {
        const rad = ((angle - 90) * Math.PI) / 180;
        return Math.hypot(length * Math.cos(rad), length * Math.sin(rad));
      };
      assert.ok(tip(minuteEnd, angles.minute) < numberInner);
      assert.ok(tip(hourEnd, angles.hour) < numberInner);
    }
  }
});
