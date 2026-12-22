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
  { id: "klingel", name: "Klingel", cents: 300, min: 200, max: 450, kind: "velo" },
  { id: "flasche", name: "Trinkflasche", cents: 400, min: 250, max: 550, kind: "velo" },
  { id: "handschuhe", name: "Handschuhe", cents: 600, min: 400, max: 900, kind: "velo" },
  { id: "brille", name: "Schutzbrille", cents: 700, min: 500, max: 950, kind: "velo" },
  { id: "licht", name: "Licht", cents: 800, min: 450, max: 1200, kind: "velo" },
  { id: "schloss", name: "Schloss", cents: 900, min: 600, max: 1400, kind: "velo" },
  { id: "helm", name: "Helm", cents: 1200, min: 900, max: 1800, kind: "velo" },
  { id: "trikot", name: "Trikot", cents: 1500, min: 1200, max: 2200, kind: "velo" },
  { id: "pumpe", name: "Pumpe", cents: 2500, min: 1800, max: 2800, kind: "velo" },
  { id: "reifen", name: "Ersatzreifen", cents: 3000, min: 2200, max: 3500, kind: "velo" },
  { id: "kappe", name: "Ventilkappe", cents: 80, min: 40, max: 120, kind: "velo" },
  { id: "reflektor", name: "Reflektor", cents: 120, min: 80, max: 180, kind: "velo" },
  { id: "sticker", name: "Sticker", cents: 150, min: 70, max: 220, kind: "kiosk" },
  { id: "klicker", name: "Speichenklicker", cents: 230, min: 150, max: 320, kind: "velo" },
  { id: "gipfeli", name: "Gipfeli", cents: 180, min: 140, max: 250, kind: "beck" },
  { id: "brot", name: "Brötli", cents: 120, min: 90, max: 180, kind: "beck" },
  { id: "weggli", name: "Weggli", cents: 110, min: 80, max: 160, kind: "beck" },
  { id: "brezel", name: "Brezel", cents: 160, min: 120, max: 220, kind: "beck" },
  { id: "schoggi", name: "Schoggistängeli", cents: 150, min: 100, max: 250, kind: "kiosk" },
  { id: "glace", name: "Glace", cents: 250, min: 180, max: 350, kind: "kiosk" },
  { id: "saft", name: "Apfelsaft", cents: 220, min: 150, max: 320, kind: "kiosk" },
  { id: "nuss", name: "Nussstange", cents: 190, min: 140, max: 280, kind: "beck" },
  { id: "apfel", name: "Apfel", cents: 90, min: 60, max: 140, kind: "markt" },
  { id: "banane", name: "Banane", cents: 80, min: 50, max: 130, kind: "markt" },
  { id: "birne", name: "Birne", cents: 100, min: 70, max: 150, kind: "markt" },
  { id: "guetzli", name: "Guetzli", cents: 280, min: 200, max: 380, kind: "beck" },
  { id: "heft", name: "Heft", cents: 250, min: 180, max: 350, kind: "laden" },
  { id: "stift", name: "Farbstift", cents: 140, min: 80, max: 220, kind: "laden" },
  { id: "kleber", name: "Leimstift", cents: 320, min: 220, max: 420, kind: "laden" },
  { id: "radierer", name: "Radiergummi", cents: 110, min: 70, max: 180, kind: "laden" },
  { id: "karte", name: "Postkarte", cents: 170, min: 100, max: 250, kind: "kiosk" },
  { id: "ballon", name: "Ballon", cents: 130, min: 80, max: 200, kind: "kiosk" },
  { id: "seife", name: "Seife", cents: 350, min: 250, max: 480, kind: "laden" },
  { id: "tasche", name: "Stofftasche", cents: 450, min: 300, max: 700, kind: "laden" },
  { id: "muesli", name: "Müesliriegel", cents: 160, min: 110, max: 240, kind: "kiosk" },
  { id: "torte", name: "Torte", cents: 1800, min: 1400, max: 2400, kind: "beck" },
  { id: "zeitung", name: "Zeitschrift", cents: 1200, min: 1100, max: 1600, kind: "kiosk" },
  { id: "korb", name: "Früchtekorb", cents: 1400, min: 1200, max: 1800, kind: "markt" },
  { id: "thek", name: "Schulthek", cents: 2200, min: 1800, max: 3200, kind: "laden" },
];

const BY_ID = Object.fromEntries(PIECES.map((p) => [p.id, p]));

const SHOPS = [
  { id: "velo", name: "Veloladen", place: "im Veloladen" },
  { id: "beck", name: "Bäckerei", place: "in der Bäckerei" },
  { id: "kiosk", name: "Kiosk", place: "im Kiosk" },
  { id: "markt", name: "Marktstand", place: "am Marktstand" },
  { id: "laden", name: "Quartierladen", place: "im Quartierladen" },
];

const BUYERS = ["Mia", "Luca", "Nora", "Lea", "Tim", "Sara", "Ben", "Emma", "Jonas", "Nina", "Leo", "Lara"];

const RP_NICE = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95];
const RP_TENS = [10, 20, 30, 40, 50, 60, 70, 80, 90];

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
  for (let i = 0; i < 60; i++) {
    const n = rng.int(minN, maxN);
    const pieces = Array.from({ length: n }, () => rng.pick(ids));
    const cents = moneyValue(pieces);
    if (cents > 0 && cents <= maxCents) return { pieces, cents };
  }
  const id = rng.pick(ids);
  const other = rng.pick(ids);
  return { pieces: [id, other], cents: pieceById(id).cents + pieceById(other).cents };
}

function roundPrice(cents, { wholeFrancs = false, tensOnly = false } = {}) {
  let n = Math.max(5, Math.round(cents / 5) * 5);
  if (wholeFrancs) n = Math.max(100, Math.round(n / 100) * 100);
  if (tensOnly) n = Math.max(10, Math.round(n / 10) * 10);
  return n;
}

function priceFor(rng, item, opts = {}) {
  const lo = item.min || Math.max(5, item.cents - 80);
  const hi = item.max || item.cents + 80;
  if (opts.wholeFrancs) {
    const minFr = Math.max(1, Math.round(lo / 100) || 1);
    const maxFr = Math.max(minFr, Math.round(hi / 100));
    return rng.int(minFr, maxFr) * 100;
  }
  const raw = rng.int(lo, Math.max(lo, hi));
  return roundPrice(raw, opts);
}

function pickShop(rng, preferKind) {
  if (preferKind && rng.chance(0.28)) {
    const hit = SHOPS.find((shop) => shop.id === preferKind);
    if (hit) return hit;
  }
  return rng.pick(SHOPS);
}

function catalogFor(kind) {
  const same = SHOP_ITEMS.filter((item) => item.kind === kind);
  return same.length >= 3 ? same : SHOP_ITEMS;
}

function shopSelection(rng, budgetCents, pool, opts = {}) {
  const priced = pool.map((item) => {
    const cents = priceFor(rng, item, opts);
    return { id: item.id, name: item.name, cents, kind: item.kind };
  });
  const ok = priced.filter((it) => it.cents < budgetCents && it.cents > 0);
  let over = priced.filter((it) => it.cents > budgetCents);
  if (!over.length) {
    const bump = opts.wholeFrancs ? 100 : 50;
    over = priced
      .filter((it) => !ok.some((cheap) => cheap.id === it.id) || it.cents >= budgetCents)
      .map((it) => ({ ...it, cents: Math.max(it.cents, budgetCents + bump) }));
    if (!over.length && priced.length) {
      const item = priced[priced.length - 1];
      over = [{ ...item, cents: budgetCents + bump }];
    }
  }
  const cheap = rng.shuffle(ok).slice(0, rng.int(2, Math.min(3, Math.max(2, ok.length))));
  let decoy = over.length ? rng.pick(over) : null;
  if (!decoy) {
    const expensive = SHOP_ITEMS.filter((item) => (item.max || item.cents) > budgetCents);
    if (expensive.length) {
      const item = rng.pick(expensive);
      decoy = { id: item.id, name: item.name, cents: Math.max(budgetCents + 50, roundPrice(item.max || budgetCents + 100, opts)), kind: item.kind };
    }
  }
  const used = new Set(cheap.map((it) => it.id));
  if (decoy && used.has(decoy.id)) {
    const alt = SHOP_ITEMS.find((item) => !used.has(item.id));
    if (alt) decoy = { id: alt.id, name: alt.name, cents: budgetCents + (opts.wholeFrancs ? 100 : 50), kind: alt.kind };
  }
  const items = rng.shuffle(decoy ? [...cheap, decoy] : cheap);
  const unique = [];
  const seen = new Set();
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    unique.push({ id: item.id, name: item.name, cents: item.cents });
  }
  if (unique.filter((it) => it.cents <= budgetCents).length < 1) {
    const fallback = pool[0] || SHOP_ITEMS[0];
    const cheapCents = opts.wholeFrancs
      ? Math.max(100, budgetCents - 100)
      : Math.max(10, budgetCents - (opts.tensOnly ? 20 : 15));
    unique.unshift({ id: fallback.id, name: fallback.name, cents: cheapCents });
  }
  if (!unique.some((it) => it.cents > budgetCents)) {
    const decoyId = unique.some((it) => it.id === "helm") ? "reifen" : "helm";
    const decoyName = decoyId === "helm" ? "Helm" : "Ersatzreifen";
    unique.push({ id: decoyId, name: decoyName, cents: budgetCents + (opts.wholeFrancs ? 200 : 150) });
  }
  const affordable = unique.filter((it) => it.cents <= budgetCents);
  const pricey = unique.filter((it) => it.cents > budgetCents);
  return [...affordable.slice(0, 3), ...pricey.slice(0, 1)];
}

function payPieceFor(paidFr) {
  if (paidFr === 5) return "fr5";
  if (paidFr === 10) return "fr10";
  if (paidFr === 20) return "fr20";
  return "fr50";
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
  const ids = level === 1 ? ["fr1", "fr2", "fr5"] : level === 2 ? ["fr1", "fr2", "fr5", "fr10"] : ["fr1", "fr2", "fr5", "fr10", "fr20"];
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
  const ids = level === 1 ? ["fr1", "fr2", "fr5"] : level === 2 ? ["fr1", "fr2", "fr5", "fr10"] : ["fr1", "fr2", "fr5", "fr10"];
  const max = level === 1 ? 1200 : level === 2 ? 2500 : 4000;
  const minN = 2;
  const maxN = level === 1 ? 5 : 6;
  const { pieces, cents } = pile(rng, ids, minN, maxN, max);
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
  const francs = level === 1 ? rng.int(2, 12) : level === 2 ? rng.int(4, 19) : rng.int(8, 30);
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
  const paidChoices = level === 1 ? [5, 10] : level === 2 ? [5, 10, 20] : [10, 20];
  const paidFr = rng.pick(paidChoices);
  const priceFr = rng.int(1, paidFr - 1);
  const paid = paidFr * 100;
  const price = priceFr * 100;
  const change = changeCents(paid, price);
  const buyer = rng.pick(BUYERS);
  const shop = pickShop(rng);
  const story = rng.chance(0.45);
  const prompt = story
    ? `${buyer} kauft ${shop.place} etwas für ${priceFr} Fr. und bezahlt mit ${paidFr} Fr. Wie viel Rückgeld gibt es?`
    : `Der Preis ist ${priceFr} Fr. Du bezahlst mit ${paidFr} Fr. Wie viel Rückgeld bekommst du?`;
  return moneyTask("change-fr", level, {
    type: "change",
    lehrplan: "MA.3.A.2",
    priceCents: price,
    paidCents: paid,
    unit: "fr",
    answer: change / 100,
    payPiece: payPieceFor(paidFr),
    prompt,
  });
}

function genShopFr(level, rng) {
  const shop = pickShop(rng, "velo");
  const pool = catalogFor(shop.id).filter((it) => (it.max || it.cents) >= 100);
  const budgetFr = level === 1 ? rng.pick([5, 8, 10]) : level === 2 ? rng.pick([8, 10, 12]) : rng.pick([10, 15, 20]);
  const budgetCents = budgetFr * 100;
  const items = shopSelection(rng, budgetCents, pool.length ? pool : SHOP_ITEMS, { wholeFrancs: true });
  const buyer = rng.pick(BUYERS);
  if (level === 1) {
    return moneyTask("shop-fr", level, {
      type: "shop",
      mode: "exact",
      lehrplan: "MA.3.A.2 · NMG.6.4",
      budgetCents,
      items,
      bank: ["fr1", "fr2", "fr5"],
      unit: "fr",
      prompt: `${shop.name}. ${buyer} hat ${budgetFr} Fr. Wähle etwas, das du bezahlen kannst, und lege den Preis genau in die Kasse.`,
    });
  }
  const payPiece = budgetFr <= 10 ? "fr10" : "fr20";
  const paidCents = payPiece === "fr10" ? 1000 : 2000;
  const payBudget = Math.min(budgetCents, paidCents);
  const shelf = shopSelection(rng, payBudget, pool.length ? pool : SHOP_ITEMS, { wholeFrancs: true });
  return moneyTask("shop-fr", level, {
    type: "shop",
    mode: "change",
    lehrplan: "MA.3.A.2 · NMG.6.4",
    budgetCents: payBudget,
    paidCents,
    payPiece,
    items: shelf,
    unit: "fr",
    prompt: `${shop.name}. Du bezahlst mit ${formatMoney(paidCents)}. Wähle etwas und rechne das Rückgeld.`,
  });
}

function genCompareFr(level, rng) {
  const ids = level === 1 ? ["fr1", "fr2", "fr5"] : ["fr1", "fr2", "fr5", "fr10"];
  const max = level === 1 ? 1200 : 2500;
  let left = pile(rng, ids, 2, 5, max);
  let right = pile(rng, ids, 2, 5, max);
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
  const ids = level === 1 ? ["rp5", "rp10", "rp20", "rp50"] : level === 2 ? ["rp5", "rp10", "rp20", "rp50", "fr1"] : ["rp5", "rp10", "rp20", "rp50", "fr1", "fr2"];
  const max = level === 1 ? 250 : level === 2 ? 500 : 700;
  const { pieces, cents } = pile(rng, ids, 2, level === 1 ? 5 : 6, max);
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
  const kinds = level === 1
    ? ["fr-to-rp", "half", "fr-to-rp", "one"]
    : ["fr-to-rp", "mixed-to-rp", "rp-to-fr", "half", "rp-only"];
  const kind = rng.pick(kinds);
  if (kind === "half") {
    return moneyTask("convert-rp", level, {
      type: "number",
      unit: "rp",
      answer: 50,
      fromCents: 50,
      prompt: "½ Fr. = wie viele Rappen?",
      lehrplan: "MA.3.A.2",
    });
  }
  if (kind === "one" || (kind === "fr-to-rp" && level === 1 && rng.chance(0.35))) {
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
    const fr = level === 1 ? rng.int(1, 4) : rng.int(1, 9);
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
    const fr = rng.int(1, 6);
    const rp = rng.pick(RP_NICE);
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
  if (kind === "rp-only") {
    const cents = rng.pick(RP_NICE);
    return moneyTask("convert-rp", level, {
      type: "pair",
      unit: "pair",
      answerA: 0,
      answerB: cents,
      fromCents: cents,
      prompt: `${cents} Rp. = wie viele Franken und Rappen?`,
      lehrplan: "MA.3.A.2",
    });
  }
  const fr = rng.int(0, 5);
  const rp = rng.pick(RP_NICE);
  const cents = fr * 100 + rp;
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
  const paidChoices = level === 1 ? [200, 500] : level === 2 ? [200, 500, 1000] : [500, 1000, 2000];
  const paid = rng.pick(paidChoices);
  const step = level === 1 ? RP_TENS : RP_NICE;
  let price = rng.pick(step);
  if (level >= 2) {
    const maxFr = Math.max(0, Math.floor(paid / 100) - 1);
    const fr = rng.int(0, maxFr);
    price = fr * 100 + rng.pick(step);
  }
  if (price >= paid) price = rng.pick(step.filter((n) => n < paid));
  if (price % 5 !== 0) price -= price % 5;
  const change = changeCents(paid, price);
  const parts = splitCents(change);
  const buyer = rng.pick(BUYERS);
  const prompt = rng.chance(0.4)
    ? `${buyer} bezahlt ${formatMoney(price)} mit ${formatMoney(paid)}. Wie viel Rückgeld? Schreibe Franken und Rappen.`
    : `Der Preis ist ${formatMoney(price)}. Du bezahlst mit ${formatMoney(paid)}. Wie viel Rückgeld? Schreibe Franken und Rappen.`;
  const payPiece = paid === 200 ? "fr2" : paid === 500 ? "fr5" : paid === 1000 ? "fr10" : "fr20";
  return moneyTask("change-rp", level, {
    type: "change",
    lehrplan: "MA.3.A.2",
    priceCents: price,
    paidCents: paid,
    unit: "pair",
    answerA: parts.fr,
    answerB: parts.rp,
    payPiece,
    prompt,
  });
}

function genShopRp(level, rng) {
  const shop = pickShop(rng);
  const budgetChoices = level === 1 ? [200, 300] : level === 2 ? [200, 400, 500] : [400, 500, 800];
  const budgetCents = rng.pick(budgetChoices);
  const pool = catalogFor(shop.id);
  const items = shopSelection(rng, budgetCents, pool, { tensOnly: level === 1 });
  const buyer = rng.pick(BUYERS);
  if (level === 1) {
    return moneyTask("shop-rp", level, {
      type: "shop",
      mode: "exact",
      lehrplan: "MA.3.A.2 · NMG.6.5",
      budgetCents,
      items,
      bank: ["rp5", "rp10", "rp20", "rp50", "fr1", "fr2"],
      unit: "pair",
      prompt: `${shop.name}. ${buyer} hat ${formatMoney(budgetCents)}. Wähle etwas und bezahle genau.`,
    });
  }
  return moneyTask("shop-rp", level, {
    type: "shop",
    mode: "change",
    lehrplan: "MA.3.A.2 · NMG.6.5",
    budgetCents,
    paidCents: budgetCents,
    payPiece: budgetCents <= 200 ? "fr2" : budgetCents <= 500 ? "fr5" : "fr10",
    items,
    unit: "pair",
    prompt: `${shop.name}. Du bezahlst mit ${formatMoney(budgetCents)}. Wähle etwas und rechne das Rückgeld in Franken und Rappen.`,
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
