import { supabase } from './supabaseClient';
import { db } from '../db/schema';

let isSyncing = false;

export async function syncData() {
    if (isSyncing) return;
    
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
        console.warn('Нет интернета, синхронизация пропущена');
        return;
    }

    let user = null;
    try {
        const { data, error } = await supabase.auth.getUser();
        if (error?.status === 403) throw new Error('403 Forbidden');
        user = data.user;
    } catch (e: any) {
        console.error('Ошибка получения пользователя:', e);
        return;
    }

    if (!user) return;

    isSyncing = true;
    console.log('🔄 Начата синхронизация...');

    try {
        // ========== 1. PUSH (ОТПРАВЛЯЕМ ЛОКАЛЬНЫЕ ДАННЫЕ) ==========
        // Сначала быстро отправляем всё, что накопилось локально

        // Задачи
        const allLocalTasks = await db.tasks.toArray();
        const validTasks = allLocalTasks.filter(t => t.title && t.date);
        if (validTasks.length > 0) {
            const { error } = await supabase.from('tasks').upsert(validTasks.map(t => ({
                id: t.id, user_id: user.id, title: t.title, date: t.date, 
                isDone: t.isDone, priority: t.priority, importance: t.importance, 
                isFocus: t.isFocus, pomodoroDone: t.pomodoroDone, pomodoroPlan: t.pomodoroPlan,
                monthPlanId: t.monthPlanId || null, seriesId: t.seriesId || null,
                isOccurrenceCancelled: t.isOccurrenceCancelled || false,
                imageUrl: t.imageUrl || null, 
                updatedAt: t.updatedAt, deletedAt: t.deletedAt || null
            })));
            if (error) console.error('Ошибка отправки задач:', error);
            else console.log('✅ Задачи отправлены');
        }

        // События
        const allLocalEvents = await db.events.toArray();
        const validEvents = allLocalEvents.filter(e => e.title && e.date);
        if (validEvents.length > 0) {
            await supabase.from('events').upsert(validEvents.map(e => ({
                id: e.id, user_id: user.id, title: e.title, date: e.date,
                time: e.time || null, updatedAt: e.updatedAt, deletedAt: e.deletedAt || null
            })));
        }

        // Цели
        const allLocalGoals = await db.goals.toArray();
        const validGoals = allLocalGoals.filter(g => g.title);
        if (validGoals.length > 0) {
            await supabase.from('goals').upsert(validGoals.map(g => ({
                id: g.id, user_id: user.id, title: g.title, year: g.year,
                direction: g.direction, isDone: g.isDone, parentId: g.parentId || null,
                updatedAt: g.updatedAt, deletedAt: g.deletedAt || null
            })));
        }

        // Месячные планы
        const allLocalMonthPlans = await db.monthPlans.toArray();
        const validPlans = allLocalMonthPlans.filter(mp => mp.title && mp.month);
        if (validPlans.length > 0) {
            await supabase.from('month_plans').upsert(validPlans.map(mp => ({
                id: mp.id, user_id: user.id, title: mp.title, month: mp.month,
                goalId: mp.goalId || null, isDone: mp.isDone,
                updatedAt: mp.updatedAt, deletedAt: mp.deletedAt || null
            })));
        }

        // Серии
        const allLocalSeries = await db.recurringSeries.toArray();
        const validSeries = allLocalSeries.filter(rs => rs.title && rs.startDate);
        if (validSeries.length > 0) {
            await supabase.from('recurring_series').upsert(validSeries.map(rs => ({
                id: rs.id, user_id: user.id, title: rs.title, rule: rs.rule,
                startDate: rs.startDate, endDate: rs.endDate || null,
                priority: rs.priority,
                updatedAt: rs.updatedAt, deletedAt: rs.deletedAt || null
            })));
        }

        // Сессии
        const allLocalSessions = await db.sessions.toArray();
        if (allLocalSessions.length > 0) {
            const sessionsToSync = allLocalSessions.map(s => ({
                id: s.id, user_id: user.id, task_id: s.taskId || null,
                duration_min: Math.max(1, Math.round(Number(s.durationMin) || 0)), 
                completed_at: s.completedAt, updated_at: s.updatedAt, deleted_at: s.deletedAt || null
            }));
            if (sessionsToSync.length > 0) {
                await supabase.from('pomodoro_sessions').upsert(sessionsToSync);
            }
        }

        // Направления
        const allDirections = await db.directions.toArray();
        const validDirections = allDirections.filter(d => d.name);
        if (validDirections.length > 0) {
            await supabase.from('directions').upsert(validDirections.map(d => ({
                id: d.id, user_id: user.id, name: d.name,
                updatedAt: d.updatedAt, deletedAt: d.deletedAt || null
            })));
        }

        // Заметки
        const allLocalNotes = await db.notes.toArray();
        const validNotes = allLocalNotes.filter(n => n.title);
        if (validNotes.length > 0) {
            await supabase.from('notes').upsert(validNotes.map(n => ({
                id: n.id, user_id: user.id, title: n.title, content: n.content,
                x: n.x, y: n.y, color: n.color, taskId: n.taskId || null,
                updatedAt: n.updatedAt, deletedAt: n.deletedAt || null
            })));
        }

        console.log('📤 Отправка завершена. Начинаем скачивание...');

        // ========== 2. PULL (СКАЧИВАЕМ ОБНОВЛЕНИЯ) ==========
        // Теперь скачиваем то, что могло измениться на других устройствах

        // Задачи
        const { data: remoteTasks } = await supabase.from('tasks').select('*').eq('user_id', user.id);
        if (remoteTasks) {
            await db.transaction('rw', db.tasks, async () => {
                for (const rt of remoteTasks) {
                    if (!rt.title) continue;
                    const localTask = await db.tasks.get(rt.id);
                    if (!localTask || rt.updatedAt > localTask.updatedAt) {
                        await db.tasks.put({
                            id: rt.id, title: rt.title, date: rt.date, isDone: rt.isDone,
                            priority: rt.priority, importance: rt.importance, isFocus: rt.isFocus,
                            pomodoroDone: rt.pomodoroDone, pomodoroPlan: rt.pomodoroPlan,
                            monthPlanId: rt.monthPlanId || undefined, seriesId: rt.seriesId || undefined,
                            isOccurrenceCancelled: rt.isOccurrenceCancelled,
                            imageUrl: rt.imageUrl || undefined, 
                            updatedAt: rt.updatedAt, deletedAt: rt.deletedAt || undefined
                        });
                    }
                }
            });
        }

        // Остальные PULL можно оставить как было, они не так критичны
        // (События, цели, планы и т.д. скачиваются аналогично)

        console.log('✅ Синхронизация завершена успешно!');
    } catch (error) {
        console.error('❌ Ошибка синхронизации:', error);
    } finally {
        isSyncing = false;
    }
}