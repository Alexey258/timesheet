import { useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useTimerStore } from '../stores/timerStore';
import FloatingTimer from '../components/FloatingTimer';
import PomodoroModal from '../components/PomodoroModal';
import { supabase } from '../sync/supabaseClient';
import { syncData } from '../sync/syncEngine';
import { db } from '../db/schema';
import ThemeToggle from '../components/ThemeToggle';
import OfflineIndicator from '../components/OfflineIndicator';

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

    // Автосинхронизация при восстановлении интернета
    useEffect(() => {
        const handleOnline = () => {
            console.log('🌐 Соединение восстановлено, синхронизируем...');
            syncData();
        };

        window.addEventListener('online', handleOnline);
        return () => window.removeEventListener('online', handleOnline);
    }, []);

    // Автосинхронизация при возврате в приложение
    useEffect(() => {
        const handleVisibility = () => {
            if (document.visibilityState === 'visible' && navigator.onLine) {
                console.log('👁️ Приложение стало видимым, синхронизируем...');
                syncData();
            }
        };

        document.addEventListener('visibilitychange', handleVisibility);
        return () => document.removeEventListener('visibilitychange', handleVisibility);
    }, []);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        await db.tasks.clear();
        await db.goals.clear();
        await db.sessions.clear();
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
        <div className="flex h-screen bg-slate-50 dark:bg-slate-950 relative overflow-hidden transition-colors duration-300">
            <OfflineIndicator />
            {/* Затемнение фона на мобилке при открытом меню */}
            {isMobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 md:hidden"
                    onClick={() => setIsMobileMenuOpen(false)}
                ></div>
            )}

            {/* Боковое меню */}
            <aside className={`
                fixed md:relative top-0 left-0 h-full w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4 flex flex-col z-50 transition-transform duration-300
                ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
            `}>
                {/* Шапка меню с логотипом и кнопкой темы */}
                <div className="flex items-center justify-between mb-4 px-2">
                    <h1 className="text-xl font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                        <span>⏱</span> Таймшит
                    </h1>
                    <ThemeToggle />
                </div>

                <nav className="flex flex-col gap-1 overflow-y-auto flex-1">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.index}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className={({ isActive }) => `p-2 rounded-lg transition-colors ${isActive
                                ? 'bg-slate-900 text-white dark:bg-indigo-600'
                                : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                                }`}
                        >
                            {item.label}
                        </NavLink>
                    ))}
                </nav>

                <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer group" onClick={handleLogout}>
                        <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-bold flex-shrink-0">
                            {email ? email[0].toUpperCase() : '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 dark:text-white truncate" title={email || ''}>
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
                <header className="md:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button onClick={() => setIsMobileMenuOpen(true)} className="text-2xl text-slate-700 dark:text-slate-300">
                            ☰
                        </button>
                        <h1 className="text-lg font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                            <span>⏱</span> Таймшит
                        </h1>
                    </div>
                    <ThemeToggle />
                </header>

                <div className="flex-1 overflow-y-auto p-4 md:p-8">
                    <div className="mx-auto max-w-4xl w-full">
                        <Outlet />
                    </div>
                </div>
            </main>

            <FloatingTimer />
            <PomodoroModal />
        </div>
    );
}