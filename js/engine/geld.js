/** Swiss money in cents. Drawings are original; values follow real denominations. */

export const PIECES = [
  { id: "rp5", cents: 5, label: "5 Rp.", short: "5", unit: "Rp.", shape: "coin", d: 54, fill: "#c4784a", edge: "#8d4e2a" },
  { id: "rp10", cents: 10, label: "10 Rp.", short: "10", unit: "Rp.", shape: "coin", d: 58, fill: "#e2b43a", edge: "#a67c12" },
  { id: "rp20", cents: 20, label: "20 Rp.", short: "20", unit: "Rp.", shape: "coin", d: 64, fill: "#f0c85a", edge: "#b08920" },
  { id: "rp50", cents: 50, label: "½ Fr.", short: "½", unit: "Fr.", shape: "coin", d: 70, fill: "#d5dbe2", edge: "#8e99a6" },
  { id: "fr1", cents: 100, label: "1 Fr.", short: "1", unit: "Fr.", shape: "coin", d: 76, fill: "#e7edf2", edge: "#8e99a6" },
  { id: "fr2", cents: 200, label: "2 Fr.", short: "2", unit: "Fr.", shape: "coin", d: 84, fill: "#dfe6ee", edge: "#7d8b99" },
  { id: "fr5", cents: 500, label: "5 Fr.", short: "5", unit: "Fr.", shape: "coin", d: 92, fill: "#f3e2a4", edge: "#c6a15a", inner: "#e7eef4" },
  { id: "fr10", cents: 1000, label: "10 Fr.", short: "10", unit: "Fr.", shape: "note", w: 120, h: 72, fill: "#d7e8c8", edge: "#6e9a62" },
  { id: "fr20", cents: 2000, label: "20 Fr.", short: "20", unit: "Fr.", shape: "note", w: 132, h: 76, fill: "#f0d7c4", edge: "#c4845a" },
  { id: "fr50", cents: 5000, label: "50 Fr.", short: "50", unit: "Fr.", shape: "note", w: 144, h: 80, fill: "#d5e0f0", edge: "#6d86b0" },
];

export const SHOP_ITEMS = [
  { id: "klingel", name: "Klingel", cents: 300 },
  { id: "flasche", name: "Trinkflasche", cents: 400 },
  { id: "handschuhe", name: "Handschuhe", cents: 600 },
  { id: "brille", name: "Schutzbrille", cents: 700 },
  { id: "licht", name: "Licht", cents: 800 },
  { id: "schloss", name: "Schloss", cents: 900 },
  { id: "helm", name: "Helm", cents: 1200 },
  { id: "trikot", name: "Trikot", cents: 1500 },
  { id: "pumpe", name: "Pumpe", cents: 2500 },
  { id: "reifen", name: "Ersatzreifen", cents: 3000 },
  { id: "kappe", name: "Ventilkappe", cents: 80 },
  { id: "reflektor", name: "Reflektor", cents: 120 },
  { id: "sticker", name: "Sticker", cents: 150 },
  { id: "klicker", name: "Speichenklicker", cents: 230 },
];

const BY_ID = Object.fromEntries(PIECES.map((p) => [p.id, p]));

export function pieceById(id) {
  return BY_ID[id] || null;
}

export function moneyValue(ids) {
  let sum = 0;
  for (const id of ids) {
    const p = pieceById(id);
    if (!p) return null;
    sum += p.cents;
  }
  return sum;
}

export function formatMoney(cents) {
  if (!Number.isInteger(cents) || cents < 0) return null;
  const fr = Math.floor(cents / 100);
  const rp = cents % 100;
  if (rp === 0) return `${fr} Fr.`;
  if (fr === 0) return `${rp} Rp.`;
  return `${fr} Fr. ${rp} Rp.`;
}

export function splitCents(cents) {
  return { fr: Math.floor(cents / 100), rp: cents % 100 };
}

/** Greedy change. Returns null when the allowed pieces cannot make the amount. */
export function greedy(cents, allowedIds) {
  if (!Number.isInteger(cents) || cents < 0) return null;
  const allowed = new Set(allowedIds || PIECES.map((p) => p.id));
  const denoms = PIECES.filter((p) => allowed.has(p.id)).sort((a, b) => b.cents - a.cents);
  const out = [];
  let left = cents;
  for (const p of denoms) {
    while (left >= p.cents) {
      out.push(p.id);
      left -= p.cents;
    }
  }
  if (left !== 0) return null;
  return out;
}

export function changeCents(paid, price) {
  if (!Number.isInteger(paid) || !Number.isInteger(price)) return null;
  if (price < 0 || paid < price) return null;
  return paid - price;
}

function lvOf(level) {
  return level < 2 ? 1 : level > 2 ? 3 : 2;
}

function pile(rng, ids, minN, maxN, maxCents) {
  for (let i = 0; i < 40; i++) {
    const n = rng.int(minN, maxN);
    const pieces = Array.from({ length: n }, () => rng.pick(ids));
    const cents = moneyValue(pieces);
    if (cents > 0 && cents <= maxCents) return { pieces, cents };
  }
  const id = ids[0];
  return { pieces: [id, id], cents: pieceById(id).cents * 2 };
}

function shopSelection(rng, budgetCents, pool) {
  const ok = pool.filter((it) => it.cents < budgetCents && it.cents > 0);
  const over = pool.filter((it) => it.cents > budgetCents);
  const cheap = rng.shuffle(ok).slice(0, 2);
  const decoy = over.length ? rng.pick(over) : null;
  const items = rng.shuffle(decoy ? [...cheap, decoy] : cheap);
  return items.map((it) => ({ id: it.id, name: it.name, cents: it.cents }));
}

export function generateGeld(skill, level, rng) {
  const lv = lvOf(level);
  switch (skill) {
    case "recognize-fr":
      return genRecognizeFr(lv, rng);
    case "count-fr":
      return genCountFr(lv, rng);
    case "pay-fr":
      return genPayFr(lv, rng);
    case "change-fr":
      return genChangeFr(lv, rng);
    case "shop-fr":
      return genShopFr(lv, rng);
    case "compare-fr":
      return genCompareFr(lv, rng);
    case "recognize-rp":
      return genRecognizeRp(lv, rng);
    case "count-rp":
      return genCountRp(lv, rng);
    case "convert-rp":
      return genConvert(lv, rng);
    case "change-rp":
      return genChangeRp(lv, rng);
    case "shop-rp":
      return genShopRp(lv, rng);
    default:
      throw new Error(`unknown money skill ${skill}`);
  }
}

function moneyTask(skill, level, extra) {
  return {
    module: "geld",
    skill,
    level,
    lehrplan: extra.lehrplan || "MA.3.A.1",
    ...extra,
  };
}

function genRecognizeFr(level, rng) {
  const ids = level === 1 ? ["fr1", "fr2", "fr5"] : level === 2 ? ["fr1", "fr2", "fr5", "fr10"] : ["fr2", "fr5", "fr10", "fr20"];
  const id = rng.pick(ids);
  const cents = pieceById(id).cents;
  return moneyTask("recognize-fr", level, {
    type: "recognize",
    pieceId: id,
    unit: "fr",
    answer: cents / 100,
    prompt: "Wie viele Franken ist das?",
  });
}

function genCountFr(level, rng) {
  const ids = level === 1 ? ["fr1", "fr2"] : level === 2 ? ["fr1", "fr2", "fr5"] : ["fr1", "fr2", "fr5", "fr10"];
  const max = level === 1 ? 1000 : level === 2 ? 2000 : 4000;
  const { pieces, cents } = pile(rng, ids, 2, level === 1 ? 4 : 5, max);
  return moneyTask("count-fr", level, {
    type: "count",
    pieces,
    cents,
    unit: "fr",
    answer: cents / 100,
    prompt: "Wie viele Franken sind das zusammen?",
  });
}

function genPayFr(level, rng) {
  const bank = level === 1 ? ["fr1", "fr2", "fr5"] : ["fr1", "fr2", "fr5", "fr10"];
  const francs = level === 1 ? rng.int(3, 9) : level === 2 ? rng.int(6, 18) : rng.int(11, 30);
  const priceCents = francs * 100;
  const solution = greedy(priceCents, bank);
  return moneyTask("pay-fr", level, {
    type: "pay",
    lehrplan: "MA.3.A.2",
    priceCents,
    bank,
    solution,
    unit: "fr",
    prompt: `Lege genau ${francs} Fr. in die Kasse.`,
  });
}

function genChangeFr(level, rng) {
  const paidFr = level === 1 ? rng.pick([5, 10]) : level === 2 ? rng.pick([10, 20]) : 20;
  const priceFr = level === 3 ? rng.int(11, 19) : rng.int(1, paidFr - 1);
  const paid = paidFr * 100;
  const price = priceFr * 100;
  const change = changeCents(paid, price);
  return moneyTask("change-fr", level, {
    type: "change",
    lehrplan: "MA.3.A.2",
    priceCents: price,
    paidCents: paid,
    unit: "fr",
    answer: change / 100,
    payPiece: paidFr === 5 ? "fr5" : paidFr === 10 ? "fr10" : paidFr === 20 ? "fr20" : "fr50",
    prompt: `Der Preis ist ${priceFr} Fr. Du bezahlst mit ${paidFr} Fr. Wie viel Rückgeld bekommst du?`,
  });
}

function genShopFr(level, rng) {
  const pool = SHOP_ITEMS.filter((it) => it.cents % 100 === 0 && it.cents >= 300 && it.cents <= 3000);
  if (level === 1) {
    const budgetCents = 1000;
    const items = shopSelection(rng, budgetCents, pool);
    return moneyTask("shop-fr", level, {
      type: "shop",
      mode: "exact",
      lehrplan: "MA.3.A.2 · NMG.6.4",
      budgetCents,
      items,
      bank: ["fr1", "fr2", "fr5"],
      unit: "fr",
      prompt: "Veloladen. Du hast 10 Fr. Wähle etwas, das du bezahlen kannst, und lege den Preis genau in die Kasse.",
    });
  }
  const budgetCents = level === 2 ? 1000 : 2000;
  const items = shopSelection(rng, budgetCents, pool);
  const payPiece = budgetCents === 1000 ? "fr10" : "fr20";
  return moneyTask("shop-fr", level, {
    type: "shop",
    mode: "change",
    lehrplan: "MA.3.A.2 · NMG.6.4",
    budgetCents,
    paidCents: budgetCents,
    payPiece,
    items,
    unit: "fr",
    prompt: `Veloladen. Du bezahlst mit ${formatMoney(budgetCents)}. Wähle etwas und rechne das Rückgeld.`,
  });
}

function genCompareFr(level, rng) {
  const ids = level === 1 ? ["fr1", "fr2"] : ["fr1", "fr2", "fr5"];
  const max = level === 1 ? 800 : 2000;
  let left = pile(rng, ids, 2, 4, max);
  let right = pile(rng, ids, 2, 4, max);
  if (rng.chance(0.15)) right = { pieces: left.pieces.slice(), cents: left.cents };
  const answer = left.cents === right.cents ? "equal" : left.cents > right.cents ? "left" : "right";
  return moneyTask("compare-fr", level, {
    type: "choice",
    left,
    right,
    answer,
    prompt: "Welche Seite ist mehr wert? Tippe sie an. Oder tippe «Gleich viel».",
  });
}

function genRecognizeRp(level, rng) {
  const ids = level === 1 ? ["rp10", "rp20", "rp50"] : ["rp5", "rp10", "rp20", "rp50"];
  const id = rng.pick(ids);
  const cents = pieceById(id).cents;
  return moneyTask("recognize-rp", level, {
    type: "recognize",
    lehrplan: "MA.3.A.1",
    pieceId: id,
    unit: "rp",
    answer: cents,
    prompt: "Wie viele Rappen ist das?",
  });
}

function genCountRp(level, rng) {
  const ids = level === 1 ? ["rp10", "rp20", "rp50"] : level === 2 ? ["rp5", "rp10", "rp20", "rp50", "fr1"] : ["rp5", "rp10", "rp20", "rp50", "fr1", "fr2"];
  const max = level === 1 ? 200 : 500;
  const { pieces, cents } = pile(rng, ids, 2, 4, max);
  const parts = splitCents(cents);
  return moneyTask("count-rp", level, {
    type: "count",
    pieces,
    cents,
    unit: "pair",
    answerA: parts.fr,
    answerB: parts.rp,
    prompt: "Wie viel ist das zusammen? Schreibe Franken und Rappen.",
  });
}

function genConvert(level, rng) {
  const kind = level === 1 ? rng.pick(["fr-to-rp", "half"]) : rng.pick(["fr-to-rp", "mixed-to-rp", "rp-to-fr"]);
  if (kind === "half" || (kind === "fr-to-rp" && level === 1 && rng.chance(0.4))) {
    return moneyTask("convert-rp", level, {
      type: "number",
      unit: "rp",
      answer: 100,
      fromCents: 100,
      prompt: "1 Fr. = wie viele Rappen?",
      lehrplan: "MA.3.A.2",
    });
  }
  if (kind === "fr-to-rp") {
    const fr = level === 1 ? 1 : rng.int(1, 5);
    return moneyTask("convert-rp", level, {
      type: "number",
      unit: "rp",
      answer: fr * 100,
      fromCents: fr * 100,
      prompt: `${fr} Fr. = wie viele Rappen?`,
      lehrplan: "MA.3.A.2",
    });
  }
  if (kind === "mixed-to-rp") {
    const fr = rng.int(1, 3);
    const rp = rng.pick([10, 20, 30, 50, 70]);
    const cents = fr * 100 + rp;
    return moneyTask("convert-rp", level, {
      type: "number",
      unit: "rp",
      answer: cents,
      fromCents: cents,
      prompt: `${formatMoney(cents)} = wie viele Rappen?`,
      lehrplan: "MA.3.A.2",
    });
  }
  const cents = rng.pick([150, 230, 250, 320, 400, 80, 50]);
  const parts = splitCents(cents);
  return moneyTask("convert-rp", level, {
    type: "pair",
    unit: "pair",
    answerA: parts.fr,
    answerB: parts.rp,
    fromCents: cents,
    prompt: `${cents} Rp. = wie viele Franken und Rappen?`,
    lehrplan: "MA.3.A.2",
  });
}

function genChangeRp(level, rng) {
  const paid = level === 1 ? 200 : level === 2 ? rng.pick([200, 500]) : 500;
  const prices = [30, 50, 80, 120, 150, 180, 230, 250, 320].filter((c) => c < paid);
  const price = rng.pick(prices);
  const change = changeCents(paid, price);
  const parts = splitCents(change);
  return moneyTask("change-rp", level, {
    type: "change",
    lehrplan: "MA.3.A.2",
    priceCents: price,
    paidCents: paid,
    unit: "pair",
    answerA: parts.fr,
    answerB: parts.rp,
    payPiece: paid === 200 ? "fr2" : "fr5",
    prompt: `Der Preis ist ${formatMoney(price)}. Du bezahlst mit ${formatMoney(paid)}. Wie viel Rückgeld? Schreibe Franken und Rappen.`,
  });
}

function genShopRp(level, rng) {
  const small = SHOP_ITEMS.filter((it) => it.cents < 500 && it.cents % 100 !== 0);
  const decoys = SHOP_ITEMS.filter((it) => it.cents >= 600);
  const budgetCents = level === 3 ? 500 : 200;
  const pool = [
    ...small.filter((it) => it.cents < budgetCents),
    ...decoys,
  ];
  const items = shopSelection(rng, budgetCents, pool.length ? pool : SHOP_ITEMS);
  if (level === 1) {
    return moneyTask("shop-rp", level, {
      type: "shop",
      mode: "exact",
      lehrplan: "MA.3.A.2 · NMG.6.5",
      budgetCents,
      items,
      bank: ["rp10", "rp20", "rp50", "fr1"],
      unit: "pair",
      prompt: `Veloladen. Du hast ${formatMoney(budgetCents)}. Wähle etwas und bezahle genau.`,
    });
  }
  return moneyTask("shop-rp", level, {
    type: "shop",
    mode: "change",
    lehrplan: "MA.3.A.2 · NMG.6.5",
    budgetCents,
    paidCents: budgetCents,
    payPiece: budgetCents === 200 ? "fr2" : "fr5",
    items,
    unit: "pair",
    prompt: `Veloladen. Du bezahlst mit ${formatMoney(budgetCents)}. Wähle etwas und rechne das Rückgeld in Franken und Rappen.`,
  });
}

export function checkGeld(task, input) {
  if (!task || !input) return false;
  if (task.type === "recognize" || (task.type === "number" && task.module === "geld") || (task.type === "count" && task.unit === "fr") || (task.type === "change" && task.unit === "fr")) {
    return Number(input.value) === task.answer;
  }
  if (task.type === "count" && task.unit === "pair") {
    return Number(input.a) === task.answerA && Number(input.b) === task.answerB;
  }
  if (task.type === "pair") {
    return Number(input.a) === task.answerA && Number(input.b) === task.answerB;
  }
  if (task.type === "change" && task.unit === "pair") {
    return Number(input.a) === task.answerA && Number(input.b) === task.answerB;
  }
  if (task.type === "pay") {
    return moneyValue(input.coins || []) === task.priceCents;
  }
  if (task.type === "choice") return input.choice === task.answer;
  if (task.type === "shop") {
    const item = (task.items || []).find((it) => it.id === input.itemId);
    if (!item || item.cents > task.budgetCents) return false;
    if (task.mode === "exact") return moneyValue(input.coins || []) === item.cents;
    const change = changeCents(task.paidCents, item.cents);
    if (change == null) return false;
    if (task.unit === "fr") return Number(input.value) === change / 100;
    const parts = splitCents(change);
    return Number(input.a) === parts.fr && Number(input.b) === parts.rp;
  }
  return false;
}
