import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const chrome = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((file) => fs.existsSync(file));

function loadPuppeteer() {
  const tries = [
    () => createRequire(import.meta.url)("puppeteer-core"),
    () => createRequire("/tmp/pptr/package.json")("puppeteer-core"),
  ];
  for (const load of tries) {
    try {
      return load();
    } catch {
      // try the next resolver
    }
  }
  return null;
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
};

function startServer(state) {
  const server = http.createServer((req, res) => {
    if (state.offline) {
      res.writeHead(503, { "cache-control": "no-store" });
      res.end("offline");
      return;
    }
    const url = new URL(req.url, "http://127.0.0.1");
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.endsWith("/")) pathname += "index.html";
    const file = path.join(root, pathname.slice(1));
    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404, { "cache-control": "max-age=600" });
        res.end("missing");
        return;
      }
      res.writeHead(200, {
        "content-type": TYPES[path.extname(file)] || "application/octet-stream",
        "cache-control": "max-age=600",
      });
      res.end(data);
    });
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

function arithAnswer(data) {
  const a = data.a == null ? null : Number(data.a);
  const b = data.b == null ? null : Number(data.b);
  const c = data.c == null ? null : Number(data.c);
  if (data.blank === "c") return data.op === "+" ? a + b : a - b;
  if (data.blank === "b") return data.op === "+" ? c - a : a - c;
  return data.op === "+" ? c - b : b + c;
}

async function openParent(page) {
  if (await page.$("[data-action='load-version']")) return;
  const gear = await page.waitForSelector("[data-action='gear']");
  const box = await gear.boundingBox();
  await page.mouse.move(box.x + 12, box.y + 12);
  await page.mouse.down();
  await new Promise((resolve) => setTimeout(resolve, 800));
  await page.mouse.up();
  await page.waitForSelector(".pad");
  for (const key of ["1", "9", "ok"]) await page.click(`.pad [data-key="${key}"]`);
  await page.waitForSelector("[data-action='load-version']");
}

async function finishRace(page) {
  await page.click("[data-stage='rechnen']");
  await page.waitForSelector("[data-action='race']");
  await page.click("[data-action='race']");
  await page.waitForSelector("#board");
  for (let step = 0; step < 40; step++) {
    if (await page.$(".finish")) return;
    const data = await page.evaluate(() => {
      const node = document.getElementById("board");
      return node ? { ...node.dataset } : null;
    });
    if (!data || data.phase === "next") {
      await new Promise((resolve) => setTimeout(resolve, 700));
      continue;
    }
    for (const ch of String(arithAnswer(data))) await page.click(`.pad [data-key="${ch}"]`);
    await page.click(".pad [data-key='ok']");
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  await page.waitForSelector(".finish", { timeout: 8000 });
}

test("finish screen holds the reload, and an offline version press keeps the caches", { timeout: 90000 }, async (t) => {
  const puppeteer = loadPuppeteer();
  if (!chrome || !puppeteer) {
    t.skip("Chrome and puppeteer-core are required for the update flow");
    return;
  }
  const state = { offline: false };
  const server = await startServer(state);
  const { port } = server.address();
  const browser = await puppeteer.launch({
    executablePath: chrome,
    headless: "new",
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
    userDataDir: fs.mkdtempSync("/tmp/rennstrecke-update-"),
  });
  const page = await browser.newPage();
  try {
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "networkidle0" });
    await page.waitForSelector(".hello");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await new Promise((resolve) => setTimeout(resolve, 500));

    await finishRace(page);
    await page.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event("controllerchange")));
    await new Promise((resolve) => setTimeout(resolve, 700));
    assert.ok(await page.$(".finish"), "finish screen stayed up");
    assert.match(await page.$eval(".finish", (node) => node.innerText), /von/);

    const left = page.waitForNavigation({ timeout: 8000 });
    await page.click("[data-action='home']");
    await left;
    await page.waitForSelector(".hello");

    await openParent(page);
    await page.click("[data-action='load-version']");
    await page.waitForSelector(".hello", { timeout: 10000 });
    await page.evaluate(() => navigator.serviceWorker.ready);
    await new Promise((resolve) => setTimeout(resolve, 600));
    const afterOnline = await page.evaluate(() => caches.keys());
    assert.ok(afterOnline.includes("rennstrecke-v15"));

    state.offline = true;
    await openParent(page);
    await page.click("[data-action='load-version']");
    await page.waitForFunction(
      () => document.body.innerText.includes("Kein Internet. Versuch es später nochmals."),
      { timeout: 8000 },
    );
    const afterOffline = await page.evaluate(() => caches.keys());
    assert.ok(afterOffline.includes("rennstrecke-v15"), `caches after offline press: ${afterOffline}`);
    assert.match(await page.evaluate(() => document.body.innerText), /Kein Internet\. Versuch es später nochmals\./);

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(".hello", { timeout: 8000 });
  } finally {
    await browser.close();
    server.close();
  }
});
