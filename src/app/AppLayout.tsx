import { NavLink, Outlet } from 'react-router-dom';
import ReminderManager from '../components/ReminderManager';

const nav = [
    { to: '/', label: 'Сегодня', icon: '☀️', end: true },
    { to: '/calendar', label: 'Календарь', icon: '📅' },
    { to: '/week', label: 'Неделя', icon: '🗓' },
    { to: '/month', label: 'Месяц', icon: '📆' },
    { to: '/year', label: 'Год', icon: '🎯' },
    { to: '/pomodoro', label: 'Pomodoro', icon: '🍅' },
    { to: '/stats', label: 'Статистика', icon: '📊' },
    { to: '/settings', label: 'Настройки', icon: '⚙️' },
    { to: '/help', label: 'Помощь', icon: '❓' },
    { to: '/series', label: 'Серии', icon: '🔁' },
];

export default function AppLayout() {
    return (
        <div className="flex h-full">
            {/* Добавили невидимый компонент для напоминаний */}
            <ReminderManager />

            {/* Боковое меню — десктоп */}
            <aside className="hidden md:flex md:flex-col w-56 border-r border-slate-200 bg-white p-4 gap-1">
                <div className="text-lg font-semibold px-2 py-3">⏱ Таймшит</div>
                {nav.map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        className={({ isActive }) =>
                            `flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${isActive
                                ? 'bg-slate-900 text-white'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`
                        }
                    >
                        <span>{item.icon}</span>
                        <span>{item.label}</span>
                    </NavLink>
                ))}
            </aside>

            {/* Контент */}
            <main className="flex-1 overflow-auto p-6 pb-20 md:pb-6">
                <Outlet />
            </main>

            {/* Нижний таб-бар — мобайл */}
            <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 flex justify-around py-2">
                {nav.slice(0, 5).map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        className={({ isActive }) =>
                            `flex flex-col items-center text-xs ${isActive ? 'text-slate-900' : 'text-slate-400'
                            }`
                        }
                    >
                        <span className="text-lg">{item.icon}</span>
                        {item.label}
                    </NavLink>
                ))}
            </nav>
        </div>
    );
}