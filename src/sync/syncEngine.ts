import { supabase } from './supabaseClient';
import { db } from '../db/schema';

let isSyncing = false;

export async function syncData() {
    if (isSyncing) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    let user = null;
    try {
        const { data, error } = await supabase.auth.getUser();
        if (error?.status === 403) throw new Error('403 Forbidden');
        user = data.user;
    } catch (e: any) {
        if (e.message === '403 Forbidden') throw e;
        return;
    }

    if (!user) return;
    isSyncing = true;

    try {
        // --- PUSH tasks ---
        const allLocalTasks = await db.tasks.toArray();
        const validTasks = allLocalTasks.filter(t => t.title && t.date);
        if (validTasks.length > 0) {
            const { error } = await supabase.from('tasks').upsert(validTasks.map(t => ({
                id: t.id, user_id: user.id, title: t.title, date: t.date, 
                isDone: t.isDone, priority: t.priority, importance: t.importance, 
                isFocus: t.isFocus, pomodoroDone: t.pomodoroDone, pomodoroPlan: t.pomodoroPlan,
                monthPlanId: t.monthPlanId || null, seriesId: t.seriesId || null,
                isOccurrenceCancelled: t.isOccurrenceCancelled || false,
                imageUrls: t.imageUrls || null, // <--- МАССИВ
                updatedAt: t.updatedAt, deletedAt: t.deletedAt || null
            })));
            if (error) console.error('Ошибка отправки задач:', error);
        }

        // --- PUSH sessions ---
        const allLocalSessions = await db.sessions.toArray();
        if (allLocalSessions.length > 0) {
            const sessionsToSync = allLocalSessions.map(s => ({
                id: s.id, user_id: user.id, task_id: s.taskId || null,
                duration_min: Math.max(1, Math.round(Number(s.durationMin) || 0)), 
                completed_at: s.completedAt, updated_at: s.updatedAt, deleted_at: s.deletedAt || null,
                date: s.date || null // <--- ДОБАВЛЕНО
            }));
            await supabase.from('pomodoro_sessions').upsert(sessionsToSync);
        }

        // ... (остальные PUSH и PULL можно оставить как было)

        console.log('Синхронизация завершена!');
    } catch (error) {
        console.error('Ошибка синхронизации:', error);
    } finally {
        isSyncing = false;
    }
}