import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { APP_VERSION } from "../js/version.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

function walk(dir) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const file = path.join(dir, name);
    if (fs.statSync(file).isDirectory()) out.push(...walk(file));
    else out.push(file);
  }
  return out;
}

test("running version is 15 and parent copy uses Swiss spelling", () => {
  assert.equal(APP_VERSION, 15);
  const screens = fs.readFileSync(path.join(root, "js/ui/screens.js"), "utf8");
  const app = fs.readFileSync(path.join(root, "js/app.js"), "utf8");
  assert.match(screens, /Version \$\{APP_VERSION\}/);
  assert.match(screens, /Neue Version laden/);
  assert.match(app, /Kein Internet\. Versuch es später nochmals\./);
  assert.equal(screens.includes("ß") || app.includes("ß"), false);
  assert.match(app, /state\.view === "play" \|\| state\.view === "finish"/);
  const finishBody = app.slice(app.indexOf("function finishSession()"), app.indexOf("function stopRound()"));
  assert.equal(finishBody.includes("flushPendingReload"), false);
  assert.match(app.slice(app.indexOf("function goHome()"), app.indexOf("function openStage")), /flushPendingReload\(\)/);
  assert.match(app, /reach-check/);
  assert.match(app, /res\.status < 500/);
  assert.equal(app.includes('fetch("./sw.js"'), false);
  const reachAt = app.indexOf("async function serverReachable");
  const loadAt = app.indexOf("async function loadNewVersion");
  const reachBody = app.slice(reachAt, loadAt);
  const loadBody = app.slice(loadAt, app.indexOf("function toggleStageRounds"));
  assert.match(reachBody, /cache: "no-store"/);
  assert.ok(loadBody.indexOf("serverReachable") < loadBody.indexOf("caches.delete"));
});

test("every module import and the page assets carry the release query", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(html, /css\/app\.css\?v=15/);
  assert.match(html, /js\/app\.js\?v=15/);
  const files = walk(path.join(root, "js")).filter((file) => file.endsWith(".js"));
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    const specs = [...text.matchAll(/from\s+["'](\.[^"']+)["']/g)].map((match) => match[1]);
    for (const spec of specs) {
      assert.match(spec, /\.js\?v=15$/, `${file} imports ${spec}`);
    }
  }
});

test("service worker reloads install requests and does not ignore release queries", () => {
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.match(sw, /rennstrecke-v15/);
  assert.match(sw, /new Request\(url, \{ cache: "reload" \}\)/);
  assert.match(sw, /cache: "no-cache"/);
  assert.equal(sw.includes("ignoreSearch"), false);
  assert.match(sw, /js\/app\.js\?v=15/);
  assert.match(sw, /css\/app\.css\?v=15/);
  assert.match(sw, /reach-check/);
  assert.match(sw, /cache: "no-store"/);
  const app = fs.readFileSync(path.join(root, "js/app.js"), "utf8");
  assert.match(app, /updateViaCache: "none"/);
  assert.match(app, /pageshow/);
  assert.match(app, /event\.persisted/);
  assert.match(app, /visibilitychange/);
  const manifest = fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8");
  assert.match(manifest, /"start_url": "\.\/"/);
  assert.match(manifest, /"scope": "\.\/"/);
  assert.equal(manifest.includes('"id"'), false);
  assert.equal(app.includes("localStorage.clear"), false);
  assert.equal(app.includes("removeItem(\"rennstrecke-progress-v1\")"), false);
});
