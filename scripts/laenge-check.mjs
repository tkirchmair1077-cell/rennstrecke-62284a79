/** Generator spot-check plus one headless render of the new stage. */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { makeRng } from "../js/engine/rng.js";
import { generateTask, checkTask } from "../js/engine/tasks.js";
import { planSkills, freshProgress } from "../js/engine/progress.js";
import { SKILLS } from "../js/engine/skills.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const problems = [];
const note = (msg) => { problems.push(msg); console.error("PROBLEM:", msg); };

const progress = freshProgress();
const ids = planSkills(progress, makeRng("laenge-check"), { module: "laenge", count: 8 });
if (!ids.some((id) => SKILLS[id].op === "sub")) note("set has no subtraction");
for (let i = 0; i < 12; i++) {
  const task = generateTask("len-convert", (i % 3) + 1, makeRng(`c-${i}`));
  const ok = task.type === "pair"
    ? checkTask(task, { a: String(task.answerA), b: String(task.answerB) })
    : checkTask(task, { value: String(task.answer) });
  if (!ok) note(`convert check failed ${task.prompt}`);
}

const puppeteer = (await import(process.env.PUPPETEER_CORE || "/tmp/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js")).default;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webmanifest": "application/manifest+json", ".png": "image/png", ".txt": "text/plain", ".woff2": "font/woff2", ".json": "application/json" };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith("/")) pathname += "index.html";
  const file = path.normalize(path.join(root, pathname.replace(/^\//, "")));
  if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end("missing"); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
});
await new Promise((resolve) => server.listen(8799, "127.0.0.1", resolve));
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (err) => errors.push(String(err)));
page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });
await page.goto("http://127.0.0.1:8799/", { waitUntil: "domcontentloaded" });
await new Promise((resolve) => setTimeout(resolve, 1500));
const stages = await page.evaluate(() => ({
  stages: [...document.querySelectorAll("[data-stage]")].map((node) => node.dataset.stage),
  text: document.body.innerText.slice(0, 180),
}));
if (!stages.stages.includes("laenge")) {
  note(`stages ${stages.stages.join(",")} text ${stages.text}`);
  if (errors.length) note(errors.slice(0, 4).join(" || "));
  await browser.close();
  server.close();
  process.exit(1);
}
await page.click("[data-stage='laenge']");
await page.waitForSelector("h1");
const title = await page.$eval("h1", (node) => node.textContent);
if (!title.includes("Meter")) note(`stage title ${title}`);
await page.click("[data-action='train']");
await page.waitForSelector("#board");
const prompt = await page.$eval(".prompt", (node) => node.textContent);
if (!prompt) note("empty prompt");
await browser.close();
server.close();
if (errors.length) note(`console: ${errors.slice(0, 3).join(" || ")}`);
if (problems.length) process.exit(1);
console.log("laenge check ok", prompt);
