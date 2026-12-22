/** Metres and centimetres. Every task has one correct answer. 1 m = 100 cm. */

const OBJECTS = [
  { name: "Bleistift", unit: "cm" },
  { name: "Radiergummi", unit: "cm" },
  { name: "Büroklammer", unit: "cm" },
  { name: "Fingernagel", unit: "cm" },
  { name: "Heft", unit: "cm" },
  { name: "Lineal", unit: "cm" },
  { name: "Trinkflasche", unit: "cm" },
  { name: "Handschuh", unit: "cm" },
  { name: "Klingel", unit: "cm" },
  { name: "Schlüssel", unit: "cm" },
  { name: "Löffel", unit: "cm" },
  { name: "Zahnbürste", unit: "cm" },
  { name: "Velo", unit: "m" },
  { name: "Tür", unit: "m" },
  { name: "Zimmer", unit: "m" },
  { name: "Schulweg", unit: "m" },
  { name: "Turnhalle", unit: "m" },
  { name: "Schwimmbecken", unit: "m" },
  { name: "Pausenplatz", unit: "m" },
  { name: "Veloweg", unit: "m" },
  { name: "Korridor", unit: "m" },
  { name: "Gartenzaun", unit: "m" },
];

function clampLevel(level) {
  return level < 2 ? 1 : level > 2 ? 3 : 2;
}

function task(skill, level, extra) {
  return {
    module: "laenge",
    skill,
    level,
    lehrplan: "MA.3.A.2",
    ...extra,
  };
}

export function generateLaenge(skill, level, rng) {
  const lv = clampLevel(level);
  if (skill === "len-sub") return genSub(lv, rng);
  if (skill === "len-convert") return genConvert(lv, rng);
  if (skill === "len-unit") return genUnit(rng);
  if (skill === "len-compare") return genCompare(lv, rng);
  return genAdd(lv, rng);
}

export function generateLaengeLadder(level, rng) {
  const lv = clampLevel(level);
  const skill = lv === 1 ? (rng.chance(0.5) ? "len-sub" : "len-add") : lv === 2 ? "len-convert" : rng.pick(["len-compare", "len-sub", "len-unit"]);
  return generateLaenge(skill, lv, rng);
}

function genAdd(level, rng) {
  if (level >= 3 && rng.chance(0.5)) {
    const a = rng.int(2, 6) * 10;
    const b = rng.int(1, 4) * 10;
    return task("len-add", level, {
      type: "number",
      op: "+",
      unit: "cm",
      a,
      b,
      answer: a + b,
      operands: [a, b],
      prompt: `Der erste Sprung ist ${a} cm. Der zweite ist ${b} cm länger. Wie lang ist der zweite Sprung in cm?`,
    });
  }
  if (level === 2) {
    const a = rng.int(1, 4);
    const b = rng.int(1, 4);
    return task("len-add", level, {
      type: "number",
      op: "+",
      unit: "m",
      a,
      b,
      answer: a + b,
      operands: [a, b],
      prompt: `${a} m + ${b} m = wie viele Meter?`,
    });
  }
  const a = rng.int(10, 60);
  const b = rng.int(5, 100 - a);
  return task("len-add", level, {
    type: "number",
    op: "+",
    unit: "cm",
    a,
    b,
    answer: a + b,
    operands: [a, b],
    prompt: `${a} cm + ${b} cm =`,
  });
}

function genSub(level, rng) {
  if (level >= 2 && rng.chance(0.55)) {
    const total = rng.int(4, 9) * 10;
    const done = rng.int(1, total / 10 - 1) * 10;
    return task("len-sub", level, {
      type: "number",
      op: "-",
      unit: "m",
      a: total,
      b: done,
      answer: total - done,
      operands: [total, done],
      prompt: `Der Trail ist ${total} m lang. ${done} m bist du schon gefahren. Wie viele Meter fehlen noch?`,
    });
  }
  const a = rng.int(20, 100);
  const b = rng.int(5, a - 1);
  return task("len-sub", level, {
    type: "number",
    op: "-",
    unit: "cm",
    a,
    b,
    answer: a - b,
    operands: [a, b],
    prompt: `${a} cm − ${b} cm =`,
  });
}

function genConvert(level, rng) {
  if (level === 1) {
    const metres = rng.int(1, 9);
    return task("len-convert", level, {
      type: "number",
      op: "convert",
      unit: "cm",
      metres,
      cm: 0,
      answer: metres * 100,
      operands: [metres, 100],
      prompt: `${metres} m = wie viele cm?`,
    });
  }
  if (level === 2) {
    const metres = rng.int(1, 6);
    const cm = rng.pick([5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90]);
    return task("len-convert", level, {
      type: "number",
      op: "convert",
      unit: "cm",
      metres,
      cm,
      answer: metres * 100 + cm,
      operands: [metres, cm],
      prompt: `${metres} m ${cm} cm = wie viele cm?`,
    });
  }
  const metres = rng.int(1, 8);
  const cm = rng.pick([0, 5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 80]);
  const total = metres * 100 + cm;
  return task("len-convert", level, {
    type: "pair",
    op: "convert",
    unit: "pair",
    metres,
    cm,
    answerA: metres,
    answerB: cm,
    answer: total,
    operands: [metres, cm],
    prompt: `${total} cm = wie viele Meter und Zentimeter?`,
  });
}

function genUnit(rng) {
  const item = rng.pick(OBJECTS);
  return task("len-unit", 1, {
    type: "pick",
    op: "unit",
    answer: item.unit,
    choices: [
      { id: "cm", label: "cm" },
      { id: "m", label: "m" },
    ],
    prompt: `Welche Einheit passt besser zu: ${item.name}?`,
  });
}

function genCompare(level, rng) {
  if (level >= 2 && rng.chance(0.5)) {
    const metres = rng.int(1, 3);
    const cm = rng.int(1, metres * 100 - 1);
    const leftLonger = rng.chance(0.5);
    const left = leftLonger ? `${metres} m` : `${cm} cm`;
    const right = leftLonger ? `${cm} cm` : `${metres} m`;
    return task("len-compare", level, {
      type: "pick",
      op: "compare",
      answer: leftLonger ? "left" : "right",
      choices: [
        { id: "left", label: left },
        { id: "right", label: right },
      ],
      prompt: "Welche Länge ist grösser?",
    });
  }
  let a = rng.int(10, 90);
  let b = rng.int(10, 90);
  if (a === b) b = a === 90 ? 80 : a + 10;
  return task("len-compare", level, {
    type: "pick",
    op: "compare",
    answer: a > b ? "a" : "b",
    choices: [
      { id: "a", label: `${a} cm` },
      { id: "b", label: `${b} cm` },
    ],
    prompt: "Welche Länge ist grösser?",
  });
}

export function validLaenge(task) {
  if (!task || task.module !== "laenge") return false;
  if (task.type === "number") {
    if (task.op === "+") return task.a + task.b === task.answer && task.operands.length === 2;
    if (task.op === "-") return task.a - task.b === task.answer && task.answer >= 0 && task.operands.length === 2;
    if (task.op === "convert") return task.metres * 100 + task.cm === task.answer;
  }
  if (task.type === "pair") {
    return task.answerA * 100 + task.answerB === task.answer && task.answerB < 100 && task.answerB >= 0;
  }
  if (task.type === "pick") {
    const hits = (task.choices || []).filter((choice) => choice.id === task.answer);
    return hits.length === 1;
  }
  return false;
}
