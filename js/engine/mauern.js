/** Number walls. Each stone is the sum of exactly two stones below. */

export function solveFromBase(base) {
  const bottomUp = [base.slice()];
  let row = base;
  while (row.length > 1) {
    const next = [];
    for (let i = 0; i < row.length - 1; i++) next.push(row[i] + row[i + 1]);
    bottomUp.push(next);
    row = next;
  }
  return bottomUp.reverse();
}

export function wallOk(grid) {
  if (!grid?.length) return false;
  for (let r = 0; r < grid.length; r++) {
    if (grid[r].length !== r + 1) return false;
    for (const n of grid[r]) {
      if (!Number.isInteger(n) || n < 0 || n > 100) return false;
    }
    if (r < grid.length - 1) {
      for (let c = 0; c < grid[r].length; c++) {
        const sum = grid[r + 1][c] + grid[r + 1][c + 1];
        if (grid[r][c] !== sum) return false;
      }
    }
  }
  return true;
}

function makeBase(rows, level, rng) {
  if (rows === 3) {
    const max = level === 1 ? 12 : level === 2 ? 22 : 30;
    return [rng.int(1, max), rng.int(1, max), rng.int(1, max)];
  }
  const max = 12;
  return [rng.int(1, max), rng.int(1, max), rng.int(1, max), rng.int(1, max)];
}

export function generateWall(skill, level, rng, opts = {}) {
  const lv = level < 2 ? 1 : level > 2 ? 3 : 2;
  const rows = skill === "wall-4" || lv === 3 ? 4 : 3;
  const useRows = skill === "wall-3" ? 3 : skill === "wall-4" ? 4 : rows;
  let grid = null;
  let base = null;
  for (let i = 0; i < 300; i++) {
    base = makeBase(useRows, lv, rng);
    grid = solveFromBase(base);
    if (wallOk(grid)) break;
    grid = null;
  }
  if (!grid) {
    base = useRows === 4 ? [2, 3, 2, 3] : [3, 4, 5];
    grid = solveFromBase(base);
  }

  const given = grid.map((row, r) => row.map(() => r === grid.length - 1));
  if (!opts.race && lv === 1 && grid.length === 3) {
    given[1][0] = true;
  }
  if (opts.race) {
    const choices = [];
    for (let r = 0; r < grid.length - 1; r++) {
      for (let c = 0; c < grid[r].length; c++) choices.push([r, c]);
    }
    const [hr, hc] = rng.pick(choices);
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) given[r][c] = true;
    }
    given[hr][hc] = false;
  }

  return {
    type: "wall",
    module: "mauern",
    skill: useRows === 4 ? "wall-4" : "wall-3",
    level: lv,
    lehrplan: "MA.1.B.1",
    grid,
    given,
    prompt: opts.race
      ? "Welcher Stein fehlt? Er ist die Summe der zwei Steine darunter."
      : "Fülle die leeren Steine. Jeder Stein ist die Summe der zwei Steine darunter.",
    operands: [2, 2],
  };
}

export function supportsKnown(task, filled, r, c) {
  if (r >= task.grid.length - 1) return false;
  const left = task.given[r + 1][c] || filled[r + 1]?.[c];
  const right = task.given[r + 1][c + 1] || filled[r + 1]?.[c + 1];
  return Boolean(left && right);
}

export function canFill(task, filled, r, c) {
  if (task.given[r][c]) return false;
  if (filled[r]?.[c]) return false;
  return supportsKnown(task, filled, r, c);
}

export function checkBrick(task, r, c, value) {
  return Number(value) === task.grid[r][c];
}

export function emptyCells(task, filled) {
  const out = [];
  for (let r = 0; r < task.grid.length; r++) {
    for (let c = 0; c < task.grid[r].length; c++) {
      if (!task.given[r][c] && !filled[r]?.[c]) out.push([r, c]);
    }
  }
  return out;
}

export function hintWall(task, r, c, depth) {
  const left = task.grid[r + 1][c];
  const right = task.grid[r + 1][c + 1];
  if (depth >= 2) return `${left} + ${right} = ${left + right}.`;
  return `Schau auf die zwei Steine darunter: ${left} und ${right}.`;
}
