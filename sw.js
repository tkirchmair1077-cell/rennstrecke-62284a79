const CACHE = "rennstrecke-v14";
const NETWORK_MS = 3000;

const ASSETS = [
  "./",
  "./index.html",
  "./css/app.css",
  "./fonts/nunito-700.woff2",
  "./fonts/nunito-800.woff2",
  "./manifest.webmanifest",
  "./robots.txt",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable.png",
  "./icons/apple-touch-icon.png",
  "./js/app.js",
  "./js/audio.js",
  "./js/storage.js",
  "./js/engine/format.js",
  "./js/engine/rng.js",
  "./js/engine/signature.js",
  "./js/engine/skills.js",
  "./js/engine/rechnen.js",
  "./js/engine/mauern.js",
  "./js/engine/stellenwert.js",
  "./js/engine/geld.js",
  "./js/engine/progress.js",
  "./js/engine/tasks.js",
  "./js/engine/ladder.js",
  "./js/engine/mal.js",
  "./js/engine/zeit.js",
  "./js/engine/sprung.js",
  "./js/engine/fehler.js",
  "./js/engine/lesen.js",
  "./js/engine/laenge.js",
  "./js/engine/stats.js",
  "./js/engine/rounds.js",
  "./js/engine/climb.js",
  "./js/ui/dom.js",
  "./js/ui/draw.js",
  "./js/ui/play.js",
  "./js/ui/screens.js",
];

function wantsNetwork(url, req) {
  if (req.mode === "navigate") return true;
  const path = url.pathname;
  return path.endsWith(".js") || path.endsWith(".css") || path.endsWith("/index.html") || path.endsWith("/");
}

async function fromCache(cache, req) {
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  if (req.mode === "navigate" || urlPath(req).endsWith("/")) {
    const home = await cache.match(new URL("./index.html", self.location), { ignoreSearch: true });
    if (home) return home;
  }
  return null;
}

function urlPath(req) {
  try {
    return new URL(req.url).pathname;
  } catch {
    return "";
  }
}

function putFresh(cache, req, res) {
  if (res && res.ok && res.type !== "opaque") cache.put(req, res.clone()).catch(() => {});
}

async function networkFirst(req, cache) {
  const cached = fromCache(cache, req);
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(null), NETWORK_MS);
  });
  const networked = fetch(req).then((res) => {
    clearTimeout(timer);
    putFresh(cache, req, res);
    return res.ok ? res : null;
  }).catch(() => {
    clearTimeout(timer);
    return null;
  });
  const fresh = await Promise.race([networked, timeout]);
  if (fresh) return fresh;
  const saved = await cached;
  if (saved) return saved;
  const late = await networked;
  if (late) return late;
  return Response.error();
}

async function cacheFirst(req, cache) {
  const saved = await fromCache(cache, req);
  if (saved) return saved;
  try {
    const res = await fetch(req);
    putFresh(cache, req, res);
    return res;
  } catch {
    return Response.error();
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()),
  );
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
    if (wantsNetwork(url, req)) return networkFirst(req, cache);
    return cacheFirst(req, cache);
  })());
});
