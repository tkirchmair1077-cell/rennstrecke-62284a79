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

export function wallSolvable(task) {
  const filled = task.grid.map((row) => row.map(() => false));
  let guard = 0;
  while (emptyCells(task, filled).length && guard < 40) {
    const cell = emptyCells(task, filled).find(([r, c]) => canFill(task, filled, r, c));
    if (!cell) return false;
    filled[cell[0]][cell[1]] = true;
    guard += 1;
  }
  return emptyCells(task, filled).length === 0;
}

/** Exactly one given cell in each row, and the gaps can be filled in order. */
export function revealOnePerRow(grid, rng) {
  const lens = grid.map((row) => row.length);
  const total = lens.reduce((product, n) => product * n, 1);
  const choices = [];
  for (let n = 0; n < total; n++) {
    let x = n;
    const given = grid.map((row) => row.map(() => false));
    for (let r = 0; r < grid.length; r++) {
      const c = x % lens[r];
      x = Math.floor(x / lens[r]);
      given[r][c] = true;
    }
    if (given.every((row) => row.filter(Boolean).length === 1) && wallSolvable({ grid, given })) {
      choices.push(given);
    }
  }
  return choices.length ? rng.pick(choices) : null;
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

  let given = null;
  if (grid.length === 4) {
    given = revealOnePerRow(grid, rng);
    if (!given) {
      grid = solveFromBase([2, 3, 2, 3]);
      given = revealOnePerRow(grid, rng);
    }
  }
  if (!given) {
    given = grid.map((row, r) => row.map(() => r === grid.length - 1));
    if (!opts.race && lv === 1 && grid.length === 3) given[1][0] = true;
  }
  if (opts.race && grid.length < 4) {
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
    prompt: grid.length === 4
      ? "In jeder Reihe steht schon eine Zahl. Fülle den Rest, immer mit zwei Zahlen."
      : opts.race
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

function knownCell(task, filled, r, c) {
  return Boolean(task.given[r]?.[c] || filled?.[r]?.[c]);
}

/** Missing lower brick: parent minus the known neighbour. Two numbers only. */
export function subtractionOf(task, r, c) {
  if (!task?.grid || r <= 0) return null;
  const row = task.grid[r];
  if (c + 1 < row.length && c < task.grid[r - 1].length) {
    const parent = task.grid[r - 1][c];
    const sibling = row[c + 1];
    if (parent - sibling === row[c]) return { parent, sibling, answer: row[c] };
  }
  if (c > 0 && c - 1 < task.grid[r - 1].length) {
    const parent = task.grid[r - 1][c - 1];
    const sibling = row[c - 1];
    if (parent - sibling === row[c]) return { parent, sibling, answer: row[c] };
  }
  return null;
}

export function subtractionReady(task, filled, r, c) {
  if (r <= 0) return false;
  const rowLen = task.grid[r].length;
  if (c + 1 < rowLen && c < task.grid[r - 1].length && knownCell(task, filled, r - 1, c) && knownCell(task, filled, r, c + 1)) {
    return true;
  }
  if (c > 0 && knownCell(task, filled, r - 1, c - 1) && knownCell(task, filled, r, c - 1)) return true;
  return false;
}

export function canFill(task, filled, r, c) {
  if (task.given[r][c]) return false;
  if (filled[r]?.[c]) return false;
  if (supportsKnown(task, filled, r, c)) return true;
  return subtractionReady(task, filled, r, c);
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
  const below = r < task.grid.length - 1;
  if (!below || !task.given[r + 1]?.[c] || !task.given[r + 1]?.[c + 1]) {
    const sub = subtractionOf(task, r, c);
    if (sub) {
      if (depth >= 2) return `${sub.parent} − ${sub.sibling} = ${sub.answer}.`;
      return "Der Stein oben minus der Nachbarstein.";
    }
  }
  if (!below) return "Schau auf den Stein darüber und den Nachbarn.";
  const left = task.grid[r + 1][c];
  const right = task.grid[r + 1][c + 1];
  if (depth >= 2) return `${left} + ${right} = ${left + right}.`;
  return `Schau auf die zwei Steine darunter: ${left} und ${right}.`;
}
