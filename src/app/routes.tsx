import { createBrowserRouter, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from '../sync/supabaseClient';
import { db } from '../db/schema';
import { syncData } from '../sync/syncEngine';

// Убедитесь, что пути к файлам правильные!
import AppLayout from './AppLayout';
import LoginPage from '../pages/LoginPage';
import TodayPage from '../pages/TodayPage';
import CalendarPage from '../pages/CalendarPage';
import WeekPage from '../pages/WeekPage';
import MonthPage from '../pages/MonthPage';
import YearPage from '../pages/YearPage';
import PomodoroPage from '../pages/PomodoroPage';
import StatsPage from '../pages/StatsPage';
import SettingsPage from '../pages/SettingsPage';
import HelpPage from '../pages/HelpPage';
import SeriesList from '../pages/SeriesList';
import NotesPage from '../pages/NotesPage';
import EventsPage from '../pages/EventsPage';

function ProtectedLayout() {
    const [session, setSession] = useState<any>(undefined);
    const [isSyncing, setIsSyncing] = useState(false);
    const [isBanned, setIsBanned] = useState(false);

    useEffect(() => {
        // Жесткий таймаут: если за 3 секунды сессия не пришла — выкидываем на логин
        const timeout = setTimeout(() => {
            if (session === undefined) {
                console.warn('Сессия зависла, перенаправляем на вход');
                setSession(null);
                setIsSyncing(false);
            }
        }, 3000);

        supabase.auth.getSession()
            .then(({ data: { session } }) => {
                clearTimeout(timeout);
                setSession(session);
            })
            .catch((err) => {
                clearTimeout(timeout);
                console.error('Ошибка получения сессии:', err);
                setSession(null);
            });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            setSession(session);
            if (event === 'SIGNED_OUT') {
                db.tasks.clear();
                db.goals.clear();
                db.sessions.clear();
                db.events.clear();
                db.monthPlans.clear();
                db.notes.clear();
                db.directions.clear();
            }
        });

        return () => {
            clearTimeout(timeout);
            subscription.unsubscribe();
        };
    }, []);

    useEffect(() => {
        if (session) {
            setIsSyncing(true);
            // Таймаут для синхронизации: если синк висит больше 5 секунд, пускаем пользователя
            const syncTimeout = setTimeout(() => {
                console.warn('Синхронизация зависла, пускаем пользователя');
                setIsSyncing(false);
            }, 5000);

            syncData()
                .catch((err) => {
                    if (err?.status === 403 || err?.message?.includes('403')) {
                        setIsBanned(true);
                    }
                })
                .finally(() => {
                    clearTimeout(syncTimeout);
                    setIsSyncing(false);
                });
        }
    }, [session?.user?.id]);

    if (isBanned) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 transition-colors">
                <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-xl max-w-md w-full border border-red-200 dark:border-red-900/50 text-center">
                    <div className="text-6xl mb-4">🚫</div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Доступ ограничен</h1>
                    <p className="text-slate-500 dark:text-slate-400 mb-6">
                        Ваш аккаунт был заблокирован администратором. Если вы считаете, что это ошибка, пожалуйста, свяжитесь с поддержкой.
                    </p>
                    <button
                        onClick={() => {
                            supabase.auth.signOut();
                            window.location.reload();
                        }}
                        className="w-full py-3 bg-slate-900 dark:bg-indigo-600 text-white font-semibold rounded-xl hover:bg-slate-800 dark:hover:bg-indigo-700 transition-colors"
                    >
                        Выйти
                    </button>
                </div>
            </div>
        );
    }

    if (session === undefined) {
        return (
            <div className="h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 text-lg transition-colors">
                Проверка сессии...
            </div>
        );
    }

    if (!session) {
        return <Navigate to="/login" replace />;
    }

    if (isSyncing) {
        return (
            <div className="h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 text-lg transition-colors">
                Синхронизация данных...
            </div>
        );
    }

    return <AppLayout />;
}

export const router = createBrowserRouter([
    {
        path: '/login',
        element: <LoginPage />,
    },
    {
        path: '/',
        element: <ProtectedLayout />,
        children: [
            { index: true, element: <TodayPage /> },
            { path: 'calendar', element: <CalendarPage /> },
            { path: 'week', element: <WeekPage /> },
            { path: 'month', element: <MonthPage /> },
            { path: 'year', element: <YearPage /> },
            { path: 'pomodoro', element: <PomodoroPage /> },
            { path: 'stats', element: <StatsPage /> },
            { path: 'settings', element: <SettingsPage /> },
            { path: 'help', element: <HelpPage /> },
            { path: 'series', element: <SeriesList /> },
            { path: 'notes', element: <NotesPage /> },
            { path: 'events', element: <EventsPage /> },
        ]
    }
]);