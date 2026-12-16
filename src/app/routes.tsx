import { createBrowserRouter } from 'react-router-dom';
import { lazy, Suspense, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../sync/supabaseClient';
import { db } from '../db/schema';
import { syncData } from '../sync/syncEngine';
import { SkeletonList } from '../components/Skeleton';

import AppLayout from './AppLayout';
import LoginPage from '../pages/LoginPage';
import LandingPage from '../pages/LandingPage';

const TodayPage = lazy(() => import('../pages/TodayPage'));
const CalendarPage = lazy(() => import('../pages/CalendarPage'));
const WeekPage = lazy(() => import('../pages/WeekPage'));
const MonthPage = lazy(() => import('../pages/MonthPage'));
const YearPage = lazy(() => import('../pages/YearPage'));
const PomodoroPage = lazy(() => import('../pages/PomodoroPage'));
const StatsPage = lazy(() => import('../pages/StatsPage'));
const SettingsPage = lazy(() => import('../pages/SettingsPage'));
const HelpPage = lazy(() => import('../pages/HelpPage'));
const SeriesList = lazy(() => import('../pages/SeriesList'));
const NotesPage = lazy(() => import('../pages/NotesPage'));
const EventsPage = lazy(() => import('../pages/EventsPage'));

const withSuspense = (el: React.ReactNode) => (
    <Suspense fallback={<div className="p-6"><SkeletonList count={3} /></div>}>
        {el}
    </Suspense>
);

function ProtectedLayout() {
    const [session, setSession] = useState<Session | null | undefined>(undefined);
    const [isBanned, setIsBanned] = useState(false);

    useEffect(() => {
        const timeout = setTimeout(() => {
            if (session === undefined) {
                console.warn('Сессия зависла, показываем лендинг');
                setSession(null);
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
            syncData({ pull: true })
                .catch((err) => {
                    if (err?.status === 403 || err?.message?.includes('403')) {
                        setIsBanned(true);
                    }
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

    // Если сессии нет — показываем лендинг вместо редиректа на /login
    if (!session) {
        return <LandingPage />;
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
            { index: true, element: withSuspense(<TodayPage />) },
            { path: 'calendar', element: withSuspense(<CalendarPage />) },
            { path: 'week', element: withSuspense(<WeekPage />) },
            { path: 'month', element: withSuspense(<MonthPage />) },
            { path: 'year', element: withSuspense(<YearPage />) },
            { path: 'pomodoro', element: withSuspense(<PomodoroPage />) },
            { path: 'stats', element: withSuspense(<StatsPage />) },
            { path: 'settings', element: withSuspense(<SettingsPage />) },
            { path: 'help', element: withSuspense(<HelpPage />) },
            { path: 'series', element: withSuspense(<SeriesList />) },
            { path: 'notes', element: withSuspense(<NotesPage />) },
            { path: 'events', element: withSuspense(<EventsPage />) },
        ]
    }
]);