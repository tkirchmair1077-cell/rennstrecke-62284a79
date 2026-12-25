import { makeRuntimeRng } from "./engine/rng.js?v=15";
import { moduleById, stationById } from "./engine/skills.js?v=15";
import {
  ensureSkill,
  freshProgress,
  noteAnswer,
  noteSession,
  noteTest,
  PARENT_ANSWER,
  cleanName,
  rappenUnlocked,
  activeLadder,
  setLadder,
  clearLadderPin,
} from "./engine/progress.js?v=15";
import { generateRace, generateSession, checkTask, checkWallBrick, hintFor, canFill, emptyCells } from "./engine/tasks.js?v=15";
import { createSeen, loadRecentSignatures, pushRecentSignatures, taskSignature } from "./engine/signature.js?v=15";
import { generateBergetappe, generateLeTour, noteBerg, noteTour } from "./engine/climb.js?v=15";
import { bumpStageTally, newRoundId, noteRound, plannedCount } from "./engine/rounds.js?v=15";
import { stageOfAnswer } from "./engine/stats.js?v=15";
import { loadProgress, saveProgress, downloadBackup, readBackupText } from "./storage.js?v=15";
import { chime, setMuted } from "./audio.js?v=15";
import { renderHome, renderStage, renderSettings, renderGate, renderParent, renderFinish } from "./ui/screens.js?v=15";
import { renderPlay, praise } from "./ui/play.js?v=15";
import { APP_VERSION } from "./version.js?v=15";

const state = {
  view: "home",
  progress: loadProgress(),
  stageId: null,
  session: null,
  finish: null,
  nickDraft: "",
  gateDraft: "",
  gateMessage: "",
  parentMessage: "",
  resetArmed: false,
  stageRoundsOpen: {},
  versionMessage: "",
};

let hold = null;
let held = false;

const actions = {
  goHome,
  openStage,
  startTrain,
  startRace,
  startBerg,
  startTour,
  gearDown,
  gearUp,
  gearCancel,
  nickKey,
  saveSettings,
  toggleSound,
  gateKey,
  key,
  weiter,
  stopRound,
  continueRound,
  focusField,
  pickChoice,
  addCoin,
  removeCoin,
  pickShop,
  build,
  selectBrick,
  exportBackup,
  pickImport,
  importFile,
  togglePin,
  toggleRappen,
  resetAsk,
  nudgeLadder,
  autoLadder,
  showParentTab,
  toggleStageRounds,
  loadNewVersion,
};

function draw() {
  setMuted(!state.progress.sound);
  const root = document.getElementById("app");
  const prev = root.querySelector(".task-scroll, .screen");
  const top = prev ? prev.scrollTop : 0;
  const view = renderView();
  root.replaceChildren(view);
  const next = root.querySelector(".task-scroll, .screen");
  if (next) next.scrollTop = top;
}

function renderView() {
  if (state.view === "stage") return renderStage(state, actions);
  if (state.view === "settings") return renderSettings(state, actions);
  if (state.view === "gate") return renderGate(state, actions);
  if (state.view === "parent") return renderParent(state, actions);
  if (state.view === "play") return renderPlay(state, actions);
  if (state.view === "finish") return renderFinish(state, actions);
  return renderHome(state, actions);
}

function save() {
  saveProgress(state.progress);
}

function goHome() {
  clearTimeout(state.session?.timer);
  state.view = "home";
  state.session = null;
  state.resetArmed = false;
  draw();
  flushPendingReload();
}

function openStage(id) {
  state.stageId = id;
  state.view = "stage";
  draw();
}

function gearDown(event) {
  if (event.button != null && event.button !== 0) return;
  try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* ignore */ }
  held = false;
  clearTimeout(hold);
  hold = setTimeout(() => {
    hold = null;
    held = true;
    state.view = "gate";
    state.gateDraft = "";
    state.gateMessage = "";
    draw();
  }, 650);
}

function gearUp() {
  if (!hold) return;
  clearTimeout(hold);
  hold = null;
  if (!held) {
    state.nickDraft = state.progress.nickname || "";
    state.view = "settings";
    draw();
  }
}

function gearCancel() {
  clearTimeout(hold);
  hold = null;
}

function nickKey(key) {
  if (key === "del") state.nickDraft = [...state.nickDraft].slice(0, -1).join("");
  else if (key === "space") {
    if (state.nickDraft.length < 12) state.nickDraft += " ";
  } else if (state.nickDraft.length < 12) state.nickDraft += key;
  draw();
}

function saveSettings() {
  state.progress.nickname = cleanName(state.nickDraft);
  save();
  goHome();
}

function toggleSound() {
  state.progress.sound = !state.progress.sound;
  save();
  draw();
}

function gateKey(key) {
  if (key === "del") state.gateDraft = state.gateDraft.slice(0, -1);
  else if (key === "ok") {
    if (Number(state.gateDraft) === PARENT_ANSWER) {
      state.view = "parent";
      state.parentTab = "overview";
      state.parentMessage = "";
      state.resetArmed = false;
      draw();
      return;
    }
    state.gateMessage = "Das stimmt nicht.";
    state.gateDraft = "";
    draw();
    return;
  } else if (/^\d$/.test(key) && state.gateDraft.length < 3) state.gateDraft += key;
  draw();
}

function roundMemory() {
  const recent = loadRecentSignatures();
  return { recent, seen: createSeen(recent), usedLesen: new Set() };
}

function startTrain(id) {
  const station = id ? stationById(id) : null;
  const moduleId = station?.module || id || null;
  const memory = roundMemory();
  const rng = makeRuntimeRng();
  const tasks = generateSession(state.progress, rng, {
    module: moduleId,
    focus: station?.focus || null,
    count: 8,
    seen: memory.seen,
    usedLesen: memory.usedLesen,
    recent: memory.recent,
  });
  const title = station?.title || (moduleId ? moduleById(moduleId)?.title : "Trainingsrunde");
  begin("train", moduleId || "mix", title || "Trainingsrunde", tasks, station?.id || moduleId || "mix", memory);
}

function startRace(id) {
  const station = stationById(id);
  const moduleId = station?.module || id;
  const memory = roundMemory();
  const rng = makeRuntimeRng();
  const tasks = generateRace(state.progress, moduleId, rng, {
    focus: station?.focus || null,
    seen: memory.seen,
    usedLesen: memory.usedLesen,
    recent: memory.recent,
  });
  const mod = moduleById(moduleId);
  begin("race", moduleId, `${station?.title || mod.title} · Rennen`, tasks, station?.id || moduleId, memory);
}

function startBerg(id) {
  const station = stationById(id);
  const moduleId = station?.module || id;
  const memory = roundMemory();
  const rng = makeRuntimeRng();
  const tasks = generateBergetappe(state.progress, station?.id || id, rng, {
    seen: memory.seen,
    usedLesen: memory.usedLesen,
    recent: memory.recent,
  });
  begin("berg", moduleId, `${station?.title || moduleById(moduleId)?.title} · Bergetappe`, tasks, station?.id || id, memory);
}

function startTour() {
  const memory = roundMemory();
  const rng = makeRuntimeRng();
  const tasks = generateLeTour(state.progress, rng, {
    seen: memory.seen,
    usedLesen: memory.usedLesen,
    recent: memory.recent,
  });
  begin("tour", "mix", "Le Tour · Gesamtwertung", tasks, "tour", memory);
}

function examMode(session) {
  return Boolean(session && (session.mode === "race" || session.mode === "berg" || session.mode === "tour"));
}

function begin(mode, moduleId, title, tasks, stageId, memory = null) {
  state.session = {
    mode,
    module: moduleId,
    stage: stageId || moduleId,
    roundId: newRoundId(),
    byStage: {},
    title,
    tasks,
    seen: memory?.seen || createSeen(tasks.map(taskSignature)),
    usedLesen: memory?.usedLesen || new Set(tasks.map((task) => task.passageId).filter(Boolean)),
    index: 0,
    correct: 0,
    startedAt: Date.now(),
    taskStartedAt: Date.now(),
    attempts: 0,
    revealed: false,
    draft: "",
    draft2: "",
    focus: "a",
    till: [],
    shopItem: null,
    shopStep: "pick",
    wallFilled: null,
    wallShow: {},
    wallMiss: {},
    wallOk: true,
    selected: null,
    builder: null,
    phase: "ask",
    pendingOk: false,
    committed: false,
    message: "",
    hint: "",
    offerStop: false,
    stopOffered: false,
    timer: null,
  };
  prepareTask();
  state.view = "play";
  draw();
}

function prepareTask() {
  const session = state.session;
  const task = session.tasks[session.index];
  session.attempts = 0;
  session.revealed = false;
  session.draft = "";
  session.draft2 = "";
  session.focus = "a";
  session.till = [];
  session.shopItem = null;
  session.shopStep = "pick";
  session.wallMiss = {};
  session.wallShow = {};
  session.wallOk = true;
  session.selected = null;
  session.auditStep = null;
  session.phase = "ask";
  session.pendingOk = false;
  session.committed = false;
  session.message = "";
  session.hint = "";
  session.taskStartedAt = Date.now();
  if (task.type === "wall") {
    session.wallFilled = task.grid.map((row) => row.map(() => false));
    const open = emptyCells(task, session.wallFilled).find(([r, c]) => canFill(task, session.wallFilled, r, c));
    session.selected = open || null;
  }
  if (task.type === "build") session.builder = { tens: task.startTens, ones: task.startOnes };
  if (session.mode === "train" && !session.stopOffered && session.index > 0 && Date.now() - session.startedAt >= 10 * 60 * 1000) {
    session.offerStop = true;
    session.stopOffered = true;
  }
}

function current() {
  return state.session.tasks[state.session.index];
}

function key(keyName) {
  const session = state.session;
  if (!session || session.offerStop) return;
  if (session.phase === "next") {
    if (keyName === "ok") weiter();
    return;
  }
  const task = current();
  if (task.type === "shop" && session.shopStep !== "pay") return;
  if (task.type === "build") {
    if (keyName === "ok") build("ok");
    return;
  }
  if (task.type === "choice") return;
  if (task.type === "shop" && session.shopStep !== "pay" && task.mode !== "exact") return;
  if ((task.type === "pay" || (task.type === "shop" && task.mode === "exact")) && keyName !== "ok") return;
  if (keyName === "del") {
    if (session.focus === "b") session.draft2 = session.draft2.slice(0, -1);
    else session.draft = session.draft.slice(0, -1);
    draw();
    return;
  }
  if (keyName === "ok") {
    submit();
    return;
  }
  if (!/^\d$/.test(keyName)) return;
  const field = session.focus === "b" ? "draft2" : "draft";
  if (session[field].length >= 4) return;
  session[field] += keyName;
  draw();
}

function focusField(which) {
  if (!state.session || state.session.phase !== "ask") return;
  state.session.focus = which;
  draw();
}

function submit() {
  const session = state.session;
  if (!session || session.phase !== "ask") return;
  const task = current();
  if (task.type === "wall") {
    submitBrick();
    return;
  }
  const input = collectInput();
  if (!input) {
    session.message = task.type === "shop" && session.shopStep !== "pay"
      ? "Wähle zuerst etwas aus."
      : "Tippe zuerst deine Antwort.";
    draw();
    return;
  }
  const ok = checkTask(task, input);
  if (ok) {
    resolve(true);
    return;
  }
  session.attempts += 1;
  const had = attemptText(session);
  if (examMode(session) || session.attempts >= 2) {
    session.revealed = true;
    if (!examMode(session)) session.hint = hintFor(task, 2, null);
    resolve(false);
    return;
  }
  session.hint = hintFor(task, 1, null);
  session.message = had ? `Knapp daneben. Du hattest ${had}. Versuch es noch einmal.` : "Knapp daneben. Versuch es noch einmal.";
  session.draft = "";
  session.draft2 = "";
  chime("no");
  draw();
}

function submitBrick() {
  const session = state.session;
  const task = current();
  if (!session.selected) {
    session.message = "Tippe einen leeren Stein.";
    draw();
    return;
  }
  const [r, c] = session.selected;
  if (!session.draft) {
    session.message = "Schreibe die Zahl.";
    draw();
    return;
  }
  if (checkWallBrick(task, r, c, session.draft)) {
    session.wallFilled[r][c] = true;
    session.draft = "";
    chime("ok");
    const left = emptyCells(task, session.wallFilled);
    if (!left.length) {
      resolve(session.wallOk !== false);
      return;
    }
    session.selected = left.find(([rr, cc]) => canFill(task, session.wallFilled, rr, cc)) || null;
    session.message = "Stimmt!";
    session.hint = "";
    draw();
    return;
  }
  const keyName = `${r},${c}`;
  session.wallMiss[keyName] = (session.wallMiss[keyName] || 0) + 1;
  if (examMode(session) || session.wallMiss[keyName] >= 2) {
    session.wallOk = false;
    if (!session.missNote) {
      session.missNote = {
        task: `${task.prompt} (ein Stein)`,
        given: session.draft,
        expected: String(task.grid[r][c]),
      };
    }
    if (examMode(session)) {
      resolve(false);
      return;
    }
    session.wallFilled[r][c] = true;
    session.wallShow[keyName] = true;
    session.draft = "";
    session.hint = hintFor(task, 2, [r, c]);
    chime("no");
    const left = emptyCells(task, session.wallFilled);
    if (!left.length) {
      resolve(false);
      return;
    }
    session.selected = left.find(([rr, cc]) => canFill(task, session.wallFilled, rr, cc)) || null;
    session.message = "Hier ist der Stein. Mach mit dem nächsten weiter.";
    draw();
    return;
  }
  session.hint = hintFor(task, 1, [r, c]);
  session.message = "Noch nicht. Der Tipp hilft.";
  session.draft = "";
  chime("no");
  draw();
}

function attemptText(session) {
  if (session.draft && session.draft2) return `${session.draft} und ${session.draft2}`;
  return session.draft || session.draft2 || "";
}

function collectInput() {
  const session = state.session;
  const task = current();
  if (task.type === "shop" && !session.shopItem) return null;
  if (task.type === "pay" || (task.type === "shop" && task.mode === "exact")) {
    if (!session.till.length) return null;
    return { coins: session.till.slice(), itemId: session.shopItem };
  }
  if (needsPair(task)) {
    if (session.draft === "" || session.draft2 === "") return null;
    return { a: session.draft, b: session.draft2, itemId: session.shopItem };
  }
  if (session.draft === "") return null;
  return { value: session.draft, itemId: session.shopItem };
}

function needsPair(task) {
  if (task.type === "pair") return true;
  if (task.unit === "pair" && task.type !== "shop") return true;
  return task.type === "shop" && task.mode === "change" && task.unit === "pair";
}

function snapshotAnswer(session, task) {
  if (session.loggedShape) return;
  const miss = session.missNote;
  session.loggedShape = {
    task: miss?.task || String(task.prompt || ""),
    given: miss?.given || givenText(session, task),
    expected: miss?.expected || expectedText(task),
  };
}

function givenText(session, task) {
  if (task.type === "wall") return session.draft || "alle Steine";
  if (task.type === "build" && session.builder) return `${session.builder.tens} Z, ${session.builder.ones} E`;
  if (task.type === "pay" || (task.type === "shop" && task.mode === "exact")) return session.till.join(" ");
  if (needsPair(task)) return `${session.draft} / ${session.draft2}`;
  if (task.type === "choice") return choiceLabel(session.lastChoice);
  return session.draft || "";
}

function expectedText(task) {
  if (task.type === "wall") return "Mauer stimmt";
  if (task.type === "build") return `${task.answerA} Z, ${task.answerB} E`;
  if (task.type === "choice") return choiceLabel(task.answer);
  if (task.answerA != null && task.answerB != null && (task.type === "pair" || task.unit === "pair" || task.type === "change")) {
    return `${task.answerA} / ${task.answerB}`;
  }
  if (task.answer != null) return String(task.answer);
  if (task.priceText) return task.priceText;
  return "";
}

function choiceLabel(choice) {
  if (choice === "left") return "links";
  if (choice === "right") return "rechts";
  if (choice === "equal") return "gleich";
  return choice || "";
}

function resolve(ok) {
  const session = state.session;
  snapshotAnswer(session, current());
  session.pendingOk = ok;
  session.phase = "next";
  if (examMode(session)) session.message = ok ? "✓" : "·";
  else session.message = ok ? praise(session.correct + session.index) : "Schau dir den Weg an, dann weiter.";
  if (!ok && examMode(session)) session.hint = "";
  chime(ok ? "ok" : "no");
  draw();
  if (examMode(session)) {
    clearTimeout(session.timer);
    session.timer = setTimeout(() => {
      if (state.session === session && session.phase === "next") weiter();
    }, 700);
  }
}

function weiter() {
  const session = state.session;
  if (!session || session.phase !== "next") return;
  clearTimeout(session.timer);
  commitCurrent();
  const cheer = session.cheer;
  session.index += 1;
  if (session.index >= session.tasks.length) {
    maybeExtendOrFinish();
    return;
  }
  prepareTask();
  session.cheer = cheer;
  draw();
}

function commitCurrent() {
  const session = state.session;
  if (session.committed) return;
  session.committed = true;
  const task = current();
  const ms = Date.now() - session.taskStartedAt;
  const shape = session.loggedShape || {};
  const result = noteAnswer(state.progress, task.skill, Boolean(session.pendingOk), ms, {
    ladder: task.ladder || 1,
    module: task.module,
    task: shape.task,
    given: shape.given,
    expected: shape.expected,
    mode: session.mode,
    stage: session.mode === "tour" ? "tour" : session.stage,
    round: session.roundId,
  });
  const stage = session.mode === "tour"
    ? "tour"
    : stageOfAnswer({ stage: session.stage, skill: task.skill, module: task.module });
  bumpStageTally(session.byStage, stage, Boolean(session.pendingOk));
  if (session.pendingOk) session.correct += 1;
  session.cheer = result.levelChange > 0 ? "Geschafft! Du kannst das schon sicherer." : "";
  save();
}

function maybeExtendOrFinish() {
  const session = state.session;
  const elapsed = Date.now() - session.startedAt;
  if (session.mode === "train" && session.tasks.length < 10 && elapsed < 5 * 60 * 1000) {
    const more = generateSession(state.progress, makeRuntimeRng(), {
      module: session.module === "mix" ? null : session.module,
      count: 1,
      seen: session.seen,
      usedLesen: session.usedLesen,
    });
    session.tasks.push(more[0]);
    prepareTask();
    draw();
    return;
  }
  finishSession();
}

function recordRound(session, answered, finished) {
  const planned = session.mode === "train"
    ? Math.max(session.tasks.length, answered)
    : plannedCount(session.mode, session.tasks.length);
  noteRound(state.progress, {
    id: session.roundId,
    startedAt: session.startedAt,
    at: Date.now(),
    mode: session.mode,
    module: session.module,
    stage: session.stage,
    planned,
    answered,
    correct: session.correct,
    finished,
    byStage: session.byStage,
  });
}

function finishSession() {
  const session = state.session;
  const total = session.tasks.length;
  noteSession(state.progress, {
    ms: Date.now() - session.startedAt,
    module: session.module,
    mode: session.mode,
    correct: session.correct,
    total,
  });
  recordRound(session, total, true);
  let podium = null;
  let berg = null;
  let tour = null;
  if (session.mode === "race") {
    podium = noteTest(state.progress, {
      module: session.module,
      correct: session.correct,
      total,
      at: Date.now(),
    });
  }
  if (session.mode === "berg") {
    berg = noteBerg(state.progress, {
      stage: session.stage,
      module: session.module,
      correct: session.correct,
      total,
      at: Date.now(),
    });
  }
  if (session.mode === "tour") {
    tour = noteTour(state.progress, {
      correct: session.correct,
      total,
      at: Date.now(),
    });
  }
  pushRecentSignatures(session.tasks.map(taskSignature));
  save();
  state.finish = {
    correct: session.correct,
    total,
    mode: session.mode,
    module: session.module,
    stage: session.stage,
    podium,
    berg,
    tour,
  };
  state.session = null;
  state.view = "finish";
  draw();
}

function stopRound() {
  const session = state.session;
  if (!session) {
    goHome();
    return;
  }
  clearTimeout(session.timer);
  if (session.phase === "next") commitCurrent();
  const done = session.committed ? session.index + 1 : session.index;
  if (done > 0) {
    noteSession(state.progress, {
      ms: Date.now() - session.startedAt,
      module: session.module,
      mode: session.mode,
      correct: session.correct,
      total: done,
    });
    recordRound(session, done, false);
    pushRecentSignatures(session.tasks.slice(0, done).map(taskSignature));
    save();
  }
  state.session = null;
  goHome();
}

function continueRound() {
  if (!state.session) return;
  state.session.offerStop = false;
  state.session.taskStartedAt = Date.now();
  draw();
}

function pickChoice(choice) {
  const session = state.session;
  if (!session || session.phase !== "ask") return;
  session.lastChoice = choice;
  const task = current();
  if (task.type === "audit" && session.auditStep !== "fix") {
    if (choice === task.answer && task.answer === "no") {
      session.auditStep = "fix";
      session.message = "Richtig gesehen. Was ist das Ergebnis?";
      session.draft = "";
      draw();
      return;
    }
  }
  if (checkTask(task, { choice })) resolve(true);
  else {
    session.attempts += 1;
    if (examMode(session) || session.attempts >= 2) {
      session.revealed = true;
      if (!examMode(session)) session.hint = hintFor(task, 2, null);
      resolve(false);
      return;
    }
    session.message = "Schau noch einmal genau hin.";
    session.hint = hintFor(task, 1, null);
    chime("no");
    draw();
  }
}

function addCoin(id) {
  const session = state.session;
  if (!session || session.phase !== "ask") return;
  if (session.till.length >= 12) {
    session.message = "Die Kasse ist voll. Nimm eine Münze zurück.";
    draw();
    return;
  }
  session.till.push(id);
  session.message = "";
  draw();
}

function removeCoin(index) {
  const session = state.session;
  if (!session || session.phase !== "ask") return;
  session.till.splice(index, 1);
  draw();
}

function pickShop(id) {
  const session = state.session;
  const task = current();
  const item = task.items.find((it) => it.id === id);
  if (!item) return;
  if (item.cents > task.budgetCents) {
    session.message = "Das ist zu teuer. Wähle etwas anderes.";
    chime("no");
    draw();
    return;
  }
  session.shopItem = id;
  session.shopStep = "pay";
  session.till = [];
  session.message = "";
  draw();
}

function build(act) {
  const session = state.session;
  if (!session || session.phase !== "ask") return;
  const b = session.builder;
  if (act === "add-ten") b.tens = Math.min(10, b.tens + 1);
  if (act === "sub-ten") b.tens = Math.max(0, b.tens - 1);
  if (act === "add-one") b.ones = Math.min(10, b.ones + 1);
  if (act === "sub-one") b.ones = Math.max(0, b.ones - 1);
  if (act === "bundle" && b.ones >= 10) {
    b.ones -= 10;
    b.tens += 1;
  }
  if (act === "ok") {
    const task = current();
    if (b.ones >= 10) {
      session.message = "Bündle zuerst 10 Einer zu einem Zehner.";
      draw();
      return;
    }
    if (checkTask(task, b)) {
      resolve(true);
      return;
    }
    session.attempts += 1;
    if (examMode(session) || session.attempts >= 2) {
      session.revealed = true;
      session.hint = examMode(session) ? "" : `Das sind ${task.answerA} Zehner und ${task.answerB} Einer.`;
      resolve(false);
      return;
    }
    session.message = "Noch nicht. Lege weiter oder bündle.";
    session.hint = hintFor(task, 1, null);
    chime("no");
  }
  draw();
}

function selectBrick(r, c) {
  const session = state.session;
  const task = current();
  if (!canFill(task, session.wallFilled, r, c)) {
    session.message = "Zuerst die Steine darunter.";
    draw();
    return;
  }
  session.selected = [r, c];
  session.draft = "";
  draw();
}

function exportBackup() {
  state.progress.lastBackupAt = Date.now();
  save();
  downloadBackup(state.progress);
  state.parentMessage = "Datei gespeichert. Bewahre sie gut auf.";
  draw();
}

function pickImport() {
  document.getElementById("import-file")?.click();
}

async function importFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    state.progress = readBackupText(text);
    save();
    state.parentMessage = "Sicherung geladen.";
  } catch (error) {
    state.parentMessage = error.message || "Das hat nicht geklappt.";
  }
  draw();
}

function togglePin(id) {
  const skill = ensureSkill(state.progress, id);
  skill.pinned = !skill.pinned;
  save();
  draw();
}

function showParentTab(tab) {
  state.parentTab = tab === "stats" ? "stats" : "overview";
  draw();
}

async function serverReachable() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    const res = await fetch(`./reach-check?t=${Date.now()}`, { cache: "no-store", signal: ctrl.signal });
    return Boolean(res) && res.status < 500;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function loadNewVersion() {
  const online = await serverReachable();
  if (!online) {
    state.versionMessage = "Kein Internet. Versuch es später nochmals.";
    draw();
    return;
  }
  state.versionMessage = "";
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.update();
    if (globalThis.caches) {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key.startsWith("rennstrecke-")).map((key) => caches.delete(key)));
    }
  } catch {
    state.versionMessage = "Kein Internet. Versuch es später nochmals.";
    draw();
    return;
  }
  window.location.reload();
}

function toggleStageRounds(stageId) {
  state.stageRoundsOpen = state.stageRoundsOpen || {};
  state.stageRoundsOpen[stageId] = !state.stageRoundsOpen[stageId];
  draw();
}

function nudgeLadder(moduleId, delta) {
  const current = activeLadder(state.progress, moduleId);
  setLadder(state.progress, moduleId, current + delta);
  save();
  state.parentMessage = "Stufe gesetzt. Automatisch hebt sie erst wieder, wenn du «Automatisch» tippst.";
  draw();
}

function autoLadder(moduleId) {
  clearLadderPin(state.progress, moduleId);
  save();
  state.parentMessage = "Die Stufe folgt wieder der Übung.";
  draw();
}

function toggleRappen() {
  if (rappenUnlocked(state.progress)) {
    state.progress.rappenHide = true;
    state.progress.rappenOn = false;
  } else {
    state.progress.rappenHide = false;
    state.progress.rappenOn = true;
  }
  save();
  draw();
}

function resetAsk() {
  if (!state.resetArmed) {
    state.resetArmed = true;
    state.parentMessage = "Nochmal tippen löscht den Fortschritt auf diesem Gerät.";
    draw();
    return;
  }
  const sound = state.progress.sound;
  state.progress = freshProgress();
  state.progress.sound = sound;
  save();
  state.resetArmed = false;
  state.parentMessage = "Fortschritt gelöscht.";
  draw();
}

document.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const keyName = event.key;
  if (state.view === "gate") {
    if (/^\d$/.test(keyName)) actions.gateKey(keyName);
    else if (keyName === "Backspace") actions.gateKey("del");
    else if (keyName === "Enter") actions.gateKey("ok");
    event.preventDefault();
    return;
  }
  if (state.view !== "play") return;
  if (/^\d$/.test(keyName) || keyName === "Backspace" || keyName === "Enter") event.preventDefault();
  if (/^\d$/.test(keyName)) actions.key(keyName);
  else if (keyName === "Backspace") actions.key("del");
  else if (keyName === "Enter") actions.key("ok");
});

let pendingReload = false;
let reloading = false;

function flushPendingReload() {
  if (!pendingReload || reloading) return;
  if (state.view === "play" || state.view === "finish") return;
  reloading = true;
  sessionStorage.setItem("rennstrecke-sw-reload", "1");
  window.location.reload();
}

if ("serviceWorker" in navigator) {
  const reloadFlag = "rennstrecke-sw-reload";
  const fromReload = sessionStorage.getItem(reloadFlag) === "1";
  if (fromReload) sessionStorage.removeItem(reloadFlag);
  let shown = false;
  let registration = null;
  const refresh = () => registration?.update().catch(() => {});
  window.addEventListener("pageshow", (event) => {
    shown = true;
    if (event.persisted) refresh();
  });
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading) return;
    if (fromReload && !shown) return;
    pendingReload = true;
    flushPendingReload();
  });

  const track = (reg) => {
    registration = reg;
    refresh();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") refresh();
    });
  };

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then(track).catch(() => {});
  });
}

draw();
