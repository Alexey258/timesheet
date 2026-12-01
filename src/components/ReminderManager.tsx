import { useEffect, useState } from 'react';
import { db, type Event } from '../db/schema';
import { useLiveQuery } from 'dexie-react-hooks';

export default function ReminderManager() {
    const [reminders, setReminders] = useState<string[]>([]);

    // Получаем события на сегодня
    const today = new Date().toLocaleDateString('sv-SE');
    const todayEvents = useLiveQuery(
        () => db.events.where('date').equals(today).filter(e => !e.deletedAt).toArray()
    ) || [];

    useEffect(() => {
        // Проверяем каждую минуту, не пора ли напомнить
        const interval = setInterval(() => {
            const now = new Date();
            const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

            todayEvents.forEach((ev: Event) => {
                if (ev.time === currentTime) {
                    const msg = `Напоминание: ${ev.title}`;
                    setReminders(prev => [...prev, msg]);

                    // Показываем системное уведомление, если разрешено
                    if (Notification.permission === 'granted') {
                        new Notification('Таймшит', { body: msg });
                    }
                }
            });
        }, 60000); // Раз в минуту

        return () => clearInterval(interval);
    }, [todayEvents]);

    return (
        <div className="fixed top-4 right-4 z-50 flex flex-col gap-2">
            {reminders.map((msg, idx) => (
                <div key={idx} className="bg-white border-l-4 border-indigo-500 p-4 rounded shadow-lg animate-in slide-in-from-right">
                    {msg}
                    <button onClick={() => setReminders(prev => prev.filter((_, i) => i !== idx))} className="ml-4 text-slate-400 hover:text-slate-700">✕</button>
                </div>
            ))}
        </div>
    );
}