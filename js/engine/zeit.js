/** Clock reading for cycle 1: full hours, one hour later, half hours. */

function clampLevel(level) {
  return level < 2 ? 1 : level > 2 ? 3 : 2;
}

function hourTask(skill, level, hour, minute, extra) {
  return {
    module: "zeit",
    skill,
    level,
    lehrplan: extra.lehrplan || "MA.3.A.1",
    showHour: hour,
    showMinute: minute,
    ...extra,
  };
}

export function generateZeit(skill, level, rng) {
  const lv = clampLevel(level);
  if (skill === "clock-half") return genHalf(lv, rng);
  if (skill === "clock-later") return genLater(lv, rng);
  return genHour(lv, rng);
}

export function generateZeitLadder(level, rng) {
  if (level <= 1) return genHour(2, rng);
  if (level === 2) return genLater(3, rng);
  return genHalf(2, rng);
}

function genHour(level, rng) {
  const easy = [1, 2, 3, 6, 9, 12];
  const hour = level === 1 ? rng.pick(easy) : rng.int(1, 12);
  return hourTask("clock-hour", level, hour, 0, {
    type: "clock",
    answer: hour,
    prompt: "Wie viel Uhr ist es? Schreibe die Stunde.",
  });
}

function genLater(level, rng) {
  let hour;
  if (level === 1) hour = rng.int(1, 6);
  else if (level === 2) hour = rng.int(1, 11);
  else hour = rng.int(1, 12);
  const answer = hour === 12 ? 1 : hour + 1;
  return hourTask("clock-later", level, hour, 0, {
    type: "clock",
    lehrplan: "MA.3.A.2",
    answer,
    prompt: `Es ist ${hour} Uhr. Wie viel Uhr ist es eine Stunde später?`,
  });
}

function genHalf(level, rng) {
  const easy = [3, 6, 9, 12];
  const hour = level === 1 ? rng.pick(easy) : rng.int(1, 12);
  return hourTask("clock-half", level, hour, 30, {
    type: "pair",
    answerA: hour,
    answerB: 30,
    prompt: "Wie spät ist es? Schreibe die Stunde und die Minuten.",
  });
}

export function validZeit(task) {
  if (!task || task.module !== "zeit") return false;
  if (!Number.isInteger(task.showHour) || task.showHour < 1 || task.showHour > 12) return false;
  if (task.showMinute !== 0 && task.showMinute !== 30) return false;
  if (task.type === "pair") {
    return task.answerA === task.showHour && task.answerB === 30 && task.showMinute === 30;
  }
  if (task.skill === "clock-later") {
    const next = task.showHour === 12 ? 1 : task.showHour + 1;
    return task.showMinute === 0 && task.answer === next;
  }
  return task.showMinute === 0 && task.answer === task.showHour;
}
