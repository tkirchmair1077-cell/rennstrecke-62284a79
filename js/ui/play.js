import { el } from "./dom.js?v=15";
import { pieceButton, staticPiece, rodsFigure, numberPad, itemGraphic, moneyText, clockSvg, groupsFigure } from "./draw.js?v=15";
import { canFill } from "../engine/mauern.js?v=15";
import { formatMoney } from "../engine/geld.js?v=15";
import { formatDecimalFrancs } from "../engine/ladder.js?v=15";

const PRAISE = ["Stimmt!", "Genau!", "Super!", "Klasse!"];

export function renderPlay(state, actions) {
  const session = state.session;
  const task = session.tasks[session.index];
  const shell = el("div", { class: "shell play-shell" });
  shell.append(playHeader(state, actions));
  if (session.offerStop) {
    shell.append(stopOffer(session, actions));
    return shell;
  }
  const play = el("div", {
    class: "play",
    id: "board",
    ...boardData(task, session),
  });
  play.append(taskPane(task, session, actions), dock(task, session, actions));
  shell.append(play);
  return shell;
}

function playHeader(state, actions) {
  const session = state.session;
  const mins = Math.floor((Date.now() - session.startedAt) / 60000);
  const clockLabel = session.mode === "train"
    ? `${mins} Min.`
    : session.mode === "berg"
      ? "Berg"
      : session.mode === "tour"
        ? "Tour"
        : "Rennen";
  const clock = el("span", { class: "clock" }, clockLabel);
  const run = Math.min(1, session.index / Math.max(1, session.tasks.length));
  return el(
    "header",
    { class: "top" },
    el("button", { type: "button", class: "iconbtn", "data-action": "stop", onClick: actions.stopRound, "aria-label": "Runde beenden" }, "Stopp"),
    el(
      "div",
      { class: "top-title" },
      el("p", { class: "kicker" }, session.title),
      el("p", { class: "progress-label" }, `Aufgabe ${session.index + 1} von ${session.tasks.length}`),
    ),
    clock,
    el("span", { class: "run-bar", style: `--run:${run}` }, el("i")),
  );
}

function stopOffer(session, actions) {
  return el(
    "section",
    { class: "screen center-card" },
    el("h1", {}, "Pause?"),
    el("p", {}, "Du trainierst schon etwa 10 Minuten. Eine Pause tut gut."),
    el("button", { type: "button", class: "btn", onClick: actions.stopRound }, "Runde beenden"),
    el("button", { type: "button", class: "btn secondary", onClick: actions.continueRound }, "Noch eine Aufgabe"),
  );
}

function taskPane(task, session, actions) {
  const pane = el("div", { class: "task-scroll" });
  if (session.cheer) pane.append(el("p", { class: "toast" }, session.cheer));
  if (task.text) pane.append(el("p", { class: "story-text" }, task.text));
  if (task.module !== "rechnen" || task.type === "story" || task.type === "audit" || task.type === "pick") pane.append(el("p", { class: "prompt" }, task.prompt));
  pane.append(figure(task, session, actions));
  if (session.message) {
    pane.append(el("p", { class: `banner ${session.pendingOk ? "good" : session.phase === "next" ? "soft" : "bad"}`, "aria-live": "polite" }, session.message));
  }
  if (session.hint) pane.append(el("p", { class: "hint" }, session.hint));
  return pane;
}

function figure(task, session, actions) {
  if (task.type === "story") return el("div");
  if (task.module === "rechnen") return equation(task, session);
  if (task.module === "mal") return malFigure(task, session);
  if (task.module === "zeit") {
    const clock = el("div", { class: "clock-card" }, clockSvg(task.showHour, task.showMinute));
    if (task.type === "pick") return el("div", {}, clock, pickList(task, actions));
    return clock;
  }
  if (task.type === "pick") return pickList(task, actions);
  if (task.type === "audit") return auditFigure(task, session, actions);
  if (task.type === "wall") return wall(task, session, actions);
  if (task.type === "rods" || task.type === "rebundle") return rodsFigure(task.tens, task.ones);
  if (task.type === "pair" && task.module === "stellenwert") {
    if (task.tens != null) return rodsFigure(task.tens, task.ones);
    return el("p", { class: "big-num" }, String(task.number));
  }
  if (task.type === "choice" && task.module === "stellenwert") return comparePlace(task, actions);
  if (task.type === "build") return buildFigure(task, session);
  if (task.type === "recognize") return el("div", { class: "coin-hero" }, staticPiece(task.pieceId));
  if (task.type === "count") return pile(task.pieces);
  if (task.type === "pay") return el("p", { class: "big-num" }, task.priceText || moneyText(task.priceCents));
  if (task.type === "change") return changeFigure(task);
  if (task.type === "shop") return shopFigure(task, session, actions);
  if (task.type === "choice") return compareMoney(task, actions);
  if (task.type === "number" && String(task.prompt).includes("½")) return el("p", { class: "big-num" }, "½ Fr.");
  return el("div");
}

function malFigure(task, session) {
  if (task.type === "double") return el("p", { class: "big-num" }, String(task.n));
  if (task.type === "skip") {
    const typed = session.phase === "next" && session.revealed ? String(task.answer) : session.draft || "?";
    const parts = task.sequence.map((n, i) => (task.blankAt === i ? typed : String(n)));
    if (task.blankAt == null) parts.push(typed);
    return el("p", { class: "seq" }, parts.join("  "));
  }
  const revealed = session.phase === "next" && session.revealed ? String(task.answer) : session.draft || "?";
  const b = task.blank === "b" ? revealed : String(task.b);
  const c = task.blank === "c" ? revealed : String(task.product);
  const row = el("p", { class: "eq" }, `${task.a} × ${b} = ${c}`);
  if (!task.showGroups) return row;
  return el("div", {}, row, groupsFigure(task.groups, task.per));
}

function pickList(task, actions) {
  return el(
    "div",
    { class: "pick-list" },
    ...task.choices.map((choice) => el(
      "button",
      { type: "button", class: "btn secondary pick", "data-choice": choice.id, onClick: () => actions.pickChoice(choice.id) },
      choice.label,
    )),
  );
}

function auditFigure(task, session, actions) {
  const sign = task.op === "-" ? "−" : "+";
  const row = el("p", { class: "eq" }, `${task.a} ${sign} ${task.b} = ${task.shown}`);
  if (session.auditStep === "fix") return row;
  return el(
    "div",
    {},
    row,
    el(
      "div",
      { class: "pick-list" },
      el("button", { type: "button", class: "btn", "data-choice": "yes", onClick: () => actions.pickChoice("yes") }, "Stimmt"),
      el("button", { type: "button", class: "btn secondary", "data-choice": "no", onClick: () => actions.pickChoice("no") }, "Stimmt nicht"),
    ),
  );
}

function equation(task, session) {
  const sign = task.op === "+" ? "+" : "−";
  const blank = session.phase === "next" && session.revealed ? String(task.answer) : session.draft || "?";
  const box = (text, hot) => el("span", { class: `blank${hot ? " hot" : ""}` }, text);
  const a = task.blank === "a" ? box(blank, true) : String(task.a);
  const b = task.blank === "b" ? box(blank, true) : String(task.b);
  const c = task.blank === "c" ? box(blank, true) : String(task.result);
  const known = {
    class: "eq",
    "data-op": task.op,
    "data-blank": task.blank,
  };
  if (task.blank !== "a") known["data-a"] = task.a;
  if (task.blank !== "b") known["data-b"] = task.b;
  if (task.blank !== "c") known["data-c"] = task.result;
  return el(
    "p",
    known,
    a,
    ` ${sign} `,
    b,
    " = ",
    c,
  );
}

function wall(task, session, actions) {
  const rows = task.grid.map((row, r) => {
    const line = el("div", { class: "wall-row" });
    row.forEach((value, c) => {
      const given = task.given[r][c];
      const filled = session.wallFilled?.[r]?.[c];
      const revealed = session.wallShow?.[`${r},${c}`];
      const selected = session.selected && session.selected[0] === r && session.selected[1] === c;
      if (given || filled) {
        line.append(el("span", {
          class: `brick ${given ? "given" : revealed ? "revealed" : "good"}`,
          "data-value": value,
          "data-row": r,
          "data-col": c,
        }, String(value)));
        return;
      }
      const open = canFill(task, session.wallFilled, r, c);
      line.append(el("button", {
        type: "button",
        class: `brick ${open ? "open" : "locked"}${selected ? " hot" : ""}`,
        "data-row": r,
        "data-col": c,
        disabled: open ? null : true,
        onClick: () => actions.selectBrick(r, c),
        "aria-label": open ? "Leerer Stein" : "Noch zu",
      }, selected ? (session.draft || "?") : open ? "?" : "·"));
    });
    return line;
  });
  return el("div", { class: "wall", "data-wall": "1" }, ...rows);
}

function comparePlace(task, actions) {
  return el(
    "div",
    { class: "choice-row" },
    choiceCard("left", rodsFigure(task.left.tens, task.left.ones), actions, task),
    choiceCard("right", rodsFigure(task.right.tens, task.right.ones), actions, task),
    el("button", { type: "button", class: "btn secondary choice-eq", "data-choice": "equal", onClick: () => actions.pickChoice("equal") }, "Gleich viel"),
  );
}

function choiceCard(side, child, actions) {
  return el("button", { type: "button", class: "choice", "data-choice": side, onClick: () => actions.pickChoice(side) }, child);
}

function buildFigure(task, session) {
  const b = session.builder || { tens: 0, ones: 0 };
  return el(
    "div",
    { class: "build", "data-target": task.target },
    el("p", { class: "big-num" }, String(task.target)),
    rodsFigure(b.tens, b.ones, { "data-live": "1" }),
    el("p", { class: "sub" }, `${b.tens} Zehner und ${b.ones} Einer`),
  );
}

function pile(ids, attrs = {}) {
  return el("div", { class: "pile", ...attrs }, ...ids.map((id) => staticPiece(id)));
}

function changeFigure(task) {
  return el(
    "div",
    { class: "change-fig", "data-price-cents": task.priceCents, "data-paid-cents": task.paidCents },
    el("p", { class: "sub" }, `Preis ${task.priceText || formatMoney(task.priceCents)}`),
    staticPiece(task.payPiece),
    el("p", { class: "sub" }, `Du gibst ${task.paidText || formatMoney(task.paidCents)}`),
  );
}

function compareMoney(task, actions) {
  return el(
    "div",
    { class: "choice-row" },
    el("button", { type: "button", class: "choice", "data-choice": "left", onClick: () => actions.pickChoice("left") }, pile(task.left.pieces)),
    el("button", { type: "button", class: "choice", "data-choice": "right", onClick: () => actions.pickChoice("right") }, pile(task.right.pieces)),
    el("button", { type: "button", class: "btn secondary choice-eq", "data-choice": "equal", onClick: () => actions.pickChoice("equal") }, "Gleich viel"),
  );
}

function shopFigure(task, session, actions) {
  if (session.shopStep === "pay" && session.shopItem) {
    const item = task.items.find((it) => it.id === session.shopItem);
    return el(
      "div",
      { class: "shop-pay" },
      itemGraphic(item.id),
      el("h2", {}, item.name),
      el("p", { class: "big-num" }, formatMoney(item.cents)),
      task.mode === "change" ? el("p", { class: "sub" }, `Du bezahlst mit ${formatMoney(task.paidCents)}. Wie viel Rückgeld?`) : el("p", { class: "sub" }, "Lege den Preis genau in die Kasse."),
    );
  }
  return el(
    "div",
    { class: "shelf", "data-budget": task.budgetCents },
    el("p", { class: "budget" }, `Dein Geld: ${formatMoney(task.budgetCents)}`),
    ...task.items.map((item) => el(
      "button",
      {
        type: "button",
        class: "item",
        "data-item": item.id,
        "data-cents": item.cents,
        onClick: () => actions.pickShop(item.id),
      },
      itemGraphic(item.id),
      el("span", { class: "item-name" }, item.name),
      el("span", { class: "item-price" }, item.priceText || formatMoney(item.cents)),
    )),
  );
}

function dock(task, session, actions) {
  const box = el("div", { class: "dock" });
  if (session.phase === "next") {
    box.append(el("button", { type: "button", class: "btn weiter", "data-action": "weiter", onClick: actions.weiter }, "Weiter"));
    return box;
  }
  if (needsCoins(task, session)) {
    box.append(coinDock(task, session, actions));
    return box;
  }
  if (task.type === "build") {
    box.append(buildDock(session, actions));
    return box;
  }
  if (task.type === "pick" || (task.type === "audit" && session.auditStep !== "fix") || task.type === "choice" || (task.type === "shop" && session.shopStep !== "pay")) {
    const note = task.type === "shop"
      ? "Tippe einen Artikel."
      : task.module === "lesen" || task.module === "zeit"
        ? "Tippe die passende Antwort."
        : "Tippe die grössere Menge.";
    box.append(el("p", { class: "sub dock-note" }, note));
    return box;
  }
  if (needsPair(task, session)) box.append(pairReadout(task, session, actions));
  else if (task.type === "story" || (task.module !== "rechnen" && task.type !== "wall")) box.append(singleReadout(session, task));
  box.append(numberPad(actions.key));
  return box;
}

function needsCoins(task, session) {
  if (task.type === "pay") return true;
  return task.type === "shop" && task.mode === "exact" && session.shopStep === "pay";
}

function needsPair(task, session) {
  if (task.type === "pair") return true;
  if (task.unit === "pair" && task.type !== "shop") return true;
  return task.type === "shop" && task.mode === "change" && task.unit === "pair" && session.shopStep === "pay";
}

function coinDock(task, session, actions) {
  return el(
    "div",
    { class: "till-wrap" },
    el("p", { class: "sub" }, "Münzen antippen oder in die Kasse ziehen."),
    el("div", { class: "bank" }, ...task.bank.map((id) => pieceButton(id, () => actions.addCoin(id)))),
    el(
      "div",
      { class: "till", "data-drop": "till" },
      el("p", { class: "till-label" }, `In der Kasse: ${showCents(sumCents(session.till), task)}`),
      el("div", { class: "till-coins" }, ...session.till.map((id, index) => pieceButton(id, () => actions.removeCoin(index), { till: true }))),
    ),
    el("button", { type: "button", class: "btn", "data-key": "ok", onClick: () => actions.key("ok") }, "Prüfen"),
  );
}

function showCents(cents, task) {
  if ((task?.ladder || 1) > 1) return formatDecimalFrancs(cents);
  return formatMoney(cents);
}

function sumCents(ids) {
  const values = {
    rp5: 5, rp10: 10, rp20: 20, rp50: 50, fr1: 100, fr2: 200, fr5: 500, fr10: 1000, fr20: 2000, fr50: 5000,
  };
  return ids.reduce((sum, id) => sum + (values[id] || 0), 0);
}

function pairReadout(task, session, actions) {
  const labels = task.module === "stellenwert" ? ["Zehner", "Einer"] : task.module === "zeit" ? ["Stunden", "Minuten"] : task.module === "laenge" ? ["m", "cm"] : ["Fr.", "Rp."];
  return el(
    "div",
    { class: "pair" },
    field(labels[0], session.draft, session.focus === "a", () => actions.focusField("a")),
    field(labels[1], session.draft2, session.focus === "b", () => actions.focusField("b")),
  );
}

function field(label, value, hot, onClick) {
  return el(
    "button",
    { type: "button", class: `readout${hot ? " hot" : ""}`, onClick },
    el("span", { class: "readout-label" }, label),
    el("span", { class: "readout-value" }, value || "·"),
  );
}

function singleReadout(session, task) {
  const label = task.module === "zeit" ? "Uhr" : task.unit === "m" ? "m" : task.unit === "cm" ? "cm" : task.unit === "rp" ? "Rp." : task.unit === "fr" ? "Fr." : "Zahl";
  return el(
    "div",
    { class: "readout solo" },
    el("span", { class: "readout-label" }, label),
    el("span", { class: "readout-value" }, session.draft || "·"),
  );
}

function buildDock(session, actions) {
  const b = session.builder;
  const mk = (act, label) => el("button", { type: "button", class: "btn secondary build-btn", "data-act": act, onClick: () => actions.build(act) }, label);
  return el(
    "div",
    { class: "build-dock" },
    mk("add-ten", "Zehner dazu"),
    mk("add-one", "Einer dazu"),
    mk("sub-ten", "Zehner weg"),
    mk("sub-one", "Einer weg"),
    el("button", {
      type: "button",
      class: "btn secondary build-btn",
      "data-act": "bundle",
      disabled: b.ones >= 10 ? null : true,
      onClick: () => actions.build("bundle"),
    }, "10 Einer bündeln"),
    el("button", { type: "button", class: "btn", "data-act": "ok", "data-key": "ok", onClick: () => actions.build("ok") }, "Fertig"),
  );
}

function boardData(task, session) {
  const data = {
    "data-task-type": task.type,
    "data-module": task.module,
    "data-skill": task.skill,
    "data-phase": session.phase,
    "data-ladder": task.ladder || 1,
  };
  if (task.module === "rechnen") {
    data["data-op"] = task.op;
    data["data-blank"] = task.blank;
    if (task.blank !== "a") data["data-a"] = task.a;
    if (task.blank !== "b") data["data-b"] = task.b;
    if (task.blank !== "c") data["data-c"] = task.result;
  }
  if (task.unit) data["data-unit"] = task.unit;
  if (task.type === "pay") data["data-price-cents"] = task.priceCents;
  if (task.type === "change") {
    data["data-price-cents"] = task.priceCents;
    data["data-paid-cents"] = task.paidCents;
  }
  if (task.type === "shop") {
    data["data-mode"] = task.mode;
    data["data-budget"] = task.budgetCents;
    data["data-step"] = session.shopStep;
    if (task.paidCents) data["data-paid-cents"] = task.paidCents;
  }
  if (task.type === "rods" || task.type === "rebundle") {
    data["data-tens"] = task.tens;
    data["data-ones"] = task.ones;
  }
  if (task.type === "pair" && task.number != null) data["data-number"] = task.number;
  if (task.type === "build") data["data-target"] = task.target;
  if (task.type === "recognize") data["data-piece"] = task.pieceId;
  if (task.type === "number") data["data-prompt"] = task.prompt;
  return data;
}

export function praise(index) {
  return PRAISE[index % PRAISE.length];
}
