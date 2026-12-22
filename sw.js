/* CAVE service worker: uygulama internetsiz de açılır.
   Sayfa (index.html) önce ağdan istenir, olmazsa önbellekten gelir; diğer dosyalar önbellekten gelir.
   SURUM her yayında yayin.js tarafından değiştirilir, eski önbellek silinir. */
const SURUM = "20261222103833";
const ONBELLEK = "cave-" + SURUM;
const TEMEL = ["./", "index.html", "manifest.webmanifest", "araba/garaj.js?v=5", "araba/dekor.js", "icons/icon-192.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(ONBELLEK).then((c) => c.addAll(TEMEL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== ONBELLEK).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  if (r.mode === "navigate") {
    e.respondWith(fetch(r).then((res) => { const k = res.clone(); caches.open(ONBELLEK).then((c) => c.put("index.html", k)); return res; })
      .catch(() => caches.match("index.html")));
    return;
  }
  e.respondWith(caches.match(r).then((hit) => hit || fetch(r).then((res) => {
    if (res.ok) { const k = res.clone(); caches.open(ONBELLEK).then((c) => c.put(r, k)); }
    return res;
  })));
});
