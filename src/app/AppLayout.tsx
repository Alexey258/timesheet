import { useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTimerStore } from '../stores/timerStore';
import { useSyncStore } from '../stores/syncStore';
import { scheduleSync } from '../sync/syncEngine';
import FloatingTimer from '../components/FloatingTimer';
import PomodoroModal from '../components/PomodoroModal';
import StopTimerModal from '../components/StopTimerModal';
import CommandPalette from '../components/CommandPalette';
import { supabase } from '../sync/supabaseClient';
import { db } from '../db/schema';
import ThemeToggle from '../components/ThemeToggle';
import { Home, Calendar, CalendarDays, CalendarRange, Target, Timer, BarChart2, FileText, HelpCircle, Settings, MoreHorizontal } from 'lucide-react';

export default function AppLayout() {
    const tick = useTimerStore(state => state.tick);
    const navigate = useNavigate();
    const location = useLocation();
    const [email, setEmail] = useState<string | null>(null);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isPaletteOpen, setIsPaletteOpen] = useState(false);

    const isSyncing = useSyncStore(s => s.isSyncing);
    const syncError = useSyncStore(s => s.syncError);
    const lastSyncAt = useSyncStore(s => s.lastSyncAt);

    useEffect(() => {
        const interval = setInterval(() => tick(), 1000);
        return () => clearInterval(interval);
    }, [tick]);

    useEffect(() => {
        supabase.auth.getUser().then(({ data: { user } }) => {
            if (user?.email) setEmail(user.email);
        });
    }, []);

    useEffect(() => {
        let lastVisibilitySync = 0;
        const handleOnline = () => scheduleSync(500, { force: false });
        const handleVisibility = () => {
            if (document.visibilityState === 'visible') {
                const now = Date.now();
                if (now - lastVisibilitySync > 60_000) {
                    lastVisibilitySync = now;
                    scheduleSync(1000, { force: false });
                }
            }
        };
        window.addEventListener('online', handleOnline);
        document.addEventListener('visibilitychange', handleVisibility);
        return () => {
            window.removeEventListener('online', handleOnline);
            document.removeEventListener('visibilitychange', handleVisibility);
        };
    }, []);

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

    const mobileTabs = [
        { path: '/', label: 'Сегодня', icon: Home, index: true },
        { path: '/week', label: 'Неделя', icon: CalendarDays },
        { path: '/month', label: 'Месяц', icon: CalendarRange },
        { path: '/year', label: 'Год', icon: Target },
        { path: '/pomodoro', label: 'Помодоро', icon: Timer },
    ];

    const currentNav = navItems.find(n => n.path === location.pathname);

    return (
        <div className="flex h-screen bg-transparent relative overflow-hidden transition-colors duration-300">
            <AnimatePresence>
                {isMobileMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
                        onClick={() => setIsMobileMenuOpen(false)}
                    />
                )}
            </AnimatePresence>

            <motion.aside
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.1}
                onDragEnd={(_, info) => {
                    if (info.offset.x < -80) setIsMobileMenuOpen(false);
                }}
                className={`
                    fixed md:relative top-0 left-0 h-full w-64 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border-r border-slate-200/50 dark:border-slate-800/50 p-4 flex flex-col z-50 transition-transform duration-300 overflow-hidden
                    ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
                `}
            >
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
                                className={({ isActive }) => `relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${isActive
                                    ? 'text-indigo-700 dark:text-indigo-300 font-semibold'
                                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-200 font-medium'
                                    }`}
                            >
                                {({ isActive }) => (
                                    <>
                                        {isActive && (
                                            <motion.div
                                                layoutId="activeNav"
                                                className="absolute inset-0 bg-indigo-50 dark:bg-indigo-500/10 rounded-xl shadow-sm"
                                                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                                            />
                                        )}
                                        <Icon className="w-5 h-5 flex-shrink-0 relative z-10" />
                                        <span className="truncate relative z-10">{item.label}</span>
                                    </>
                                )}
                            </NavLink>
                        );
                    })}
                </nav>

                <div className="px-2 pt-2 text-[10px] text-slate-400 flex items-center gap-2 min-h-[18px]" role="status" aria-live="polite">
                    {isSyncing ? (
                        <>
                            <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                            Синхронизация...
                        </>
                    ) : syncError ? (
                        <>
                            <div className="w-2 h-2 rounded-full bg-red-500" />
                            Ошибка синхронизации
                        </>
                    ) : lastSyncAt ? (
                        <>
                            <div className="w-2 h-2 rounded-full bg-emerald-500" />
                            Синхронизировано
                        </>
                    ) : null}
                </div>

                <div className="mt-auto pt-4 border-t border-slate-200/50 dark:border-slate-800/50 shrink-0">
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                        <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-bold flex-shrink-0">
                            {email ? email[0].toUpperCase() : '?'}
                        </div>
                        <div className="flex-1 min-w-0 text-left">
                            <p className="text-sm font-medium text-slate-900 dark:text-white truncate" title={email || ''}>
                                {email || 'Загрузка...'}
                            </p>
                            <p className="text-xs text-slate-400 group-hover:text-red-500 transition-colors">
                                Выйти
                            </p>
                        </div>
                    </button>
                </div>
            </motion.aside>

            <main className="flex-1 flex flex-col h-full overflow-hidden relative">
                <header className="md:hidden bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-800/50 p-4 flex items-center justify-between sticky top-0 z-40">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setIsMobileMenuOpen(true)}
                            aria-label="Открыть меню"
                            className="text-2xl text-slate-700 dark:text-slate-300 p-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                            ☰
                        </button>
                        <div>
                            <h1 className="text-lg font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                                <span>⏱</span> Таймшит
                            </h1>
                            {currentNav && (
                                <span className="text-xs text-slate-500 dark:text-slate-400">{currentNav.label}</span>
                            )}
                        </div>
                    </div>
                    <ThemeToggle />
                </header>

                {/* Убран h-full — страницы могут расти и скроллиться целиком */}
                <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar pb-24 md:pb-8">
                    <div className="mx-auto max-w-7xl w-full">
                        <Outlet />
                    </div>
                </div>

                <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-t border-slate-200/50 dark:border-slate-800/50 flex items-center justify-around px-2 py-1.5 z-40" style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))' }}>
                    {mobileTabs.map((tab) => {
                        const Icon = tab.icon;
                        return (
                            <NavLink
                                key={tab.path}
                                to={tab.path}
                                end={tab.index}
                                className={({ isActive }) => `flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-medium transition-colors min-w-[56px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${isActive
                                    ? 'text-indigo-600 dark:text-indigo-400'
                                    : 'text-slate-500 dark:text-slate-400'
                                    }`}
                            >
                                <Icon className="w-5 h-5" />
                                <span>{tab.label}</span>
                            </NavLink>
                        );
                    })}
                    <button
                        onClick={() => setIsMobileMenuOpen(true)}
                        aria-label="Ещё"
                        className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-medium text-slate-500 dark:text-slate-400 min-w-[56px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                        <MoreHorizontal className="w-5 h-5" />
                        <span>Ещё</span>
                    </button>
                </nav>
            </main>

            <FloatingTimer />
            <PomodoroModal />
            <StopTimerModal />

            <CommandPalette isOpen={isPaletteOpen} onClose={() => setIsPaletteOpen(false)} />
        </div>
    );
}