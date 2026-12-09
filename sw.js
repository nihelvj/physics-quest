const CACHE_PREFIX = `physics-quest-pwa:${self.registration.scope}:`;
const CACHE_NAME = CACHE_PREFIX + "v2";
const APP_ROOT = new URL(self.registration.scope);
const APP_PAGE = new URL("index.html", APP_ROOT);
const APP_FILES = [APP_PAGE.href, ...["manifest.webmanifest", "icon-192.png", "icon-512.png"]
  .map(file => new URL(file, APP_ROOT).href)];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_FILES.map(url => new Request(url, {cache: "reload"})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key === "physics-quest-pwa-v1" ||
      (key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  url.search = "";
  // The app validates and stores the catalog. Let each request reach the network.
  if (url.href === APP_ROOT.href || url.href === APP_PAGE.href) {
    event.respondWith(loadAppPage(request));
  } else if (APP_FILES.includes(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(url.href)) || fetch(request);
    })());
  }
});

async function loadAppPage(request) {
  let response;
  try {
    response = await fetch(request, {cache: "no-cache"});
  } catch {}
  const cache = await caches.open(CACHE_NAME);
  if (response?.ok) {
    try {
      await cache.put(APP_PAGE.href, response.clone());
    } catch {}
    return response;
  }
  return (await cache.match(APP_PAGE.href)) || response || Response.error();
}
