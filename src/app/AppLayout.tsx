import { useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useTimerStore } from '../stores/timerStore';
import FloatingTimer from '../components/FloatingTimer';
import PomodoroModal from '../components/PomodoroModal';
import PushSubscriber from '../components/PushSubscriber'; // <--- ДОБАВИЛИ ИМПОРТ
import { supabase } from '../sync/supabaseClient';
import { db } from '../db/schema';

export default function AppLayout() {
    const tick = useTimerStore(state => state.tick);
    const navigate = useNavigate();
    const [email, setEmail] = useState<string | null>(null);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    useEffect(() => {
        const interval = setInterval(() => tick(), 1000);
        return () => clearInterval(interval);
    }, [tick]);

    useEffect(() => {
        supabase.auth.getUser().then(({ data: { user } }) => {
            if (user?.email) setEmail(user.email);
        });
    }, []);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        await db.tasks.clear();
        await db.goals.clear();
        await db.sessions.clear();
        await db.syncQueue.clear();
        navigate('/login');
    };

    const navItems = [
        { path: '/', label: '☀️ Сегодня', index: true },
        { path: '/calendar', label: '📅 Календарь' },
        { path: '/week', label: '🗓 Неделя' },
        { path: '/month', label: '📅 Месяц' },
        { path: '/year', label: '🎯 Год' },
        { path: '/pomodoro', label: '🍅 Помодоро' },
        { path: '/stats', label: '📊 Статистика' },
        { path: '/help', label: '❓ Помощь' },
        { path: '/settings', label: '⚙️ Настройки' },
    ];

    return (
        <div className="flex h-screen bg-slate-50 relative overflow-hidden">

            {/* Затемнение фона на мобилке при открытом меню */}
            {isMobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 md:hidden"
                    onClick={() => setIsMobileMenuOpen(false)}
                ></div>
            )}

            {/* Боковое меню */}
            <aside className={`
                fixed md:relative top-0 left-0 h-full w-64 bg-white border-r border-slate-200 p-4 flex flex-col z-50 transition-transform duration-300
                ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
            `}>
                <h1 className="text-xl font-bold mb-4 flex items-center gap-2 px-2">
                    <span>⏱</span> Таймшит
                </h1>

                <nav className="flex flex-col gap-1 overflow-y-auto flex-1">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.index}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className={({ isActive }) => `p-2 rounded-lg transition-colors ${isActive ? 'bg-slate-900 text-white shadow-sm' : 'hover:bg-slate-100 text-slate-700'}`}
                        >
                            {item.label}
                        </NavLink>
                    ))}
                </nav>

                <div className="mt-auto pt-4 border-t border-slate-100">
                    <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer group" onClick={handleLogout}>
                        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold flex-shrink-0">
                            {email ? email[0].toUpperCase() : '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate" title={email || ''}>
                                {email || 'Загрузка...'}
                            </p>
                            <p className="text-xs text-slate-400 group-hover:text-red-500 transition-colors">
                                Выйти
                            </p>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Контентная часть */}
            <main className="flex-1 flex flex-col h-full overflow-hidden">
                {/* Мобильная шапка с кнопкой меню */}
                <header className="md:hidden bg-white border-b border-slate-200 p-4 flex items-center gap-4">
                    <button onClick={() => setIsMobileMenuOpen(true)} className="text-2xl text-slate-700">
                        ☰
                    </button>
                    <h1 className="text-lg font-bold flex items-center gap-2">
                        <span>⏱</span> Таймшит
                    </h1>
                </header>

                <div className="flex-1 overflow-y-auto p-4 md:p-8">
                    <div className="mx-auto max-w-4xl w-full">
                        <Outlet />
                    </div>
                </div>
            </main>

            <FloatingTimer />
            <PushSubscriber />
            <PomodoroModal />
        </div>
    );
}