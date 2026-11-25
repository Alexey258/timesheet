import { supabase } from './supabaseClient';
import { db } from '../db/schema';

export async function syncData() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    try {
        const localTasks = await db.tasks.toArray();
        if (localTasks.length > 0) {
            const tasksToUpload = localTasks.map(t => ({
                id: t.id?.toString() || crypto.randomUUID(),
                title: t.title,
                date: t.date,
                isDone: t.isDone,
                priority: t.priority,
                importance: t.importance,
                isFocus: t.isFocus,
                pomodoroDone: t.pomodoroDone,
                pomodoroPlan: t.pomodoroPlan,
                monthPlanId: t.monthPlanId,
                seriesId: t.seriesId,
                isOccurrenceCancelled: t.isOccurrenceCancelled || false,
                updatedAt: t.updatedAt
            }));

            await supabase.from('tasks').upsert(tasksToUpload);
        }

        const { data: remoteTasks } = await supabase.from('tasks').select('*');

        if (remoteTasks && remoteTasks.length > 0) {
            for (const rt of remoteTasks) {
                const localTask = await db.tasks.where('title').equals(rt.title).first();
                if (!localTask) {
                    await db.tasks.add({
                        title: rt.title,
                        date: rt.date,
                        isDone: rt.isDone,
                        priority: rt.priority,
                        importance: rt.importance,
                        isFocus: rt.isFocus,
                        pomodoroDone: rt.pomodoroDone,
                        pomodoroPlan: rt.pomodoroPlan,
                        monthPlanId: rt.monthPlanId,
                        seriesId: rt.seriesId,
                        isOccurrenceCancelled: rt.isOccurrenceCancelled,
                        updatedAt: rt.updatedAt
                    });
                }
            }
        }
        console.log('Синхронизация завершена успешно!');
    } catch (error) {
        console.error('Ошибка синхронизации:', error);
    }
}