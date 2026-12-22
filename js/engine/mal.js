/** Intro to the 2, 5 and 10 rows: skip counting, groups, then the row. */

const ROWS = [2, 5, 10];
const STEP_WORD = { 2: "Zweier", 5: "Fünfer", 10: "Zehner" };

function clampLevel(level) {
  return level < 2 ? 1 : level > 2 ? 3 : 2;
}

function base(skill, level, extra) {
  return {
    module: "mal",
    skill,
    level,
    lehrplan: extra.lehrplan || "MA.1.A.3",
    ...extra,
  };
}

export function generateMal(skill, level, rng) {
  const lv = clampLevel(level);
  if (skill === "skip-count") return genSkip(lv, rng);
  if (skill === "double-half") return genDouble(lv, rng);
  if (skill === "times-groups") return genTimes(lv, rng, true);
  if (skill === "times-row") return genTimes(lv, rng, false);
  throw new Error(`unknown mal skill ${skill}`);
}

export function generateMalLadder(level, rng) {
  if (level <= 1) return genSkip(1, rng);
  if (level === 2) return genTimes(2, rng, true);
  return genTimes(3, rng, false);
}

function genSkip(level, rng) {
  const magnitude = level === 1 ? 2 : level === 2 ? rng.pick(ROWS) : rng.pick([5, 10]);
  const step = level > 1 && rng.chance(0.35) ? -magnitude : magnitude;
  const shown = 4;
  const maxAnswer = level === 1 ? 20 : 100;
  const abs = Math.abs(step);
  let start;
  if (step > 0) {
    const maxStart = maxAnswer - shown * step;
    const stepsN = Math.max(1, Math.floor(maxStart / step));
    start = rng.int(1, stepsN) * step;
  } else {
    const minStart = shown * abs;
    const stepsN = Math.max(1, Math.floor((maxAnswer - minStart) / abs));
    start = (Math.floor(minStart / abs) + rng.int(0, stepsN)) * abs;
  }
  const sequence = Array.from({ length: shown }, (_, i) => start + i * step);
  const next = start + shown * step;
  if (next > maxAnswer || next < 0 || sequence.some((n) => n < 0 || n > 100)) {
    const safeStep = 2;
    const safeStart = rng.int(1, 6) * safeStep;
    const safeSeq = Array.from({ length: shown }, (_, i) => safeStart + i * safeStep);
    return base("skip-count", level, {
      type: "skip",
      lehrplan: "MA.1.A.2",
      step: safeStep,
      sequence: safeSeq,
      answer: safeStart + shown * safeStep,
      prompt: "Zähle in Zweierschritten. Welche Zahl kommt als Nächstes?",
    });
  }
  const hide = level === 3 && rng.chance(0.5);
  if (hide) {
    const at = rng.int(1, shown - 2);
    return base("skip-count", level, {
      type: "skip",
      lehrplan: "MA.1.A.2",
      step,
      sequence,
      blankAt: at,
      answer: sequence[at],
      prompt: `Welche Zahl fehlt? Zähle in ${STEP_WORD[abs]}schritten.`,
    });
  }
  return base("skip-count", level, {
    type: "skip",
    lehrplan: "MA.1.A.2",
    step,
    sequence,
    answer: next,
    prompt: step < 0
      ? `Zähle rückwärts in ${STEP_WORD[abs]}schritten. Welche Zahl kommt als Nächstes?`
      : `Zähle in ${STEP_WORD[step]}schritten. Welche Zahl kommt als Nächstes?`,
  });
}

function genDouble(level, rng) {
  const halve = level > 1 && rng.chance(0.45);
  if (halve) {
    const n = rng.int(1, level === 2 ? 6 : 10) * 10;
    return base("double-half", level, {
      type: "double",
      kind: "half",
      n,
      answer: n / 2,
      prompt: `Halbiere ${n}.`,
    });
  }
  const n = level === 1 ? rng.pick([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20]) : rng.int(1, 10) * 5;
  return base("double-half", level, {
    type: "double",
    kind: "double",
    n,
    answer: n * 2,
    prompt: `Verdopple ${n}.`,
  });
}

function genTimes(level, rng, visual) {
  let row = 2;
  let factor = rng.int(1, 5);
  if (level === 2) {
    row = rng.pick(ROWS);
    factor = rng.int(1, 10);
  } else if (level === 3) {
    row = rng.pick(ROWS);
    factor = rng.int(2, 10);
  }
  if (row * factor > 100 || !ROWS.includes(row) || factor < 1 || factor > 10) {
    row = 2;
    factor = 3;
  }
  const product = row * factor;
  const missing = !visual && level === 3 && rng.chance(0.6);
  if (missing) {
    return base("times-row", level, {
      type: "times",
      a: row,
      b: factor,
      product,
      row,
      groups: factor,
      per: row,
      blank: "b",
      answer: factor,
      showGroups: false,
      prompt: `${row} × ? = ${product}`,
    });
  }
  const showGroups = visual || level === 1;
  const flip = !showGroups && rng.chance(0.5);
  const a = flip ? row : factor;
  const b = flip ? factor : row;
  const skill = visual ? "times-groups" : "times-row";
  return base(skill, level, {
    type: visual ? "groups" : "times",
    a,
    b,
    product,
    row,
    groups: factor,
    per: row,
    blank: "c",
    answer: product,
    showGroups,
    prompt: visual ? "Wie viele sind das?" : `${a} × ${b} =`,
  });
}

export function validMal(task) {
  if (!task || task.module !== "mal") return false;
  if (task.type === "double") {
    if (!Number.isInteger(task.n) || task.n < 1 || task.answer > 100) return false;
    if (task.kind === "half") return task.n % 10 === 0 && task.answer * 2 === task.n;
    return task.answer === task.n * 2 && task.answer <= 100 && (task.n <= 10 || task.n % 5 === 0);
  }
  if (task.type === "skip") {
    if (![2, 5, 10, -2, -5, -10].includes(task.step)) return false;
    if (!Array.isArray(task.sequence) || task.sequence.length < 3) return false;
    if (!task.sequence.every((n, i) => i === 0 || n === task.sequence[i - 1] + task.step)) return false;
    if (task.sequence.some((n) => n < 0 || n > 100)) return false;
    if (!Number.isInteger(task.answer) || task.answer < 0 || task.answer > 100) return false;
    if (task.blankAt != null) return task.sequence[task.blankAt] === task.answer;
    const last = task.sequence[task.sequence.length - 1];
    return task.answer === last + task.step;
  }
  if (![2, 5, 10].includes(task.per) || task.per > 10) return false;
  if (!Number.isInteger(task.groups) || task.groups < 1 || task.groups > 10) return false;
  if (task.per * task.groups !== task.product || task.product > 100) return false;
  if (task.a * task.b !== task.product) return false;
  if (task.blank === "b") return task.answer === task.b && task.a === task.row;
  return task.answer === task.product;
}
