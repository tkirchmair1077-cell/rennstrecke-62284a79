/** Spot a wrong result, a number that breaks a step, or the even number of a pair. */

function clampLevel(level) {
  return level < 2 ? 1 : level > 2 ? 3 : 2;
}

function arith(skill, level, rng) {
  const sub = skill === "audit-sub" || (skill !== "audit-add" && rng.chance(0.5));
  let a;
  let b;
  if (sub) {
    a = rng.int(20, 90);
    b = level === 1 ? rng.pick([10, 20, 30]) : rng.int(2, 9);
    if (a <= b) a = b + 10;
  } else {
    a = rng.int(12, 70);
    b = level === 1 ? rng.pick([10, 20]) : rng.int(2, 9);
    if (a + b > 100) a = 100 - b;
  }
  const real = sub ? a - b : a + b;
  const truth = rng.chance(0.45);
  let shown = real;
  if (!truth) {
    const slips = sub
      ? [real + 10, real - 10, a + b, real + 2]
      : [a + (b === 20 ? 2 : b), real - 10, real + 10, a - b];
    shown = rng.pick(slips.filter((n) => n !== real && n >= 0 && n <= 100));
    if (shown == null) shown = real + (sub ? 10 : -10);
  }
  const op = sub ? "-" : "+";
  return {
    type: "audit",
    module: "fehler",
    skill: sub ? "audit-sub" : "audit-add",
    level,
    lehrplan: "MA.1.A.3",
    op,
    a,
    b,
    real,
    shown,
    truth: shown === real,
    answer: shown === real ? "yes" : "no",
    operands: [a, b],
    prompt: `Stimmt das? ${a} ${sub ? "−" : "+"} ${b} = ${shown}`,
  };
}

function oddTerm(level, rng) {
  const step = level === 1 ? 10 : rng.pick([2, 5, 10]);
  const dir = rng.chance(0.5) ? 1 : -1;
  const count = 5;
  const abs = step;
  let start = dir > 0
    ? rng.int(1, 4) * abs
    : rng.int(6, 9) * abs;
  const seq = Array.from({ length: count }, (_, i) => start + i * step * dir);
  if (seq.some((n) => n < 0 || n > 100)) return oddTerm(1, rng);
  const at = rng.int(1, count - 2);
  const wrong = seq[at] + (dir > 0 ? abs + 5 : -(abs + 5));
  if (wrong < 0 || wrong > 100 || seq.includes(wrong)) return oddTerm(1, rng);
  const shown = seq.map((n, i) => (i === at ? wrong : n));
  return {
    type: "pick",
    module: "fehler",
    skill: "odd-term",
    level,
    lehrplan: "MA.1.A.2",
    step: step * dir,
    sequence: seq,
    shown,
    answer: String(wrong),
    real: seq[at],
    operands: [abs, start],
    choices: shown.map((n) => ({ id: String(n), label: String(n) })),
    prompt: `Welche Zahl passt nicht? ${shown.join(", ")}`,
  };
}

function parity(level, rng) {
  const even = level === 1 ? rng.pick([2, 4, 6, 8, 10]) : rng.int(1, 12) * 2;
  let odd = even + rng.pick([1, 3, 5]);
  if (odd > 100) odd = even - 1;
  const pair = rng.chance(0.5) ? [even, odd] : [odd, even];
  return {
    type: "pick",
    module: "fehler",
    skill: "parity",
    level,
    lehrplan: "MA.1.A.2",
    answer: String(even),
    operands: pair,
    choices: pair.map((n) => ({ id: String(n), label: String(n) })),
    prompt: "Welche Zahl ist gerade? Man kann Paare machen, nichts bleibt übrig.",
  };
}

export function generateFehler(skill, level, rng) {
  const lv = clampLevel(level);
  if (skill === "odd-term") return oddTerm(lv, rng);
  if (skill === "parity") return parity(lv, rng);
  return arith(skill, lv, rng);
}

export function generateFehlerLadder(level, rng) {
  const lv = clampLevel(level);
  const skill = lv === 1 ? (rng.chance(0.5) ? "audit-sub" : "audit-add") : lv === 2 ? "parity" : "odd-term";
  return generateFehler(skill, lv, rng);
}

export function validFehler(task) {
  if (!task || task.operands?.length !== 2) return false;
  if (task.type === "audit") {
    const [a, b] = task.operands;
    const real = task.op === "-" ? a - b : a + b;
    return real === task.real && task.answer === (task.shown === real ? "yes" : "no") && b >= 0 && a >= 0 && real >= 0 && real <= 100;
  }
  if (task.type === "pick") return task.choices.some((choice) => choice.id === task.answer);
  return false;
}
