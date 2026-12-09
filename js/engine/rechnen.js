/** Plus and minus up to 100. Every task uses exactly two numbers. */

const MINUS = "−";

function ones(n) {
  return n % 10;
}

export function crossesAdd(a, b) {
  return ones(a) + ones(b) >= 10;
}

export function crossesSub(a, b) {
  return ones(a) < ones(b);
}

function taskBase(skill, level, extra) {
  return {
    type: extra.blank && extra.blank !== "c" ? "missing" : "number",
    module: "rechnen",
    skill,
    level,
    lehrplan: extra.lehrplan || "MA.1.A.3",
    op: extra.op,
    a: extra.a,
    b: extra.b,
    result: extra.result,
    blank: extra.blank || "c",
    answer: extra.answer,
    operands: [extra.a, extra.b],
    prompt: extra.prompt,
  };
}

function direct(skill, level, op, a, b) {
  const result = op === "+" ? a + b : a - b;
  const sign = op === "+" ? "+" : MINUS;
  return taskBase(skill, level, {
    op,
    a,
    b,
    result,
    blank: "c",
    answer: result,
    prompt: `${a} ${sign} ${b} =`,
  });
}

function missing(skill, level, op, a, b, blank) {
  const result = op === "+" ? a + b : a - b;
  const sign = op === "+" ? "+" : MINUS;
  let prompt;
  let answer;
  if (blank === "b") {
    prompt = `${a} ${sign} ? = ${result}`;
    answer = b;
  } else if (blank === "a") {
    prompt = `? ${sign} ${b} = ${result}`;
    answer = a;
  } else {
    prompt = `${a} ${sign} ${b} =`;
    answer = result;
  }
  return taskBase(skill, level, {
    op,
    a,
    b,
    result,
    blank,
    answer,
    prompt,
    lehrplan: "MA.1.A.4",
  });
}

function tryMany(make) {
  for (let i = 0; i < 400; i++) {
    const task = make();
    if (task && validArith(task)) return task;
  }
  return null;
}

export function validArith(task) {
  if (!task) return false;
  if (!Array.isArray(task.operands) || task.operands.length !== 2) return false;
  const [a, b] = task.operands;
  if (!Number.isInteger(a) || !Number.isInteger(b)) return false;
  if (a < 0 || b < 0 || a > 100 || b > 100) return false;
  if (task.op === "+") {
    if (a + b !== task.result || task.result > 100) return false;
  } else if (task.op === "-") {
    if (a < b || a - b !== task.result) return false;
  } else {
    return false;
  }
  if (task.answer < 0 || task.answer > 100) return false;
  const expected =
    task.blank === "a" ? a : task.blank === "b" ? b : task.result;
  return task.answer === expected;
}

const FALLBACK = {
  "add-nocross": { 1: [4, 3], 2: [24, 5], 3: [32, 21] },
  "add-cross": { 1: [8, 5], 2: [27, 6], 3: [38, 25] },
  "add-tens": { 1: [20, 10], 2: [30, 40], 3: [40, 50] },
  "add-to-ten": { 1: [7, 3], 2: [34, 6], 3: [58, 2] },
  "sub-nocross": { 1: [9, 4], 2: [48, 3], 3: [57, 24] },
  "sub-cross": { 1: [12, 5], 2: [42, 7], 3: [63, 28] },
  "sub-tens": { 1: [40, 10], 2: [70, 20], 3: [90, 40] },
  "sub-to-ten": { 1: [16, 6], 2: [47, 7], 3: [83, 3] },
  "missing-add": { 1: [6, 4], 2: [20, 3], 3: [28, 7] },
  "missing-sub": { 1: [9, 4], 2: [36, 6], 3: [42, 15] },
};

export function generateRechnen(skill, level, rng) {
  const lv = level < 2 ? 1 : level > 2 ? 3 : 2;
  const made = tryMany(() => build(skill, lv, rng));
  if (made) return made;
  const pair = FALLBACK[skill][lv];
  if (skill === "add-to-ten" || skill === "missing-add") {
    return missing(skill, lv, "+", pair[0], pair[1], "b");
  }
  if (skill === "sub-to-ten" || skill === "missing-sub") {
    return missing(skill, lv, "-", pair[0], pair[1], skill === "missing-sub" && lv === 3 ? "b" : "b");
  }
  const op = skill.startsWith("sub") ? "-" : "+";
  return direct(skill, lv, op, pair[0], pair[1]);
}

function build(skill, level, rng) {
  switch (skill) {
    case "add-nocross":
      return genAddNoCross(level, rng);
    case "add-cross":
      return genAddCross(level, rng);
    case "add-tens":
      return genAddTens(level, rng);
    case "add-to-ten":
      return genAddToTen(level, rng);
    case "sub-nocross":
      return genSubNoCross(level, rng);
    case "sub-cross":
      return genSubCross(level, rng);
    case "sub-tens":
      return genSubTens(level, rng);
    case "sub-to-ten":
      return genSubToTen(level, rng);
    case "missing-add":
      return genMissingAdd(level, rng);
    case "missing-sub":
      return genMissingSub(level, rng);
    default:
      return null;
  }
}

function genAddNoCross(level, rng) {
  let a;
  let b;
  if (level === 1) {
    a = rng.int(1, 16);
    b = rng.int(1, Math.min(9, 20 - a));
  } else if (level === 2) {
    a = rng.int(10, 80);
    b = rng.int(1, 9);
  } else {
    a = rng.int(11, 70);
    b = rng.int(11, 40);
  }
  if (a + b > 100 || crossesAdd(a, b)) return null;
  if (level === 1 && a + b > 20) return null;
  if (level === 3 && (a < 10 || b < 10)) return null;
  return direct("add-nocross", level, "+", a, b);
}

function genAddCross(level, rng) {
  let a;
  let b;
  if (level === 1) {
    a = rng.int(5, 9);
    b = rng.int(10 - ones(a), 9);
    if (a + b > 18) return null;
  } else if (level === 2) {
    a = rng.int(12, 89);
    if (ones(a) === 0) return null;
    b = rng.int(10 - ones(a), 9);
  } else {
    a = rng.int(15, 79);
    b = rng.int(15, 60);
    if (ones(a) + ones(b) < 10) return null;
  }
  if (a + b > 100 || !crossesAdd(a, b)) return null;
  return direct("add-cross", level, "+", a, b);
}

function genAddTens(level, rng) {
  const maxT = level === 1 ? 4 : 9;
  const ta = rng.int(1, maxT);
  const tb = rng.int(1, Math.min(maxT, 10 - ta));
  const a = ta * 10;
  const b = tb * 10;
  if (a + b > 100 || a + b === 0) return null;
  if (level === 3 && a + b < 50) return null;
  return direct("add-tens", level, "+", a, b);
}

function genAddToTen(level, rng) {
  let a;
  if (level === 1) {
    a = rng.int(1, 9);
  } else if (level === 2) {
    a = rng.int(1, 8) * 10 + rng.int(1, 9);
  } else {
    a = rng.int(2, 9) * 10 + rng.int(1, 8);
  }
  if (a >= 100 || ones(a) === 0) return null;
  const result = a + (10 - ones(a));
  if (result > 100) return null;
  const b = result - a;
  return missing("add-to-ten", level, "+", a, b, "b");
}

function genSubNoCross(level, rng) {
  let a;
  let b;
  if (level === 1) {
    a = rng.int(6, 18);
    if (ones(a) < 1) return null;
    b = rng.int(1, ones(a));
  } else if (level === 2) {
    a = rng.int(20, 99);
    if (ones(a) < 1) return null;
    b = rng.int(1, ones(a));
  } else {
    a = rng.int(30, 99);
    const tb = rng.int(1, Math.floor(a / 10) - 1);
    const ob = rng.int(0, ones(a));
    b = tb * 10 + ob;
    if (b < 10) return null;
  }
  if (b < 1 || a < b || crossesSub(a, b)) return null;
  return direct("sub-nocross", level, "-", a, b);
}

function genSubCross(level, rng) {
  let a;
  let b;
  if (level === 1) {
    a = rng.int(11, 18);
    b = rng.int(ones(a) + 1, Math.min(9, a - 1));
  } else if (level === 2) {
    a = rng.int(21, 98);
    if (ones(a) >= 9) return null;
    b = rng.int(ones(a) + 1, 9);
  } else {
    a = rng.int(32, 98);
    const tb = rng.int(1, Math.floor(a / 10) - 1);
    const ob = rng.int(ones(a) + 1, 9);
    b = tb * 10 + ob;
  }
  if (b < 1 || a <= b || !crossesSub(a, b)) return null;
  if (level === 3 && b < 10) return null;
  return direct("sub-cross", level, "-", a, b);
}

function genSubTens(level, rng) {
  const maxT = level === 1 ? 5 : 9;
  const ta = rng.int(level === 3 ? 5 : 2, maxT);
  const tb = rng.int(1, ta - 1);
  const a = ta * 10;
  const b = tb * 10;
  if (level === 3 && a - b < 20) return null;
  return direct("sub-tens", level, "-", a, b);
}

function genSubToTen(level, rng) {
  let a;
  if (level === 1) a = rng.int(11, 19);
  else if (level === 2) a = rng.int(2, 8) * 10 + rng.int(1, 9);
  else a = rng.int(3, 9) * 10 + rng.int(2, 9);
  if (ones(a) === 0) return null;
  const b = ones(a);
  const task = missing("sub-to-ten", level, "-", a, b, "b");
  task.lehrplan = "MA.1.A.3";
  return task;
}

function genMissingAdd(level, rng) {
  let a;
  let b;
  if (level === 1) {
    a = rng.int(1, 12);
    b = rng.int(1, 12 - Math.min(a, 11));
    if (a + b > 20 || crossesAdd(a, b)) return null;
  } else if (level === 2) {
    a = rng.int(10, 70);
    b = rng.int(1, 9);
    if (crossesAdd(a, b) || a + b > 100) return null;
  } else {
    a = rng.int(14, 70);
    b = rng.int(3, 9);
    if (!crossesAdd(a, b) || a + b > 100) return null;
  }
  const blank = rng.chance(0.5) ? "b" : "a";
  return missing("missing-add", level, "+", a, b, blank);
}

function genMissingSub(level, rng) {
  let a;
  let b;
  if (level === 1) {
    a = rng.int(6, 18);
    b = rng.int(1, a - 1);
  } else if (level === 2) {
    a = rng.int(20, 90);
    b = rng.int(1, Math.min(9, ones(a) || 1));
    if (ones(a) === 0) return null;
  } else {
    a = rng.int(30, 90);
    b = rng.int(ones(a) + 1, Math.min(9, a - 11));
    if (!crossesSub(a, b)) return null;
  }
  if (a <= b) return null;
  const blank = level === 1 ? "b" : rng.chance(0.65) ? "b" : "a";
  return missing("missing-sub", level, "-", a, b, blank);
}

/** depth 1 = strategy without the result. depth 2 = path including the result. */
export function hintRechnen(task, depth) {
  const { a, b, op, result } = task;
  if (op === "+") {
    if (crossesAdd(a, b) && b < 10) {
      const need = 10 - ones(a);
      const rest = b - need;
      const ten = a + need;
      if (depth >= 2) {
        return `Zuerst bis zum Zehner: ${a} + ${need} = ${ten}. Dann noch ${rest}. ${ten} + ${rest} = ${result}.`;
      }
      return `Gehe zuerst bis zum nächsten Zehner. Von ${a} fehlen noch ${need}.`;
    }
    if (depth >= 2) return `${a} + ${b} = ${result}.`;
    return "Rechne die Zehner und die Einer getrennt.";
  }
  if (crossesSub(a, b) && b < 10) {
    const down = ones(a);
    const rest = b - down;
    const ten = a - down;
    if (depth >= 2) {
      return `Zuerst zurück zum Zehner: ${a} ${MINUS} ${down} = ${ten}. Dann noch ${rest}. ${ten} ${MINUS} ${rest} = ${result}.`;
    }
    return `Gehe zuerst zurück zum Zehner. Das sind ${down} Einer.`;
  }
  if (depth >= 2) return `${a} ${MINUS} ${b} = ${result}.`;
  return "Rechne die Einer. Die Zehner bleiben, wenn nichts geborgt wird.";
}
