/** Task facade: generate, check, hint. */

import { generateRechnen, hintRechnen, validArith } from "./rechnen.js?v=15";
import { generateWall, checkBrick, hintWall, canFill, emptyCells } from "./mauern.js?v=15";
import { generateStellenwert, checkBuild } from "./stellenwert.js?v=15";
import { checkGeld } from "./geld.js?v=15";
import { generateGeld } from "./geld.js?v=15";
import { generateMal } from "./mal.js?v=15";
import { generateZeit, ensureZeitDigital, digitalMatches, isDigitalZeit } from "./zeit.js?v=15";
import { generateSprung } from "./sprung.js?v=15";
import { generateFehler } from "./fehler.js?v=15";
import { generateLesen } from "./lesen.js?v=15";
import { generateLaenge } from "./laenge.js?v=15";
import { levelOf, planSkills, activeLadder, weakestLevel } from "./progress.js?v=15";
import { SKILLS } from "./skills.js?v=15";
import { generateLadderTask } from "./ladder.js?v=15";
import { createSeen, rememberTask, taskSignature } from "./signature.js?v=15";
import { skillsForModule } from "./skills.js?v=15";
import { rappenUnlocked } from "./progress.js?v=15";

let seq = 1;

export { taskSignature };

export function generateTask(skillId, level, rng, opts = {}) {
  const meta = SKILLS[skillId];
  if (!meta) throw new Error(`unknown skill ${skillId}`);
  let task;
  if (meta.module === "rechnen") task = generateRechnen(skillId, level, rng);
  else if (meta.module === "mauern") task = generateWall(skillId, level, rng, { race: Boolean(opts.race) });
  else if (meta.module === "stellenwert") task = generateStellenwert(skillId, level, rng);
  else if (meta.module === "geld") task = generateGeld(skillId, level, rng);
  else if (meta.module === "mal") task = generateMal(skillId, level, rng);
  else if (meta.module === "zeit") task = generateZeit(skillId, level, rng);
  else if (meta.module === "sprung") task = generateSprung(skillId, level, rng);
  else if (meta.module === "fehler") task = generateFehler(skillId, level, rng);
  else if (meta.module === "lesen") task = generateLesen(skillId, level, rng, opts);
  else if (meta.module === "laenge") task = generateLaenge(skillId, level, rng);
  else throw new Error(`unknown module ${meta.module}`);
  task.id = `${skillId}-${seq++}`;
  task.race = Boolean(opts.race);
  if (!task.ladder) task.ladder = 1;
  return task;
}

function realize(progress, skillId, rng, opts) {
  const meta = SKILLS[skillId];
  const active = activeLadder(progress, meta.module);
  const level = opts.index < Math.round(opts.count * 0.5) ? weakestLevel(progress, meta.module, active) : active;
  if (level <= 1) return generateTask(skillId, levelOf(progress, skillId), rng, opts);
  const task = generateLadderTask(meta.module, level, rng, { op: meta.op, race: opts.race, usedLesen: opts.usedLesen });
  task.id = `${task.skill}-${seq++}`;
  task.race = Boolean(opts.race);
  task.ladder = level;
  return task;
}

function siblingSkills(progress, skillId) {
  const meta = SKILLS[skillId];
  if (!meta) return skillId ? [skillId] : [];
  const rappen = rappenUnlocked(progress);
  let ids = skillsForModule(meta.module, { rappen });
  if (meta.op === "add" || meta.op === "sub") {
    const focused = ids.filter((id) => SKILLS[id].op === meta.op);
    if (focused.length) ids = focused;
  }
  return [skillId, ...ids.filter((id) => id !== skillId)];
}

function acceptTask(task, seen, usedLesen) {
  rememberTask(seen, task);
  if (task?.passageId && usedLesen instanceof Set) usedLesen.add(task.passageId);
  return task;
}

function realizeUnique(progress, skillId, rng, opts) {
  const seen = opts.seen instanceof Set ? opts.seen : null;
  const usedLesen = opts.usedLesen;
  const tries = opts.tries || 48;
  let last = null;
  const skills = seen ? siblingSkills(progress, skillId) : [skillId];
  for (const nextSkill of skills) {
    for (let i = 0; i < tries; i++) {
      const trialUsed = usedLesen instanceof Set ? new Set(usedLesen) : usedLesen;
      const task = realize(progress, nextSkill, rng, { ...opts, usedLesen: trialUsed });
      last = task;
      if (!seen) return acceptTask(task, seen, usedLesen);
      const sig = taskSignature(task);
      if (!seen.has(sig)) return acceptTask(task, seen, usedLesen);
    }
  }
  return acceptTask(last, seen, usedLesen);
}

function fillUnique(progress, ids, rng, opts) {
  const seen = opts.seen instanceof Set ? opts.seen : createSeen(opts.recent);
  const usedLesen = opts.usedLesen instanceof Set ? opts.usedLesen : new Set();
  return ids.map((id, index) => realizeUnique(progress, id, rng, {
    ...opts,
    index,
    seen,
    usedLesen,
  }));
}

export function generateSession(progress, rng, opts = {}) {
  const count = opts.count || 8;
  const ids = planSkills(progress, rng, { ...opts, race: false, count });
  const tasks = fillUnique(progress, ids, rng, { ...opts, race: false, count });
  const zeitCount = tasks.filter((task) => task.module === "zeit").length;
  if (!zeitCount) return tasks;
  const minDigital = opts.module === "zeit" && tasks.length >= 8 ? 3 : zeitCount >= 8 ? 3 : 1;
  return ensureZeitDigital(tasks, rng, minDigital);
}

export function generateRace(progress, moduleId, rng, opts = {}) {
  const count = 10;
  const ids = planSkills(progress, rng, { module: moduleId, race: true, count, focus: opts.focus || null });
  const tasks = fillUnique(progress, ids, rng, { ...opts, race: true, count, moduleId });
  if (moduleId !== "zeit") return tasks;
  return ensureZeitDigital(tasks, rng, 3);
}

export function parseWhole(raw) {
  if (typeof raw === "number") return Number.isInteger(raw) ? raw : null;
  const s = String(raw ?? "").trim();
  if (!/^\d{1,4}$/.test(s)) return null;
  return Number(s);
}

export function checkTask(task, input) {
  if (!task || input == null) return false;
  if (task.module === "rechnen") {
    const n = parseWhole(input.value);
    return n !== null && n === task.answer && validArith(task);
  }
  if (task.type === "wall") return false;
  if (task.module === "stellenwert") return checkPlace(task, input);
  if (task.module === "geld") return checkGeld(task, input);
  if (task.module === "zeit") return checkZeit(task, input);
  if (task.module === "mal" || task.module === "sprung") return checkScalar(task, input);
  if (task.module === "laenge") {
    if (task.type === "pick") return input.choice === task.answer;
    return checkScalar(task, input);
  }
  if (task.type === "pick") return input.choice === task.answer;
  if (task.type === "audit") {
    if (input.value != null && input.value !== "") return parseWhole(input.value) === task.real;
    return input.choice === task.answer;
  }
  return false;
}

function checkZeit(task, input) {
  if (isDigitalZeit(task)) {
    if (input.choice != null && input.choice !== "") return input.choice === task.answer || digitalMatches(task, input.choice);
    return digitalMatches(task, input.value);
  }
  return checkScalar(task, input);
}

function checkScalar(task, input) {
  if (task.type === "pair") {
    return parseWhole(input.a) === task.answerA && parseWhole(input.b) === task.answerB;
  }
  return parseWhole(input.value) === task.answer;
}

function checkPlace(task, input) {
  if (task.type === "rods" || task.type === "rebundle") {
    return parseWhole(input.value) === task.answer;
  }
  if (task.type === "pair") {
    return parseWhole(input.a) === task.answerA && parseWhole(input.b) === task.answerB;
  }
  if (task.type === "choice") return input.choice === task.answer;
  if (task.type === "build") return checkBuild(task.target, Number(input.tens), Number(input.ones));
  return false;
}

export function checkWallBrick(task, r, c, value) {
  const n = parseWhole(value);
  if (n === null) return false;
  return checkBrick(task, r, c, n);
}

export function hintFor(task, depth, cell) {
  if (!task || task.race) return "";
  if (task.module === "rechnen") return hintRechnen(task, depth);
  if (task.type === "wall" && cell) return hintWall(task, cell[0], cell[1], depth);
  if (task.module === "stellenwert") {
    if (depth >= 2 && task.type === "rods") return `Das ist ${task.answer}.`;
    if (depth >= 2 && task.type === "pair") return `${task.answerA} Zehner und ${task.answerB} Einer.`;
    if (depth >= 2 && task.type === "rebundle") {
      return `10 Einer werden 1 Zehner. Die Zahl ist ${task.answer}. Das sind ${task.answerA} Zehner und ${task.answerB} Einer.`;
    }
    if (task.type === "build") return "10 Einerpunkte werden eine Zehnerstange. Einer bleiben unter 10.";
    return "Eine Zehnerstange ist 10. Ein Punkt ist 1.";
  }
  if (task.module === "geld") {
    if (depth >= 2 && task.type === "change" && task.unit === "fr") {
      return `Rückgeld: ${task.answer} Fr.`;
    }
    if (depth >= 2 && task.type === "count" && task.unit === "fr") return `Zusammen ${task.answer} Fr.`;
    if (depth >= 2 && task.type === "recognize") {
      return task.unit === "fr" ? `Das sind ${task.answer} Fr.` : `Das sind ${task.answer} Rp.`;
    }
    return "Zähle langsam. 1 Fr. = 100 Rp. ½ Fr. = 50 Rp.";
  }
  if (task.module === "mal") return hintMal(task, depth);
  if (task.module === "zeit") return hintZeit(task, depth);
  if (task.module === "sprung") {
    if (depth >= 2) return `${task.a} ${task.op === "-" ? "−" : "+"} ${task.b} = ${task.answer}. Die Einer bleiben.`;
    return "Nur die Zehner springen. Die Einer bleiben gleich.";
  }
  if (task.module === "fehler") {
    if (task.type === "audit" && depth >= 2) return `Richtig ist ${task.real}.`;
    if (task.type === "pick" && depth >= 2 && task.real != null) return `Passend ist ${task.real}.`;
    return "Schau auf die Zehner und auf das Rechenzeichen.";
  }
  if (task.module === "lesen") return depth >= 2 ? "Lies den Text noch einmal, Wort für Wort." : "Die Antwort steht im Text.";
  if (task.module === "laenge") {
    if (depth >= 2 && task.type === "pair") return `${task.answerA} m und ${task.answerB} cm.`;
    if (depth >= 2 && task.answer != null && task.type === "number") return `Das sind ${task.answer} ${task.unit === "m" ? "m" : "cm"}.`;
    return "1 m = 100 cm. Zentimeter sind die kleinen Schritte.";
  }
  return "";
}

function hintMal(task, depth) {
  if (task.type === "double") {
    if (depth >= 2) {
      return task.kind === "half" ? `Die Hälfte von ${task.n} ist ${task.answer}.` : `Das Doppelte von ${task.n} ist ${task.answer}.`;
    }
    return task.kind === "half" ? "Teile in zwei gleich grosse Teile." : "Nimm die Zahl zweimal.";
  }
  if (task.type === "skip") {
    const word = task.step === 2 ? "Zweier" : task.step === 5 ? "Fünfer" : "Zehner";
    if (depth >= 2) return `In ${word}schritten weiter: ${task.answer}.`;
    return `Zähle in ${word}schritten. Immer plus ${task.step}.`;
  }
  if (task.blank === "b") {
    const word = { 2: "Zweier", 5: "Fünfer", 10: "Zehner" }[task.a] || "gleich grossen";
    if (depth >= 2) return `${task.a} × ${task.b} = ${task.product}.`;
    return `Zähle in ${word}schritten bis ${task.product}.`;
  }
  if (depth >= 2) return `${task.a} × ${task.b} = ${task.product}.`;
  if (task.per === 2) return "Das ist Verdoppeln. Zähle die Gruppen.";
  if (task.per === 10) return "Jede Stange ist ein Zehner, also 10.";
  return "Jede Gruppe ist gleich gross. Zähle die Gruppen.";
}

function hintZeit(task, depth) {
  if (isDigitalZeit(task)) {
    if (depth >= 2) return `Die digitale Zeit ist ${task.answer}.`;
    if (task.showMinute === 30) return "Der lange Zeiger auf der 6 heisst 30 Minuten. Der kurze Zeiger steht zwischen zwei Zahlen.";
    return "Der lange Zeiger auf der 12 heisst volle Stunde. Dann kommen nach dem Doppelpunkt zwei Nullen.";
  }
  if (task.type === "pair") {
    if (depth >= 2) return `${task.answerA} Uhr und ${task.answerB} Minuten.`;
    return "Der lange Zeiger auf der 6 heisst 30 Minuten. Der kurze Zeiger zeigt die Stunde.";
  }
  if (task.skill === "clock-later") {
    if (depth >= 2) return `Eine Stunde später ist es ${task.answer} Uhr.`;
    return "Gehe eine Zahl weiter. Nach 12 kommt wieder 1.";
  }
  if (depth >= 2) return `Es ist ${task.answer} Uhr.`;
  return "Der lange Zeiger auf der 12 heisst volle Stunde. Der kurze Zeiger zeigt die Stunde.";
}

export { canFill, emptyCells };
