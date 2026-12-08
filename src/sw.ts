/// <reference lib="webworker" />
import { precacheAndRoute, cleanupOutdatedCaches, matchPrecache } from "workbox-precaching";
import { registerRoute, NavigationRoute, setCatchHandler } from "workbox-routing";
import { NetworkFirst, StaleWhileRevalidate } from "workbox-strategies";
import { ExpirationPlugin } from "workbox-expiration";
import { CacheableResponsePlugin } from "workbox-cacheable-response";

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<{ url: string; revision: string | null }> };

// Silence Workbox dev logging (noisy "Router is responding to..." spam)
(self as unknown as { __WB_DISABLE_DEV_LOGS: boolean }).__WB_DISABLE_DEV_LOGS = true;

// Precache build assets
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

// Offline fallback for navigation
const navigationHandler = new NetworkFirst({
  cacheName: "navigation-cache",
  plugins: [new CacheableResponsePlugin({ statuses: [200] })],
});
registerRoute(new NavigationRoute(navigationHandler, { denylist: [/^\/api\//, /^\/functions\//] }));

// Runtime caches (mirror vite.config workbox.runtimeCaching)
registerRoute(
  /^https:\/\/a7\.alhastream\.com\/.*/i,
  new NetworkFirst({
    cacheName: "azuracast-api-cache",
    networkTimeoutSeconds: 5,
    plugins: [new ExpirationPlugin({ maxEntries: 10, maxAgeSeconds: 300 }), new CacheableResponsePlugin({ statuses: [0, 200] })],
  }),
);
registerRoute(
  /^http:\/\/a7\.alhastream\.com:81\/.*/i,
  new NetworkFirst({
    cacheName: "azuracast-api-cache-http",
    networkTimeoutSeconds: 5,
    plugins: [new ExpirationPlugin({ maxEntries: 10, maxAgeSeconds: 300 }), new CacheableResponsePlugin({ statuses: [0, 200] })],
  }),
);
registerRoute(
  /^https:\/\/voksradio\.com\/wp-json\/wp\/v2\/notification.*/i,
  new StaleWhileRevalidate({
    cacheName: "wp-notification-cache",
    plugins: [new ExpirationPlugin({ maxEntries: 20, maxAgeSeconds: 60 }), new CacheableResponsePlugin({ statuses: [0, 200] })],
  }),
);
registerRoute(
  /^https:\/\/voksradio\.com\/wp-json\/.*/i,
  new StaleWhileRevalidate({
    cacheName: "wordpress-api-cache",
    plugins: [new ExpirationPlugin({ maxEntries: 100, maxAgeSeconds: 86400 }), new CacheableResponsePlugin({ statuses: [0, 200] })],
  }),
);

// Never let a cache miss + network failure reject the FetchEvent (avoids the
// "no-response / promise was rejected" flood). Return a graceful fallback instead.
setCatchHandler(async ({ request }) => {
  if (request.destination === "document") {
    const offline = await matchPrecache("/offline.html");
    if (offline) return offline;
  }
  return new Response(JSON.stringify({ offline: true }), {
    status: 503,
    headers: { "Content-Type": "application/json" },
  });
});

// Push notifications
self.addEventListener("push", (event) => {
  const data = (() => {
    try {
      return event.data?.json() ?? { title: "Voks Next", body: event.data?.text() ?? "Update baru dari Voks Next" };
    } catch {
      return { title: "Voks Next", body: event.data?.text() ?? "Update baru" };
    }
  })();
  const title = (data.title as string) ?? "Voks Next";
  const options = {
    body: (data.body as string) ?? (data.message as string) ?? "",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    data: { url: (data.url as string) ?? (data.deep_link as string) ?? "/" },
    tag: (data.tag as string) ?? "voks-push",
    vibrate: [200, 100, 200],
  } as unknown as NotificationOptions & { data?: { url?: string } };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawUrl = (event.notification.data as { url?: string } | undefined)?.url ?? "/";
  const safeUrl = (() => {
    try {
      const parsed = new URL(rawUrl, self.location.origin);
      return parsed.origin === self.location.origin ? `${parsed.pathname}${parsed.search}${parsed.hash}` : "/";
    } catch {
      return "/";
    }
  })();
  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const c of allClients) {
        if (c.url.includes(self.location.origin) && "focus" in c) {
          const wc = c as WindowClient;
          if ("navigate" in wc) await wc.navigate(safeUrl);
          return wc.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(safeUrl);
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});
