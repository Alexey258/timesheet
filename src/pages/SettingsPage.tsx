import { useState, useRef, useEffect } from 'react';
import { db } from '../db/schema';
import { useTimerStore } from '../stores/timerStore';
import { supabase } from '../sync/supabaseClient';

// Вставьте сюда ваш публичный ключ VAPID
const VAPID_PUBLIC_KEY = 'BEa--JYG3eu0aOicDVfsetXE_xrH_8JmP93yqVtr1hmkiT35sFLJ-2xWP3t7gmYnNkGmcDicpoaxL0ihUFoJyr8';

export default function SettingsPage() {
    // ИСПРАВЛЕНО: используем workDurationSec и breakDurationSec
    const { workDurationSec, breakDurationSec, setDurations } = useTimerStore();

    // Переводим секунды в минуты для отображения в настройках
    const [tempWork, setTempWork] = useState(Math.floor(workDurationSec / 60));
    const [tempBreak, setTempBreak] = useState(Math.floor(breakDurationSec / 60));
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [isSubscribed, setIsSubscribed] = useState(false);
    const [isSubscribing, setIsSubscribing] = useState(false);

    const [newPassword, setNewPassword] = useState('');
    const [isChangingPassword, setIsChangingPassword] = useState(false);

    useEffect(() => {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.ready.then(async (registration) => {
                const sub = await registration.pushManager.getSubscription();
                setIsSubscribed(!!sub);
            });
        }
    }, []);

    const subscribeToPush = async () => {
        if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
            alert('Ваш браузер не поддерживает Push-уведомления');
            return;
        }

        setIsSubscribing(true);
        try {
            const registration = await navigator.serviceWorker.ready;

            const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
            });

            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const subJson = subscription.toJSON();

            await supabase.from('push_subscriptions').upsert({
                user_id: user.id,
                endpoint: subJson.endpoint,
                p256dh: subJson.keys!.p256dh,
                auth: subJson.keys!.auth
            }, { onConflict: 'endpoint' });

            setIsSubscribed(true);
            alert('Уведомления успешно включены!');
        } catch (e: any) {
            console.error('Ошибка подписки:', e);
            alert(`Не удалось подписаться: ${e.message}`);
        } finally {
            setIsSubscribing(false);
        }
    };

    const changePassword = async () => {
        if (!newPassword || newPassword.length < 6) {
            alert('Пароль должен быть не менее 6 символов');
            return;
        }
        setIsChangingPassword(true);
        try {
            const { error } = await supabase.auth.updateUser({ password: newPassword });
            if (error) throw error;
            alert('Пароль успешно изменен!');
            setNewPassword('');
        } catch (error: any) {
            alert(`Ошибка: ${error.message}`);
        } finally {
            setIsChangingPassword(false);
        }
    };

    const exportData = async () => {
        try {
            const tasks = await db.tasks.toArray();
            const goals = await db.goals.toArray();
            const sessions = await db.sessions.toArray();
            const series = await db.recurringSeries.toArray();

            const data = { tasks, goals, sessions, series };
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `timesheet-backup-${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (error) {
            alert("Ошибка при экспорте данных");
            console.error(error);
        }
    };

    const importData = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const text = await file.text();
            const data = JSON.parse(text);

            if (confirm("Внимание! Импорт перезапишет текущие данные. Продолжить?")) {
                await db.transaction('rw', db.tasks, db.goals, db.sessions, db.recurringSeries, async () => {
                    await db.tasks.clear();
                    await db.goals.clear();
                    await db.sessions.clear();
                    await db.recurringSeries.clear();

                    if (data.tasks) await db.tasks.bulkAdd(data.tasks);
                    if (data.goals) await db.goals.bulkAdd(data.goals);
                    if (data.sessions) await db.sessions.bulkAdd(data.sessions);
                    if (data.series) await db.recurringSeries.bulkAdd(data.series);
                });
                alert("Данные успешно импортированы! Перезагрузите страницу.");
                window.location.reload();
            }
        } catch (error) {
            alert("Ошибка при импорте: неверный формат файла.");
            console.error(error);
        }
    };

    const clearAllData = async () => {
        if (confirm("Вы уверены? Это удалит ВАШ АККАУНТ и все данные без возможности восстановления! Вы выйдете из системы.")) {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (!session) return;

                const { error } = await supabase.functions.invoke('delete-account', {
                    headers: {
                        Authorization: `Bearer ${session.access_token}`
                    }
                });

                if (error) throw error;

                await db.tasks.clear();
                await db.goals.clear();
                await db.sessions.clear();
                await db.recurringSeries.clear();
                await db.events.clear();
                await db.monthPlans.clear();

                await supabase.auth.signOut();
                window.location.href = '/login';

            } catch (error: any) {
                console.error("Ошибка удаления аккаунта:", error);
                alert(`Не удалось удалить аккаунт: ${error.message}`);
            }
        }
    };

    const saveTimerSettings = () => {
        // Переводим минуты в секунды при сохранении
        setDurations(tempWork * 60, tempBreak * 60);
        alert("Настройки таймера сохранены!");
    };

    return (
        <div className="max-w-3xl mx-auto pb-20">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-8">Настройки</h1>

            <div className="space-y-6">
                {/* Уведомления */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm transition-colors">
                    <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-2">Push-уведомления</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Получайте напоминания о событиях, даже когда приложение закрыто.</p>
                    {isSubscribed ? (
                        <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg font-medium">
                            <span>✅</span> Уведомления включены
                        </div>
                    ) : (
                        <button
                            onClick={subscribeToPush}
                            disabled={isSubscribing}
                            className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 disabled:bg-indigo-400 transition-colors flex items-center gap-2"
                        >
                            <span>🔔</span> {isSubscribing ? 'Подключение...' : 'Включить уведомления'}
                        </button>
                    )}
                </div>

                {/* Смена пароля */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm transition-colors">
                    <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Смена пароля</h2>
                    <div className="flex gap-4">
                        <input
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Новый пароль (мин. 6 символов)"
                            className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400"
                        />
                        <button
                            onClick={changePassword}
                            disabled={isChangingPassword}
                            className="px-4 py-2 bg-slate-900 dark:bg-slate-700 text-white rounded-lg hover:bg-slate-800 dark:hover:bg-slate-600 disabled:bg-slate-400 transition-colors"
                        >
                            {isChangingPassword ? '...' : 'Сменить'}
                        </button>
                    </div>
                </div>

                {/* Таймер */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm transition-colors">
                    <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Настройки Помодоро</h2>
                    <div className="flex gap-4 items-end">
                        <div>
                            <label className="text-sm text-slate-500 dark:text-slate-400 block mb-1">Работа (мин)</label>
                            <input
                                type="number"
                                value={tempWork}
                                onChange={(e) => setTempWork(Number(e.target.value))}
                                className="w-24 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            />
                        </div>
                        <div>
                            <label className="text-sm text-slate-500 dark:text-slate-400 block mb-1">Отдых (мин)</label>
                            <input
                                type="number"
                                value={tempBreak}
                                onChange={(e) => setTempBreak(Number(e.target.value))}
                                className="w-24 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            />
                        </div>
                        <button onClick={saveTimerSettings} className="px-4 py-2 bg-slate-900 dark:bg-slate-700 text-white rounded-lg hover:bg-slate-800 dark:hover:bg-slate-600 transition-colors">
                            Сохранить
                        </button>
                    </div>
                </div>

                {/* Бэкап и восстановление */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm transition-colors">
                    <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Данные</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Скачайте копию всех ваших задач и целей или восстановите их из файла.</p>
                    <div className="flex gap-4">
                        <button onClick={exportData} className="px-4 py-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/50 font-medium transition-colors">
                            📥 Экспорт в JSON
                        </button>

                        <button onClick={() => fileInputRef.current?.click()} className="px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 font-medium transition-colors">
                            📤 Импорт из JSON
                        </button>
                        <input type="file" accept=".json" ref={fileInputRef} onChange={importData} className="hidden" />
                    </div>
                </div>

                {/* Опасная зона */}
                <div className="bg-red-50 dark:bg-red-900/20 p-6 rounded-2xl border border-red-200 dark:border-red-900/50 transition-colors">
                    <h2 className="text-lg font-bold text-red-800 dark:text-red-400 mb-2">Опасная зона</h2>
                    <p className="text-sm text-red-600 dark:text-red-300 mb-4">Удалить ваш аккаунт и все данные без возможности восстановления.</p>
                    <button onClick={clearAllData} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium transition-colors">
                        🗑 Удалить аккаунт
                    </button>
                </div>
            </div>
        </div>
    );
}

// Вспомогательная функция для конвертации ключа
function urlBase64ToUint8Array(base64String: string) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}