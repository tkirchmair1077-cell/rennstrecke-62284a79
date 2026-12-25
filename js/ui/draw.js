import { el, svg, bindPiece } from "./dom.js?v=15";
import { pieceById, formatMoney } from "../engine/geld.js?v=15";
import { clockHandAngles } from "../engine/zeit.js?v=15";

const HELMETS = { green: "#3f7d4e", blue: "#2c6f9b", orange: "#e07a2f", gold: "#e6b325", yellow: "#ffe14a" };
const BANDS = ["var(--band-blue)", "var(--band-red)", "var(--band-black)", "var(--band-yellow)", "var(--band-green)"];

function polkaDots(x, y) {
  const spots = [[4, 4], [12, 8], [20, 4], [8, 14], [16, 16], [4, 18], [20, 18]];
  return spots.map(([dx, dy]) => svg("circle", { cx: x + dx, cy: y + dy, r: 1.7, fill: "#d64545" }));
}

function rainbowStripes(x, y, w, h) {
  const band = h / BANDS.length;
  return BANDS.map((fill, i) => svg("rect", {
    x,
    y: y + i * band,
    width: w,
    height: band + 0.4,
    fill,
  }));
}

export function pieceGraphic(piece, size) {
  if (piece.shape === "note") return noteGraphic(piece, size);
  const d = size || piece.d;
  const face = piece.inner || piece.fill;
  return svg(
    "svg",
    { viewBox: "0 0 100 100", width: d, height: d, "aria-hidden": "true" },
    svg("circle", { cx: 50, cy: 50, r: 48, fill: piece.edge }),
    svg("circle", { cx: 50, cy: 50, r: 40, fill: face }),
    piece.inner ? svg("circle", { cx: 50, cy: 50, r: 27, fill: piece.fill, stroke: piece.edge, "stroke-width": 3 }) : null,
    svg("circle", { cx: 50, cy: 50, r: 40, fill: "none", stroke: "#1c1915", "stroke-width": 3 }),
    svg("text", { x: 50, y: piece.unit === "Rp." ? 46 : 48, "text-anchor": "middle", "font-size": piece.short.length > 2 ? 22 : 28, "font-weight": 700, fill: "#1c1915" }, piece.short),
    svg("text", { x: 50, y: 70, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "#1c1915" }, piece.unit),
  );
}

function noteGraphic(piece, size) {
  const w = size ? Math.round(size * 1.7) : piece.w;
  const h = size ? Math.round(size) : piece.h;
  return svg(
    "svg",
    { viewBox: "0 0 160 90", width: w, height: h, "aria-hidden": "true" },
    svg("rect", { x: 2, y: 2, width: 156, height: 86, rx: 10, fill: piece.fill, stroke: "#1c1915", "stroke-width": 3 }),
    svg("polygon", { points: "18,70 40,38 55,70", fill: piece.edge }),
    svg("polygon", { points: "40,70 68,28 96,70", fill: "#1e3d32" }),
    svg("circle", { cx: 128, cy: 30, r: 8, fill: "#ffd24a", stroke: "#1c1915", "stroke-width": 2 }),
    svg("text", { x: 112, y: 68, "font-size": 28, "font-weight": 700, fill: "#1c1915" }, piece.short),
    svg("text", { x: 18, y: 24, "font-size": 14, "font-weight": 700, fill: "#1c1915" }, "Fr."),
  );
}

export function pieceButton(id, onPlace, { till = false } = {}) {
  const piece = pieceById(id);
  const btn = el("button", {
    type: "button",
    class: till ? "piece-btn in-till" : "piece-btn",
    "data-piece": id,
    "data-bank": till ? null : "1",
    "data-till": till ? "1" : null,
    "aria-label": till ? `${piece.label} zurücklegen` : `${piece.label} in die Kasse`,
  });
  btn.append(pieceGraphic(piece));
  bindPiece(btn, onPlace);
  return btn;
}

export function staticPiece(id) {
  const piece = pieceById(id);
  const wrap = el("span", { class: "piece-still", "data-piece": id, "aria-label": piece.label });
  wrap.append(pieceGraphic(piece));
  return wrap;
}

export function rodsFigure(tens, ones, attrs = {}) {
  const tenCount = Math.max(0, tens | 0);
  const loose = Math.max(0, Math.min(10, ones | 0));
  const rods = el("div", { class: "rods", "data-tens": tenCount, "data-ones": loose, ...attrs });
  const rodRow = el("div", { class: "rod-row" });
  for (let i = 0; i < tenCount; i++) {
    const rod = el("span", { class: "rod", "aria-hidden": "true" });
    for (let t = 0; t < 10; t++) rod.append(el("i"));
    rodRow.append(rod);
  }
  if (tenCount === 0) rodRow.append(el("span", { class: "rod-empty" }, "0"));
  const cluster = el("div", { class: "ones-cluster" });
  for (let i = 0; i < loose; i++) cluster.append(el("span", { class: "dot" }));
  rods.append(
    el("div", { class: "tens-group" }, rodRow, el("span", { class: "fig-label" }, "Zehner")),
    el("div", { class: "ones-group" }, cluster, el("span", { class: "fig-label" }, "Einer")),
  );
  return rods;
}

export function riderSvg({ helmet = "green", jersey = "none", width = 150 } = {}) {
  const shirt = jersey === "rainbow" || jersey === "dots" ? "var(--jersey-white)" : jersey === "yellow" || jersey === "leader" ? "#ffe14a" : jersey === "climber" ? "#d4652f" : "#1e3d32";
  const helm = HELMETS[helmet] || HELMETS.green;
  const ink = "#1c1915";
  return svg(
    "svg",
    { viewBox: "0 0 160 150", width, height: Math.round(width * 0.94), "aria-hidden": "true", class: "rider", "data-jersey": jersey },
    svg("circle", { cx: 34, cy: 118, r: 18, fill: "none", stroke: ink, "stroke-width": 4 }),
    svg("circle", { cx: 118, cy: 118, r: 18, fill: "none", stroke: ink, "stroke-width": 4 }),
    svg("circle", { cx: 34, cy: 118, r: 4, fill: ink }),
    svg("circle", { cx: 118, cy: 118, r: 4, fill: ink }),
    svg("polyline", { points: "34,118 62,118 78,86 108,86 118,118", fill: "none", stroke: ink, "stroke-width": 4, "stroke-linejoin": "round" }),
    svg("line", { x1: 78, y1: 86, x2: 58, y2: 118, stroke: ink, "stroke-width": 4 }),
    svg("line", { x1: 108, y1: 86, x2: 124, y2: 70, stroke: ink, "stroke-width": 4 }),
    svg("line", { x1: 116, y1: 70, x2: 136, y2: 70, stroke: ink, "stroke-width": 4 }),
    svg("circle", { cx: 78, cy: 46, r: 16, fill: "#f3d2b3", stroke: ink, "stroke-width": 3 }),
    svg("path", { d: "M64 44c2-16 28-18 32-2", fill: helm, stroke: ink, "stroke-width": 3 }),
    svg("path", { d: "M70 50c4 4 12 4 16 0", fill: "none", stroke: ink, "stroke-width": 2 }),
    svg("rect", { x: 64, y: 62, width: 30, height: 28, rx: 8, fill: shirt, stroke: ink, "stroke-width": 3 }),
    jersey === "leader" ? svg("rect", { x: 74, y: 62, width: 8, height: 28, fill: "#1e3d32" }) : null,
    jersey === "rainbow" ? rainbowStripes(67, 65, 24, 22) : null,
    jersey === "dots" ? polkaDots(67, 66) : null,
    svg("line", { x1: 68, y1: 70, x2: 118, y2: 74, stroke: ink, "stroke-width": 4, "stroke-linecap": "round" }),
    svg("line", { x1: 78, y1: 90, x2: 62, y2: 112, stroke: ink, "stroke-width": 4 }),
    svg("line", { x1: 88, y1: 90, x2: 96, y2: 112, stroke: ink, "stroke-width": 4 }),
  );
}

export function itemGraphic(id) {
  const ink = "#1c1915";
  const common = { viewBox: "0 0 80 64", width: 80, height: 64, "aria-hidden": "true" };
  if (id === "klingel") {
    return svg("svg", common, svg("circle", { cx: 28, cy: 34, r: 16, fill: "#ffd24a", stroke: ink, "stroke-width": 3 }), svg("rect", { x: 44, y: 30, width: 24, height: 8, rx: 3, fill: "#1e3d32" }));
  }
  if (id === "flasche") {
    return svg("svg", common, svg("rect", { x: 30, y: 8, width: 16, height: 10, rx: 3, fill: "#8ecae6", stroke: ink, "stroke-width": 3 }), svg("rect", { x: 24, y: 18, width: 28, height: 38, rx: 8, fill: "#2f6f9f", stroke: ink, "stroke-width": 3 }));
  }
  if (id === "handschuhe") {
    return svg("svg", common, svg("ellipse", { cx: 30, cy: 36, rx: 16, ry: 20, fill: "#d4652f", stroke: ink, "stroke-width": 3 }), svg("ellipse", { cx: 52, cy: 36, rx: 16, ry: 20, fill: "#e39a4a", stroke: ink, "stroke-width": 3 }));
  }
  if (id === "brille") {
    return svg("svg", common, svg("rect", { x: 8, y: 22, width: 26, height: 18, rx: 6, fill: "#d7e8c8", stroke: ink, "stroke-width": 3 }), svg("rect", { x: 46, y: 22, width: 26, height: 18, rx: 6, fill: "#d7e8c8", stroke: ink, "stroke-width": 3 }), svg("line", { x1: 34, y1: 30, x2: 46, y2: 30, stroke: ink, "stroke-width": 3 }));
  }
  if (id === "licht") {
    return svg("svg", common, svg("rect", { x: 14, y: 24, width: 36, height: 20, rx: 6, fill: "#1e3d32", stroke: ink, "stroke-width": 3 }), svg("circle", { cx: 58, cy: 34, r: 10, fill: "#ffd24a", stroke: ink, "stroke-width": 3 }));
  }
  if (id === "schloss") {
    return svg("svg", common, svg("rect", { x: 22, y: 28, width: 36, height: 26, rx: 4, fill: "#ffd24a", stroke: ink, "stroke-width": 3 }), svg("path", { d: "M30 28 V20 a10 10 0 0 1 20 0 V28", fill: "none", stroke: ink, "stroke-width": 3 }));
  }
  if (id === "helm") {
    return svg("svg", common, svg("path", { d: "M12 40c2-20 54-22 56 2", fill: "#e07a2f", stroke: ink, "stroke-width": 3 }), svg("rect", { x: 16, y: 38, width: 48, height: 8, rx: 2, fill: "#1c1915" }));
  }
  if (id === "trikot") {
    return svg("svg", common, svg("path", { d: "M20 16 L32 16 L40 24 L48 16 L60 16 L70 28 L58 34 V56 H22 V34 L10 28 Z", fill: "#ffd24a", stroke: ink, "stroke-width": 3 }));
  }
  if (id === "pumpe") {
    return svg("svg", common, svg("rect", { x: 34, y: 8, width: 12, height: 40, fill: "#cfd6dc", stroke: ink, "stroke-width": 3 }), svg("rect", { x: 22, y: 46, width: 36, height: 10, rx: 2, fill: "#1e3d32" }));
  }
  if (id === "kappe" || id === "ventilkappe") {
    return svg("svg", common, svg("rect", { x: 30, y: 16, width: 20, height: 28, rx: 6, fill: "#3f7d4e", stroke: ink, "stroke-width": 3 }));
  }
  if (id === "reflektor") {
    return svg("svg", common, svg("circle", { cx: 40, cy: 32, r: 16, fill: "#fff3b0", stroke: ink, "stroke-width": 3 }), svg("circle", { cx: 40, cy: 32, r: 6, fill: "#d4652f" }));
  }
  if (id === "sticker") {
    return svg("svg", common, svg("circle", { cx: 40, cy: 32, r: 18, fill: "#8ecae6", stroke: ink, "stroke-width": 3 }), svg("path", { d: "M40 18l3 8h8l-6 5 2 8-7-5-7 5 2-8-6-5h8z", fill: "#ffd24a" }));
  }
  if (id === "apfel") {
    return svg("svg", common, svg("circle", { cx: 40, cy: 36, r: 16, fill: "#d64545", stroke: ink, "stroke-width": 3 }), svg("path", { d: "M40 20c2-8 10-10 12-8", fill: "none", stroke: "#3f7d4e", "stroke-width": 3 }));
  }
  if (id === "banane") {
    return svg("svg", common, svg("path", { d: "M18 40c8 14 36 16 46 2c-10 4-28 2-36-10c8-2 16-2 22 2c-8-16-28-16-32 6z", fill: "#ffe14a", stroke: ink, "stroke-width": 3 }));
  }
  if (id === "birne") {
    return svg("svg", common, svg("ellipse", { cx: 40, cy: 38, rx: 14, ry: 16, fill: "#c6d96a", stroke: ink, "stroke-width": 3 }), svg("path", { d: "M40 22c0-8 6-10 8-8", fill: "none", stroke: "#3f7d4e", "stroke-width": 3 }));
  }
  if (id === "gipfeli") {
    return svg("svg", common, svg("path", { d: "M16 40c4-18 44-18 48 0c-10 8-38 8-48 0z", fill: "#e0b15a", stroke: ink, "stroke-width": 3 }), svg("path", { d: "M24 36c8-8 24-8 32 0", fill: "none", stroke: ink, "stroke-width": 2 }));
  }
  if (id === "brot") {
    return svg("svg", common, svg("ellipse", { cx: 40, cy: 36, rx: 20, ry: 14, fill: "#e8c27a", stroke: ink, "stroke-width": 3 }), svg("path", { d: "M28 32h24", fill: "none", stroke: ink, "stroke-width": 2 }));
  }
  if (id === "weggli") {
    return svg("svg", common, svg("circle", { cx: 40, cy: 34, r: 16, fill: "#f0d7a0", stroke: ink, "stroke-width": 3 }), svg("path", { d: "M40 20v28M26 34h28", fill: "none", stroke: ink, "stroke-width": 2 }));
  }
  if (id === "brezel") {
    return svg("svg", common, svg("path", { d: "M24 40c0-16 12-22 16-10c4-12 16-6 16 10c0 10-10 14-16 6c-6 8-16 4-16-6z", fill: "#d7a15a", stroke: ink, "stroke-width": 3 }));
  }
  if (id === "nuss") {
    return svg("svg", common, svg("rect", { x: 16, y: 24, width: 48, height: 20, rx: 10, fill: "#c4845a", stroke: ink, "stroke-width": 3 }), svg("circle", { cx: 30, cy: 34, r: 3, fill: "#6b3a1f" }), svg("circle", { cx: 40, cy: 34, r: 3, fill: "#6b3a1f" }), svg("circle", { cx: 50, cy: 34, r: 3, fill: "#6b3a1f" }));
  }
  if (id === "guetzli") {
    return svg("svg", common, svg("circle", { cx: 40, cy: 34, r: 16, fill: "#e0b15a", stroke: ink, "stroke-width": 3 }), svg("circle", { cx: 34, cy: 30, r: 2, fill: ink }), svg("circle", { cx: 46, cy: 32, r: 2, fill: ink }), svg("circle", { cx: 40, cy: 40, r: 2, fill: ink }));
  }
  if (id === "torte") {
    return svg("svg", common, svg("path", { d: "M18 44 L40 16 L62 44 Z", fill: "#f0d7c4", stroke: ink, "stroke-width": 3 }), svg("circle", { cx: 40, cy: 22, r: 4, fill: "#d64545", stroke: ink, "stroke-width": 2 }));
  }
  if (id === "schoggi" || id === "muesli") {
    return svg("svg", common, svg("rect", { x: 18, y: 22, width: 44, height: 22, rx: 4, fill: "#8d4e2a", stroke: ink, "stroke-width": 3 }));
  }
  if (id === "glace") {
    return svg("svg", common, svg("circle", { cx: 40, cy: 24, r: 12, fill: "#f0d7c4", stroke: ink, "stroke-width": 3 }), svg("path", { d: "M30 30 L40 56 L50 30", fill: "#e0b15a", stroke: ink, "stroke-width": 3 }));
  }
  if (id === "saft") {
    return svg("svg", common, svg("rect", { x: 28, y: 12, width: 24, height: 40, rx: 6, fill: "#e07a2f", stroke: ink, "stroke-width": 3 }));
  }
  if (id === "heft" || id === "karte" || id === "zeitung") {
    return svg("svg", common, svg("rect", { x: 22, y: 12, width: 36, height: 42, rx: 3, fill: "#fff3b0", stroke: ink, "stroke-width": 3 }), svg("line", { x1: 30, y1: 24, x2: 50, y2: 24, stroke: ink, "stroke-width": 2 }));
  }
  if (id === "stift") {
    return svg("svg", common, svg("rect", { x: 34, y: 8, width: 12, height: 40, rx: 2, fill: "#2f6f9f", stroke: ink, "stroke-width": 3 }), svg("polygon", { points: "34,48 46,48 40,58", fill: "#e0b15a", stroke: ink, "stroke-width": 2 }));
  }
  if (id === "kleber" || id === "radierer" || id === "seife") {
    return svg("svg", common, svg("rect", { x: 24, y: 20, width: 32, height: 24, rx: 6, fill: "#d7e8c8", stroke: ink, "stroke-width": 3 }));
  }
  if (id === "tasche" || id === "thek") {
    return svg("svg", common, svg("rect", { x: 20, y: 24, width: 40, height: 26, rx: 4, fill: "#c4845a", stroke: ink, "stroke-width": 3 }), svg("path", { d: "M30 24 v-8 h20 v8", fill: "none", stroke: ink, "stroke-width": 3 }));
  }
  if (id === "korb") {
    return svg("svg", common, svg("path", { d: "M18 28 h44 l-6 24 h-32 z", fill: "#e0b15a", stroke: ink, "stroke-width": 3 }), svg("path", { d: "M28 28 v-8 h24 v8", fill: "none", stroke: ink, "stroke-width": 3 }), svg("circle", { cx: 32, cy: 36, r: 5, fill: "#d64545" }), svg("circle", { cx: 46, cy: 38, r: 5, fill: "#c6d96a" }));
  }
  if (id === "ballon") {
    return svg("svg", common, svg("ellipse", { cx: 40, cy: 26, rx: 14, ry: 18, fill: "#d64545", stroke: ink, "stroke-width": 3 }), svg("line", { x1: 40, y1: 44, x2: 40, y2: 58, stroke: ink, "stroke-width": 2 }));
  }
  if (id === "klicker" || id === "reifen") {
    return svg("svg", common, svg("circle", { cx: 40, cy: 32, r: 18, fill: "none", stroke: ink, "stroke-width": 4 }), svg("circle", { cx: 40, cy: 32, r: 6, fill: "#1e3d32" }));
  }
  return svg("svg", common, svg("circle", { cx: 40, cy: 32, r: 8, fill: "#1e3d32" }), svg("circle", { cx: 18, cy: 32, r: 8, fill: "none", stroke: ink, "stroke-width": 3 }), svg("circle", { cx: 62, cy: 32, r: 8, fill: "none", stroke: ink, "stroke-width": 3 }));
}

/** White jersey, five chest bands. Original drawing, no race-series mark. */
export function championJerseySvg(width = 168) {
  const ink = "#1c1915";
  return svg(
    "svg",
    { viewBox: "0 0 180 200", width, height: Math.round(width * (200 / 180)), class: "champion-jersey", role: "img", "aria-label": "Regenbogentrikot" },
    svg("path", {
      d: "M48 46 L72 34 L90 52 L108 34 L132 46 L158 78 L136 92 V176 H44 V92 L22 78 Z",
      fill: "var(--jersey-white)",
      stroke: ink,
      "stroke-width": 4,
      "stroke-linejoin": "round",
    }),
    ...rainbowStripes(50, 88, 80, 64),
    svg("path", {
      d: "M72 34 L90 52 L108 34",
      fill: "none",
      stroke: ink,
      "stroke-width": 4,
      "stroke-linejoin": "round",
    }),
  );
}

export function polkaJerseySvg(width = 150) {
  const ink = "#1c1915";
  const dots = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 4; col++) {
      dots.push(svg("circle", {
        cx: 62 + col * 16 + (row % 2) * 8,
        cy: 96 + row * 14,
        r: 5,
        fill: "#d64545",
      }));
    }
  }
  return svg(
    "svg",
    { viewBox: "0 0 180 200", width, height: Math.round(width * (200 / 180)), class: "polka-jersey", role: "img", "aria-label": "Gepunktetes Bergtrikot" },
    svg("path", {
      d: "M48 46 L72 34 L90 52 L108 34 L132 46 L158 78 L136 92 V176 H44 V92 L22 78 Z",
      fill: "var(--jersey-white)",
      stroke: ink,
      "stroke-width": 4,
      "stroke-linejoin": "round",
    }),
    ...dots,
    svg("path", {
      d: "M72 34 L90 52 L108 34",
      fill: "none",
      stroke: ink,
      "stroke-width": 4,
      "stroke-linejoin": "round",
    }),
  );
}

export function yellowKitSvg(width = 150) {
  const ink = "#1c1915";
  return svg(
    "svg",
    { viewBox: "0 0 180 200", width, height: Math.round(width * (200 / 180)), class: "yellow-kit", role: "img", "aria-label": "Gelbes Trikot und gelber Helm" },
    svg("path", {
      d: "M48 70 L72 58 L90 76 L108 58 L132 70 L158 102 L136 116 V188 H44 V116 L22 102 Z",
      fill: "#ffe14a",
      stroke: ink,
      "stroke-width": 4,
      "stroke-linejoin": "round",
    }),
    svg("path", { d: "M58 48c8-28 56-28 64 0", fill: "#ffe14a", stroke: ink, "stroke-width": 4 }),
    svg("path", {
      d: "M72 58 L90 76 L108 58",
      fill: "none",
      stroke: ink,
      "stroke-width": 4,
      "stroke-linejoin": "round",
    }),
  );
}

export const CLOCK_LAYOUT = {
  numberRadius: 34.5,
  numberSize: 8,
  hourLength: 17,
  minuteLength: 25.2,
  hourWidth: 5.4,
  minuteWidth: 2.1,
  tickMajorInner: 41.2,
  tickMinorInner: 43.2,
  tickOuter: 45.8,
};

export function clockSvg(hour, minute, size = 220) {
  const ticks = [];
  for (let i = 0; i < 60; i++) {
    const ang = ((i * 6 - 90) * Math.PI) / 180;
    const major = i % 5 === 0;
    const inner = major ? CLOCK_LAYOUT.tickMajorInner : CLOCK_LAYOUT.tickMinorInner;
    ticks.push(svg("line", {
      x1: (50 + inner * Math.cos(ang)).toFixed(1),
      y1: (50 + inner * Math.sin(ang)).toFixed(1),
      x2: (50 + CLOCK_LAYOUT.tickOuter * Math.cos(ang)).toFixed(1),
      y2: (50 + CLOCK_LAYOUT.tickOuter * Math.sin(ang)).toFixed(1),
      stroke: "var(--ink)",
      "stroke-width": major ? 1.8 : 1,
      "stroke-linecap": "round",
    }));
  }
  const hand = (length, angle, width) => {
    const rad = ((angle - 90) * Math.PI) / 180;
    return svg("line", {
      x1: 50,
      y1: 50,
      x2: (50 + length * Math.cos(rad)).toFixed(1),
      y2: (50 + length * Math.sin(rad)).toFixed(1),
      stroke: "var(--ink)",
      "stroke-width": width,
      "stroke-linecap": "round",
    });
  };
  const angles = clockHandAngles(hour, minute);
  const num = (x, y, text) => svg("text", {
    x,
    y,
    "text-anchor": "middle",
    "dominant-baseline": "central",
    "font-size": CLOCK_LAYOUT.numberSize,
    "font-weight": 800,
    fill: "var(--ink)",
  }, text);
  const numbers = [];
  for (let n = 1; n <= 12; n++) {
    const ang = ((n * 30 - 90) * Math.PI) / 180;
    numbers.push(num(
      (50 + CLOCK_LAYOUT.numberRadius * Math.cos(ang)).toFixed(1),
      (50 + CLOCK_LAYOUT.numberRadius * Math.sin(ang)).toFixed(1),
      String(n),
    ));
  }
  return svg(
    "svg",
    {
      viewBox: "0 0 100 100",
      width: size,
      height: size,
      class: "clock",
      role: "img",
      "aria-label": "Analoge Uhr",
    },
    svg("circle", { cx: 50, cy: 50, r: 47, fill: "var(--card)", stroke: "var(--ink)", "stroke-width": 3 }),
    ...ticks,
    ...numbers,
    hand(CLOCK_LAYOUT.hourLength, angles.hour, CLOCK_LAYOUT.hourWidth),
    hand(CLOCK_LAYOUT.minuteLength, angles.minute, CLOCK_LAYOUT.minuteWidth),
    svg("circle", { cx: 50, cy: 50, r: 2.4, fill: "var(--ink)" }),
  );
}

export function groupsFigure(groups, per) {
  const count = Math.max(0, groups | 0);
  const size = Math.max(0, Math.min(10, per | 0));
  if (size === 10) {
    const rods = [];
    for (let i = 0; i < count; i++) {
      const rod = el("span", { class: "rod", "aria-hidden": "true" });
      for (let t = 0; t < 10; t++) rod.append(el("i"));
      rods.push(rod);
    }
    return el("div", { class: "groups", "data-groups": count, "data-per": 10 }, ...rods);
  }
  const packs = [];
  for (let g = 0; g < count; g++) {
    const pack = el("div", { class: "dot-pack", "data-per": size });
    for (let i = 0; i < size; i++) pack.append(el("span", { class: "dot" }));
    packs.push(pack);
  }
  return el("div", { class: "groups", "data-groups": count, "data-per": size }, ...packs);
}

export function trailIcon(id) {
  const ink = "currentColor";
  const common = { viewBox: "0 0 48 48", width: 40, height: 40, "aria-hidden": "true", class: "trail-icon" };
  if (id === "stellenwert") {
    return svg("svg", common, svg("rect", { x: 8, y: 10, width: 10, height: 28, rx: 3, fill: ink }), svg("circle", { cx: 30, cy: 32, r: 5, fill: ink }), svg("circle", { cx: 40, cy: 32, r: 5, fill: ink }));
  }
  if (id === "minus") {
    return svg("svg", common, svg("rect", { x: 10, y: 21, width: 28, height: 6, rx: 3, fill: ink }));
  }
  if (id === "sprung") {
    return svg("svg", common, svg("path", { d: "M8 34h8l6-16 6 16h8", fill: "none", stroke: ink, "stroke-width": 4, "stroke-linejoin": "round" }));
  }
  if (id === "mauern") {
    return svg("svg", common, svg("rect", { x: 18, y: 8, width: 12, height: 10, rx: 2, fill: ink }), svg("rect", { x: 10, y: 20, width: 12, height: 10, rx: 2, fill: ink }), svg("rect", { x: 26, y: 20, width: 12, height: 10, rx: 2, fill: ink }));
  }
  if (id === "fehler") {
    return svg("svg", common, svg("circle", { cx: 24, cy: 24, r: 14, fill: "none", stroke: ink, "stroke-width": 4 }), svg("path", { d: "M16 16l16 16M32 16L16 32", fill: "none", stroke: ink, "stroke-width": 4 }));
  }
  if (id === "mal") {
    return svg("svg", common, svg("path", { d: "M14 14l20 20M34 14L14 34", fill: "none", stroke: ink, "stroke-width": 4, "stroke-linecap": "round" }));
  }
  if (id === "lesen") {
    return svg("svg", common, svg("path", { d: "M8 14h14c4 6 4 14 0 20H8zM40 14H26c-4 6-4 14 0 20h14z", fill: "none", stroke: ink, "stroke-width": 3 }));
  }
  if (id === "geld") {
    return svg("svg", common, svg("circle", { cx: 24, cy: 24, r: 14, fill: "none", stroke: ink, "stroke-width": 4 }), svg("path", { d: "M24 14v20M18 20h8a4 4 0 010 8h-6", fill: "none", stroke: ink, "stroke-width": 3 }));
  }
  if (id === "laenge") {
    return svg("svg", common, svg("rect", { x: 8, y: 30, width: 32, height: 8, rx: 2, fill: "none", stroke: ink, "stroke-width": 3 }), svg("path", { d: "M12 30v8M20 30v5M28 30v8M36 30v5", fill: "none", stroke: ink, "stroke-width": 2 }));
  }
  if (id === "zeit") {
    return svg("svg", common, svg("circle", { cx: 24, cy: 24, r: 14, fill: "none", stroke: ink, "stroke-width": 4 }), svg("path", { d: "M24 16v9l6 4", fill: "none", stroke: ink, "stroke-width": 3, "stroke-linecap": "round" }));
  }
  if (id === "tour") {
    return svg("svg", common, svg("circle", { cx: 24, cy: 24, r: 14, fill: "none", stroke: ink, "stroke-width": 4 }), svg("path", { d: "M24 12l3 8h8l-6 5 2 8-7-5-7 5 2-8-6-5h8z", fill: ink }));
  }
  if (id === "berg") {
    return svg("svg", common, svg("path", { d: "M8 36 L20 14 L28 26 L34 18 L40 36 Z", fill: ink }));
  }
  return svg("svg", common, svg("path", { d: "M14 24h20M24 14v20", fill: "none", stroke: ink, "stroke-width": 4, "stroke-linecap": "round" }));
}

export function numberPad(onKey, { okLabel = "OK" } = {}) {
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "del", "0", "ok"];
  return el(
    "div",
    { class: "pad", role: "group", "aria-label": "Zahlentasten" },
    ...keys.map((key) => {
      const label = key === "del" ? "Löschen" : key === "ok" ? okLabel : key;
      return el(
        "button",
        {
          type: "button",
          class: `key${key === "ok" ? " key-ok" : ""}${key === "del" ? " key-del" : ""}`,
          "data-key": key,
          "aria-label": label,
          onClick: () => onKey(key),
        },
        key === "del" ? "←" : key === "ok" ? okLabel : key,
      );
    }),
  );
}

export function letterPad(onKey) {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ".split("");
  return el(
    "div",
    { class: "letters", role: "group", "aria-label": "Buchstaben" },
    ...letters.map((letter) => el("button", { type: "button", class: "key letter", "data-key": letter, onClick: () => onKey(letter) }, letter)),
    el("button", { type: "button", class: "key letter wide", "data-key": "space", onClick: () => onKey("space") }, "Leer"),
    el("button", { type: "button", class: "key letter", "data-key": "del", "aria-label": "Löschen", onClick: () => onKey("del") }, "←"),
  );
}

export function moneyText(cents) {
  return formatMoney(cents);
}
