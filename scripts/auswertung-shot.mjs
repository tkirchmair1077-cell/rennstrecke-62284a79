import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const puppeteer = (
  await import(process.env.PUPPETEER_CORE || "/tmp/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js")
).default;

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = "/opt/cursor/artifacts";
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
      res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
      res.end(data);
    });
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}

function sampleLog() {
  const now = new Date();
  const rows = [];
  const specs = [
    ["rechnen", 1, "12 + 5 =", "17", "17", true],
    ["rechnen", 1, "40 − 10 =", "20", "30", false],
    ["rechnen", 2, "30 + 40 =", "70", "70", true],
    ["rechnen", 7, "68 − ? = 21", "46", "47", false],
    ["mauern", 3, "Ein Stein fehlt unten. (ein Stein)", "18", "19", false],
    ["mauern", 1, "Fülle die leeren Steine.", "alle Steine", "Mauer stimmt", true],
    ["stellenwert", 2, "Bündle die Einer zu Zehnern. Welche Zahl ist das?", "33", "33", true],
    ["stellenwert", 2, "Bündle die Einer zu Zehnern. Welche Zahl ist das?", "23", "33", false],
    ["geld", 3, "Der Preis ist Fr. 2.40. Du bezahlst mit 10 Fr.", "8 / 60", "7 / 60", false],
    ["geld", 1, "Wie viele Franken sind das zusammen?", "6", "6", true],
    ["geld", 3, "Der Preis ist Fr. 3.50. Du bezahlst mit 5 Fr.", "1 / 50", "1 / 50", true],
  ];
  specs.forEach((spec, index) => {
    const at = new Date(now);
    at.setDate(at.getDate() - (index % 10));
    at.setHours(10 + index, 0, 0, 0);
    rows.push({
      at: at.getTime(),
      module: spec[0],
      ladder: spec[1],
      skill: "probe",
      correct: spec[5],
      task: spec[2],
      given: spec[3],
      expected: spec[4],
    });
  });
  for (let day = 0; day < 14; day++) {
    const at = new Date(now);
    at.setDate(at.getDate() - day);
    at.setHours(16, 0, 0, 0);
    rows.push({
      at: at.getTime(),
      module: "rechnen",
      ladder: 1,
      skill: "add-nocross",
      correct: day % 3 !== 0,
      task: `${day + 2} + 2 =`,
      given: day % 3 === 0 ? "0" : String(day + 4),
      expected: String(day + 4),
    });
  }
  return rows;
}

const server = await startServer(8771);
const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (err) => errors.push(String(err)));
try {
  await page.setViewport({ width: 820, height: 1180, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.goto("http://127.0.0.1:8771/", { waitUntil: "networkidle0" });
  await page.waitForSelector(".hello");
  const log = sampleLog();
  await page.evaluate((answerLog) => {
    const raw = JSON.parse(localStorage.getItem("rennstrecke-progress-v1") || "{}");
    raw.answerLog = answerLog;
    raw.tests = [
      { at: Date.now() - 86400000, module: "rechnen", correct: 9, total: 10, place: 1, medal: "gold" },
      { at: Date.now() - 3 * 86400000, module: "geld", correct: 6, total: 10, place: 3, medal: "bronze" },
    ];
    localStorage.setItem("rennstrecke-progress-v1", JSON.stringify(raw));
  }, log);
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector(".hello");
  const gear = await page.waitForSelector("[data-action='gear']");
  const box = await gear.boundingBox();
  await page.mouse.move(box.x + 12, box.y + 12);
  await page.mouse.down();
  await new Promise((r) => setTimeout(r, 800));
  await page.mouse.up();
  await page.waitForSelector("h1");
  for (const key of ["1", "9", "ok"]) await page.click(`.pad [data-key="${key}"]`);
  await page.waitForSelector("[data-tab='stats']");
  await page.click("[data-tab='stats']");
  await page.waitForSelector(".stat-pct");
  await page.screenshot({ path: path.join(outDir, "auswertung-portrait.png") });
  await page.evaluate(() => {
    const heading = [...document.querySelectorAll("h2")].find((node) => node.textContent.includes("14 Tage"));
    heading?.scrollIntoView({ block: "start" });
  });
  await page.screenshot({ path: path.join(outDir, "auswertung-portrait-more.png") });
  await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.screenshot({ path: path.join(outDir, "auswertung-landscape.png") });
  const title = await page.$eval("h1", (node) => node.textContent);
  if (title !== "Auswertung") throw new Error(title);
  if (errors.length) throw new Error(errors.join("\n"));
  console.log("auswertung shots ok");
} finally {
  await browser.close();
  server.close();
}
