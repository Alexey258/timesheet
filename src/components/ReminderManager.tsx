import { useEffect } from 'react';
import { db } from '../db/schema';
import { useLiveQuery } from 'dexie-react-hooks';

export default function ReminderManager() {
    // Запрашиваем разрешение на уведомления
    useEffect(() => {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }, []);

    const today = new Date().toISOString().split('T')[0];

    // Загружаем события. Добавляем проверку, что db.events существует.
    const events = useLiveQuery(async () => {
        if (!db || !db.events) return [];
        return await db.events.where('date').equals(today).toArray();
    }) || [];

    useEffect(() => {
        const interval = setInterval(() => {
            if (Notification.permission !== 'granted') return;

            const now = new Date();
            const currentHour = now.getHours();
            const currentMin = now.getMinutes();

            events.forEach(ev => {
                if (!ev.timeStart) return;

                const [evHour, evMin] = ev.timeStart.split(':').map(Number);
                const diffMins = (evHour * 60 + evMin) - (currentHour * 60 + currentMin);

                if (diffMins === 15 || diffMins === 0) {
                    const notificationKey = `notified_${ev.id}_${ev.timeStart}`;
                    if (!sessionStorage.getItem(notificationKey)) {
                        new Notification('Напоминание', {
                            body: diffMins === 0 ? `Сейчас: ${ev.title}` : `Через 15 минут: ${ev.title}`,
                        });
                        sessionStorage.setItem(notificationKey, 'true');
                    }
                }
            });
        }, 60000);

        return () => clearInterval(interval);
    }, [events]);

    return null;
}