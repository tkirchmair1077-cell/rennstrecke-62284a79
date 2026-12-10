/** Skill and stage catalog. Child-facing copy uses Swiss spelling (ss, not eszett). */

export const MODULES = [
  {
    id: "rechnen",
    title: "Zahlen-Trail",
    short: "Plus und Minus",
    blurb: "Plus und Minus bis 100. Immer zwei Zahlen, immer auch Minus.",
    lehrplan: "MA.1.A.3",
    km: "1",
  },
  {
    id: "mauern",
    title: "Mauer-Downhill",
    short: "Zahlenmauern",
    blurb: "Jeder Stein ist die Summe der zwei Steine darunter.",
    lehrplan: "MA.1.B.1",
    km: "2",
  },
  {
    id: "stellenwert",
    title: "Zehner-Anstieg",
    short: "Zehner und Einer",
    blurb: "Zehnerstangen und Einerpunkte. 10 Einer werden 1 Zehner.",
    lehrplan: "MA.1.A.1",
    km: "3",
  },
  {
    id: "geld",
    title: "Laden-Sprint",
    short: "Franken und Rappen",
    blurb: "Münzen zählen, im Veloladen bezahlen und Rückgeld geben.",
    lehrplan: "MA.3.A.1",
    km: "4",
  },
  {
    id: "mal",
    title: "Mal-Runde",
    short: "Einmaleins 2, 5, 10",
    blurb: "Schritte, Verdoppeln, Gruppen und die Reihen 2, 5 und 10.",
    lehrplan: "MA.1.A.3",
    km: "5",
  },
  {
    id: "zeit",
    title: "Uhr-Sprint",
    short: "Volle und halbe Stunden",
    blurb: "Die Uhr lesen: volle Stunde, eine Stunde später, halbe Stunde.",
    lehrplan: "MA.3.A.1",
    km: "6",
  },
];

export const SKILLS = {
  "add-nocross": {
    module: "rechnen",
    op: "add",
    name: "Plus ohne Zehnerübergang",
    lehrplan: "MA.1.A.3",
    weakSeed: true,
  },
  "add-cross": {
    module: "rechnen",
    op: "add",
    name: "Plus mit Zehnerübergang",
    lehrplan: "MA.1.A.3",
    weakSeed: true,
  },
  "add-tens": {
    module: "rechnen",
    op: "add",
    name: "Zehner plus Zehner",
    lehrplan: "MA.1.A.3",
    weakSeed: false,
  },
  "add-to-ten": {
    module: "rechnen",
    op: "add",
    name: "Zum nächsten Zehner",
    lehrplan: "MA.1.A.3",
    weakSeed: false,
  },
  "sub-nocross": {
    module: "rechnen",
    op: "sub",
    name: "Minus ohne Zehnerübergang",
    lehrplan: "MA.1.A.3",
    weakSeed: true,
  },
  "sub-cross": {
    module: "rechnen",
    op: "sub",
    name: "Minus mit Zehnerübergang",
    lehrplan: "MA.1.A.3",
    weakSeed: true,
  },
  "sub-tens": {
    module: "rechnen",
    op: "sub",
    name: "Zehner minus Zehner",
    lehrplan: "MA.1.A.3",
    weakSeed: false,
  },
  "sub-to-ten": {
    module: "rechnen",
    op: "sub",
    name: "Zurück zum Zehner",
    lehrplan: "MA.1.A.3",
    weakSeed: false,
  },
  "missing-add": {
    module: "rechnen",
    op: "add",
    name: "Fehlende Zahl beim Plus",
    lehrplan: "MA.1.A.4",
    weakSeed: false,
  },
  "missing-sub": {
    module: "rechnen",
    op: "sub",
    name: "Fehlende Zahl beim Minus",
    lehrplan: "MA.1.A.4",
    weakSeed: false,
  },
  "wall-3": {
    module: "mauern",
    op: "wall",
    name: "Zahlenmauer mit 3 Reihen",
    lehrplan: "MA.1.B.1",
    weakSeed: false,
  },
  "wall-4": {
    module: "mauern",
    op: "wall",
    name: "Zahlenmauer mit 4 Reihen",
    lehrplan: "MA.1.B.1",
    weakSeed: false,
  },
  "read-rods": {
    module: "stellenwert",
    op: "place",
    name: "Zahl aus Stangen und Punkten",
    lehrplan: "MA.1.A.1",
    weakSeed: true,
  },
  split: {
    module: "stellenwert",
    op: "place",
    name: "In Zehner und Einer zerlegen",
    lehrplan: "MA.1.A.1",
    weakSeed: true,
  },
  rebundle: {
    module: "stellenwert",
    op: "place",
    name: "10 Einer bündeln",
    lehrplan: "MA.1.A.1",
    weakSeed: true,
  },
  "compare-num": {
    module: "stellenwert",
    op: "place",
    name: "Zahlen vergleichen",
    lehrplan: "MA.1.A.2",
    weakSeed: false,
  },
  build: {
    module: "stellenwert",
    op: "place",
    name: "Zahl legen",
    lehrplan: "MA.1.B.3",
    weakSeed: false,
  },
  "recognize-fr": {
    module: "geld",
    op: "money",
    name: "Münze oder Note erkennen (Franken)",
    lehrplan: "MA.3.A.1",
    weakSeed: false,
    rappen: false,
  },
  "count-fr": {
    module: "geld",
    op: "money",
    name: "Franken zählen",
    lehrplan: "MA.3.A.1",
    weakSeed: false,
  },
  "pay-fr": {
    module: "geld",
    op: "money",
    name: "Genau bezahlen (Franken)",
    lehrplan: "MA.3.A.2",
    weakSeed: false,
  },
  "change-fr": {
    module: "geld",
    op: "money",
    name: "Rückgeld in Franken",
    lehrplan: "MA.3.A.2",
    weakSeed: false,
  },
  "shop-fr": {
    module: "geld",
    op: "money",
    name: "Veloladen (Franken)",
    lehrplan: "MA.3.A.2 · NMG.6.4",
    weakSeed: false,
  },
  "compare-fr": {
    module: "geld",
    op: "money",
    name: "Geldbeträge vergleichen",
    lehrplan: "MA.3.A.1",
    weakSeed: false,
  },
  "recognize-rp": {
    module: "geld",
    op: "money",
    name: "Münze erkennen (Rappen)",
    lehrplan: "MA.3.A.1",
    rappen: true,
  },
  "count-rp": {
    module: "geld",
    op: "money",
    name: "Betrag mit Rappen zählen",
    lehrplan: "MA.3.A.1",
    rappen: true,
  },
  "convert-rp": {
    module: "geld",
    op: "money",
    name: "Franken und Rappen umrechnen",
    lehrplan: "MA.3.A.2",
    rappen: true,
  },
  "change-rp": {
    module: "geld",
    op: "money",
    name: "Rückgeld mit Rappen",
    lehrplan: "MA.3.A.2",
    rappen: true,
  },
  "shop-rp": {
    module: "geld",
    op: "money",
    name: "Veloladen (Rappen)",
    lehrplan: "MA.3.A.2 · NMG.6.5",
    rappen: true,
  },
  "skip-count": {
    module: "mal",
    op: "times",
    name: "In Schritten zählen",
    lehrplan: "MA.1.A.2",
    weakSeed: false,
  },
  "double-half": {
    module: "mal",
    op: "times",
    name: "Verdoppeln und halbieren",
    lehrplan: "MA.1.A.3",
    weakSeed: false,
  },
  "times-groups": {
    module: "mal",
    op: "times",
    name: "Gruppen malnehmen",
    lehrplan: "MA.1.A.3",
    weakSeed: false,
  },
  "times-row": {
    module: "mal",
    op: "times",
    name: "Reihen 2, 5 und 10",
    lehrplan: "MA.1.A.3",
    weakSeed: false,
  },
  "clock-hour": {
    module: "zeit",
    op: "time",
    name: "Volle Stunde ablesen",
    lehrplan: "MA.3.A.1",
    weakSeed: false,
  },
  "clock-later": {
    module: "zeit",
    op: "time",
    name: "Eine Stunde später",
    lehrplan: "MA.3.A.2",
    weakSeed: false,
  },
  "clock-half": {
    module: "zeit",
    op: "time",
    name: "Halbe Stunde ablesen",
    lehrplan: "MA.3.A.1",
    weakSeed: false,
  },
};

export function moduleById(id) {
  return MODULES.find((m) => m.id === id) || null;
}

export const MODULE_IDS = MODULES.map((mod) => mod.id);

export function skillsForModule(moduleId, { rappen = false } = {}) {
  return Object.keys(SKILLS).filter((id) => {
    const s = SKILLS[id];
    if (s.module !== moduleId) return false;
    if (s.rappen && !rappen) return false;
    return true;
  });
}
