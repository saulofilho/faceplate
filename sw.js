// Made by pwa-kit/build.mjs: do not edit by hand. Run it again after adding, removing or renaming files.
// Online, the site always wins and the stored copy is refreshed. Offline, or when a page takes over 4 s, the stored copy opens.
const PREFIX = "faceplate-offline-", CACHE = PREFIX + "46de3cdedea7";
const FILES = [
 "assets/fonts/fonts.css",
 "assets/fonts/jost-600-latin-ext.woff2",
 "assets/fonts/jost-600-latin.woff2",
 "assets/fonts/londrina-solid-400-latin.woff2",
 "assets/fonts/londrina-solid-900-latin.woff2",
 "assets/fonts/overpass-400-latin-ext.woff2",
 "assets/fonts/overpass-400-latin.woff2",
 "assets/icon.svg",
 "css/site.css",
 "icons/180.png",
 "icons/192.png",
 "icons/512.png",
 "icons/mask.png",
 "./",
 "js/audio.js",
 "js/chain.js",
 "js/face.js",
 "js/ink-layout.js",
 "js/ink.js",
 "js/kit.js",
 "js/page.js",
 "js/panels/console.js",
 "js/panels/equalizer.js",
 "js/panels/index.js",
 "js/panels/receiver.js",
 "js/panels/scales.js",
 "js/panels/voice.js",
 "js/stage.js",
 "js/state.js",
 "manifest.webmanifest",
 "pwa.js",
 "vendor/three/environments/RoomEnvironment.js",
 "vendor/three/three.module.min.js"
];
const ours = new Set(FILES.map((f) => new URL(f, self.registration.scope).href));
const stored = new Set(); // pages opened from the stored copy keep using it, so two versions never mix

self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE)
  .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))))
  .then(() => self.skipWaiting())));

// Other projects share this address: only delete old copies of this one.
self.addEventListener("activate", (e) => e.waitUntil(caches.keys()
  .then((names) => Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n))))
  .then(() => self.clients.claim())));

self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url), key = u.origin + u.pathname.replace(/index\.html$/, "");
  if (e.request.method === "GET" && ours.has(key)) e.respondWith(answer(e, key));
});

async function answer(e, key) {
  const cache = await caches.open(CACHE), copy = () => cache.match(key, { ignoreVary: true });
  if (stored.has(e.clientId)) { const r = await copy(); if (r) return r; }
  const net = fetch(e.request).then((r) => {
    if (r.status === 200) { const c = r.clone(); e.waitUntil(cache.put(key, c).catch(() => {})); }
    return r;
  });
  const page = e.request.mode === "navigate";
  try {
    return await (page ? Promise.race([net, new Promise((_, no) => setTimeout(no, 4000, new Error("slow")))]) : net);
  } catch (err) {
    const r = await copy();
    if (!r) return net;
    net.catch(() => {});
    if (page && e.resultingClientId) stored.add(e.resultingClientId);
    return r;
  }
}
