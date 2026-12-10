import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const puppeteer = (
  await import("/tmp/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js")
).default;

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
      res.writeHead(200, {
        "content-type": TYPES[path.extname(file)] || "application/octet-stream",
        "cache-control": "no-cache",
      });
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

function arithAnswer(data) {
  const a = data.a == null ? null : Number(data.a);
  const b = data.b == null ? null : Number(data.b);
  const c = data.c == null ? null : Number(data.c);
  if (data.blank === "c") return data.op === "+" ? a + b : a - b;
  if (data.blank === "b") return data.op === "+" ? c - a : a - c;
  return data.op === "+" ? c - b : b + c;
}

async function board(page) {
  return page.evaluate(() => {
    const node = document.getElementById("board");
    if (!node) return null;
    return { ...node.dataset };
  });
}

async function typeNumber(page, value) {
  for (const ch of String(value)) await page.click(`.pad [data-key="${ch}"]`);
}

async function solveOnce(page) {
  const data = await board(page);
  if (!data) return "done";
  if (data.phase === "next") {
    await page.click("[data-action='weiter']");
    return "weiter";
  }
  if (data.module !== "rechnen") throw new Error(`unexpected module ${data.module}`);
  await typeNumber(page, arithAnswer(data));
  await page.click(".pad [data-key='ok']");
  return "rechnen";
}

async function main() {
  const server = await startServer(8791);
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

  try {
    await page.setViewport({ width: 820, height: 1180, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await page.goto("http://127.0.0.1:8791/", { waitUntil: "networkidle0" });
    await page.waitForSelector(".hello");
    const robots = await page.$eval('meta[name="robots"]', (node) => node.content);
    if (robots !== "noindex,nofollow") note(`robots ${robots}`);

    const swReady = await page.evaluate(async () => {
      if (!("serviceWorker" in navigator)) return "no-sw";
      const reg = await navigator.serviceWorker.ready;
      return reg.active ? reg.active.scriptURL : "no-active";
    });
    console.log("sw", swReady);
    if (!String(swReady).includes("sw.js")) note(`service worker ${swReady}`);

    const old = {
      v: 1,
      nickname: "Luz",
      sound: false,
      points: 87,
      streak: 2,
      bestStreak: 4,
      jerseys: ["climber", "leader"],
      medals: { rechnen: "bronze" },
      bestCorrect: { rechnen: 7 },
      tests: [{ at: 1700000000000, module: "rechnen", correct: 7, total: 10, place: 2, medal: "silver" }],
      skills: {
        "add-nocross": { level: 2, recent: [true, true, false], hitWindow: [], missStreak: 0, seen: 6, correct: 5, pinned: false, timeMs: 4000 },
      },
      sessions: [],
      totalMs: 120000,
      lastBackupAt: null,
      rappenOn: false,
      rappenHide: false,
      ladderReached: { rechnen: 2, mauern: 1, stellenwert: 1, geld: 1 },
      ladderPin: {},
      ladderLog: {},
      lanes: {},
      answerLog: [],
      createdAt: 1700000000000,
    };
    await page.evaluate((payload) => {
      localStorage.setItem("rennstrecke-progress-v1", JSON.stringify(payload));
    }, old);
    await page.reload({ waitUntil: "networkidle0" });
    await page.waitForSelector(".hello");
    const hello = await page.$eval(".hello", (node) => node.textContent);
    const points = await page.$eval(".points", (node) => node.textContent);
    const badges = await page.$$eval(".pill", (nodes) => nodes.map((node) => node.textContent));
    console.log("old load", hello, points, badges.join(" | "));
    if (!hello.includes("Luz")) note(`old nickname not shown: ${hello}`);
    if (!points.includes("87")) note(`old points not shown: ${points}`);
    if (!badges.some((text) => text.includes("Führungstrikot"))) note(`leader jersey missing: ${badges.join(",")}`);
    if (badges.some((text) => text.includes("Regenbogen"))) note("old save showed a rainbow jersey");
    const raw = await page.evaluate(() => localStorage.getItem("rennstrecke-progress-v1"));
    const stored = JSON.parse(raw);
    if (stored.points !== 87 || stored.nickname !== "Luz") note("storage key was rewritten on load");
    if (stored.rainbows != null) note("load wrote rainbows into the old record");
    await page.screenshot({ path: path.join(outDir, "home-old-save-portrait.png") });

    await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await page.screenshot({ path: path.join(outDir, "home-landscape.png") });
    const targets = await page.evaluate(() => {
      const nodes = [...document.querySelectorAll(".station, .btn, .iconbtn")];
      return nodes.map((node) => {
        const box = node.getBoundingClientRect();
        return { h: Math.round(box.height), w: Math.round(box.width) };
      });
    });
    const tiny = targets.filter((box) => box.h < 48 || box.w < 48);
    if (tiny.length) note(`touch targets under 48px: ${JSON.stringify(tiny.slice(0, 4))}`);

    await page.setViewport({ width: 820, height: 1180, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await page.evaluate(() => {
      localStorage.setItem("rennstrecke-progress-v1", JSON.stringify({ v: 1, sound: false, nickname: "" }));
    });
    await page.reload({ waitUntil: "networkidle0" });
    await page.waitForSelector(".hello");
    await page.click("[data-stage='rechnen']");
    await page.waitForSelector("[data-action='race']");
    await page.click("[data-action='race']");
    await page.waitForSelector("#board");
    for (let step = 0; step < 30; step++) {
      if (await page.$(".finish")) break;
      const kind = await solveOnce(page);
      console.log("race", step, kind);
      await page.waitForFunction(
        () => document.querySelector(".finish") || document.querySelector("#board")?.dataset.phase === "ask" || document.querySelector("[data-action='weiter']"),
        { timeout: 4000 },
      );
      if (await page.$("[data-action='weiter']")) {
        await page.click("[data-action='weiter']");
        await new Promise((r) => setTimeout(r, 40));
      }
    }
    await page.waitForSelector(".finish h1", { timeout: 8000 });
    const title = await page.$eval(".finish h1", (node) => node.textContent);
    const award = await page.$("[data-rainbow='1']");
    const awardText = award ? await page.$eval("[data-rainbow='1']", (node) => node.innerText) : "";
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("rennstrecke-progress-v1")));
    console.log("finish", title, awardText.replace(/\n/g, " "), "rainbows", saved.rainbows);
    if (!/Platz 1/.test(title)) note(`expected first place, saw ${title}`);
    if (!award) note("no rainbow award");
    if (!awardText.includes("Regenbogentrikot")) note(`award text ${awardText}`);
    if (saved.rainbows !== 1) note(`rainbow count ${saved.rainbows}`);
    if (!Array.isArray(saved.jerseys)) note("jerseys array missing");
    await new Promise((r) => setTimeout(r, 800));
    const band = await page.$eval(".champion-jersey rect", (node) => node.getAttribute("fill"));
    console.log("band fill", band);
    await page.screenshot({ path: path.join(outDir, "rainbow-award.png") });
  } catch (error) {
    note(error.stack || error.message);
    try { await page.screenshot({ path: path.join(outDir, "headless-failure.png") }); } catch { /* ignore */ }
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
  console.log("headless check ok");
}

main();
