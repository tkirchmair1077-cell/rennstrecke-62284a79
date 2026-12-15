import { el, svg } from "./dom.js";
import { riderSvg, numberPad, letterPad, championJerseySvg, trailIcon } from "./draw.js";
import { MODULES, SKILLS, TRACK, moduleById, stationById } from "../engine/skills.js";
import {
  displayName,
  helmetFor,
  wornJersey,
  isWeak,
  accuracyOf,
  recommendModule,
  todayMs,
  backupDue,
  rappenUnlocked,
  activeLadder,
  levelStat,
  PARENT_ANSWER,
} from "../engine/progress.js";
import { ladderInfo, ladderMax } from "../engine/ladder.js";
import { summarize, byStage, byStageLevel, dailySeries, recentWrong } from "../engine/stats.js";
import { formatMinutes, formatAccuracy, formatWhen, medalLabel, jerseyLabel, rainbowLabel, helmetLabel } from "../engine/format.js";

function courseMark(progress) {
  const ratios = TRACK.map((stop) => {
    const max = ladderMax(stop.module);
    const level = activeLadder(progress, stop.module);
    return (level - 1) / Math.max(1, max - 1);
  });
  return ratios.reduce((sum, n) => sum + n, 0) / ratios.length;
}

export function renderHome(state, actions) {
  const progress = state.progress;
  const name = displayName(progress);
  const recommend = recommendModule(progress);
  const mark = courseMark(progress);
  return el(
    "div",
    { class: "shell" },
    hud(name, progress, actions),
    el(
      "main",
      { class: "screen home-screen" },
      el(
        "section",
        { class: "course", style: `--mark:${mark.toFixed(3)}` },
        el("div", { class: "course-line", "aria-hidden": "true" }),
        el("div", { class: "rider-pin" }, riderSvg({
          helmet: helmetFor(progress.points),
          jersey: wornJersey(progress),
          width: 86,
        })),
        el("ol", { class: "trail" }, ...TRACK.map((stop) => station(stop, progress, recommend, actions))),
        el("p", { class: "finish-flag" }, "Ziel"),
      ),
      todayMs(progress) >= 15 * 60 * 1000 ? el("p", { class: "banner soft" }, "Du hast heute schon eine Weile trainiert. Eine Pause tut gut.") : null,
      el(
        "button",
        { type: "button", class: "btn train-btn", "data-action": "train-mix", onClick: () => actions.startTrain(null) },
        "Heute trainieren",
        el("span", { class: "btn-sub" }, "Etwa 5 bis 10 Minuten"),
      ),
      el("p", { class: "foot" }, "Dein Fortschritt bleibt auf diesem Gerät."),
    ),
  );
}

function hud(name, progress, actions) {
  const badges = [
    ...progress.jerseys.map((id) => el("span", { class: "pill" }, jerseyLabel(id))),
    progress.rainbows > 0 ? el("span", { class: "pill rainbow", "data-rainbows": progress.rainbows }, rainbowLabel(progress.rainbows)) : null,
  ].filter(Boolean);
  return el(
    "header",
    { class: "top hud" },
    el(
      "div",
      { class: "hud-id" },
      el("p", { class: "brand" }, "Rennstrecke"),
      el("p", { class: "hello" }, name),
    ),
    el(
      "div",
      { class: "hud-stats" },
      el("p", { class: "points hud-chip" }, `${progress.points} Punkte`),
      el("p", { class: "hud-chip streak" }, `Serie ${progress.streak || 0}`),
      el("p", { class: "hud-chip jerseys", "data-rainbows": progress.rainbows || 0 }, badges.length ? badges : "Trikots 0"),
      el(
        "button",
        { type: "button", class: "iconbtn sound", "data-action": "sound", onClick: actions.toggleSound },
        progress.sound ? "Ton an" : "Ton aus",
      ),
      gearButton(progress, actions),
    ),
  );
}

function gearButton(progress, actions) {
  return el(
    "button",
    {
      type: "button",
      class: `iconbtn gear${backupDue(progress) ? " dot" : ""}`,
      "data-action": "gear",
      "aria-label": "Einstellungen",
      onPointerdown: actions.gearDown,
      onPointerup: actions.gearUp,
      onPointercancel: actions.gearCancel,
      onContextmenu: (event) => event.preventDefault(),
    },
    "⚙",
  );
}

function station(stop, progress, recommend, actions) {
  const level = activeLadder(progress, stop.module);
  const max = ladderMax(stop.module);
  const pct = Math.round((level / max) * 100);
  const medal = progress.medals[stop.module];
  return el(
    "li",
    {},
    el(
      "button",
      {
        type: "button",
        class: `station hue-${stop.hue}${recommend === stop.module && stop.focus !== "sub" ? " here" : ""}`,
        "data-stage": stop.id,
        onClick: () => actions.openStage(stop.id),
      },
      el("span", { class: "station-icon" }, trailIcon(stop.id)),
      el(
        "span",
        { class: "station-copy" },
        el("span", { class: "station-title" }, stop.title),
        el("span", { class: "station-sub" }, stop.short),
        el("span", { class: "xp", "aria-hidden": "true" }, el("i", { style: `width:${pct}%` })),
        medal ? el("span", { class: `pill medal ${medal}` }, medalLabel(medal)) : null,
      ),
    ),
  );
}

export function renderStage(state, actions) {
  const stop = stationById(state.stageId);
  const mod = moduleById(stop?.module || state.stageId);
  const progress = state.progress;
  const medal = progress.medals[mod.id];
  const rappen = mod.id === "geld" && rappenUnlocked(progress);
  return el(
    "div",
    { class: "shell" },
    el(
      "header",
      { class: "top" },
      el("button", { type: "button", class: "iconbtn", "data-action": "back", onClick: actions.goHome, "aria-label": "Zurück" }, "Zurück"),
      el("div", { class: "top-title" }, el("p", { class: "kicker" }, stop?.short || mod.short), el("p", { class: "progress-label" }, stop?.title || mod.title)),
      el("span", { class: "clock" }, medal ? medalLabel(medal) : ""),
    ),
    el(
      "main",
      { class: "screen" },
      el("div", { class: "stage-hero" }, trailIcon(stop?.id || mod.id), el("h1", {}, stop?.title || mod.title)),
      el("p", { class: "lead" }, stop?.short || mod.blurb),
      mod.id === "geld"
        ? el("p", { class: "sub" }, rappen
          ? "Franken (Fr., CHF) und Rappen (Rp.) sind beide dabei. 1 Fr. = 100 Rp."
          : "Zuerst ganze Franken (Fr., CHF). Rappen (Rp.) kommen, wenn die Franken sitzen.")
        : null,
      mod.id === "mauern" ? el("p", { class: "sub" }, "Immer nur zwei Steine addieren. Der obere Stein ist ihre Summe.") : null,
      mod.id === "mal" ? el("p", { class: "sub" }, "Nur die Reihen 2, 5 und 10. Lose Punkte bleiben unter 10 und liegen dicht beieinander.") : null,
      mod.id === "zeit" ? el("p", { class: "sub" }, "Volle Stunde: langer Zeiger auf der 12. Halbe Stunde: langer Zeiger auf der 6, das sind 30 Minuten.") : null,
      mod.id === "laenge" ? el("p", { class: "sub" }, "1 m = 100 cm. Kleine Dinge misst du in cm, grosse in m.") : null,
      el("button", { type: "button", class: "btn", "data-action": "train", onClick: () => actions.startTrain(stop?.id || mod.id) }, "Training"),
      el("button", { type: "button", class: "btn btn-race", "data-action": "race", onClick: () => actions.startRace(stop?.id || mod.id) }, "Rennen", el("span", { class: "btn-sub" }, "10 Aufgaben, ohne Tipp")),
    ),
  );
}

export function renderSettings(state, actions) {
  return el(
    "div",
    { class: "shell" },
    el(
      "header",
      { class: "top" },
      el("button", { type: "button", class: "iconbtn", onClick: actions.goHome, "aria-label": "Zurück" }, "Zurück"),
      el("div", { class: "top-title" }, el("p", { class: "kicker" }, "Einstellungen")),
    ),
    el(
      "main",
      { class: "screen" },
      el("h1", {}, "Dein Spitzname"),
      el("p", { class: "sub" }, "Nur auf diesem Gerät. Leer lassen heisst: Fahrer."),
      el("p", { class: "plate", "aria-live": "polite" }, state.nickDraft || "Fahrer"),
      letterPad(actions.nickKey),
      el(
        "button",
        { type: "button", class: "btn secondary", onClick: actions.toggleSound },
        state.progress.sound ? "Ton ist an" : "Ton ist aus",
      ),
      el("p", { class: "sub" }, "Zum Home-Bildschirm: Teilen antippen, dann «Zum Home-Bildschirm». So bleibt der Fortschritt besser erhalten."),
      el("button", { type: "button", class: "btn", onClick: actions.saveSettings }, "Fertig"),
    ),
  );
}

export function renderGate(state, actions) {
  return el(
    "div",
    { class: "shell" },
    el(
      "header",
      { class: "top" },
      el("button", { type: "button", class: "iconbtn", onClick: actions.goHome, "aria-label": "Zurück" }, "Zurück"),
      el("div", { class: "top-title" }, el("p", { class: "kicker" }, "Für Erwachsene")),
    ),
    el(
      "main",
      { class: "screen" },
      el("h1", {}, "Was gibt 12 + 7?"),
      el("p", { class: "eq" }, "12 + 7 = ", el("span", { class: "blank hot" }, state.gateDraft || "?")),
      state.gateMessage ? el("p", { class: "banner bad" }, state.gateMessage) : null,
      numberPad(actions.gateKey),
    ),
  );
}

export function renderParent(state, actions) {
  const progress = state.progress;
  const tab = state.parentTab === "stats" ? "stats" : "overview";
  return el(
    "div",
    { class: "shell parent" },
    el(
      "header",
      { class: "top" },
      el("button", { type: "button", class: "iconbtn", onClick: actions.goHome, "aria-label": "Zurück" }, "Zurück"),
      el("div", { class: "top-title" }, el("p", { class: "kicker" }, tab === "stats" ? "Auswertung" : "Elternübersicht")),
      el("span", { class: "clock" }, formatMinutes(todayMs(progress))),
    ),
    el(
      "div",
      { class: "tabs", role: "tablist" },
      tabButton("overview", "Übersicht", tab, actions),
      tabButton("stats", "Auswertung", tab, actions),
    ),
    el(
      "main",
      { class: "screen" },
      tab === "stats" ? statsPane(progress) : overviewPane(state, actions, progress),
    ),
  );
}

function tabButton(id, label, current, actions) {
  const on = id === current;
  return el("button", {
    type: "button",
    class: "tab",
    role: "tab",
    "data-tab": id,
    "aria-selected": on ? "true" : "false",
    onClick: () => actions.showParentTab(id),
  }, label);
}

function overviewPane(state, actions, progress) {
  const weak = Object.keys(SKILLS).filter((id) => isWeak(progress, id));
  const order = Object.keys(SKILLS);
  return el(
    "div",
    {},
      el("h1", {}, "Auf diesem Gerät"),
      el("p", { class: "sub" }, `Spitzname: ${displayName(progress)}. Heute ${formatMinutes(todayMs(progress))}, gesamt ${formatMinutes(progress.totalMs)}.`),
      backupDue(progress)
        ? el("p", { class: "banner soft" }, "Bitte den Fortschritt sichern. Safari kann Daten nach 7 Tagen ohne Besuch löschen. Eine App auf dem Home-Bildschirm ist davon ausgenommen.")
        : el("p", { class: "sub" }, progress.lastBackupAt ? `Letzte Sicherung: ${formatWhen(progress.lastBackupAt)}.` : "Noch keine Sicherung."),
      el("h2", {}, "Schwachstellen"),
      weak.length
        ? el("ul", { class: "plain" }, ...weak.map((id) => el("li", {}, `${SKILLS[id].name} (${formatAccuracy(accuracyOf(progress.skills[id]))})`)))
        : el("p", { class: "sub" }, "Noch keine klare Schwachstelle, oder es wurde wenig geübt."),
      el("h2", {}, "Übungen"),
      ...order.map((id) => skillRow(id, progress, actions)),
      el("h2", {}, "Rennen"),
      progress.tests.length
        ? el("ul", { class: "plain" }, ...progress.tests.slice().reverse().map((t) => el(
          "li",
          {},
          `${formatWhen(t.at)} · ${moduleById(t.module)?.title || t.module}: ${t.correct} von ${t.total}, ${medalLabel(t.medal)}${t.rainbow ? " · Regenbogentrikot" : ""}`,
        )))
        : el("p", { class: "sub" }, "Noch kein Rennen."),
      el("h2", {}, "Sicherung"),
      el("div", { class: "btn-row" },
        el("button", { type: "button", class: "btn", onClick: actions.exportBackup }, "Sichern"),
        el("button", { type: "button", class: "btn secondary", onClick: actions.pickImport }, "Laden"),
      ),
      el("input", { type: "file", accept: "application/json", id: "import-file", hidden: true, onChange: actions.importFile }),
      state.parentMessage ? el("p", { class: "banner soft", "aria-live": "polite" }, state.parentMessage) : null,
      el("h2", {}, "Stufen"),
      el("p", { class: "sub" }, "Die nächste Stufe geht auf, wenn 7 von den letzten 8 Aufgaben an der aktuellen Stufe stimmen. Hier kannst du die Stufe auch selbst setzen."),
      ...MODULES.map((mod) => ladderCard(mod, progress, actions)),
      el("h2", {}, "Schalter"),
      el("button", { type: "button", class: "btn secondary", onClick: actions.toggleSound }, progress.sound ? "Ton aus" : "Ton an"),
      el("button", { type: "button", class: "btn secondary", onClick: actions.toggleRappen }, rappenUnlocked(progress) && !progress.rappenHide ? "Rappen ausblenden" : "Rappen freischalten"),
      el("p", { class: "sub" }, `Eine Trainingsrunde dauert etwa 5 bis 10 Minuten. Ergebnis im Rennen: 9–10 Gold, 7–8 Silber, 5–6 Bronze. 100 % gibt das Regenbogentrikot. Gesammelt: ${progress.rainbows || 0}.`),
      el("button", { type: "button", class: "btn quiet danger", onClick: actions.resetAsk }, state.resetArmed ? "Wirklich löschen" : "Fortschritt löschen"),
  );
}

function statsPane(progress) {
  const answers = progress.answerLog || [];
  const totals = summarize(answers);
  const stages = byStage(answers);
  const levels = byStageLevel(answers);
  const days = dailySeries(answers);
  const wrong = recentWrong(answers, 20);
  return el(
    "div",
    { class: "stats" },
    el("h1", {}, "Auswertung"),
    el("p", { class: "sub" }, "Nur auf diesem Gerät. Nichts wird weggeschickt."),
    el("div", { class: "stat-grid" },
      periodCard("Heute", totals.today),
      periodCard("Letzte 7 Tage", totals.week),
      periodCard("Gesamt", totals.all),
    ),
    el("h2", {}, "Nach Strecke"),
    ...stages.map((row) => stageStat(row)),
    el("h2", {}, "Nach Stufe"),
    levels.length
      ? el("div", {}, ...levels.map((row) => stageStat(row, true)))
      : el("p", { class: "sub" }, "Noch keine Stufe mit Antworten."),
    el("h2", {}, "Letzte 14 Tage"),
    el("p", { class: "sub" }, "Grün ist richtig, orange ist falsch. Links ist älter."),
    dayChart(days),
    el("h2", {}, "Letzte Fehler"),
    wrong.length
      ? el("div", {}, ...wrong.map((row) => wrongRow(row)))
      : el("p", { class: "sub" }, "Noch kein Fehler in der Liste."),
    el("h2", {}, "Rennen"),
    progress.tests?.length
      ? el("ul", { class: "plain" }, ...progress.tests.slice().reverse().map((t) => el(
        "li",
        {},
        `${formatWhen(t.at)} · ${moduleById(t.module)?.title || t.module}: ${t.correct} von ${t.total}, ${medalLabel(t.medal)}${t.rainbow ? " · Regenbogentrikot" : ""}`,
      )))
      : el("p", { class: "sub" }, "Noch kein Rennen."),
  );
}

function periodCard(title, stat) {
  return el(
    "article",
    { class: "stat-card" },
    el("h3", {}, title),
    el("p", { class: "stat-pct" }, stat.total ? formatAccuracy(stat.pct) : "–"),
    el("p", { class: "sub" }, `${stat.total} Antworten`),
    el("p", { class: "sub" }, `${stat.correct} richtig · ${stat.wrong} falsch`),
  );
}

function stageStat(row, withLevel) {
  const title = moduleById(row.module)?.title || row.module;
  const name = withLevel ? `${title} · Stufe ${row.ladder}` : title;
  const width = row.total ? Math.round(row.pct * 100) : 0;
  return el(
    "article",
    { class: "skill" },
    el("h3", {}, name),
    el("p", { class: "sub" }, row.total ? `${row.correct} richtig · ${row.wrong} falsch · ${formatAccuracy(row.pct)}` : "Noch keine Antworten"),
    el("div", { class: "bar", role: "img", "aria-label": row.total ? `${formatAccuracy(row.pct)} richtig` : "keine Antworten" },
      el("span", { class: "bar-ok", style: `width:${width}%` }),
    ),
  );
}

function dayChart(days) {
  const max = Math.max(1, ...days.map((day) => day.total));
  const w = 336;
  const h = 132;
  const gap = 6;
  const col = (w - gap * (days.length - 1)) / days.length;
  const base = h - 4;
  const parts = days.flatMap((day, i) => {
    const x = i * (col + gap);
    const full = (day.total / max) * (h - 28);
    const okH = day.total ? (day.correct / day.total) * full : 0;
    const badH = full - okH;
    return [
      svg("rect", { x: x.toFixed(1), y: (base - full).toFixed(1), width: col.toFixed(1), height: Math.max(0, badH).toFixed(1), fill: "#d4652f" }),
      svg("rect", { x: x.toFixed(1), y: (base - okH).toFixed(1), width: col.toFixed(1), height: Math.max(0, okH).toFixed(1), fill: "#2f6a4a" }),
    ];
  });
  return el(
    "div",
    { class: "chart-wrap" },
    svg("svg", { viewBox: `0 0 ${w} ${h}`, class: "day-chart", role: "img", "aria-label": "Richtig und falsch der letzten 14 Tage" },
      svg("line", { x1: 0, y1: base, x2: w, y2: base, stroke: "#1c1915", "stroke-width": 2 }),
      ...parts,
    ),
  );
}

function wrongRow(row) {
  const title = moduleById(row.module)?.title || row.module;
  return el(
    "article",
    { class: "skill" },
    el("h3", {}, row.task || "Aufgabe"),
    el("p", {}, `Antwort: ${row.given || "–"}`),
    el("p", {}, `Richtig: ${row.expected || "–"}`),
    el("p", { class: "sub" }, `${title} · Stufe ${row.ladder} · ${formatWhen(row.at)}`),
  );
}

function ladderLine(moduleId, progress) {
  const step = ladderInfo(moduleId, activeLadder(progress, moduleId));
  return el("p", { class: "sub" }, `Stufe ${step.level} von ${ladderMax(moduleId)} · ${step.name}. ${step.blurb}`);
}

function ladderCard(mod, progress, actions) {
  const level = activeLadder(progress, mod.id);
  const step = ladderInfo(mod.id, level);
  const pinned = Number.isInteger(progress.ladderPin?.[mod.id]);
  const stat = levelStat(progress, mod.id, level);
  const recent = stat?.recent?.length ? `${stat.recent.filter(Boolean).length} von ${stat.recent.length} zuletzt` : "noch wenig geübt";
  return el(
    "article",
    { class: "skill" },
    el("h3", {}, `${mod.title}: Stufe ${level} · ${step.name}`),
    el("p", { class: "sub" }, `${pinned ? "Fest gesetzt" : "Automatisch"}. ${recent}. ${step.blurb}`),
    el(
      "div",
      { class: "btn-row" },
      el("button", { type: "button", class: "btn secondary slim", "data-ladder": mod.id, "data-dir": "down", onClick: () => actions.nudgeLadder(mod.id, -1) }, "Tiefer"),
      el("button", { type: "button", class: "btn secondary slim", "data-ladder": mod.id, "data-dir": "up", onClick: () => actions.nudgeLadder(mod.id, 1) }, "Höher"),
      el("button", { type: "button", class: "btn secondary slim", "data-ladder": mod.id, "data-dir": "auto", onClick: () => actions.autoLadder(mod.id) }, "Automatisch"),
    ),
  );
}

function skillRow(id, progress, actions) {
  const meta = SKILLS[id];
  const skill = progress.skills[id];
  const acc = accuracyOf(skill);
  const weak = isWeak(progress, id);
  return el(
    "article",
    { class: `skill${weak ? " weak" : ""}` },
    el("h3", {}, meta.name),
    el("p", { class: "sub" }, `${meta.lehrplan} · ${formatAccuracy(acc)} · ${skill?.seen || 0} Versuche · ${formatMinutes(skill?.timeMs || 0)}`),
    el("button", {
      type: "button",
      class: "btn secondary slim",
      onClick: () => actions.togglePin(id),
    }, skill?.pinned ? "Schwerpunkt weg" : "Schwerpunkt"),
  );
}

export function renderFinish(state, actions) {
  const finish = state.finish;
  const mod = moduleById(finish.module);
  const progress = state.progress;
  const helmet = helmetFor(progress.points);
  const rainbow = Boolean(raceWon(finish));
  const jersey = rainbow ? "rainbow" : wornJersey(progress);
  const race = finish.mode === "race" && finish.podium;
  const place = race ? finish.podium.place : 0;
  return el(
    "div",
    { class: "shell" },
    el("header", { class: "top" }, el("p", { class: "brand" }, race ? "Ziel" : "Runde geschafft")),
    el(
      "main",
      { class: "screen finish" },
      el("p", { class: "finish-banner" }, race ? "Ziel" : "Runde"),
      el("h1", {}, race ? finish.podium.label : "Ziel erreicht"),
      el("p", { class: "lead" }, `${finish.correct} von ${finish.total} stimmen.${mod ? ` ${mod.title}.` : ""}`),
      rainbow ? award(progress.rainbows) : null,
      race && place > 0 ? podium(place, helmet, jersey, rainbow) : el("div", { class: "finish-rider" }, riderSvg({ helmet, jersey, width: 180 })),
      el("div", { class: "spacer" }),
      race && place === 0 ? el("p", { class: "banner soft" }, "Ziel erreicht, weiter trainieren.") : null,
      el("p", { class: "sub" }, `Du hast jetzt ${progress.points} Punkte. Mitmachen zählt.`),
      progress.streak >= 3 ? el("p", { class: "sub" }, `Serie: ${progress.streak} richtig hintereinander.`) : null,
      el("button", { type: "button", class: "btn", "data-action": "home", onClick: actions.goHome }, "Zur Strecke"),
    ),
  );
}

function raceWon(finish) {
  return finish?.mode === "race" && finish.podium?.rainbow;
}

function award(count) {
  const line = count <= 1
    ? "Alle Aufgaben richtig. Das Trikot bleibt in deiner Sammlung."
    : `Alle Aufgaben richtig. Du hast es ${count} mal geholt.`;
  return el(
    "div",
    { class: "award", "data-rainbow": "1" },
    championJerseySvg(150),
    el("p", { class: "award-title" }, "Regenbogentrikot"),
    el("p", { class: "sub" }, line),
  );
}

function podium(place, helmet, jersey, champion = false) {
  const step = (n, cls) => el(
    "div",
    { class: `step ${cls}` },
    n === place ? el("div", { class: "on-step" }, riderSvg({ helmet, jersey, width: 110 })) : null,
    el("span", {}, String(n)),
  );
  return el(
    "div",
    { class: `podium-wrap${champion ? " champion" : ""}`, "data-place": place },
    el("div", { class: "confetti", "aria-hidden": "true" }, ...Array.from({ length: 16 }, (_, i) => el("i", { style: `--i:${i}` }))),
    el("div", { class: "steps" }, step(2, "second"), step(1, "first"), step(3, "third")),
  );
}

export { PARENT_ANSWER };
