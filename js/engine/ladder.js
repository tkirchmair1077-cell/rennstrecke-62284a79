/** Curriculum rungs on top of the existing stages. Level 1 is today's content. */

import { generateRechnen } from "./rechnen.js?v=15";
import { generateWall, solveFromBase, wallOk, revealOnePerRow } from "./mauern.js?v=15";
import { generateStellenwert, canonical, valueOf } from "./stellenwert.js?v=15";
import { changeCents, greedy, splitCents, SHOP_ITEMS } from "./geld.js?v=15";
import { generateMalLadder } from "./mal.js?v=15";
import { generateZeitLadder } from "./zeit.js?v=15";
import { generateSprungLadder } from "./sprung.js?v=15";
import { generateFehlerLadder } from "./fehler.js?v=15";
import { generateLesenLadder } from "./lesen.js?v=15";
import { generateLaengeLadder } from "./laenge.js?v=15";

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
    { level: 1, name: "Volle Stunden", blurb: "Der lange Zeiger auf der 12. Schreibe die Stunde oder die digitale Zeit." },
    { level: 2, name: "Eine Stunde später", blurb: "Volle Stunde, dann eine Stunde weiter. Nach 12 kommt 1. Auch die digitale Zeit." },
    { level: 3, name: "Halbe Stunden", blurb: "Der lange Zeiger auf der 6. Stunde und 30 Minuten, auch als digitale Zeit." },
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
  (a, b) => `Im Heft sind ${a} Aufgaben. ${b} sind schon gelöst. Wie viele bleiben?`,
  (a, b) => `Auf dem Teller liegen ${a} Guetzli. ${b} werden gegessen. Wie viele bleiben?`,
  (a, b) => `Mia hat ${a} Murmeln. ${b} gibt sie weiter. Wie viele hat Mia noch?`,
  (a, b) => `Im Bus sitzen ${a} Kinder. ${b} steigen aus. Wie viele bleiben sitzen?`,
  (a, b) => `Der Vorrat hat ${a} Äpfel. ${b} Äpfel kommen in den Korb. Wie viele bleiben im Vorrat?`,
];

const ADD_STORIES = [
  (a, b) => `Du sammelst ${a} Punkte und dann noch ${b} Punkte. Wie viele Punkte sind das?`,
  (a, b) => `Im Veloladen kostet die Klingel ${a} Fr. und das Licht ${b} Fr. Wie viel kosten beide zusammen?`,
  (a, b) => `Auf dem Platz stehen ${a} Velos und ${b} Velos. Wie viele Velos sind das zusammen?`,
  (a, b) => `Nora hat ${a} Sticker und bekommt noch ${b} Sticker. Wie viele Sticker sind das?`,
  (a, b) => `Im Glas sind ${a} Perlen, dann kommen ${b} Perlen dazu. Wie viele Perlen sind das?`,
  (a, b) => `Die Klasse sammelt ${a} Blätter und danach ${b} Blätter. Wie viele Blätter sind das?`,
  (a, b) => `Luca liest ${a} Seiten und danach noch ${b} Seiten. Wie viele Seiten sind das?`,
  (a, b) => `Am Stand liegen ${a} Birnen und ${b} Birnen. Wie viele Birnen sind das zusammen?`,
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

const RP_STEPS = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95];
const RP_TENS = [10, 20, 30, 40, 50, 60, 70, 80, 90];
const MONEY_NAMES = ["Mia", "Luca", "Nora", "Lea", "Tim", "Sara", "Ben", "Emma", "Jonas", "Nina"];
const MONEY_SHOPS = [
  { name: "Veloladen", kind: "velo", place: "im Veloladen" },
  { name: "Bäckerei", kind: "beck", place: "in der Bäckerei" },
  { name: "Kiosk", kind: "kiosk", place: "im Kiosk" },
  { name: "Marktstand", kind: "markt", place: "am Marktstand" },
  { name: "Quartierladen", kind: "laden", place: "im Quartierladen" },
];

function genMoney(level, rng, kind) {
  if (level <= 2) {
    const roll = kind || rng.pick(["count", "pay", "count", "pay"]);
    return roll === "pay" ? mixedPay(rng) : mixedCount(rng);
  }
  const roll = kind || rng.pick(["change", "shop", "change"]);
  return roll === "shop" ? mixedShop(rng) : mixedChange(rng);
}

function mixedCount(rng) {
  const ids = ["rp5", "rp10", "rp20", "rp50", "fr1", "fr2"];
  const value = { rp5: 5, rp10: 10, rp20: 20, rp50: 50, fr1: 100, fr2: 200 };
  let pieces = [];
  let cents = 0;
  for (let i = 0; i < 40; i++) {
    const n = rng.int(3, 5);
    pieces = Array.from({ length: n }, () => rng.pick(ids));
    if (!pieces.some((id) => id.startsWith("fr"))) pieces[0] = rng.pick(["fr1", "fr2"]);
    if (!pieces.some((id) => id.startsWith("rp"))) pieces[1] = rng.pick(["rp5", "rp10", "rp20", "rp50"]);
    cents = pieces.reduce((sum, id) => sum + value[id], 0);
    if (cents % 100 !== 0 && cents <= 700) break;
  }
  if (cents % 100 === 0) {
    pieces = [...pieces, "rp20"];
    cents += 20;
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
  for (let i = 0; i < 30; i++) {
    const fr = rng.int(1, 8);
    const rp = rng.pick(RP_TENS);
    price = fr * 100 + rp;
    if (price <= 900 && greedy(price, bank)) break;
  }
  if (!greedy(price, bank)) price = 350;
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
  if (price % 100 === 0) price += rng.pick(RP_TENS);
  if (price >= paid) price = rp;
  const change = changeCents(paid, price);
  const parts = splitCents(change);
  const payPiece = paidFr === 5 ? "fr5" : paidFr === 10 ? "fr10" : "fr20";
  const who = rng.pick(MONEY_NAMES);
  const prompt = rng.chance(0.4)
    ? `${who} bezahlt ${formatDecimalFrancs(price)} mit ${paidFr} Fr. Wie viel Rückgeld? Schreibe Franken und Rappen.`
    : `Der Preis ist ${formatDecimalFrancs(price)}. Du bezahlst mit ${paidFr} Fr. Wie viel Rückgeld? Schreibe Franken und Rappen.`;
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
    prompt,
  };
}

function mixedPrice(rng, item, budget) {
  const lo = Math.max(15, item.min || 50);
  const hi = Math.max(lo, item.max || item.cents + 40);
  let cents = rng.int(lo, hi);
  cents = Math.max(5, Math.round(cents / 5) * 5);
  if (cents % 100 === 0) cents += rng.pick([5, 10, 15, 20, 25, 50, 75]);
  if (cents >= budget && cents % 100 === 0) cents += 5;
  return cents;
}

function mixedShop(rng) {
  const paidFr = rng.pick([5, 10, 20]);
  const budget = paidFr * 100;
  const shop = rng.pick(MONEY_SHOPS);
  const pool = [
    ...rng.shuffle(SHOP_ITEMS.filter((item) => item.kind === shop.kind)),
    ...rng.shuffle(SHOP_ITEMS.filter((item) => item.kind !== shop.kind)),
  ];
  const cheap = [];
  const over = [];
  for (const item of pool) {
    const cents = mixedPrice(rng, item, budget);
    const row = { id: item.id, name: item.name, cents };
    if (cents < budget && cents % 100 !== 0) cheap.push(row);
    else if (cents > budget) over.push(row);
    if (cheap.length >= 6 && over.length >= 3) break;
  }
  if (cheap.length < 2) {
    cheap.push({ id: "sticker", name: "Sticker", cents: Math.min(budget - 5, 150) });
    cheap.push({ id: "brot", name: "Brötli", cents: Math.min(budget - 10, 120) });
  }
  if (!over.length) over.push({ id: "reifen", name: "Ersatzreifen", cents: budget + 250 });
  const picked = [];
  const used = new Set();
  const preferred = cheap.filter((item) => SHOP_ITEMS.find((row) => row.id === item.id)?.kind === shop.kind);
  const cheapOrder = [...rng.shuffle(preferred), ...rng.shuffle(cheap.filter((item) => !preferred.includes(item)))];
  for (const item of cheapOrder) {
    if (used.has(item.id)) continue;
    used.add(item.id);
    picked.push(item);
    if (picked.length >= 2) break;
  }
  const decoy = rng.pick(over.filter((item) => !used.has(item.id))) || over[0];
  const items = rng.shuffle([...picked, decoy]);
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
    prompt: `${shop.name}. Du bezahlst mit ${paidFr} Fr. Wähle etwas und rechne das Rückgeld.`,
  };
}
