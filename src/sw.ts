/// <reference lib="webworker" />
import { precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { CacheFirst, NetworkFirst, StaleWhileRevalidate } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';

declare const self: ServiceWorkerGlobalScope;

// Обязательная строка для кэширования ресурсов сборки
precacheAndRoute(self.__WB_MANIFEST);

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
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 дней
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
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 дней
            }),
        ],
    })
);

// Кэширование Supabase API (только GET запросы) — NetworkFirst
registerRoute(
    ({ url, request }) =>
        url.origin.includes('supabase.co') &&
        request.method === 'GET',
    new NetworkFirst({
        cacheName: 'supabase-api',
        networkTimeoutSeconds: 3,
        plugins: [
            new ExpirationPlugin({
                maxEntries: 100,
                maxAgeSeconds: 24 * 60 * 60, // 24 часа
            }),
        ],
    })
);

// Кэширование HTML страниц — NetworkFirst
registerRoute(
    ({ request }) => request.mode === 'navigate',
    new NetworkFirst({
        cacheName: 'pages',
        networkTimeoutSeconds: 3,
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