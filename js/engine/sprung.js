/** Tens jumps: add or subtract 10, 20 or 30. Exactly two numbers. */

function clampLevel(level) {
  return level < 2 ? 1 : level > 2 ? 3 : 2;
}

export function generateSprung(skill, level, rng) {
  const lv = clampLevel(level);
  const down = skill === "jump-down" || (skill !== "jump-up" && rng.chance(0.5));
  const jump = lv === 1 ? 10 : lv === 2 ? rng.pick([10, 20]) : rng.pick([10, 20, 30]);
  let start;
  if (down) start = rng.int(jump / 10 + 1, 10) * 10 + (lv === 1 ? rng.int(0, 9) : rng.int(0, 9));
  else start = rng.int(0, Math.floor((100 - jump) / 10)) * 10 + rng.int(0, 9);
  if (down && start < jump) start = jump + rng.int(0, 9);
  if (!down && start + jump > 100) start = 100 - jump;
  const answer = down ? start - jump : start + jump;
  const op = down ? "-" : "+";
  return {
    type: "number",
    module: "sprung",
    skill: down ? "jump-down" : "jump-up",
    level: lv,
    lehrplan: "MA.1.A.3",
    op,
    a: start,
    b: jump,
    result: answer,
    blank: "c",
    answer,
    operands: [start, jump],
    prompt: down
      ? `Springe ${jump} zurück. ${start} − ${jump} =`
      : `Springe ${jump} vor. ${start} + ${jump} =`,
  };
}

export function generateSprungLadder(level, rng) {
  const lv = clampLevel(level);
  return generateSprung(rng.chance(0.5) ? "jump-down" : "jump-up", lv, rng);
}

export function validSprung(task) {
  if (!task || task.operands?.length !== 2) return false;
  const [a, b] = task.operands;
  if (![10, 20, 30].includes(b)) return false;
  if (task.op === "+") return a + b === task.answer && task.answer <= 100 && a >= 0;
  if (task.op === "-") return a - b === task.answer && task.answer >= 0 && a <= 100;
  return false;
}
