const CACHE = "rennstrecke-v15";
const NETWORK_MS = 3000;

const ASSETS = [
  "./",
  "./index.html",
  "./css/app.css?v=15",
  "./fonts/nunito-700.woff2",
  "./fonts/nunito-800.woff2",
  "./manifest.webmanifest",
  "./robots.txt",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable.png",
  "./icons/apple-touch-icon.png",
  "./js/version.js?v=15",
  "./js/app.js?v=15",
  "./js/audio.js?v=15",
  "./js/storage.js?v=15",
  "./js/engine/format.js?v=15",
  "./js/engine/rng.js?v=15",
  "./js/engine/signature.js?v=15",
  "./js/engine/skills.js?v=15",
  "./js/engine/rechnen.js?v=15",
  "./js/engine/mauern.js?v=15",
  "./js/engine/stellenwert.js?v=15",
  "./js/engine/geld.js?v=15",
  "./js/engine/progress.js?v=15",
  "./js/engine/tasks.js?v=15",
  "./js/engine/ladder.js?v=15",
  "./js/engine/mal.js?v=15",
  "./js/engine/zeit.js?v=15",
  "./js/engine/sprung.js?v=15",
  "./js/engine/fehler.js?v=15",
  "./js/engine/lesen.js?v=15",
  "./js/engine/laenge.js?v=15",
  "./js/engine/stats.js?v=15",
  "./js/engine/rounds.js?v=15",
  "./js/engine/climb.js?v=15",
  "./js/ui/dom.js?v=15",
  "./js/ui/draw.js?v=15",
  "./js/ui/play.js?v=15",
  "./js/ui/screens.js?v=15",
];

function wantsNetwork(url, req) {
  if (req.mode === "navigate") return true;
  const path = url.pathname;
  return path.endsWith(".js") || path.endsWith(".css") || path.endsWith("/index.html") || path.endsWith("/");
}

function freshRequest(req) {
  if (req.mode === "navigate") {
    return new Request(req.url, { cache: "no-cache", credentials: "same-origin" });
  }
  return new Request(req.url, {
    cache: "no-cache",
    credentials: "same-origin",
    headers: req.headers,
    redirect: "follow",
  });
}

async function fromCache(cache, req) {
  const hit = await cache.match(req);
  if (hit) return hit;
  if (req.mode === "navigate" || urlPath(req).endsWith("/")) {
    const home = await cache.match(new URL("./index.html", self.location));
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
  const networked = fetch(freshRequest(req)).then((res) => {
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
    caches.open(CACHE).then((cache) => Promise.all(
      ASSETS.map((url) => cache.add(new Request(url, { cache: "reload" }))),
    )).then(() => self.skipWaiting()),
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
  if (url.pathname.endsWith("/reach-check")) {
    event.respondWith(fetch(req.url, { cache: "no-store" }));
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (wantsNetwork(url, req)) return networkFirst(req, cache);
    return cacheFirst(req, cache);
  })());
});
