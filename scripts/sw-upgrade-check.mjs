import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const puppeteer = (
  await import(process.env.PUPPETEER_CORE || "/tmp/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js")
).default;

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const problems = [];
function note(msg) {
  problems.push(msg);
  console.error("PROBLEM:", msg);
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".txt": "text/plain",
  ".json": "application/json",
};

function assetList() {
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const body = sw.slice(sw.indexOf("const ASSETS"), sw.indexOf("];"));
  return [...body.matchAll(/"(\.\/[^"]*)"/g)].map((match) => match[1]);
}

function v5Script() {
  const assets = JSON.stringify(assetList(), null, 2);
  return `const CACHE = "rennstrecke-v5";
const ASSETS = ${assets};
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch {
      return Response.error();
    }
  })());
});
`;
}

const state = { v6: false };

function startServer(port) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.endsWith("/")) pathname += "index.html";
    const rel = pathname.replace(/^\//, "");
    if (rel === "sw.js" && !state.v6) {
      const body = v5Script();
      res.writeHead(200, {
        "content-type": "text/javascript; charset=utf-8",
        "cache-control": "no-cache",
      });
      res.end(body);
      return;
    }
    const file = path.normalize(path.join(root, rel));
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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function cacheNames(page) {
  return page.evaluate(async () => {
    const keys = await caches.keys();
    const script = navigator.serviceWorker.controller ? navigator.serviceWorker.controller.scriptURL : "";
    return { keys, script, controlled: Boolean(navigator.serviceWorker.controller) };
  });
}

async function main() {
  const server = await startServer(8793);
  const browser = await puppeteer.launch({
    executablePath: "/usr/bin/google-chrome",
    headless: "new",
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const page = await browser.newPage();
  const errors = [];
  const loads = { n: 0 };
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) {
      loads.n += 1;
      console.log("nav", loads.n, frame.url());
    }
  });

  try {
    await page.setViewport({ width: 820, height: 1180, isMobile: true, hasTouch: true });
    await page.goto("http://127.0.0.1:8793/", { waitUntil: "networkidle0" });
    await page.waitForSelector(".hello");

    let settled = false;
    for (let i = 0; i < 25 && !settled; i++) {
      await sleep(200);
      const info = await cacheNames(page).catch(() => null);
      if (info?.keys?.includes("rennstrecke-v5") && info.controlled) {
        await sleep(400);
        const again = await cacheNames(page).catch(() => null);
        if (again?.keys?.includes("rennstrecke-v5") && again.controlled) settled = true;
      }
    }
    if (!settled) note("v5 service worker did not take control");
    const afterV5 = loads.n;
    console.log("v5 settled", afterV5, await cacheNames(page));

    await page.evaluate(() => {
      localStorage.setItem("rennstrecke-progress-v1", JSON.stringify({
        v: 1,
        nickname: "Luz",
        sound: false,
        points: 87,
        jerseys: ["leader", "climber"],
        ladderReached: { rechnen: 2, mauern: 1, stellenwert: 1, geld: 1 },
        skills: { "add-nocross": { level: 2, recent: [true], seen: 4, correct: 3, timeMs: 1000 } },
      }));
    });

    state.v6 = true;
    const beforeUpgrade = loads.n;
    await page.evaluate(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    let upgraded = false;
    for (let i = 0; i < 30 && !upgraded; i++) {
      await sleep(200);
      const info = await cacheNames(page).catch(() => null);
      if (info?.keys?.includes("rennstrecke-v6") && !info.keys.includes("rennstrecke-v5")) upgraded = true;
    }
    if (!upgraded) note(`did not reach v6: ${JSON.stringify(await cacheNames(page).catch(() => null))}`);
    await sleep(1200);
    const delta = loads.n - beforeUpgrade;
    console.log("upgrade loads", delta, "total", loads.n, await cacheNames(page));
    if (delta !== 1) note(`expected one reload onto v6, saw ${delta}`);

    const swText = await page.evaluate(async () => {
      const res = await fetch("./sw.js", { cache: "no-store" });
      return res.text();
    });
    if (!swText.includes('const CACHE = "rennstrecke-v6"')) note("page is not on the v6 worker script");
    const hello = await page.$eval(".hello", (node) => node.textContent);
    const points = await page.$eval(".points", (node) => node.textContent);
    if (!hello.includes("Luz")) note(`save lost after upgrade: ${hello}`);
    if (!points.includes("87")) note(`points lost after upgrade: ${points}`);

    await page.setOfflineMode(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(".hello", { timeout: 5000 });
    const offlineHello = await page.$eval(".hello", (node) => node.textContent);
    const offlinePoints = await page.$eval(".points", (node) => node.textContent);
    const stored = await page.evaluate(() => localStorage.getItem("rennstrecke-progress-v1"));
    console.log("offline", offlineHello, offlinePoints);
    if (!offlineHello.includes("Luz")) note(`offline hello ${offlineHello}`);
    if (!offlinePoints.includes("87")) note(`offline points ${offlinePoints}`);
    if (!stored || !stored.includes("rennstrecke") && !stored.includes("Luz")) note("progress key missing offline");
    const parsed = JSON.parse(stored);
    if (parsed.nickname !== "Luz" || parsed.points !== 87) note(`stored progress changed: ${stored.slice(0, 180)}`);
    if (!parsed.jerseys.includes("leader")) note("old jersey missing");
  } catch (error) {
    note(error.stack || error.message);
  } finally {
    if (errors.length) note(`page errors: ${errors.slice(0, 3).join(" || ")}`);
    await browser.close();
    server.close();
  }

  if (problems.length) {
    console.error(`FAILED ${problems.length}`);
    process.exit(1);
  }
  console.log("sw upgrade check ok");
}

main();
