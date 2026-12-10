// Amani Khalil Admin & Offline PWA Service Worker
const SW_VERSION = "v3";
const SHELL_CACHE = `amani-shell-${SW_VERSION}`;
const PAGES_CACHE = `amani-pages-${SW_VERSION}`;
const ASSETS_CACHE = `amani-assets-${SW_VERSION}`;

const PRECACHE_SHELL_URLS = [
  "/offline",
  "/manifest.webmanifest",
  "/site-icon.png",
  "/ak-monogram-hd.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

const ADMIN_ROUTES_TO_PRECACHE = [
  "/admin",
  "/admin/bookings",
  "/admin/calendar",
  "/admin/services",
  "/admin/invoices",
  "/admin/customers",
  "/admin/content",
  "/admin/blog",
  "/admin/settings",
];

const PUBLIC_ROUTES_TO_PRECACHE = ["/", "/services", "/book"];

const ALL_CACHES = [SHELL_CACHE, PAGES_CACHE, ASSETS_CACHE];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_SHELL_URLS.map((url) =>
            fetch(url, { cache: "reload" })
              .then((res) => {
                if (res && res.ok) return cache.put(url, res);
              })
              .catch(() => {})
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !ALL_CACHES.includes(key))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isCacheablePageResponse(requestUrl, response) {
  if (!response || response.status !== 200) return false;
  // Never cache a redirect to /admin/login as an authenticated admin page
  const reqPath = new URL(requestUrl).pathname;
  if (
    reqPath.startsWith("/admin") &&
    reqPath !== "/admin/login" &&
    response.url &&
    new URL(response.url).pathname === "/admin/login"
  ) {
    return false;
  }
  const contentType = response.headers.get("content-type") || "";
  return (
    contentType.includes("text/html") ||
    contentType.includes("text/x-component")
  );
}

async function precacheRoutes(routes) {
  const cache = await caches.open(PAGES_CACHE);
  let cachedCount = 0;

  // Fetch sequentially so background precaching never saturates mobile bandwidth
  for (const route of routes) {
    try {
      const res = await fetch(route, {
        credentials: "include",
        headers: { Accept: "text/html" },
      });
      if (isCacheablePageResponse(new URL(route, self.location.origin).href, res)) {
        await cache.put(route, res.clone());
        cachedCount += 1;
      }
    } catch {
      // Ignore individual failures when offline or unauthenticated
    }
  }

  return cachedCount;
}

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || typeof data !== "object") return;

  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }

  if (data.type === "PRECACHE_ADMIN_ROUTES") {
    event.waitUntil(
      (async () => {
        const routes = [
          ...ADMIN_ROUTES_TO_PRECACHE,
          ...PUBLIC_ROUTES_TO_PRECACHE,
        ];
        const cachedCount = await precacheRoutes(routes);
        const clients = await self.clients.matchAll({ type: "window" });
        clients.forEach((client) => {
          client.postMessage({
            type: "PRECACHE_COMPLETE",
            cachedCount,
            timestamp: new Date().toISOString(),
          });
        });
      })()
    );
  }
});

async function networkFirstWithTimeout(request, cacheName, timeoutMs = 2500) {
  const cache = await caches.open(cacheName);
  const url = new URL(request.url);
  const normalizedKey = url.pathname;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const networkResponse = await fetch(request, {
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (isCacheablePageResponse(request.url, networkResponse)) {
      cache.put(normalizedKey, networkResponse.clone());
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch {
    const cachedExact =
      (await cache.match(request)) || (await cache.match(normalizedKey));
    if (cachedExact) return cachedExact;

    // Fallback for admin routes: serve cached /admin/bookings or /admin shell
    if (url.pathname.startsWith("/admin")) {
      const adminFallback =
        (await cache.match("/admin/bookings")) ||
        (await cache.match("/admin"));
      if (adminFallback) return adminFallback;
    }

    const offlinePage = await caches.match("/offline");
    if (offlinePage) return offlinePage;

    return new Response(
      "<!doctype html><html lang='ar' dir='rtl'><body style='font-family:sans-serif;padding:2rem;text-align:center'><h1>لا يوجد اتصال بالإنترنت</h1><p>افتحي لوحة التحكم مرة واحدة مع الإنترنت لتفعيل العمل الكامل بدون إنترنت.</p></body></html>",
      { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }
}

async function cacheFirstAsset(request) {
  const cache = await caches.open(ASSETS_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response && (response.ok || response.type === "opaque")) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response("", { status: 504 });
  }
}

async function staleWhileRevalidateAsset(request) {
  const cache = await caches.open(ASSETS_CACHE);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((response) => {
      if (response && (response.ok || response.type === "opaque")) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);

  if (cached) return cached;
  const networkResponse = await networkPromise;
  return networkResponse || new Response("", { status: 504 });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never intercept Supabase, API routes, or analytics
  if (
    url.pathname.startsWith("/api/") ||
    url.hostname.includes("supabase.co") ||
    url.hostname.includes("clarity.ms") ||
    url.hostname.includes("vercel-insights")
  ) {
    return;
  }

  // Google Fonts & Material Symbols -> stale-while-revalidate for offline typography
  if (
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com"
  ) {
    event.respondWith(staleWhileRevalidateAsset(request));
    return;
  }

  // Only handle same-origin requests beyond fonts
  if (url.origin !== self.location.origin) return;

  // Next.js immutable static chunks -> cache-first
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirstAsset(request));
    return;
  }

  // Local images, icons, fonts -> stale-while-revalidate
  if (
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/gallery/") ||
    /\.(?:png|jpg|jpeg|webp|svg|ico|woff2?|ttf)$/i.test(url.pathname)
  ) {
    event.respondWith(staleWhileRevalidateAsset(request));
    return;
  }

  // Next.js App Router RSC payload requests (client-side navigation)
  if (request.headers.get("RSC") === "1") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(PAGES_CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return new Response("", { status: 503 });
        })
    );
    return;
  }

  // Full page navigations -> network-first with offline cache fallback
  if (request.mode === "navigate") {
    event.respondWith(networkFirstWithTimeout(request, PAGES_CACHE));
  }
});
