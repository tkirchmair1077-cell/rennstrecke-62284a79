/** Clock reading for cycle 1: full hours, one hour later, half hours, and analog to digital. */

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

export function clockHandAngles(hour, minute) {
  const safeHour = ((Number(hour) % 12) + 12) % 12;
  const safeMinute = Number(minute) || 0;
  return {
    hour: safeHour * 30 + safeMinute * 0.5,
    minute: safeMinute * 6,
  };
}

export function formatDigital(hour, minute) {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function parseDigital(raw) {
  const text = String(raw ?? "").trim().replace(".", ":");
  const match = /^(\d{1,2}):(\d{2})$/.exec(text);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return null;
  if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

export function digitalMatches(task, raw) {
  const parsed = parseDigital(raw);
  if (!parsed || !task) return false;
  return parsed.hour === task.showHour && parsed.minute === task.showMinute;
}

function wrapHour(hour) {
  if (hour < 1) return hour + 12;
  if (hour > 12) return hour - 12;
  return hour;
}

function digitalChoices(hour, minute, rng) {
  const correct = formatDigital(hour, minute);
  const pool = [
    formatDigital(wrapHour(hour + 1), minute),
    formatDigital(wrapHour(hour - 1), minute),
    formatDigital(hour, minute === 0 ? 30 : 0),
    formatDigital(wrapHour(hour + 1), minute === 0 ? 30 : 0),
    formatDigital(minute === 0 ? 12 : 6, (hour % 12) * 5),
  ];
  const wrong = [];
  for (const label of pool) {
    if (label === correct || wrong.includes(label)) continue;
    if (minute === 0 && label.endsWith(":35")) continue;
    wrong.push(label);
    if (wrong.length === 3) break;
  }
  while (wrong.length < 3) {
    const filler = formatDigital(wrapHour(hour + wrong.length + 2), minute);
    if (filler !== correct && !wrong.includes(filler)) wrong.push(filler);
    else break;
  }
  const labels = rng.shuffle([correct, ...wrong.slice(0, 3)]);
  return labels.map((label) => ({ id: label, label }));
}

export function generateZeit(skill, level, rng) {
  const lv = clampLevel(level);
  if (skill === "clock-digital") return genDigital(lv, rng);
  if (skill === "clock-half") return genHalf(lv, rng);
  if (skill === "clock-later") return genLater(lv, rng);
  return genHour(lv, rng);
}

export function generateZeitLadder(level, rng) {
  if (rng.chance(0.4)) return genDigital(level >= 3 ? 3 : 1, rng);
  if (level <= 1) return genHour(2, rng);
  if (level === 2) return genLater(3, rng);
  return genHalf(2, rng);
}

function genHour(level, rng) {
  const hour = rng.int(1, 12);
  return hourTask("clock-hour", level, hour, 0, {
    type: "clock",
    answer: hour,
    prompt: "Wie viel Uhr ist es? Schreibe die Stunde.",
  });
}

function genLater(level, rng) {
  const hour = rng.int(1, 12);
  const answer = hour === 12 ? 1 : hour + 1;
  return hourTask("clock-later", level, hour, 0, {
    type: "clock",
    lehrplan: "MA.3.A.2",
    answer,
    prompt: `Es ist ${hour} Uhr. Wie viel Uhr ist es eine Stunde später?`,
  });
}

function genHalf(level, rng) {
  const hour = rng.int(1, 12);
  return hourTask("clock-half", level, hour, 30, {
    type: "pair",
    answerA: hour,
    answerB: 30,
    prompt: "Wie spät ist es? Schreibe die Stunde und die Minuten.",
  });
}

function genDigital(level, rng) {
  const minute = level >= 3 ? 30 : 0;
  const hour = rng.int(1, 12);
  const answer = formatDigital(hour, minute);
  return hourTask("clock-digital", level, hour, minute, {
    type: "pick",
    answer,
    choices: digitalChoices(hour, minute, rng),
    prompt: "Wie viel Uhr ist es? Tippe die digitale Zeit.",
  });
}

export function isDigitalZeit(task) {
  return Boolean(task && task.module === "zeit" && task.skill === "clock-digital");
}

function stampDigital(next, current) {
  next.ladder = current.ladder || 1;
  next.race = current.race;
  next.id = current.id;
  if (current.climb) next.climb = current.climb;
  if (current.difficulty) next.difficulty = current.difficulty;
  if (current.stage) next.stage = current.stage;
  if (current.tourBand) next.tourBand = current.tourBand;
  return next;
}

function zeitKey(task) {
  return `${task.skill}|${task.showHour}|${task.showMinute}|${task.prompt}|${task.answer}`;
}

export function ensureZeitDigital(tasks, rng, minCount) {
  const list = Array.isArray(tasks) ? tasks : [];
  const zeitIdx = list.map((task, index) => (task?.module === "zeit" ? index : -1)).filter((index) => index >= 0);
  if (!zeitIdx.length) return list;
  const want = Math.min(minCount, Math.max(1, Math.floor(zeitIdx.length / 2) || 1));
  let have = list.filter(isDigitalZeit).length;
  const used = new Set(list.filter((task) => task?.module === "zeit").map(zeitKey));
  for (let i = zeitIdx.length - 1; i >= 0 && have < want; i--) {
    const index = zeitIdx[i];
    if (isDigitalZeit(list[index])) continue;
    const current = list[index];
    const level = current.showMinute === 30 || (current.ladder || 1) >= 3 ? 3 : 1;
    let next = null;
    for (let tries = 0; tries < 24; tries++) {
      const trial = stampDigital(genDigital(level, rng), current);
      if (!used.has(zeitKey(trial))) {
        next = trial;
        break;
      }
    }
    if (!next) next = stampDigital(genDigital(level, rng), current);
    used.delete(zeitKey(current));
    used.add(zeitKey(next));
    list[index] = next;
    have += 1;
  }
  return list;
}

export function validZeit(task) {
  if (!task || task.module !== "zeit") return false;
  if (!Number.isInteger(task.showHour) || task.showHour < 1 || task.showHour > 12) return false;
  if (task.showMinute !== 0 && task.showMinute !== 30) return false;
  if (task.skill === "clock-digital") {
    const answer = formatDigital(task.showHour, task.showMinute);
    if (task.type !== "pick" || task.answer !== answer) return false;
    if (!Array.isArray(task.choices) || task.choices.length < 4) return false;
    const labels = task.choices.map((choice) => choice.label);
    if (new Set(labels).size !== labels.length) return false;
    if (labels.filter((label) => label === answer).length !== 1) return false;
    return task.choices.every((choice) => choice.id === choice.label && parseDigital(choice.label));
  }
  if (task.type === "pair") {
    return task.answerA === task.showHour && task.answerB === 30 && task.showMinute === 30;
  }
  if (task.skill === "clock-later") {
    const next = task.showHour === 12 ? 1 : task.showHour + 1;
    return task.showMinute === 0 && task.answer === next;
  }
  return task.showMinute === 0 && task.answer === task.showHour;
}
