const CACHE = "rennstrecke-v5";

const ASSETS = [
  "./",
  "./index.html",
  "./css/app.css",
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
  "./js/engine/stats.js",
  "./js/ui/dom.js",
  "./js/ui/draw.js",
  "./js/ui/play.js",
  "./js/ui/screens.js",
];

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
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch {
      if (req.mode === "navigate") {
        const home = await cache.match(new URL("./index.html", self.location), { ignoreSearch: true });
        if (home) return home;
      }
      return Response.error();
    }
  })());
});
