import { createBrowserRouter, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from '../sync/supabaseClient';
import { db } from '../db/schema';
import { syncData } from '../sync/syncEngine';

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

// --- КОМПОНЕНТ-ЗАЩИТНИК ---
function ProtectedLayout() {
    const [session, setSession] = useState<any>(undefined);
    const [isSyncing, setIsSyncing] = useState(false);
    const [isBanned, setIsBanned] = useState(false);

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            setSession(session);
            if (event === 'SIGNED_OUT') {
                db.tasks.clear();
                db.goals.clear();
                db.sessions.clear();
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    useEffect(() => {
        if (session) {
            setIsSyncing(true);
            db.tasks.clear().then(() => {
                syncData()
                    .catch((err) => {
                        // Если при синхронизации вернулась ошибка 403 — значит, пользователь заблокирован
                        if (err?.status === 403 || err?.message?.includes('403')) {
                            setIsBanned(true);
                        }
                    })
                    .finally(() => setIsSyncing(false));
            });
        }
    }, [session]);

    // Если пользователь заблокирован — показываем красивую заглушку
    if (isBanned) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
                <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full border border-red-200 text-center">
                    <div className="text-6xl mb-4">🚫</div>
                    <h1 className="text-2xl font-bold text-slate-900 mb-2">Доступ ограничен</h1>
                    <p className="text-slate-500 mb-6">
                        Ваш аккаунт был заблокирован администратором. Если вы считаете, что это ошибка, пожалуйста, свяжитесь с поддержкой.
                    </p>
                    <button
                        onClick={() => {
                            supabase.auth.signOut();
                            window.location.reload();
                        }}
                        className="w-full py-3 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 transition-colors"
                    >
                        Выйти
                    </button>
                </div>
            </div>
        );
    }

    if (session === undefined || isSyncing) {
        return (
            <div className="h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-lg">
                Синхронизация данных...
            </div>
        );
    }

    if (!session) {
        return <Navigate to="/login" replace />;
    }

    return <AppLayout />;
}

// --- РОУТЕР (ВОТ ЗДЕСЬ БЫЛА ОШИБКА) ---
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
        ]
    }
]);