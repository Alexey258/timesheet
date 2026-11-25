import { useEffect } from 'react';
import { db } from '../db/schema';
import { useLiveQuery } from 'dexie-react-hooks';

export default function ReminderManager() {
    // Запрашиваем у браузера разрешение на уведомления при первом запуске
    useEffect(() => {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }, []);

    // Загружаем события на сегодня
    const today = new Date().toISOString().split('T')[0];
    const events = useLiveQuery(
        () => db.events.where('date').equals(today).toArray()
    ) || [];

    useEffect(() => {
        // Проверяем каждую минуту
        const interval = setInterval(() => {
            if (Notification.permission !== 'granted') return;

            const now = new Date();
            const currentHour = now.getHours();
            const currentMin = now.getMinutes();

            events.forEach(ev => {
                if (!ev.timeStart) return; // Если время не указано, не напоминаем (пока)

                const [evHour, evMin] = ev.timeStart.split(':').map(Number);

                // Считаем разницу в минутах
                const diffMins = (evHour * 60 + evMin) - (currentHour * 60 + currentMin);

                // Если до события осталось 15 минут (или 0 минут - прямо сейчас)
                if (diffMins === 15 || diffMins === 0) {
                    // Проверяем, не показывали ли мы уже это уведомление (защита от спама)
                    const notificationKey = `notified_${ev.id}_${ev.timeStart}`;
                    if (!sessionStorage.getItem(notificationKey)) {

                        new Notification('Напоминание о событии', {
                            body: diffMins === 0 ? `Сейчас: ${ev.title}` : `Через 15 минут: ${ev.title} (${ev.timeStart})`,
                            icon: '/vite.svg' // Иконка вкладки
                        });

                        // Запоминаем, что показали
                        sessionStorage.setItem(notificationKey, 'true');
                    }
                }
            });
        }, 60000); // 60000 мс = 1 минута

        return () => clearInterval(interval);
    }, [events]);

    // Это невидимый компонент, он ничего не рисует на экране
    return null;
}