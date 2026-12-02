// sw.js — DocketIQ's service worker: makes the site open with NO internet after one visit.
//
// Plain English:
//  • On first visit it saves the main pages and every code/style/font file they need.
//  • Pages: try the internet first (so you always get the newest version); if offline,
//    show the saved copy.
//  • Code files under /_next/static/ never change (their names change instead), so they are
//    served straight from the saved copy.
//  • Requests to other websites (e.g. the Supabase database) are never touched, so Live mode
//    stays live and the app's own Demo-mode fallback decides what to do when offline.

const VERSION = "docketiq-v1";
const PAGES = ["/", "/app/list", "/app/register", "/app/insights", "/login", "/about", "/case/DLSA-KHD-26-1418"];
const EXTRA = ["/sample-cases.csv", "/manifest.webmanifest", "/icon/192", "/icon/512"];

/** Find every /_next/static file referenced by a page's HTML. */
function assetsIn(html) {
  const found = new Set();
  for (const m of html.matchAll(/\/_next\/static\/[^"'\s)\\]+/g)) found.add(m[0]);
  return [...found];
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION);
      for (const url of PAGES) {
        try {
          const res = await fetch(url, { cache: "reload" });
          if (!res.ok) continue;
          await cache.put(url, res.clone());
          const html = await res.text();
          await Promise.all(assetsIn(html).map((a) => cache.add(a).catch(() => {})));
        } catch {
          /* offline during install: the next visit will try again */
        }
      }
      await Promise.all(EXTRA.map((u) => cache.add(u).catch(() => {})));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== VERSION) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

/** Give up on the network after `ms` so an offline-but-"connected" Wi-Fi doesn't hang. */
function timeout(ms) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms));
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase and other sites: untouched

  // Code, styles, fonts: saved copy first (these files never change).
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) caches.open(VERSION).then((c) => c.put(req, res.clone()));
            return res;
          }),
      ),
    );
    return;
  }

  // Pages and in-app navigation data: internet first, saved copy when offline.
  const isPage = req.mode === "navigate";
  const isNavData = req.headers.get("RSC") === "1" || url.searchParams.has("_rsc");
  if (isPage || isNavData || PAGES.includes(url.pathname) || EXTRA.includes(url.pathname)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(VERSION);
        try {
          const res = await Promise.race([fetch(req), timeout(4000)]);
          if (res.ok) cache.put(req, res.clone());
          return res;
        } catch {
          const hit = (await cache.match(req)) || (await cache.match(url.pathname, { ignoreSearch: true }));
          if (hit) return hit;
          if (isPage && url.pathname.startsWith("/case/")) {
            // Every litigant page uses the same shell; it reads the case number from the address.
            const shell = await cache.match("/case/DLSA-KHD-26-1418");
            if (shell) return shell;
          }
          if (isPage) {
            const fallback = (await cache.match("/app/list")) || (await cache.match("/"));
            if (fallback) return fallback;
          }
          return new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } });
        }
      })(),
    );
  }
});
