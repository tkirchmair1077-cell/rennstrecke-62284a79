/** Place value: tens rods and ones dots, including re-bundling. */

export function canonical(n) {
  return { tens: Math.floor(n / 10), ones: n % 10 };
}

export function valueOf(tens, ones) {
  return tens * 10 + ones;
}

export function checkBuild(target, tens, ones) {
  if (!Number.isInteger(tens) || !Number.isInteger(ones)) return false;
  if (tens < 0 || ones < 0 || ones > 9) return false;
  const c = canonical(target);
  return tens === c.tens && ones === c.ones && valueOf(tens, ones) === target;
}

/** Any equivalent bundle (used by tests and the rebundle helper). */
export function sameValue(target, tens, ones) {
  return Number.isInteger(tens) && Number.isInteger(ones) && tens >= 0 && ones >= 0 && valueOf(tens, ones) === target;
}

function base(skill, level, extra) {
  return {
    module: "stellenwert",
    skill,
    level,
    lehrplan: extra.lehrplan || "MA.1.A.1",
    prompt: extra.prompt,
    ...extra,
  };
}

export function generateStellenwert(skill, level, rng) {
  const lv = level < 2 ? 1 : level > 2 ? 3 : 2;
  switch (skill) {
    case "read-rods":
      return genRead(lv, rng);
    case "split":
      return genSplit(lv, rng);
    case "rebundle":
      return genRebundle(lv, rng);
    case "compare-num":
      return genCompare(lv, rng);
    case "build":
      return genBuild(lv, rng);
    default:
      throw new Error(`unknown place skill ${skill}`);
  }
}

function genRead(level, rng) {
  let tens;
  let ones;
  if (level === 1) {
    tens = rng.int(0, 2);
    ones = rng.int(0, 9);
    if (tens === 0 && ones === 0) ones = rng.int(1, 9);
  } else if (level === 2) {
    tens = rng.int(1, 9);
    ones = rng.int(0, 9);
  } else {
    tens = rng.int(1, 7);
    ones = rng.int(10, 19);
  }
  const answer = valueOf(tens, ones);
  if (answer > 100) return genRead(level, rng);
  return base("read-rods", level, {
    type: "rods",
    tens,
    ones,
    answer,
    prompt:
      ones >= 10
        ? "Welche Zahl ist das? 10 Punkte sind 1 Zehner, aber zähle zuerst alles."
        : "Welche Zahl zeigen die Stangen und Punkte?",
  });
}

function genSplit(level, rng) {
  let n;
  if (level === 1) n = rng.int(10, 20);
  else if (level === 2) n = rng.int(10, 99);
  else n = rng.int(21, 99);
  const c = canonical(n);
  return base("split", level, {
    type: "pair",
    number: n,
    answerA: c.tens,
    answerB: c.ones,
    prompt: `Zerlege ${n} in Zehner und Einer.`,
  });
}

function genRebundle(level, rng) {
  const tens = level === 1 ? rng.int(0, 2) : rng.int(1, 6);
  const ones = level === 1 ? 10 + rng.int(0, 5) : rng.int(10, 19);
  const answer = valueOf(tens, ones);
  if (answer > 100) return genRebundle(level, rng);
  const c = canonical(answer);
  return base("rebundle", level, {
    type: "rebundle",
    tens,
    ones,
    answer,
    answerA: c.tens,
    answerB: c.ones,
    prompt: "Bündle 10 Einer zu 1 Zehner. Welche Zahl ist das?",
  });
}

function genCompare(level, rng) {
  const max = level === 1 ? 30 : 99;
  let left = rng.int(1, max);
  let right = rng.int(1, max);
  if (rng.chance(level === 3 ? 0.25 : 0.12)) right = left;
  else if (left === right) right = Math.min(max, left + rng.int(1, 3));
  const answer = left === right ? "equal" : left > right ? "left" : "right";
  const pack = (n) => {
    if (level === 3 && rng.chance(0.5)) {
      const c = canonical(n);
      if (c.tens > 0 && rng.chance(0.7)) {
        return { tens: c.tens - 1, ones: c.ones + 10, number: n };
      }
    }
    const c = canonical(n);
    return { tens: c.tens, ones: c.ones, number: n };
  };
  return base("compare-num", level, {
    type: "choice",
    lehrplan: "MA.1.A.2",
    left: pack(left),
    right: pack(right),
    answer,
    prompt: "Welche Zahl ist grösser? Tippe sie an. Oder tippe «Gleich viel».",
  });
}

function genBuild(level, rng) {
  let target;
  if (level === 1) target = rng.int(5, 20);
  else if (level === 2) target = rng.int(16, 80);
  else target = rng.int(21, 90);
  const c = canonical(target);
  const messy = level === 3;
  const startTens = messy ? Math.max(0, c.tens - 1) : 0;
  const startOnes = messy ? c.ones + 10 : 0;
  return base("build", level, {
    type: "build",
    lehrplan: "MA.1.B.3",
    target,
    startTens,
    startOnes,
    answerA: c.tens,
    answerB: c.ones,
    prompt: messy
      ? `Bündle und lege die Zahl ${target} ordentlich (Einer unter 10).`
      : `Lege die Zahl ${target} mit Zehnerstangen und Einerpunkten.`,
  });
}
