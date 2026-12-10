/** Pure totals over the on-device answer log. */

import { MODULES } from "./skills.js";

const DAY = 86400000;

export function startOfDay(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function addDays(midnight, days) {
  const d = new Date(midnight);
  d.setDate(d.getDate() + days);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function tally(list) {
  const rows = list || [];
  const total = rows.length;
  const correct = rows.reduce((sum, row) => sum + (row.correct ? 1 : 0), 0);
  const wrong = total - correct;
  return { total, correct, wrong, pct: total ? correct / total : null };
}

export function summarize(answers, now = Date.now()) {
  const rows = answers || [];
  const today0 = startOfDay(now);
  const tomorrow = addDays(today0, 1);
  const week0 = addDays(today0, -6);
  return {
    all: tally(rows),
    today: tally(rows.filter((row) => row.at >= today0 && row.at < tomorrow)),
    week: tally(rows.filter((row) => row.at >= week0 && row.at < tomorrow)),
  };
}

export function byStage(answers) {
  const rows = answers || [];
  return MODULES.map((mod) => ({
    module: mod.id,
    ...tally(rows.filter((row) => row.module === mod.id)),
  }));
}

export function byStageLevel(answers) {
  const rows = answers || [];
  const seen = new Map();
  for (const row of rows) {
    if (!row.module) continue;
    const ladder = Number(row.ladder) || 1;
    const key = `${row.module}:${ladder}`;
    if (!seen.has(key)) seen.set(key, { module: row.module, ladder, rows: [] });
    seen.get(key).rows.push(row);
  }
  const order = Object.fromEntries(MODULES.map((mod, index) => [mod.id, index]));
  return [...seen.values()]
    .map((bucket) => ({ module: bucket.module, ladder: bucket.ladder, ...tally(bucket.rows) }))
    .sort((a, b) => order[a.module] - order[b.module] || a.ladder - b.ladder);
}

export function dailySeries(answers, now = Date.now(), days = 14) {
  const today0 = startOfDay(now);
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const start = addDays(today0, -i);
    const end = addDays(start, 1);
    const slice = (answers || []).filter((row) => row.at >= start && row.at < end);
    out.push({ at: start, ...tally(slice) });
  }
  return out;
}

export function recentWrong(answers, limit = 20) {
  return (answers || [])
    .filter((row) => !row.correct)
    .slice()
    .sort((a, b) => a.at - b.at)
    .slice(-limit)
    .reverse();
}
