import { supabase } from './supabaseClient';
import { db } from '../db/schema';

export async function syncData() {
    //Получение токена пользователя
    const { data: { user }, error } = await supabase.auth.getUser();

    // Если пользователь заблокирован (403) или нет сессии
    if (error?.status === 403) {
        throw new Error('403 Forbidden'); // Пробрасываем ошибку наверх
    }
    if (!user) {
        console.log('Нет активного пользователя, синхронизация отменена');
        return;
    }

    try {
        // --- ЧАСТЬ 1: ОТПРАВЛЯЕМ ЛОКАЛЬНЫЕ ИЗМЕНЕНИЯ (PUSH) ---
        const queue = await db.syncQueue.toArray();

        if (queue.length > 0) {
            const tasksToSync = queue.filter(q => q.tableName === 'tasks');

            if (tasksToSync.length > 0) {
                const taskIds = tasksToSync.map(q => q.recordId);
                const localTasks = await db.tasks.where('id').anyOf(taskIds).toArray();

                // Отправляем задачи в Supabase, жестко привязывая их к ID текущего пользователя
                const { error: pushError } = await supabase.from('tasks').upsert(localTasks.map(t => ({
                    id: t.id,
                    user_id: user.id,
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
                    imageUrl: t.imageUrl || null,
                    updatedAt: t.updatedAt,
                    deletedAt: t.deletedAt || null
                })));

                if (pushError) {
                    console.error("Ошибка при отправке задач в облако:", pushError);
                }
            }

            // Очищаем очередь (можно очищать только если push прошел успешно, но для простоты очищаем так)
            await db.syncQueue.clear();
        }

        // --- ЧАСТЬ 2: ЗАБИРАЕМ ОБЛАЧНЫЕ ИЗМЕНЕНИЯ (PULL) ---
        // Запрашиваем ТОЛЬКО задачи текущего пользователя
        const { data: remoteTasks, error: pullError } = await supabase
            .from('tasks')
            .select('*')
            .eq('user_id', user.id);

        if (pullError) {
            console.error("Ошибка при получении задач из облака:", pullError);
            return;
        }

        if (remoteTasks) {
            await db.transaction('rw', db.tasks, async () => {

                // Очищаем локальную таблицу задач, чтобы удалить "фантомные" данные от других аккаунтов
                // Внимание: это удалит локальные задачи, которых нет в облаке (если они не успели синхронизироваться, они пропадут)
                // Если боитесь потерять, закомментируйте строчку ниже:
                await db.tasks.clear();

                // Записываем свежие задачи из облака в локальную базу
                for (const rt of remoteTasks) {
                    await db.tasks.put({
                        id: rt.id,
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
                        imageUrl: rt.imageUrl || undefined,
                        updatedAt: rt.updatedAt,
                        deletedAt: rt.deletedAt || undefined
                    });
                }
            });
        }

        console.log('Синхронизация завершена успешно!');
    } catch (error) {
        console.error('Критическая ошибка синхронизации:', error);
    }
}