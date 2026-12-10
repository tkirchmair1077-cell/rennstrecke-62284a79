/** Short reading checks: one or two sentences and one multiple-choice question. */

const TEXTS = [
  {
    text: "Mia geht mit Papa in den Wald. Sie sehen ein Eichhörnchen auf einem Ast.",
    prompt: "Was sehen Mia und Papa?",
    answer: "Ein Eichhörnchen",
    wrong: ["Einen Fuchs", "Einen Vogel"],
  },
  {
    text: "Die Katze Mila trinkt Milch aus einer Schale. Am Abend schläft sie auf dem Sofa.",
    prompt: "Was trinkt Mila?",
    answer: "Milch",
    wrong: ["Saft", "Wasser"],
  },
  {
    text: "Heute schneit es. Lea baut im Garten einen Schneemann.",
    prompt: "Wo baut Lea den Schneemann?",
    answer: "Im Garten",
    wrong: ["Im Wald", "In der Schule"],
  },
  {
    text: "Der Schneemann trägt eine rote Mütze.",
    prompt: "Welche Farbe hat die Mütze?",
    answer: "Rot",
    wrong: ["Blau", "Grün"],
  },
  {
    text: "Am Samstag nehmen sie eine Decke und Brot mit. Sie essen das Brot im Wald.",
    prompt: "Was essen sie?",
    answer: "Brot",
    wrong: ["Suppe", "Apfel"],
  },
  {
    text: "Tim liest ein Buch. Das Buch liegt auf dem Tisch.",
    prompt: "Wo liegt das Buch?",
    answer: "Auf dem Tisch",
    wrong: ["Im Rucksack", "Unter dem Bett"],
  },
];

function clampLevel(level) {
  return level < 2 ? 1 : level > 2 ? 3 : 2;
}

export function generateLesen(skill, level, rng) {
  const lv = clampLevel(level);
  const pool = lv === 1 ? TEXTS.filter((item) => item.text.split(".").filter(Boolean).length <= 2).slice(0, 4) : TEXTS;
  const item = rng.pick(pool);
  const sentences = item.text.split(/(?<=\.)\s+/).filter(Boolean);
  const text = lv === 1 ? sentences[0] : sentences.slice(0, 2).join(" ");
  const choices = rng.shuffle([
    { id: "a", label: item.answer },
    ...item.wrong.slice(0, lv === 3 ? 2 : 1).map((label, index) => ({ id: String.fromCharCode(98 + index), label })),
  ]);
  const answer = choices.find((choice) => choice.label === item.answer).id;
  return {
    type: "pick",
    module: "lesen",
    skill: "read-q",
    level: lv,
    lehrplan: "D.2.C.1",
    text,
    prompt: item.prompt,
    choices,
    answer,
  };
}

export function generateLesenLadder(level, rng) {
  return generateLesen("read-q", clampLevel(level), rng);
}

export function validLesen(task) {
  if (!task || task.module !== "lesen") return false;
  if (!task.text || task.text.length > 180) return false;
  if (!Array.isArray(task.choices) || task.choices.length < 2) return false;
  return task.choices.some((choice) => choice.id === task.answer);
}
