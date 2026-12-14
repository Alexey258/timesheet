import { useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useTimerStore } from '../stores/timerStore';
import FloatingTimer from '../components/FloatingTimer';
import PomodoroModal from '../components/PomodoroModal';
import StopTimerModal from '../components/StopTimerModal';
import CommandPalette from '../components/CommandPalette';
import { supabase } from '../sync/supabaseClient';
import { db } from '../db/schema';
import ThemeToggle from '../components/ThemeToggle';
import { Home, Calendar, CalendarDays, CalendarRange, Target, Timer, BarChart2, FileText, HelpCircle, Settings } from 'lucide-react';

export default function AppLayout() {
    const tick = useTimerStore(state => state.tick);
    const navigate = useNavigate();
    const [email, setEmail] = useState<string | null>(null);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isPaletteOpen, setIsPaletteOpen] = useState(false);

    useEffect(() => {
        const interval = setInterval(() => tick(), 1000);
        return () => clearInterval(interval);
    }, [tick]);

    useEffect(() => {
        supabase.auth.getUser().then(({ data: { user } }) => {
            if (user?.email) setEmail(user.email);
        });
    }, []);

    // Глобальный шорткат Ctrl+K / Cmd+K
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                setIsPaletteOpen(true);
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, []);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        await db.tasks.clear();
        await db.goals.clear();
        await db.sessions.clear();
        await db.syncQueue.clear();
        await db.events.clear();
        await db.monthPlans.clear();
        await db.notes.clear();
        await db.directions.clear();
        navigate('/login');
    };

    const navItems = [
        { path: '/', label: 'Сегодня', icon: Home, index: true },
        { path: '/calendar', label: 'Календарь', icon: Calendar },
        { path: '/week', label: 'Неделя', icon: CalendarDays },
        { path: '/month', label: 'Месяц', icon: CalendarRange },
        { path: '/year', label: 'Год', icon: Target },
        { path: '/pomodoro', label: 'Помодоро', icon: Timer },
        { path: '/stats', label: 'Статистика', icon: BarChart2 },
        { path: '/notes', label: 'Заметки', icon: FileText },
        { path: '/help', label: 'Помощь', icon: HelpCircle },
        { path: '/settings', label: 'Настройки', icon: Settings },
    ];

    return (
        <div className="flex h-screen bg-transparent relative overflow-hidden transition-colors duration-300">
            {isMobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
                    onClick={() => setIsMobileMenuOpen(false)}
                ></div>
            )}

            <aside className={`
                fixed md:relative top-0 left-0 h-full w-64 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border-r border-slate-200/50 dark:border-slate-800/50 p-4 flex flex-col z-50 transition-transform duration-300 overflow-hidden
                ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
            `}>
                <div className="flex items-center justify-between mb-6 px-2 shrink-0">
                    <h1 className="text-xl font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                        <span>⏱</span> Таймшит
                    </h1>
                    <ThemeToggle />
                </div>

                <nav className="flex flex-col gap-1 overflow-y-auto overflow-x-hidden flex-1 px-2 custom-scrollbar">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.index}
                                onClick={() => setIsMobileMenuOpen(false)}
                                className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 ${isActive
                                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300 font-semibold shadow-sm'
                                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-200 font-medium'
                                    }`}
                            >
                                <Icon className="w-5 h-5 flex-shrink-0" />
                                <span className="truncate">{item.label}</span>
                            </NavLink>
                        );
                    })}
                </nav>

                <div className="mt-auto pt-4 border-t border-slate-200/50 dark:border-slate-800/50 shrink-0">
                    <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer group" onClick={handleLogout}>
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

            <main className="flex-1 flex flex-col h-full overflow-hidden relative">
                <header className="md:hidden bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-800/50 p-4 flex items-center justify-between sticky top-0 z-40">
                    <div className="flex items-center gap-4">
                        <button onClick={() => setIsMobileMenuOpen(true)} className="text-2xl text-slate-700 dark:text-slate-300">☰</button>
                        <h1 className="text-lg font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                            <span>⏱</span> Таймшит
                        </h1>
                    </div>
                    <ThemeToggle />
                </header>

                <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
                    <div className="mx-auto max-w-7xl w-full h-full">
                        <Outlet />
                    </div>
                </div>
            </main>

            <FloatingTimer />
            <PomodoroModal />
            <StopTimerModal />

            <CommandPalette isOpen={isPaletteOpen} onClose={() => setIsPaletteOpen(false)} />
        </div>
    );
}