/// <reference lib="webworker" />
import { precacheAndRoute } from 'workbox-precaching';

declare const self: ServiceWorkerGlobalScope;

// Обязательная строка для кэширования ресурсов
precacheAndRoute(self.__WB_MANIFEST);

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