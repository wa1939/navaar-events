/// <reference types="vite-plugin-pwa/client" />
/**
 * Navaar service worker
 * --------------------
 * 1. Offline app shell — every built asset is precached by Workbox (the manifest
 *    is injected at build time by vite-plugin-pwa's injectManifest strategy).
 * 2. Web Push — notifications sent by the `send-push-notification` Edge Function.
 * 3. Notification clicks — focus an existing app window and navigate it, or open one.
 *
 * Payload contract (JSON sent by the server):
 *   { title, body, icon?, badge?, image?, tag?, url?, dir?, lang?,
 *     requireInteraction?, vibrate?, data? }
 */
import { precacheAndRoute, matchPrecache } from "workbox-precaching";
import { registerRoute, NavigationRoute } from "workbox-routing";
import { CacheableResponsePlugin } from "workbox-cacheable-response";
import { NetworkFirst } from "workbox-strategies";

declare let self: ServiceWorkerGlobalScope;

// --- 1. Offline app shell ------------------------------------------------------------
// NOTE: `self.__WB_MANIFEST` must appear exactly once — Workbox injects the precache list here.
const manifestEntries: Array<string | { url: string; revision?: string | null }> = self.__WB_MANIFEST;
precacheAndRoute(manifestEntries);

// App navigation (SPA routes) → network first, fall back to the precached shell (index.html).
const pageStrategy = new NetworkFirst({
  cacheName: 'navaar-pages',
  networkTimeoutSeconds: 4,
  plugins: [new CacheableResponsePlugin({ statuses: [200] })],
});
registerRoute(
  new NavigationRoute(
    async ({ event, request }) => {
      try {
        return await pageStrategy.handle({ event, request });
      } catch {
        // Precache entries are stored with a revision query key — use Workbox's matcher, not caches.match().
        return (await matchPrecache('/index.html')) || Response.error();
      }
    },
    {
      // Never intercept auth callbacks or the Supabase API — they must reach the network.
      denylist: [/^\/auth\//],
    },
  ),
);

// --- 2. Push ------------------------------------------------------------------------
self.addEventListener('push', (event) => {
  let payload: Record<string, any> = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: event.data ? event.data.text() : 'Navaar' };
  }

  const options: NotificationOptions & { image?: string; timestamp?: number; vibrate?: number[] } = {
    body: payload.body || '',
    icon: payload.icon || '/notification-icon.png',
    badge: payload.badge || '/icons/badge-96.png',
    image: payload.image,
    tag: payload.tag || 'navaar-notif',
    data: { url: payload.url || '/notifications', ...(payload.data || {}) },
    dir: payload.dir || 'auto',
    lang: payload.lang || 'ar',
    requireInteraction: !!payload.requireInteraction,
    vibrate: payload.vibrate || [120, 60, 120],
    timestamp: Date.now(),
  };

  event.waitUntil(self.registration.showNotification(payload.title || 'Navaar', options as NotificationOptions));
});

// --- 3. Notification click ---------------------------------------------------------
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/notifications';

  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of allClients) {
        const url = new URL(client.url);
        if (url.origin === self.location.origin) {
          try { await (client as WindowClient).focus(); } catch { /* focus may be rejected without a user gesture */ }
          if ('navigate' in client) {
            try { await (client as NavigateableClient).navigate(targetUrl); } catch { /* older browsers */ }
          }
          return;
        }
      }
      await self.clients.openWindow(targetUrl);
    })(),
  );
});

interface NavigateableClient extends WindowClient {
  navigate(url: string): Promise<WindowClient | null>;
}
