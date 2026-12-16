/// <reference lib="webworker" />
import { precacheAndRoute, createHandlerBoundToURL } from 'workbox-precaching';
import { registerRoute, NavigationRoute } from 'workbox-routing';
import { CacheFirst, NetworkFirst, StaleWhileRevalidate } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';

declare const self: ServiceWorkerGlobalScope;

// Обязательная строка для кэширования ресурсов сборки
precacheAndRoute(self.__WB_MANIFEST);

// SPA-навигация: все navigate-запросы отдаём из precached index.html
registerRoute(
    new NavigationRoute(createHandlerBoundToURL('/index.html'), {
        denylist: [/^\/api\//, /^\/supabase\//],
    })
);

// Кэширование статики (CSS, JS, шрифты) — StaleWhileRevalidate
registerRoute(
    ({ request }) =>
        request.destination === 'style' ||
        request.destination === 'script' ||
        request.destination === 'font',
    new StaleWhileRevalidate({
        cacheName: 'static-assets',
        plugins: [
            new ExpirationPlugin({
                maxEntries: 60,
                maxAgeSeconds: 30 * 24 * 60 * 60,
            }),
        ],
    })
);

// Кэширование изображений — CacheFirst
registerRoute(
    ({ request }) => request.destination === 'image',
    new CacheFirst({
        cacheName: 'images',
        plugins: [
            new ExpirationPlugin({
                maxEntries: 60,
                maxAgeSeconds: 30 * 24 * 60 * 60,
            }),
        ],
    })
);

// Кэширование Supabase API (только GET, кроме /auth/v1/) — NetworkFirst
// TTL 60 секунд, чтобы старые пустые ответы не жили долго
registerRoute(
    ({ url, request }) =>
        url.origin.includes('supabase.co') &&
        request.method === 'GET' &&
        !url.pathname.startsWith('/auth/v1/'),
    new NetworkFirst({
        cacheName: 'supabase-api',
        networkTimeoutSeconds: 3,
        plugins: [
            new ExpirationPlugin({
                maxEntries: 100,
                maxAgeSeconds: 60,
            }),
        ],
    })
);

// Обработка входящего Push
self.addEventListener('push', (event: PushEvent) => {
    if (!event.data) return;

    const payload = event.data.json();
    const options = {
        body: payload.body || 'Новое уведомление',
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        data: { url: payload.url || '/' }
    };

    event.waitUntil(
        self.registration.showNotification(payload.title || 'Таймшит', options)
    );
});

// Клик по уведомлению — открываем приложение
self.addEventListener('notificationclick', (event: NotificationEvent) => {
    event.notification.close();
    const url = (event.notification.data as any)?.url || '/';

    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
            for (const client of clientList) {
                if ('focus' in client) return client.focus();
            }
            return self.clients.openWindow(url);
        })
    );
});