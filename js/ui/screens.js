import { el, svg } from "./dom.js?v=15";
import { riderSvg, numberPad, letterPad, championJerseySvg, polkaJerseySvg, yellowKitSvg, trailIcon } from "./draw.js?v=15";
import { MODULES, SKILLS, TRACK, moduleById, stationById } from "../engine/skills.js?v=15";
import {
  displayName,
  helmetWorn,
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
} from "../engine/progress.js?v=15";
import { bergJerseyCount, hasBergJersey } from "../engine/climb.js?v=15";
import { ladderInfo, ladderMax } from "../engine/ladder.js?v=15";
import { summarize, byStageLevel, dailySeries, recentWrong, stageAccuracy, accuracyTone, formatStageAccuracy } from "../engine/stats.js?v=15";
import { previewStageRounds, roundKindLabel, roundsForStage, unassignedStageNotes } from "../engine/rounds.js?v=15";
import { formatMinutes, formatAccuracy, formatWhen, formatRoundWhen, medalLabel, jerseyLabel, rainbowLabel, bergLabel, tourPlaceLabel, helmetLabel } from "../engine/format.js?v=15";
import { APP_VERSION } from "../version.js?v=15";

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
          helmet: helmetWorn(progress),
          jersey: wornJersey(progress),
          width: 86,
        })),
        el("ol", { class: "trail" }, ...TRACK.map((stop) => station(stop, progress, recommend, actions))),
        el("p", { class: "finish-flag" }, "Ziel"),
      ),
      awardsStrip(progress),
      tourCard(progress, actions),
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
  const bergs = bergJerseyCount(progress);
  const badges = [
    ...progress.jerseys.map((id) => el("span", { class: "pill" }, jerseyLabel(id))),
    progress.rainbows > 0 ? el("span", { class: "pill rainbow", "data-rainbows": progress.rainbows }, rainbowLabel(progress.rainbows)) : null,
    bergs > 0 ? el("span", { class: "pill dots", "data-berg": bergs }, bergLabel(bergs)) : null,
    progress.gelbesTrikot ? el("span", { class: "pill tour", "data-yellow": "1" }, "Gelbes Trikot") : null,
    progress.gelberHelm ? el("span", { class: "pill tour", "data-helm": "1" }, helmetLabel("yellow")) : null,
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
        stageAccRow(stageAccuracy(progress)[stop.id]),
        medal ? el("span", { class: `pill medal ${medal}` }, medalLabel(medal)) : null,
        hasBergJersey(progress, stop.id) ? el("span", { class: "pill dots", "data-berg-stage": stop.id }, "Gepunktetes Bergtrikot") : null,
      ),
    ),
  );
}

function awardsStrip(progress) {
  const bergs = bergJerseyCount(progress);
  const bits = [];
  if (bergs) bits.push(bergLabel(bergs));
  if (progress.leTourBestPlace) bits.push(`Le Tour: ${tourPlaceLabel(progress.leTourBestPlace)}`);
  if (progress.gelbesTrikot) bits.push("Gelbes Trikot");
  if (progress.gelberHelm) bits.push("Gelber Helm");
  if (!bits.length) return null;
  return el("p", { class: "banner soft awards-line", "data-awards": "1" }, bits.join(" · "));
}

function tourCard(progress, actions) {
  const place = progress.leTourBestPlace ? tourPlaceLabel(progress.leTourBestPlace) : "Noch kein Podest";
  return el(
    "section",
    { class: "tour-card" },
    el(
      "button",
      {
        type: "button",
        class: "station hue-tour",
        "data-stage": "tour",
        onClick: () => actions.openStage("tour"),
      },
      el("span", { class: "station-icon" }, trailIcon("tour")),
      el(
        "span",
        { class: "station-copy" },
        el("span", { class: "station-title" }, "Le Tour"),
        el("span", { class: "station-sub" }, "Kampf um die Gesamtwertung"),
        el("span", { class: "station-sub" }, place),
        stageAccRow(stageAccuracy(progress).tour, true),
        progress.gelbesTrikot ? el("span", { class: "pill tour" }, "Gelbes Trikot") : null,
        progress.gelberHelm ? el("span", { class: "pill tour" }, "Gelber Helm") : null,
      ),
    ),
  );
}

export function renderStage(state, actions) {
  if (state.stageId === "tour") return renderTour(state, actions);
  const stop = stationById(state.stageId);
  const mod = moduleById(stop?.module || state.stageId);
  const progress = state.progress;
  const medal = progress.medals[mod.id];
  const rappen = mod.id === "geld" && rappenUnlocked(progress);
  const bergWon = hasBergJersey(progress, stop?.id);
  const bergBest = progress.bergBest?.[stop?.id] || 0;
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
      stageAccRow(stageAccuracy(progress)[stop?.id]),
      mod.id === "geld"
        ? el("p", { class: "sub" }, rappen
          ? "Franken (Fr., CHF) und Rappen (Rp.) sind beide dabei. 1 Fr. = 100 Rp."
          : "Zuerst ganze Franken (Fr., CHF). Rappen (Rp.) kommen, wenn die Franken sitzen.")
        : null,
      mod.id === "mauern" ? el("p", { class: "sub" }, "Immer nur zwei Steine addieren. Der obere Stein ist ihre Summe.") : null,
      mod.id === "mal" ? el("p", { class: "sub" }, "Nur die Reihen 2, 5 und 10. Lose Punkte bleiben unter 10 und liegen dicht beieinander.") : null,
      mod.id === "zeit" ? el("p", { class: "sub" }, "Volle Stunde: langer Zeiger auf der 12. Halbe Stunde: langer Zeiger auf der 6, das sind 30 Minuten. Manchmal tippst du die digitale Zeit, zum Beispiel 07:30.") : null,
      mod.id === "laenge" ? el("p", { class: "sub" }, "1 m = 100 cm. Kleine Dinge misst du in cm, grosse in m.") : null,
      el("button", { type: "button", class: "btn", "data-action": "train", onClick: () => actions.startTrain(stop?.id || mod.id) }, "Training"),
      el("button", { type: "button", class: "btn btn-race", "data-action": "race", onClick: () => actions.startRace(stop?.id || mod.id) }, "Rennen", el("span", { class: "btn-sub" }, "10 Aufgaben, ohne Tipp")),
      el("h2", {}, "Bergetappe"),
      el("p", { class: "lead" }, "Die Bergetappe ist ein langer Anstieg auf dieser Strecke. Du fährst 15 Aufgaben. Die erste ist noch sanft, dann wird der Weg mit jeder Aufgabe steiler."),
      el("p", { class: "sub" }, "Das gepunktete Bergtrikot holst du nur, wenn mehr als 85 Prozent stimmen. Bei 15 Aufgaben heisst das: mindestens 13 richtig. 12 von 15 reichen noch nicht. Das Trikot ist weiss mit roten Punkten. Du darfst die Bergetappe so oft fahren, wie du magst."),
      bergWon
        ? el("p", { class: "banner good", "data-berg-won": stop.id }, "Du hast das gepunktete Bergtrikot auf dieser Strecke schon geholt.")
        : el("p", { class: "sub" }, bergBest ? `Dein bester Anstieg: ${bergBest} von 15.` : "Noch kein gepunktetes Bergtrikot auf dieser Strecke."),
      el("button", { type: "button", class: "btn btn-berg", "data-action": "berg", onClick: () => actions.startBerg(stop?.id || mod.id) }, "Bergetappe", el("span", { class: "btn-sub" }, "15 Aufgaben, der Anstieg wird steiler")),
    ),
  );
}

function renderTour(state, actions) {
  const progress = state.progress;
  const place = progress.leTourBestPlace ? tourPlaceLabel(progress.leTourBestPlace) : "";
  return el(
    "div",
    { class: "shell" },
    el(
      "header",
      { class: "top" },
      el("button", { type: "button", class: "iconbtn", "data-action": "back", onClick: actions.goHome, "aria-label": "Zurück" }, "Zurück"),
      el("div", { class: "top-title" }, el("p", { class: "kicker" }, "Gesamtwertung"), el("p", { class: "progress-label" }, "Le Tour")),
      el("span", { class: "clock" }, place),
    ),
    el(
      "main",
      { class: "screen" },
      el("div", { class: "stage-hero" }, trailIcon("tour"), el("h1", {}, "Le Tour")),
      el("p", { class: "lead" }, "Le Tour – Kampf um die Gesamtwertung ist ein grosses Rennen. 25 Aufgaben kommen gemischt aus allen Strecken, und alle sind knifflig."),
      stageAccRow(stageAccuracy(progress).tour, true),
      el("p", { class: "sub" }, "Mehr als 75 Prozent, also 19 oder 20 von 25, gibt den 3. Platz auf dem Podest. Mehr als 80 Prozent, also 21 oder 22 von 25, gibt den 2. Platz. Mehr als 90 Prozent, also 23, 24 oder 25 von 25, gibt den 1. Platz, das Gelbe Trikot und den gelben Helm."),
      progress.leTourBestPlace
        ? el("p", { class: "sub" }, "Du kannst Le Tour noch einmal fahren und deinen Platz verbessern.")
        : el("p", { class: "sub" }, "Wenn es noch nicht fürs Podest reicht, ist das kein Problem. Du kannst Le Tour noch einmal fahren. Jede Runde macht dich stärker."),
      progress.leTourBestPlace
        ? el("p", { class: "banner good", "data-tour-best": progress.leTourBestPlace }, `Dein bester Platz: ${tourPlaceLabel(progress.leTourBestPlace)}.`)
        : el("p", { class: "sub" }, "Noch kein Podest bei Le Tour."),
      progress.gelbesTrikot ? el("p", { class: "banner good" }, "Du hast das Gelbe Trikot und den gelben Helm.") : null,
      el("button", { type: "button", class: "btn btn-race", "data-action": "tour", onClick: () => actions.startTour() }, "Le Tour starten", el("span", { class: "btn-sub" }, "25 Aufgaben aus allen Strecken")),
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
      versionBar(state, actions),
      tab === "stats" ? statsPane(progress, state, actions) : overviewPane(state, actions, progress),
    ),
  );
}

function versionBar(state, actions) {
  return el(
    "div",
    { class: "version-bar", "data-app-version": String(APP_VERSION) },
    el("p", { class: "version-label" }, `Version ${APP_VERSION}`),
    el("button", { type: "button", class: "btn secondary slim", "data-action": "load-version", onClick: actions.loadNewVersion }, "Neue Version laden"),
    state.versionMessage ? el("p", { class: "sub", "aria-live": "polite" }, state.versionMessage) : null,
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
      ...awardStats(progress),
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
      el("p", { class: "sub" }, `Eine Trainingsrunde dauert etwa 5 bis 10 Minuten. Ergebnis im Rennen: 9–10 Gold, 7–8 Silber, 5–6 Bronze. 100 % gibt das Regenbogentrikot. Gesammelt: ${progress.rainbows || 0}. Bergetappe: mehr als 85 % gibt das gepunktete Bergtrikot. Le Tour: über 75 % Platz 3, über 80 % Platz 2, über 90 % Platz 1 mit Gelbem Trikot und gelbem Helm.`),
      el("button", { type: "button", class: "btn quiet danger", onClick: actions.resetAsk }, state.resetArmed ? "Wirklich löschen" : "Fortschritt löschen"),
  );
}

function statsPane(progress, state, actions) {
  const answers = progress.answerLog || [];
  const totals = summarize(answers);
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
    el("p", { class: "sub" }, "Jede Karte zeigt die letzten Trainings und Rennen dieser Strecke. Gemischte Runden zählen nur mit den Aufgaben dieser Strecke. Bergetappen stehen extra."),
    ...TRACK.map((stop) => stageAccCard(stop, stageAccuracy(progress)[stop.id], progress, state, actions)),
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
    ...awardStats(progress),
  );
}

function awardStats(progress) {
  const bergs = TRACK.filter((stop) => hasBergJersey(progress, stop.id));
  return [
    el("h2", {}, "Bergetappen"),
    bergs.length
      ? el("ul", { class: "plain" }, ...bergs.map((stop) => el("li", {}, `${stop.title}: gepunktetes Bergtrikot${progress.bergBest?.[stop.id] ? ` · Bestwert ${progress.bergBest[stop.id]} von 15` : ""}`)))
      : el("p", { class: "sub" }, "Noch kein gepunktetes Bergtrikot."),
    progress.bergRuns?.length
      ? el("ul", { class: "plain" }, ...progress.bergRuns.slice().reverse().slice(0, 8).map((row) => el(
        "li",
        {},
        `${formatWhen(row.at)} · ${stationById(row.stage)?.title || row.stage}: ${row.correct} von ${row.total}${row.won ? " · gepunktetes Bergtrikot" : ""}`,
      )))
      : null,
    el("h2", {}, "Le Tour"),
    stageAccRow(stageAccuracy(progress).tour, true),
    accBar("Rennen", stageAccuracy(progress).tour.race),
    el("p", { class: "sub" }, progress.leTourBestPlace
      ? `Bester Platz: ${tourPlaceLabel(progress.leTourBestPlace)}. Bestwert: ${progress.leTourBestCorrect || 0} von 25.`
      : "Noch kein Podest bei Le Tour."),
    el("p", { class: "sub" }, `Gelbes Trikot: ${progress.gelbesTrikot ? "ja" : "noch nicht"}. Gelber Helm: ${progress.gelberHelm ? "ja" : "noch nicht"}.`),
    progress.leTourRuns?.length
      ? el("ul", { class: "plain" }, ...progress.leTourRuns.slice().reverse().slice(0, 8).map((row) => el(
        "li",
        {},
        `${formatWhen(row.at)} · ${row.correct} von ${row.total}${row.place ? ` · ${tourPlaceLabel(row.place)}` : " · noch kein Podest"}${row.gelbesTrikot ? " · Gelbes Trikot" : ""}${row.gelberHelm ? " · gelber Helm" : ""}`,
      )))
      : progress.leTourBestPlace
        ? null
        : el("p", { class: "sub" }, "Noch keine Le-Tour-Runde."),
  ];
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

function accChip(label, cell) {
  const tone = accuracyTone(cell?.correct, cell?.total);
  const text = formatStageAccuracy(cell?.correct, cell?.total);
  return el(
    "span",
    { class: `acc-chip tone-${tone}`, "data-acc": label, "data-tone": tone },
    el("span", { class: "acc-label" }, label),
    el("span", { class: "acc-pct" }, text),
  );
}

function stageAccRow(acc, tourOnly = false) {
  if (tourOnly) {
    return el("span", { class: "acc-row", "data-stage-acc": "tour" }, accChip("Rennen", acc?.race));
  }
  return el(
    "span",
    { class: "acc-row" },
    accChip("Training", acc?.train),
    accChip("Rennen", acc?.race),
  );
}

function accBar(label, cell) {
  const tone = accuracyTone(cell?.correct, cell?.total);
  const width = cell?.total ? Math.round((cell.correct / cell.total) * 100) : 0;
  const text = formatStageAccuracy(cell?.correct, cell?.total);
  return el(
    "div",
    { class: "acc-bar-row" },
    el("p", { class: "sub" }, `${label}: ${text}`),
    el(
      "div",
      { class: `bar tone-${tone}`, role: "img", "aria-label": cell?.total ? `${label} ${text} richtig` : `${label}: noch keine Antworten` },
      el("span", { class: `bar-ok tone-${tone}`, style: `width:${width}%` }),
    ),
  );
}

function stageAccCard(stop, acc, progress, state, actions) {
  const train = acc?.train || { correct: 0, total: 0 };
  const race = acc?.race || { correct: 0, total: 0 };
  const total = train.total + race.total;
  return el(
    "article",
    { class: "skill", "data-stage-acc": stop.id },
    el("h3", {}, stop.title),
    el("p", { class: "sub" }, total ? `${train.correct + race.correct} richtig · ${total - train.correct - race.correct} falsch` : "Noch keine Antworten"),
    stageAccRow(acc),
    accBar("Training", train),
    accBar("Rennen", race),
    stageRoundList(stop, progress, state, actions),
  );
}

function roundRest(round) {
  const pct = formatStageAccuracy(round.correct, round.total);
  const unfinished = round.finished === false ? " · nicht beendet" : "";
  return `${formatRoundWhen(round.at)} · ${round.correct} von ${round.total} richtig · ${pct}${unfinished}`;
}

function stageRoundList(stop, progress, state, actions) {
  const rounds = roundsForStage(progress, stop.id);
  const notes = unassignedStageNotes(progress, stop.id);
  const expanded = Boolean(state?.stageRoundsOpen?.[stop.id]);
  const preview = previewStageRounds(rounds, expanded);
  return el(
    "div",
    { class: "round-block", "data-stage-rounds": stop.id },
    el("h4", {}, "Letzte Runden"),
    rounds.length
      ? el(
        "ol",
        { class: "round-list" },
        ...preview.shown.map((round) => el(
          "li",
          {
            class: `round-item mode-${round.mode}${round.finished === false ? " unfinished" : ""}`,
            "data-round-mode": round.mode,
            "data-round-finished": round.finished === false ? "0" : "1",
          },
          el("span", { class: `round-kind kind-${round.mode}` }, roundKindLabel(round)),
          el("span", { class: "round-copy" }, roundRest(round)),
        )),
      )
      : el("p", { class: "sub round-empty" }, "Noch keine Trainings- oder Rennrunden auf dieser Strecke."),
    preview.older
      ? el(
        "button",
        {
          type: "button",
          class: "btn secondary slim",
          "data-action": "more-rounds",
          "data-stage-more": stop.id,
          onClick: () => actions.toggleStageRounds(stop.id),
        },
        expanded ? "Weniger Runden zeigen" : `Ältere Runden zeigen (${preview.older})`,
      )
      : (expanded && rounds.length
        ? el(
          "button",
          {
            type: "button",
            class: "btn secondary slim",
            "data-action": "more-rounds",
            "data-stage-more": stop.id,
            onClick: () => actions.toggleStageRounds(stop.id),
          },
          "Weniger Runden zeigen",
        )
        : null),
    ...notes.map((text) => el("p", { class: "sub round-note" }, text)),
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
  const stop = stationById(finish.stage || finish.module);
  const mod = moduleById(finish.module);
  const progress = state.progress;
  const helmet = helmetWorn(progress);
  const rainbow = Boolean(raceWon(finish));
  const bergWin = finish.mode === "berg" && finish.berg?.won;
  const tourWin = finish.mode === "tour" && finish.tour?.place === 1;
  const jersey = rainbow ? "rainbow" : bergWin ? "dots" : tourWin ? "yellow" : wornJersey(progress);
  const race = finish.mode === "race" && finish.podium;
  const tour = finish.mode === "tour" && finish.tour;
  const berg = finish.mode === "berg" && finish.berg;
  const place = race ? finish.podium.place : tour ? finish.tour.place : 0;
  const title = race
    ? finish.podium.label
    : tour
      ? (finish.tour.place ? finish.tour.label : "Noch kein Podest")
      : berg
        ? (bergWin ? "Gepunktetes Bergtrikot" : "Bergetappe geschafft")
        : "Ziel erreicht";
  return el(
    "div",
    { class: "shell" },
    el("header", { class: "top" }, el("p", { class: "brand" }, race || tour || berg ? "Ziel" : "Runde geschafft")),
    el(
      "main",
      { class: "screen finish" },
      el("p", { class: "finish-banner" }, race || tour || berg ? "Ziel" : "Runde"),
      el("h1", {}, title),
      el("p", { class: "lead" }, `${finish.correct} von ${finish.total} stimmen.${stop ? ` ${stop.title}.` : mod ? ` ${mod.title}.` : ""}`),
      rainbow ? award(progress.rainbows) : null,
      bergWin ? bergAward() : null,
      tourWin ? tourAward() : null,
      (race || tour) && place > 0 ? podium(place, helmet, jersey, rainbow || tourWin) : el("div", { class: "finish-rider" }, riderSvg({ helmet, jersey, width: 180 })),
      el("div", { class: "spacer" }),
      race && place === 0 ? el("p", { class: "banner soft" }, "Ziel erreicht, weiter trainieren.") : null,
      berg && !bergWin ? el("p", { class: "banner soft" }, "Der Berg bleibt stehen. Fahr die Bergetappe noch einmal, du wirst stärker.") : null,
      tour && !finish.tour.place ? el("p", { class: "banner soft" }, "Noch kein Podest. Fahr Le Tour noch einmal. Du schaffst das.") : null,
      el("p", { class: "sub" }, `Du hast jetzt ${progress.points} Punkte. Mitmachen zählt.`),
      progress.streak >= 3 ? el("p", { class: "sub" }, `Serie: ${progress.streak} richtig hintereinander.`) : null,
      el("button", { type: "button", class: "btn", "data-action": "home", onClick: actions.goHome }, "Zur Strecke"),
    ),
  );
}

function bergAward() {
  return el(
    "div",
    { class: "award", "data-berg": "1" },
    polkaJerseySvg(150),
    el("p", { class: "award-title" }, "Gepunktetes Bergtrikot"),
    el("p", { class: "sub" }, "Mehr als 85 von 100. Das weisse Trikot mit den roten Punkten gehört dir."),
  );
}

function tourAward() {
  return el(
    "div",
    { class: "award", "data-tour": "1" },
    yellowKitSvg(150),
    el("p", { class: "award-title" }, "Gelbes Trikot und gelber Helm"),
    el("p", { class: "sub" }, "1. Platz bei Le Tour. Du führst die Gesamtwertung an."),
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
