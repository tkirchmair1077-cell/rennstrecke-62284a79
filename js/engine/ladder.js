/** Curriculum rungs on top of the existing stages. Level 1 is today's content. */

import { generateRechnen } from "./rechnen.js";
import { generateWall, solveFromBase, wallOk, revealOnePerRow } from "./mauern.js";
import { generateStellenwert, canonical, valueOf } from "./stellenwert.js";
import { changeCents, greedy, splitCents } from "./geld.js";
import { generateMalLadder } from "./mal.js";
import { generateZeitLadder } from "./zeit.js";
import { generateSprungLadder } from "./sprung.js";
import { generateFehlerLadder } from "./fehler.js";
import { generateLesenLadder } from "./lesen.js";
import { generateLaengeLadder } from "./laenge.js";

export const LADDERS = {
  rechnen: [
    { level: 1, name: "Start", blurb: "Plus und Minus wie bisher." },
    { level: 2, name: "Zehner", blurb: "Zehner plus Zehner und Zehner minus Zehner." },
    { level: 3, name: "Zum Zehner", blurb: "Zum nächsten Zehner und zurück zum Zehner." },
    { level: 4, name: "Über den Zehner", blurb: "Zweisteilig plus oder minus eine Einerzahl, über den Zehner." },
    { level: 5, name: "Ohne Übergang", blurb: "Zwei zweistellige Zahlen, ohne Zehnerübergang." },
    { level: 6, name: "Mit Übergang", blurb: "Zwei zweistellige Zahlen, mit Zehnerübergang." },
    { level: 7, name: "Lücke", blurb: "Fehlende Zahl, zum Beispiel 63 − ? = 28." },
    { level: 8, name: "Geschichte", blurb: "Kurze Rechengeschichten mit zwei Zahlen." },
  ],
  mauern: [
    { level: 1, name: "Drei Reihen", blurb: "Basis ist gegeben. Summe der zwei Steine darunter." },
    { level: 2, name: "Vier Reihen", blurb: "Höhere Mauer, Zahlen bis 100." },
    { level: 3, name: "Minus-Stein", blurb: "Ein Stein fehlt unten oder in der Mitte. Oben minus Nachbar." },
  ],
  stellenwert: [
    { level: 1, name: "Lesen und legen", blurb: "Stangen und Punkte wie bisher." },
    { level: 2, name: "Bündeln", blurb: "10 Einer sind 1 Zehner. Höchstens 10 Punkte, dicht beieinander." },
    { level: 3, name: "Bis 100", blurb: "Zahlen bis 100. Zehnerstangen und höchstens 10 Einer." },
  ],
  geld: [
    { level: 1, name: "Ganze Franken", blurb: "Franken ohne Rappen, wie bisher." },
    { level: 2, name: "Gemischt", blurb: "Beträge wie Fr. 3.50 zählen und genau bezahlen." },
    { level: 3, name: "Rückgeld", blurb: "Rückgeld von Fr. 5, 10 oder 20, und der Veloladen mit Rappen." },
  ],
  mal: [
    { level: 1, name: "Schritte", blurb: "In Zweier-, Fünfer- und Zehnerschritten weiterzählen." },
    { level: 2, name: "Gruppen", blurb: "Gleich grosse Gruppen zu 2, 5 oder 10. Höchstens 10 lose Punkte." },
    { level: 3, name: "Reihen", blurb: "Die Reihen 2, 5 und 10, auch mit einer fehlenden Zahl." },
  ],
  zeit: [
    { level: 1, name: "Volle Stunden", blurb: "Der lange Zeiger auf der 12. Schreibe die Stunde." },
    { level: 2, name: "Eine Stunde später", blurb: "Volle Stunde, dann eine Stunde weiter. Nach 12 kommt 1." },
    { level: 3, name: "Halbe Stunden", blurb: "Der lange Zeiger auf der 6. Stunde und 30 Minuten." },
  ],
  sprung: [
    { level: 1, name: "Zehn", blurb: "Ein Sprung um 10, vor oder zurück." },
    { level: 2, name: "Zwanzig", blurb: "Sprünge um 10 oder 20." },
    { level: 3, name: "Dreissig", blurb: "Sprünge um 10, 20 oder 30." },
  ],
  fehler: [
    { level: 1, name: "Rechnung", blurb: "Stimmt die Rechnung mit zwei Zahlen?" },
    { level: 2, name: "Gerade", blurb: "Welche von zwei Zahlen ist gerade?" },
    { level: 3, name: "Folge", blurb: "Welche Zahl passt nicht in die Folge?" },
  ],
  lesen: [
    { level: 1, name: "Kurze Geschichte", blurb: "Eine kurze Geschichte, dann eine Frage mit drei Antworten." },
    { level: 2, name: "Genau lesen", blurb: "Reihenfolge, Mengen und Orte genau aus dem Text holen." },
    { level: 3, name: "Detektiv-Lesen", blurb: "Warum etwas passiert und welche Aussage stimmt." },
  ],
  laenge: [
    { level: 1, name: "Zentimeter", blurb: "Plus und Minus in cm. 1 m = 100 cm." },
    { level: 2, name: "Umrechnen", blurb: "Meter und Zentimeter ineinander umrechnen." },
    { level: 3, name: "Geschichten", blurb: "Trails, Sprünge und die passende Einheit." },
  ],
};

export function ladderMax(moduleId) {
  return LADDERS[moduleId]?.length || 1;
}

export function ladderInfo(moduleId, level) {
  const list = LADDERS[moduleId] || [];
  return list.find((step) => step.level === level) || list[0] || { level: 1, name: "Start", blurb: "" };
}

/** Mixed amounts as Fr. 3.50. Whole francs stay "3 Fr." so level 1 looks the same. */
export function formatDecimalFrancs(cents) {
  if (!Number.isInteger(cents) || cents < 0) return null;
  const fr = Math.floor(cents / 100);
  const rp = cents % 100;
  if (rp === 0) return `${fr} Fr.`;
  return `Fr. ${fr}.${String(rp).padStart(2, "0")}`;
}

export function generateLadderTask(moduleId, level, rng, opts = {}) {
  const ladder = level < 2 ? 1 : level;
  let task;
  if (moduleId === "rechnen") task = genRechnen(ladder, rng, opts.op === "sub" ? "sub" : "add", opts);
  else if (moduleId === "mauern") task = genWall(ladder, rng, opts);
  else if (moduleId === "stellenwert") task = genPlace(ladder, rng);
  else if (moduleId === "geld") task = genMoney(ladder, rng, opts.kind);
  else if (moduleId === "mal") task = generateMalLadder(ladder, rng);
  else if (moduleId === "zeit") task = generateZeitLadder(ladder, rng);
  else if (moduleId === "sprung") task = generateSprungLadder(ladder, rng);
  else if (moduleId === "fehler") task = generateFehlerLadder(ladder, rng);
  else if (moduleId === "lesen") task = generateLesenLadder(ladder, rng, opts);
  else if (moduleId === "laenge") task = generateLaengeLadder(ladder, rng);
  else throw new Error(`no ladder for ${moduleId}`);
  task.ladder = ladder;
  return task;
}

function genRechnen(level, rng, op, opts = {}) {
  let task;
  if (level <= 2) task = generateRechnen(op === "sub" ? "sub-tens" : "add-tens", 2, rng);
  else if (level === 3) task = generateRechnen(op === "sub" ? "sub-to-ten" : "add-to-ten", 2, rng);
  else if (level === 4) task = generateRechnen(op === "sub" ? "sub-cross" : "add-cross", 2, rng);
  else if (level === 5) task = generateRechnen(op === "sub" ? "sub-nocross" : "add-nocross", 3, rng);
  else if (level === 6) task = generateRechnen(op === "sub" ? "sub-cross" : "add-cross", 3, rng);
  else if (level === 7) task = genGap(rng, op);
  else task = genStory(rng, op);
  if (!opts.race && level >= 5 && level <= 6 && task.type !== "story" && rng.chance(0.34)) {
    const tell = op === "sub" ? rng.pick(SUB_STORIES) : rng.pick(ADD_STORIES);
    task.type = "story";
    task.prompt = tell(task.a, task.b, task.result);
  }
  return task;
}

function genGap(rng, op) {
  if (op === "sub") {
    const a = rng.int(40, 96);
    const result = rng.int(10, a - 12);
    const b = a - result;
    const task = {
      type: "missing",
      module: "rechnen",
      skill: "missing-sub",
      level: 7,
      lehrplan: "MA.1.A.4",
      op: "-",
      a,
      b,
      result,
      blank: "b",
      answer: b,
      operands: [a, b],
      prompt: `${a} − ? = ${result}`,
    };
    return task;
  }
  const result = rng.int(40, 100);
  const a = rng.int(12, result - 12);
  const b = result - a;
  return {
    type: "missing",
    module: "rechnen",
    skill: "missing-add",
    level: 7,
    lehrplan: "MA.1.A.4",
    op: "+",
    a,
    b,
    result,
    blank: "b",
    answer: b,
    operands: [a, b],
    prompt: `${a} + ? = ${result}`,
  };
}

const SUB_STORIES = [
  (a, b) => `Im Korb liegen ${a} Steine. ${b} rollen weg. Wie viele bleiben?`,
  (a, b) => `Du hast ${a} Punkte. ${b} Punkte fallen weg. Wie viele bleiben?`,
  (a, b) => `Der Trail ist ${a} Meter lang. ${b} Meter bist du schon gefahren. Wie viele Meter fehlen noch?`,
];

const ADD_STORIES = [
  (a, b) => `Du sammelst ${a} Punkte und dann noch ${b} Punkte. Wie viele Punkte sind das?`,
  (a, b) => `Im Veloladen kostet die Klingel ${a} Fr. und das Licht ${b} Fr. Wie viel kosten beide zusammen?`,
  (a, b) => `Auf dem Platz stehen ${a} Velos und ${b} Velos. Wie viele Velos sind das zusammen?`,
];

function genStory(rng, op) {
  const base = generateRechnen(op === "sub" ? "sub-nocross" : "add-nocross", 3, rng);
  const tell = op === "sub" ? rng.pick(SUB_STORIES) : rng.pick(ADD_STORIES);
  base.type = "story";
  base.skill = op === "sub" ? "story-sub" : "story-add";
  base.level = 8;
  base.prompt = tell(base.a, base.b, base.result);
  return base;
}

function genWall(level, rng, opts) {
  if (level <= 2) {
    const task = generateWall("wall-4", 2, rng, { race: Boolean(opts.race) });
    task.ladder = 2;
    task.prompt = "Vier Reihen. In jeder Reihe steht schon eine Zahl. Immer nur zwei Zahlen.";
    return task;
  }
  return generateSubtractionWall(rng, opts);
}

export function generateSubtractionWall(rng, opts = {}) {
  const rows = rng.chance(0.45) ? 3 : 4;
  let grid = null;
  for (let i = 0; i < 80; i++) {
    const base = rows === 3
      ? [rng.int(3, 24), rng.int(3, 24), rng.int(3, 24)]
      : [rng.int(2, 12), rng.int(2, 12), rng.int(2, 12), rng.int(2, 12)];
    const next = solveFromBase(base);
    if (wallOk(next)) {
      grid = next;
      break;
    }
  }
  if (!grid) grid = solveFromBase(rows === 4 ? [2, 3, 2, 3] : [4, 5, 6]);
  if (rows === 4) {
    let mask = revealOnePerRow(grid, rng);
    if (!mask) {
      grid = solveFromBase([2, 3, 2, 3]);
      mask = revealOnePerRow(grid, rng);
    }
    if (mask) {
      return {
        type: "wall",
        module: "mauern",
        skill: "wall-4",
        level: 3,
        ladder: 3,
        lehrplan: "MA.1.B.1",
        grid,
        given: mask,
        prompt: "Ein Wert pro Reihe steht schon. Fülle den Rest, immer mit zwei Zahlen.",
        operands: [2, 2],
      };
    }
  }
  const given = grid.map((row) => row.map(() => true));
  const baseRow = grid.length - 1;
  const c = rng.int(0, baseRow === 0 ? 0 : grid[baseRow].length - 2);
  given[baseRow][c] = false;
  if (!opts.race) {
    if (c > 0) given[baseRow - 1][c] = false;
    else if (grid[baseRow - 1].length > 1) given[baseRow - 1][1] = false;
  }
  return {
    type: "wall",
    module: "mauern",
    skill: rows === 4 ? "wall-4" : "wall-3",
    level: 3,
    ladder: 3,
    lehrplan: "MA.1.B.1",
    grid,
    given,
    prompt: opts.race
      ? "Welcher Stein fehlt unten? Rechne den Stein oben minus den Nachbarn."
      : "Ein Stein fehlt unten oder in der Mitte. Oben minus Nachbar, oder die zwei darunter.",
    operands: [2, 2],
  };
}

function genPlace(level, rng) {
  if (level <= 2) return hardBundle(rng);
  const roll = rng.int(1, 3);
  if (roll === 1) return hardBundle(rng);
  if (roll === 2) return mixedPair(rng);
  return mixedRead(rng);
}

function hardBundle(rng) {
  const tens = rng.int(0, 9);
  const ones = 10;
  const answer = valueOf(tens, ones);
  const parts = canonical(answer);
  return {
    type: "rebundle",
    module: "stellenwert",
    skill: "rebundle",
    level: 2,
    ladder: 2,
    lehrplan: "MA.1.A.1",
    tens,
    ones,
    answer,
    answerA: parts.tens,
    answerB: parts.ones,
    prompt: "Diese 10 Einer sind 1 Zehner. Welche Zahl ist das?",
  };
}

function mixedRead(rng) {
  const tens = rng.int(1, 9);
  const ones = rng.int(0, 9);
  const answer = valueOf(tens, ones);
  return {
    type: "rods",
    module: "stellenwert",
    skill: "read-rods",
    level: 3,
    ladder: 3,
    lehrplan: "MA.1.A.1",
    tens,
    ones,
    answer,
    prompt: "Welche Zahl zeigen die Zehnerstangen und die Einerpunkte?",
  };
}

function mixedPair(rng) {
  const read = mixedRead(rng);
  const parts = canonical(read.answer);
  return {
    type: "pair",
    module: "stellenwert",
    skill: "rebundle",
    level: 3,
    ladder: 3,
    lehrplan: "MA.1.A.1",
    tens: read.tens,
    ones: read.ones,
    number: read.answer,
    answerA: parts.tens,
    answerB: parts.ones,
    prompt: "Wie viele Zehner und wie viele Einer siehst du?",
  };
}

const RP_STEPS = [10, 20, 30, 40, 50, 60, 70, 80, 90];

function genMoney(level, rng, kind) {
  if (level <= 2) {
    const roll = kind || rng.pick(["count", "pay", "count"]);
    return roll === "pay" ? mixedPay(rng) : mixedCount(rng);
  }
  const roll = kind || rng.pick(["change", "shop"]);
  return roll === "shop" ? mixedShop(rng) : mixedChange(rng);
}

function mixedCount(rng) {
  const ids = ["rp10", "rp20", "rp50", "fr1", "fr2"];
  let pieces = [];
  let cents = 0;
  for (let i = 0; i < 30; i++) {
    pieces = [rng.pick(["fr1", "fr2"]), rng.pick(["rp10", "rp20", "rp50"]), rng.pick(ids)];
    cents = pieces.reduce((sum, id) => sum + ({ rp10: 10, rp20: 20, rp50: 50, fr1: 100, fr2: 200 })[id], 0);
    if (cents % 100 !== 0 && cents <= 500) break;
  }
  const parts = splitCents(cents);
  return {
    type: "count",
    module: "geld",
    skill: "count-rp",
    level: 2,
    ladder: 2,
    lehrplan: "MA.3.A.1",
    pieces,
    cents,
    unit: "pair",
    answerA: parts.fr,
    answerB: parts.rp,
    prompt: "Wie viel ist das zusammen? Schreibe Franken und Rappen.",
  };
}

function mixedPay(rng) {
  const bank = ["fr1", "fr2", "rp10", "rp20", "rp50"];
  let price = 0;
  for (let i = 0; i < 20; i++) {
    const fr = rng.int(1, 4);
    const rp = rng.pick(RP_STEPS);
    price = fr * 100 + rp;
    if (greedy(price, bank)) break;
  }
  return {
    type: "pay",
    module: "geld",
    skill: "pay-fr",
    level: 2,
    ladder: 2,
    lehrplan: "MA.3.A.2",
    priceCents: price,
    priceText: formatDecimalFrancs(price),
    bank,
    solution: greedy(price, bank),
    unit: "pair",
    prompt: `Lege genau ${formatDecimalFrancs(price)} in die Kasse.`,
  };
}

function mixedChange(rng) {
  const paidFr = rng.pick([5, 10, 20]);
  const paid = paidFr * 100;
  const rp = rng.pick(RP_STEPS);
  const maxFr = paidFr - 1;
  const fr = rng.int(0, Math.max(0, maxFr));
  let price = fr * 100 + rp;
  if (price >= paid) price = rp;
  const change = changeCents(paid, price);
  const parts = splitCents(change);
  const payPiece = paidFr === 5 ? "fr5" : paidFr === 10 ? "fr10" : "fr20";
  return {
    type: "change",
    module: "geld",
    skill: "change-rp",
    level: 3,
    ladder: 3,
    lehrplan: "MA.3.A.2",
    priceCents: price,
    paidCents: paid,
    priceText: formatDecimalFrancs(price),
    paidText: `${paidFr} Fr.`,
    unit: "pair",
    answerA: parts.fr,
    answerB: parts.rp,
    payPiece,
    prompt: `Der Preis ist ${formatDecimalFrancs(price)}. Du bezahlst mit ${paidFr} Fr. Wie viel Rückgeld? Schreibe Franken und Rappen.`,
  };
}

const RP_SHOP = [
  { id: "klingel", name: "Klingel", cents: 350 },
  { id: "flasche", name: "Trinkflasche", cents: 420 },
  { id: "licht", name: "Licht", cents: 280 },
  { id: "schloss", name: "Schloss", cents: 180 },
  { id: "helm", name: "Helm", cents: 1250 },
  { id: "pumpe", name: "Pumpe", cents: 1550 },
  { id: "reifen", name: "Ersatzreifen", cents: 3000 },
];

function mixedShop(rng) {
  const paidFr = rng.pick([5, 10, 20]);
  const budget = paidFr * 100;
  const cheap = RP_SHOP.filter((item) => item.cents < budget && item.cents % 100 !== 0);
  const over = RP_SHOP.filter((item) => item.cents > budget);
  const items = rng.shuffle([...rng.shuffle(cheap).slice(0, 2), over.length ? rng.pick(over) : null].filter(Boolean));
  return {
    type: "shop",
    mode: "change",
    module: "geld",
    skill: "shop-rp",
    level: 3,
    ladder: 3,
    lehrplan: "MA.3.A.2 · NMG.6.5",
    budgetCents: budget,
    paidCents: budget,
    paidText: `${paidFr} Fr.`,
    payPiece: paidFr === 5 ? "fr5" : paidFr === 10 ? "fr10" : "fr20",
    items: items.map((item) => ({ ...item, priceText: formatDecimalFrancs(item.cents) })),
    unit: "pair",
    prompt: `Veloladen. Du bezahlst mit ${paidFr} Fr. Wähle etwas und rechne das Rückgeld.`,
  };
}
