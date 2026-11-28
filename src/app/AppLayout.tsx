import { useEffect } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { useTimerStore } from '../stores/timerStore';
import FloatingTimer from '../components/FloatingTimer';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { materializeSeries } from '../domain/recurrence';

export default function AppLayout() {
    const tick = useTimerStore(state => state.tick);

    // 1. Глобальный тик таймера (раз в секунду)
    useEffect(() => {
        const interval = setInterval(() => {
            tick();
        }, 1000);
        return () => clearInterval(interval);
    }, [tick]);

    // 2. Автогенерация повторяющихся задач
    const seriesList = useLiveQuery(() => db.recurringSeries.toArray()) || [];

    useEffect(() => {
        const generateRecurringTasks = async () => {
            const today = new Date();
            for (const series of seriesList) {
                // При каждом запуске генерируем задачи на 7 дней вперед от сегодня
                await materializeSeries(series, today, 30);
            }
        };
        if (seriesList.length > 0) {
            generateRecurringTasks();
        }
    }, [seriesList.length]);

    return (
        <div className="flex h-screen bg-slate-50 relative">
            {/* Боковое меню */}
            <aside className="w-64 bg-white border-r border-slate-200 p-4 flex flex-col gap-2 z-10">
                <h1 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <span>⏱</span> Таймшит
                </h1>

                <NavLink to="/" className={({ isActive }) => `p-2 rounded-lg ${isActive ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}>☀️ Сегодня</NavLink>
                <NavLink to="/calendar" className={({ isActive }) => `p-2 rounded-lg ${isActive ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}>📅 Календарь</NavLink>
                <NavLink to="/week" className={({ isActive }) => `p-2 rounded-lg ${isActive ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}>🗓 Неделя</NavLink>
                <NavLink to="/month" className={({ isActive }) => `p-2 rounded-lg ${isActive ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}>📅 Месяц</NavLink>
                <NavLink to="/year" className={({ isActive }) => `p-2 rounded-lg ${isActive ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}>🎯 Год</NavLink>
                <NavLink to="/pomodoro" className={({ isActive }) => `p-2 rounded-lg ${isActive ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}>🍅 Помодоро</NavLink>
                <NavLink to="/stats" className={({ isActive }) => `p-2 rounded-lg ${isActive ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}>📊 Статистика</NavLink>
                <NavLink to="/settings" className={({ isActive }) => `p-2 rounded-lg ${isActive ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}>⚙️ Настройки</NavLink>
                <NavLink to="/help" className={({ isActive }) => `p-2 rounded-lg ${isActive ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}>❓ Помощь</NavLink>
            </aside>

            {/* Контентная часть */}
            <main className="flex-1 overflow-y-auto p-8">
                <Outlet />
            </main>

            {/* Плавающий мини-таймер (всегда поверх всего) */}
            <FloatingTimer />
        </div>
    );
}