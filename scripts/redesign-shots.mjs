import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const puppeteer = (
  await import(process.env.PUPPETEER_CORE || "/tmp/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js")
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
  ".woff2": "font/woff2",
};

function startServer(port) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.endsWith("/")) pathname += "index.html";
    const file = path.normalize(path.join(root, pathname.replace(/^\//, "")));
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

function arithAnswer(data) {
  const a = data.a == null ? null : Number(data.a);
  const b = data.b == null ? null : Number(data.b);
  const c = data.c == null ? null : Number(data.c);
  if (data.blank === "c") return data.op === "+" ? a + b : a - b;
  if (data.blank === "b") return data.op === "+" ? c - a : a - c;
  return data.op === "+" ? c - b : b + c;
}

async function solveOnce(page) {
  const data = await page.evaluate(() => {
    const node = document.getElementById("board");
    return node ? { ...node.dataset } : null;
  });
  if (!data) return "done";
  if (data.phase === "next") {
    await page.click("[data-action='weiter']");
    return "weiter";
  }
  if (data.module !== "rechnen" && data.module !== "sprung") throw new Error(`unexpected ${data.module}`);
  const value = arithAnswer(data);
  for (const ch of String(value)) await page.click(`.pad [data-key="${ch}"]`);
  await page.click(".pad [data-key='ok']");
  return data.module;
}

async function shot(page, name) {
  await new Promise((resolve) => setTimeout(resolve, 700));
  const file = path.join(outDir, name);
  await page.screenshot({ path: file, type: "png" });
  return file;
}

async function main() {
  const server = await startServer(8795);
  const browser = await puppeteer.launch({
    executablePath: "/usr/bin/google-chrome",
    headless: "new",
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.goto("http://127.0.0.1:8795/", { waitUntil: "networkidle0" });
  await page.evaluate(() => {
    localStorage.setItem("rennstrecke-progress-v1", JSON.stringify({
      v: 1,
      nickname: "Luz",
      sound: false,
      points: 128,
      streak: 4,
      bestStreak: 6,
      jerseys: ["leader"],
      rainbows: 2,
      ladderReached: { rechnen: 3, mauern: 2, stellenwert: 2, geld: 1, mal: 2, zeit: 1, sprung: 2, fehler: 1, lesen: 1 },
      medals: { rechnen: "silver" },
    }));
  });
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector(".hello");
  await page.waitForSelector(".course");
  await shot(page, "redesign_v7_1_home.png");

  await page.click("[data-stage='mal']");
  await page.waitForSelector("[data-action='train']");
  await page.click("[data-action='train']");
  await page.waitForSelector("#board");
  await shot(page, "redesign_v7_2_exercise.png");
  await page.click("[data-action='stop']");

  await page.waitForSelector(".hello");
  await page.click("[data-stage='zeit']");
  await page.waitForSelector("[data-action='train']");
  await page.click("[data-action='train']");
  await page.waitForSelector("#board, .clock");
  await shot(page, "redesign_v7_3_uhr.png");
  await page.click("[data-action='stop']");

  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector(".hello");
  await page.click("[data-stage='rechnen']");
  await page.waitForSelector("[data-action='race']");
  await page.click("[data-action='race']");
  await page.waitForSelector("#board");
  for (let step = 0; step < 30; step++) {
    if (await page.$(".finish")) break;
    await solveOnce(page);
    await page.waitForFunction(() => document.querySelector(".finish") || document.querySelector("#board")?.dataset.phase === "ask" || document.querySelector("[data-action='weiter']"), { timeout: 4000 });
    if (await page.$("[data-action='weiter']")) await page.click("[data-action='weiter']");
  }
  await page.waitForSelector("[data-rainbow='1']");
  await page.evaluate(() => document.querySelector(".podium-wrap")?.scrollIntoView({ block: "center" }));
  await shot(page, "redesign_v7_4_podium.png");

  await page.setOfflineMode(true);
  await page.click("[data-action='home']");
  await page.waitForSelector(".hello", { timeout: 5000 });
  await browser.close();
  server.close();
  if (errors.length) {
    console.error(errors.slice(0, 5));
    process.exit(1);
  }
  console.log("shots ok");
}

main();
