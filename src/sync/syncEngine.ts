import { supabase } from './supabaseClient';
import { db } from '../db/schema';

export async function syncData() {
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error?.status === 403) throw new Error('403 Forbidden');
    if (!user) return;

    try {
        // --- 1. PUSH (Отправляем задачи) ---
        const queue = await db.syncQueue.toArray();
        if (queue.length > 0) {
            const tasksToSync = queue.filter(q => q.tableName === 'tasks');
            if (tasksToSync.length > 0) {
                const taskIds = tasksToSync.map(q => q.recordId);
                const localTasks = await db.tasks.where('id').anyOf(taskIds).toArray();

                await supabase.from('tasks').upsert(localTasks.map(t => ({
                    id: t.id, user_id: user.id, title: t.title, date: t.date, isDone: t.isDone,
                    priority: t.priority, importance: t.importance, isFocus: t.isFocus,
                    pomodoroDone: t.pomodoroDone, pomodoroPlan: t.pomodoroPlan,
                    monthPlanId: t.monthPlanId, seriesId: t.seriesId,
                    isOccurrenceCancelled: t.isOccurrenceCancelled || false,
                    imageUrl: t.imageUrl || null, updatedAt: t.updatedAt, deletedAt: t.deletedAt || null
                })));
            }
            await db.syncQueue.clear();
        }

        // --- 2. PULL (Забираем задачи) ---
        const { data: remoteTasks } = await supabase.from('tasks').select('*').eq('user_id', user.id);
        if (remoteTasks) {
            await db.transaction('rw', db.tasks, async () => {
                for (const rt of remoteTasks) {
                    const localTask = await db.tasks.get(rt.id);
                    if (!localTask || rt.updatedAt > localTask.updatedAt) {
                        await db.tasks.put({
                            id: rt.id, title: rt.title, date: rt.date, isDone: rt.isDone,
                            priority: rt.priority, importance: rt.importance, isFocus: rt.isFocus,
                            pomodoroDone: rt.pomodoroDone, pomodoroPlan: rt.pomodoroPlan,
                            monthPlanId: rt.monthPlanId, seriesId: rt.seriesId,
                            isOccurrenceCancelled: rt.isOccurrenceCancelled,
                            imageUrl: rt.imageUrl || undefined, updatedAt: rt.updatedAt, deletedAt: rt.deletedAt || undefined
                        });
                    }
                }
            });
        }

        // --- 3. СИНХРОНИЗАЦИЯ СОБЫТИЙ (PUSH) ---
        const allLocalEvents = await db.events.toArray();
        if (allLocalEvents.length > 0) {
            await supabase.from('events').upsert(allLocalEvents.map(e => ({
                id: e.id, user_id: user.id, title: e.title, date: e.date,
                time: e.time || null, updatedAt: e.updatedAt, deletedAt: e.deletedAt || null
            })));
        }

        // --- 4. СИНХРОНИЗАЦИЯ СОБЫТИЙ (PULL) ---
        const { data: remoteEvents } = await supabase.from('events').select('*').eq('user_id', user.id);
        if (remoteEvents) {
            await db.transaction('rw', db.events, async () => {
                for (const re of remoteEvents) {
                    const localEvent = await db.events.get(re.id);
                    if (!localEvent || re.updatedAt > localEvent.updatedAt) {
                        await db.events.put({
                            id: re.id, title: re.title, date: re.date,
                            time: re.time || undefined, updatedAt: re.updatedAt, deletedAt: re.deletedAt || undefined
                        });
                    }
                }
            });
        }

        // --- 5. СИНХРОНИЗАЦИЯ ЦЕЛЕЙ (PUSH) ---
        const allLocalGoals = await db.goals.toArray();
        if (allLocalGoals.length > 0) {
            await supabase.from('goals').upsert(allLocalGoals.map(g => ({
                id: g.id, user_id: user.id, title: g.title, year: g.year,
                direction: g.direction, isDone: g.isDone,
                updatedAt: g.updatedAt, deletedAt: g.deletedAt || null
            })));
        }

        // --- 6. СИНХРОНИЗАЦИЯ ЦЕЛЕЙ (PULL) ---
        const { data: remoteGoals } = await supabase.from('goals').select('*').eq('user_id', user.id);
        if (remoteGoals) {
            await db.transaction('rw', db.goals, async () => {
                for (const rg of remoteGoals) {
                    const localGoal = await db.goals.get(rg.id);
                    if (!localGoal || rg.updatedAt > localGoal.updatedAt) {
                        await db.goals.put({
                            id: rg.id, title: rg.title, year: rg.year,
                            direction: rg.direction, isDone: rg.isDone,
                            updatedAt: rg.updatedAt, deletedAt: rg.deletedAt || undefined
                        });
                    }
                }
            });
        }

        console.log('Синхронизация завершена успешно!');
    } catch (error) {
        console.error('Ошибка синхронизации:', error);
    }
}