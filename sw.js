// Keeps the app usable offline. Only the app's own files, the two Excel libraries and the font are stored;
// the Google Sheet sync and anything else always go straight to the network. Error pages are never stored.
const CACHE = "stock-count-v20";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "icon-maskable-512.png"];
const LIBRARIES = [
  "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"
];
const isFont = url => url.startsWith("https://fonts.googleapis.com/") || url.startsWith("https://fonts.gstatic.com/");
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.add("index.html");   // the app itself must be stored, or this update waits for the next try
    await Promise.allSettled([...SHELL, ...LIBRARIES].map(u => cache.add(u)));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    // Remove older versions of this app's storage only, never storage of other apps on the same site.
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => /^stock-count-v\d+$/.test(k) && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = request.url.split("#")[0];
  const isPage = request.mode === "navigate" && url.startsWith(self.registration.scope);
  const own = SHELL.some(p => new URL(p, self.registration.scope).href === url.split("?")[0]);
  if (!isPage && !own && !LIBRARIES.includes(url) && !isFont(url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // Pages are always checked with the server (no 10-minute browser cache), so a new upload shows at the next start.
      let response = await fetch(isPage ? new Request(request.url, { cache: "no-cache", credentials: "same-origin" }) : request);
      if (isPage && response.redirected) response = new Response(await response.blob(), { status: response.status, statusText: response.statusText, headers: response.headers });
      if (response.ok || response.type === "opaque") {
        try { await cache.put(request, response.clone()); } catch (e) { /* storage full: the page still works */ }
      }
      return response;
    } catch (e) {
      const stored = await cache.match(request, { ignoreSearch: own || isPage });
      return stored || (isPage && await cache.match("index.html")) || Response.error();
    }
  })());
});
