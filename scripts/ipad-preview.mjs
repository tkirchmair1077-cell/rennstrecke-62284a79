import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const puppeteer = (
  await import(process.env.PUPPETEER_CORE || "/tmp/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js")
).default;
import { pieceById, greedy, changeCents, splitCents } from "../js/engine/geld.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = "/opt/cursor/artifacts";
fs.mkdirSync(outDir, { recursive: true });

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".txt": "text/plain",
  ".json": "application/json",
};

function startServer(port) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.endsWith("/")) pathname += "index.html";
    const file = path.normalize(path.join(root, pathname));
    if (!file.startsWith(root)) {
      res.writeHead(403);
      res.end();
      return;
    }
    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end("missing");
        return;
      }
      res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
      res.end(data);
    });
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}

const problems = [];
function note(msg) {
  problems.push(msg);
  console.error("PROBLEM:", msg);
}

async function snap(page, name) {
  const file = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  console.log("shot", file);
}

async function overflow(page) {
  return page.evaluate(() => {
    const bad = [];
    const nodes = [document.documentElement, document.body, ...document.querySelectorAll(".shell, .screen, .play, .dock, .task-scroll, .top")];
    for (const node of nodes) {
      if (node.scrollWidth > node.clientWidth + 2) bad.push(`${node.className || node.tagName}:${node.scrollWidth}>${node.clientWidth}`);
    }
    return bad;
  });
}

async function keyHeights(page) {
  return page.evaluate(() => [...document.querySelectorAll(".pad .key")].map((node) => Math.round(node.getBoundingClientRect().height)));
}

async function board(page) {
  return page.evaluate(() => {
    const node = document.getElementById("board");
    if (!node) return null;
    const data = { ...node.dataset };
    data.prompt = document.querySelector(".prompt")?.textContent || "";
    data.pile = [...document.querySelectorAll(".pile [data-piece], .coin-hero [data-piece]")].map((n) => n.dataset.piece);
    data.bank = [...document.querySelectorAll(".bank [data-piece]")].map((n) => n.dataset.piece);
    data.items = [...document.querySelectorAll(".item")].map((n) => ({ id: n.dataset.item, cents: Number(n.dataset.cents) }));
    data.bricks = [...document.querySelectorAll(".brick")].map((n) => ({
      row: Number(n.dataset.row),
      col: Number(n.dataset.col),
      value: n.dataset.value == null ? null : Number(n.dataset.value),
      open: n.classList.contains("open"),
    }));
    data.choices = [...document.querySelectorAll("[data-choice]")].map((n) => {
      const rods = n.querySelector(".rods");
      return {
        choice: n.dataset.choice,
        tens: rods ? Number(rods.dataset.tens) : null,
        ones: rods ? Number(rods.dataset.ones) : null,
        pieces: [...n.querySelectorAll("[data-piece]")].map((p) => p.dataset.piece),
      };
    });
    data.live = document.querySelector("[data-live]") ? {
      tens: Number(document.querySelector("[data-live]").dataset.tens),
      ones: Number(document.querySelector("[data-live]").dataset.ones),
    } : null;
    data.weiter = Boolean(document.querySelector("[data-action='weiter']"));
    return data;
  });
}

async function clickKey(page, key) {
  await page.click(`.pad [data-key="${key}"]`);
}

async function typeNumber(page, value) {
  for (const ch of String(value)) await clickKey(page, ch);
}

async function submitPad(page) {
  const pad = await page.$(".pad [data-key='ok']");
  if (pad) await pad.click();
  else await page.click("[data-key='ok']");
}

function arithAnswer(data) {
  const a = data.a == null ? null : Number(data.a);
  const b = data.b == null ? null : Number(data.b);
  const c = data.c == null ? null : Number(data.c);
  if (data.blank === "c") return data.op === "+" ? a + b : a - b;
  if (data.blank === "b") return data.op === "+" ? c - a : a - c;
  return data.op === "+" ? c - b : b + c;
}

function fromPrompt(prompt) {
  let match = prompt.match(/(\d+) Fr\. (\d+) Rp\. = wie viele Rappen/);
  if (match) return { kind: "num", value: Number(match[1]) * 100 + Number(match[2]) };
  match = prompt.match(/(\d+) Fr\. = wie viele Rappen/);
  if (match) return { kind: "num", value: Number(match[1]) * 100 };
  match = prompt.match(/(\d+) Rp\. = wie viele Franken/);
  if (match) {
    const n = Number(match[1]);
    return { kind: "pair", a: Math.floor(n / 100), b: n % 100 };
  }
  return null;
}

async function solveOnce(page) {
  const data = await board(page);
  if (!data) return "done";
  if (data.weiter || data.phase === "next") {
    await page.click("[data-action='weiter']");
    return "weiter";
  }
  if (data.module === "rechnen") {
    await typeNumber(page, arithAnswer(data));
    await submitPad(page);
    return "rechnen";
  }
  if (data.taskType === "wall") {
    const open = data.bricks.find((brick) => brick.open);
    if (!open) throw new Error("no open brick");
    const left = data.bricks.find((brick) => brick.row === open.row + 1 && brick.col === open.col);
    const right = data.bricks.find((brick) => brick.row === open.row + 1 && brick.col === open.col + 1);
    if (left?.value == null || right?.value == null) throw new Error("supports hidden");
    await page.click(`.brick.open[data-row="${open.row}"][data-col="${open.col}"]`);
    await typeNumber(page, left.value + right.value);
    await submitPad(page);
    return "wall";
  }
  if (data.taskType === "rods" || data.taskType === "rebundle") {
    await typeNumber(page, Number(data.tens) * 10 + Number(data.ones));
    await submitPad(page);
    return data.taskType;
  }
  if (data.taskType === "pair" && data.number != null) {
    const n = Number(data.number);
    await typeNumber(page, Math.floor(n / 10));
    await page.click(".pair .readout:nth-child(2)");
    await typeNumber(page, n % 10);
    await submitPad(page);
    return "split";
  }
  if (data.taskType === "build") {
    const target = Number(data.target);
    for (let i = 0; i < 40; i++) {
      const live = await page.$eval("[data-live]", (node) => ({ tens: Number(node.dataset.tens), ones: Number(node.dataset.ones) }));
      if (live.ones >= 10) {
        await page.click("[data-act='bundle']");
        continue;
      }
      const wantT = Math.floor(target / 10);
      const wantO = target % 10;
      if (live.tens === wantT && live.ones === wantO) {
        await page.click("[data-act='ok']");
        return "build";
      }
      if (live.tens < wantT) await page.click("[data-act='add-ten']");
      else if (live.tens > wantT) await page.click("[data-act='sub-ten']");
      else if (live.ones < wantO) await page.click("[data-act='add-one']");
      else await page.click("[data-act='sub-one']");
    }
    throw new Error("build stuck");
  }
  if (data.taskType === "recognize") {
    const cents = pieceById(data.piece).cents;
    await typeNumber(page, data.unit === "fr" ? cents / 100 : cents);
    await submitPad(page);
    return "recognize";
  }
  if (data.taskType === "count") {
    const cents = data.pile.reduce((sum, id) => sum + pieceById(id).cents, 0);
    if (data.unit === "fr") {
      await typeNumber(page, cents / 100);
    } else {
      const parts = splitCents(cents);
      await typeNumber(page, parts.fr);
      await page.click(".pair .readout:nth-child(2)");
      await typeNumber(page, parts.rp);
    }
    await submitPad(page);
    return "count";
  }
  if (data.taskType === "pay") {
    const coins = greedy(Number(data.priceCents), [...new Set(data.bank)]);
    if (!coins) throw new Error("cannot pay");
    for (const id of coins) await page.click(`.bank [data-piece="${id}"]`);
    await page.click(".till-wrap [data-key='ok']");
    return "pay";
  }
  if (data.taskType === "change") {
    const change = changeCents(Number(data.paidCents), Number(data.priceCents));
    if (data.unit === "fr") await typeNumber(page, change / 100);
    else {
      const parts = splitCents(change);
      await typeNumber(page, parts.fr);
      await page.click(".pair .readout:nth-child(2)");
      await typeNumber(page, parts.rp);
    }
    await submitPad(page);
    return "change";
  }
  if (data.taskType === "shop") {
    if (data.step !== "pay") {
      const item = data.items.filter((it) => it.cents <= Number(data.budget)).sort((a, b) => a.cents - b.cents)[0];
      if (!item) throw new Error("no affordable item");
      await page.click(`[data-item="${item.id}"]`);
      return "shop-pick";
    }
    const price = data.items.find((it) => it.cents <= Number(data.budget))?.cents;
    const chosen = await page.evaluate(() => document.querySelector(".shop-pay .big-num")?.textContent || "");
    void chosen;
    if (data.mode === "exact") {
      const label = await page.$eval(".shop-pay .big-num", (node) => node.textContent);
      const cents = parseMoney(label);
      const coins = greedy(cents, [...new Set(data.bank)]);
      if (!coins) throw new Error(`cannot pay shop ${cents} with ${data.bank}`);
      for (const id of coins) await page.click(`.bank [data-piece="${id}"]`);
      await page.click(".till-wrap [data-key='ok']");
      return "shop-exact";
    }
    const paid = Number(data.paidCents);
    const cents = parseMoney(await page.$eval(".shop-pay .big-num", (node) => node.textContent));
    const change = changeCents(paid, cents);
    if (data.unit === "fr") await typeNumber(page, change / 100);
    else {
      const parts = splitCents(change);
      await typeNumber(page, parts.fr);
      await page.click(".pair .readout:nth-child(2)");
      await typeNumber(page, parts.rp);
    }
    await submitPad(page);
    return "shop-change";
  }
  if (data.taskType === "choice") {
    const score = (choice) => {
      if (choice.choice === "equal") return null;
      if (choice.tens != null) return choice.tens * 10 + choice.ones;
      return choice.pieces.reduce((sum, id) => sum + pieceById(id).cents, 0);
    };
    const left = data.choices.find((choice) => choice.choice === "left");
    const right = data.choices.find((choice) => choice.choice === "right");
    const lv = score(left);
    const rv = score(right);
    const pick = lv === rv ? "equal" : lv > rv ? "left" : "right";
    await page.click(`[data-choice="${pick}"]`);
    return "choice";
  }
  if (data.taskType === "number" || data.taskType === "pair") {
    const parsed = fromPrompt(data.prompt);
    if (!parsed) throw new Error(`unparsed prompt ${data.prompt}`);
    if (parsed.kind === "num") await typeNumber(page, parsed.value);
    else {
      await typeNumber(page, parsed.a);
      await page.click(".pair .readout:nth-child(2)");
      await typeNumber(page, parsed.b);
    }
    await submitPad(page);
    return "convert";
  }
  throw new Error(`no solver for ${data.taskType} ${data.skill}`);
}

function parseMoney(text) {
  const both = text.match(/(\d+) Fr\. (\d+) Rp\./);
  if (both) return Number(both[1]) * 100 + Number(both[2]);
  const fr = text.match(/(\d+) Fr\./);
  if (fr) return Number(fr[1]) * 100;
  const rp = text.match(/(\d+) Rp\./);
  if (rp) return Number(rp[1]);
  throw new Error(`money text ${text}`);
}

async function openStage(page, id) {
  if (!await page.$(".hello")) {
    const home = await page.$("[data-action='home']");
    if (home) await home.click();
    else if (await page.$("[data-action='stop']")) await page.click("[data-action='stop']");
    else if (await page.$("[data-action='back']")) await page.click("[data-action='back']");
  }
  await page.waitForSelector(".hello");
  await page.click(`[data-stage="${id}"]`);
  await page.waitForSelector("[data-action='train']");
}

async function main() {
  const server = await startServer(8765);
  const browser = await puppeteer.launch({
    executablePath: "/usr/bin/google-chrome",
    headless: "new",
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  async function checkLayout(label) {
    const bad = await overflow(page);
    if (bad.length) note(`${label} overflow ${bad.join(" | ")}`);
    const keys = await keyHeights(page);
    if (keys.length && Math.min(...keys) < 64) note(`${label} key height ${Math.min(...keys)}`);
  }

  try {
    await page.setViewport({ width: 820, height: 1180, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await page.goto("http://127.0.0.1:8765/", { waitUntil: "networkidle0" });
    await page.waitForSelector(".hello");
    const robots = await page.$eval('meta[name="robots"]', (node) => node.content);
    if (robots !== "noindex,nofollow") note(`robots meta ${robots}`);
    const hello = await page.$eval(".hello", (node) => node.textContent);
    if (!hello.includes("Hallo, Fahrer!")) note(`greeting ${hello}`);
    await snap(page, "home-portrait");
    await checkLayout("home portrait");

    await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await snap(page, "home-landscape");
    await checkLayout("home landscape");

    await page.setViewport({ width: 1024, height: 768, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await checkLayout("home 1024x768");
    await page.setViewport({ width: 768, height: 1024, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await checkLayout("home 768x1024");

    await page.setViewport({ width: 820, height: 1180, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await openStage(page, "rechnen");
    await page.click("[data-action='train']");
    await page.waitForSelector("#board");
    await snap(page, "exercise-portrait");
    await checkLayout("exercise portrait");
    const solved = await solveOnce(page);
    console.log("solved", solved);
    await page.waitForSelector(".banner, [data-action='weiter']");
    const banner = await page.$eval(".banner", (node) => node.textContent);
    if (!/Stimmt|Genau|Super|Klasse|✓/.test(banner)) note(`unexpected feedback ${banner}`);

    await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await snap(page, "exercise-landscape");
    await checkLayout("exercise landscape");
    if (await page.$("[data-action='weiter']")) await page.click("[data-action='weiter']");
    await page.click("[data-action='stop']");

    await page.setViewport({ width: 820, height: 1180, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await openStage(page, "mauern");
    await page.click("[data-action='train']");
    await page.waitForSelector(".wall");
    await snap(page, "wall-portrait");
    await checkLayout("wall portrait");
    const wallSolved = await solveOnce(page);
    console.log("wall", wallSolved);
    await page.click("[data-action='stop']");

    await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await openStage(page, "mauern");
    await page.click("[data-action='train']");
    await page.waitForSelector(".wall");
    await snap(page, "wall-landscape");
    await page.click("[data-action='stop']");

    await page.setViewport({ width: 820, height: 1180, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    let foundShop = false;
    for (let i = 0; i < 24 && !foundShop; i++) {
      await openStage(page, "geld");
      await page.click("[data-action='train']");
      await page.waitForSelector("#board");
      const type = await page.$eval("#board", (node) => node.dataset.taskType);
      console.log("geld task", type);
      if (type === "shop") {
        foundShop = true;
        await snap(page, "money-portrait");
        await checkLayout("money portrait");
        await solveOnce(page);
        await page.waitForSelector(".shop-pay");
        await snap(page, "money-pay-portrait");
      }
      await page.click("[data-action='stop']");
    }
    if (!foundShop) note("never saw the bike shop");

    await page.setViewport({ width: 820, height: 1180, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await openStage(page, "rechnen");
    await page.click("[data-action='race']");
    await page.waitForSelector("#board");
    for (let step = 0; step < 40; step++) {
      if (await page.$(".finish")) break;
      const kind = await solveOnce(page);
      console.log("race", step, kind);
      await page.waitForFunction(() => document.querySelector(".finish") || document.querySelector("#board")?.dataset.phase === "ask" || document.querySelector("[data-action='weiter']"), { timeout: 4000 });
      if (await page.$("[data-action='weiter']")) {
        await page.click("[data-action='weiter']");
        await new Promise((r) => setTimeout(r, 50));
      }
    }
    await page.waitForSelector(".finish h1");
    const place = await page.$eval(".finish h1", (node) => node.textContent);
    console.log("place", place);
    if (!/Platz|Ziel/.test(place)) note(`podium title ${place}`);
    await snap(page, "podium-portrait");
    await page.click("[data-action='home']");

    const gear = await page.waitForSelector("[data-action='gear']");
    const box = await gear.boundingBox();
    await page.mouse.move(box.x + 10, box.y + 10);
    await page.mouse.down();
    await new Promise((r) => setTimeout(r, 800));
    await page.mouse.up();
    await page.waitForSelector("h1");
    const gate = await page.$eval("h1", (node) => node.textContent);
    if (!gate.includes("12 + 7")) note(`gate ${gate}`);
    await clickKey(page, "1");
    await clickKey(page, "9");
    await clickKey(page, "ok");
    await page.waitForSelector("h2");
    const parent = await page.$eval("h1", (node) => node.textContent);
    if (!parent.includes("diesem Gerät")) note(`parent ${parent}`);
    const weak = await page.$eval("main", (node) => node.innerText);
    if (!weak.includes("Schwachstellen")) note("parent missing weak spots");
    if (!weak.includes("Rennen")) note("parent missing races");
    await page.click("[data-action='back'], .iconbtn");

    await page.evaluate(() => {
      const raw = JSON.parse(localStorage.getItem("rennstrecke-progress-v1") || "{}");
      raw.ladderPin = { rechnen: 7, mauern: 3, stellenwert: 1, geld: 3 };
      raw.ladderReached = { rechnen: 1, mauern: 1, stellenwert: 1, geld: 1 };
      localStorage.setItem("rennstrecke-progress-v1", JSON.stringify(raw));
    });
    await page.setViewport({ width: 820, height: 1180, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await page.goto("http://127.0.0.1:8765/", { waitUntil: "networkidle0" });
    await page.waitForSelector(".hello");

    let wallShot = false;
    for (let i = 0; i < 6 && !wallShot; i++) {
      await openStage(page, "mauern");
      await page.click("[data-action='train']");
      await page.waitForSelector(".wall");
      const info = await page.evaluate(() => {
        const rows = [...document.querySelectorAll(".brick")].map((node) => Number(node.dataset.row));
        const max = Math.max(...rows);
        const baseOpen = [...document.querySelectorAll(".brick.open")].some((node) => Number(node.dataset.row) === max);
        return { ladder: document.getElementById("board").dataset.ladder, baseOpen };
      });
      console.log("ladder wall", info);
      if (info.ladder === "3" && info.baseOpen) {
        await snap(page, "wall-minus-portrait");
        await checkLayout("minus wall");
        wallShot = true;
      }
      await page.click("[data-action='stop']");
    }
    if (!wallShot) note("no subtraction wall");

    let gapShot = false;
    for (let i = 0; i < 8 && !gapShot; i++) {
      await openStage(page, "rechnen");
      await page.click("[data-action='train']");
      await page.waitForSelector("#board");
      const info = await page.evaluate(() => ({
        op: document.getElementById("board").dataset.op || "",
        text: document.querySelector(".eq")?.textContent || "",
        ladder: document.getElementById("board").dataset.ladder,
      }));
      console.log("ladder gap", info.ladder, info.op, info.text);
      if (info.ladder === "7" && info.op === "-" && info.text.includes("?")) {
        await snap(page, "missing-sub-portrait");
        await checkLayout("missing sub");
        gapShot = true;
      }
      await page.click("[data-action='stop']");
    }
    if (!gapShot) note("no missing subtraction");

    let changeShot = false;
    for (let i = 0; i < 8 && !changeShot; i++) {
      await openStage(page, "geld");
      await page.click("[data-action='train']");
      await page.waitForSelector("#board");
      const info = await page.evaluate(() => ({
        type: document.getElementById("board").dataset.taskType,
        text: document.querySelector(".prompt")?.textContent || "",
        ladder: document.getElementById("board").dataset.ladder,
      }));
      console.log("ladder geld", info.ladder, info.type, info.text);
      if (info.type === "change" && /Fr\. \d+\.\d{2}/.test(info.text)) {
        await snap(page, "rappen-change-portrait");
        await checkLayout("rappen change");
        changeShot = true;
      }
      await page.click("[data-action='stop']");
    }
    if (!changeShot) note("no rappen change");

    await page.goto("http://127.0.0.1:8765/", { waitUntil: "networkidle0" });
    await page.waitForSelector(".hello");
    const swReady = await page.evaluate(async () => {
      if (!("serviceWorker" in navigator)) return "no-sw";
      const reg = await navigator.serviceWorker.ready;
      return reg.active ? reg.active.state : "no-active";
    });
    console.log("sw", swReady);
    if (swReady !== "activated") note(`service worker ${swReady}`);
    await page.reload({ waitUntil: "networkidle0" });
    const controlled = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
    console.log("controlled", controlled);
    if (!controlled) note("page is not controlled by the service worker");
    await page.setOfflineMode(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(".hello", { timeout: 5000 });
    const offlineHello = await page.$eval(".hello", (node) => node.textContent);
    if (!offlineHello.includes("Hallo")) note(`offline hello ${offlineHello}`);
    console.log("offline ok", offlineHello);
  } catch (error) {
    note(error.stack || error.message);
    try { await snap(page, "failure"); } catch { /* ignore */ }
  } finally {
    if (errors.length) {
      console.error("page errors", errors.slice(0, 8));
      note(`page errors: ${errors.slice(0, 3).join(" || ")}`);
    }
    await browser.close();
    server.close();
  }

  if (problems.length) {
    console.error(`FAILED ${problems.length}`);
    process.exit(1);
  }
  console.log("iPad preview ok");
}

main();
