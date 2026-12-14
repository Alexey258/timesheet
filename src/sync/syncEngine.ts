import { supabase } from './supabaseClient';
import { db } from '../db/schema';

let isSyncing = false;

// Повтор с экспоненциальной задержкой
async function withRetry<T>(fn: () => Promise<T>, retries = 3, delayMs = 1000): Promise<T | null> {
    for (let attempt = 0; attempt < retries; attempt++) {
        try {
            return await fn();
        } catch (e) {
            const isLast = attempt === retries - 1;
            if (isLast) {
                console.error(`Ошибка после ${retries} попыток:`, e);
                return null;
            }
            await new Promise(res => setTimeout(res, delayMs * Math.pow(2, attempt)));
        }
    }
    return null;
}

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
        // ================= PUSH =================

        // --- PUSH tasks ---
        const allLocalTasks = await db.tasks.toArray();
        const validTasks = allLocalTasks.filter(t => t.title && t.date);
        if (validTasks.length > 0) {
            await withRetry(async () => {
                const { error } = await supabase.from('tasks').upsert(validTasks.map(t => ({
                    id: t.id, user_id: user.id, title: t.title, date: t.date,
                    isDone: t.isDone, priority: t.priority, importance: t.importance,
                    isFocus: t.isFocus, pomodoroDone: t.pomodoroDone, pomodoroPlan: t.pomodoroPlan,
                    monthPlanId: t.monthPlanId || null, seriesId: t.seriesId || null,
                    isOccurrenceCancelled: t.isOccurrenceCancelled || false,
                    imageUrls: t.imageUrls || null,
                    updatedAt: t.updatedAt, deletedAt: t.deletedAt || null
                })));
                if (error) throw error;
            });
        }

        // --- PUSH events ---
        const allLocalEvents = await db.events.toArray();
        const validEvents = allLocalEvents.filter(e => e.title && e.date);
        if (validEvents.length > 0) {
            await withRetry(async () => {
                const { error } = await supabase.from('events').upsert(validEvents.map(e => ({
                    id: e.id, user_id: user.id, title: e.title, date: e.date,
                    time: e.time || null, updatedAt: e.updatedAt, deletedAt: e.deletedAt || null
                })));
                if (error) throw error;
            });
        }

        // --- PUSH goals ---
        const allLocalGoals = await db.goals.toArray();
        const validGoals = allLocalGoals.filter(g => g.title);
        if (validGoals.length > 0) {
            await withRetry(async () => {
                const { error } = await supabase.from('goals').upsert(validGoals.map(g => ({
                    id: g.id, user_id: user.id, title: g.title, year: g.year,
                    direction: g.direction, isDone: g.isDone, parentId: g.parentId || null,
                    updatedAt: g.updatedAt, deletedAt: g.deletedAt || null
                })));
                if (error) throw error;
            });
        }

        // --- PUSH monthPlans ---
        const allLocalMonthPlans = await db.monthPlans.toArray();
        const validPlans = allLocalMonthPlans.filter(mp => mp.title && mp.month);
        if (validPlans.length > 0) {
            await withRetry(async () => {
                const { error } = await supabase.from('month_plans').upsert(validPlans.map(mp => ({
                    id: mp.id, user_id: user.id, title: mp.title, month: mp.month,
                    goalId: mp.goalId || null, isDone: mp.isDone,
                    updatedAt: mp.updatedAt, deletedAt: mp.deletedAt || null
                })));
                if (error) throw error;
            });
        }

        // --- PUSH recurringSeries ---
        const allLocalSeries = await db.recurringSeries.toArray();
        const validSeries = allLocalSeries.filter(rs => rs.title && rs.startDate);
        if (validSeries.length > 0) {
            await withRetry(async () => {
                const { error } = await supabase.from('recurring_series').upsert(validSeries.map(rs => ({
                    id: rs.id, user_id: user.id, title: rs.title, rule: rs.rule,
                    startDate: rs.startDate, endDate: rs.endDate || null,
                    priority: rs.priority,
                    updatedAt: rs.updatedAt, deletedAt: rs.deletedAt || null
                })));
                if (error) throw error;
            });
        }

        // --- PUSH sessions ---
        const allLocalSessions = await db.sessions.toArray();
        if (allLocalSessions.length > 0) {
            const sessionsToSync = allLocalSessions.map(s => ({
                id: s.id, user_id: user.id, task_id: s.taskId || null,
                duration_min: Math.max(1, Math.round(Number(s.durationMin) || 0)),
                completed_at: s.completedAt, updated_at: s.updatedAt, deleted_at: s.deletedAt || null,
                date: s.date || null
            }));
            await withRetry(async () => {
                const { error } = await supabase.from('pomodoro_sessions').upsert(sessionsToSync);
                if (error) throw error;
            });
        }

        // --- PUSH directions ---
        const allDirections = await db.directions.toArray();
        const validDirections = allDirections.filter(d => d.name);
        if (validDirections.length > 0) {
            await withRetry(async () => {
                const { error } = await supabase.from('directions').upsert(validDirections.map(d => ({
                    id: d.id, user_id: user.id, name: d.name,
                    icon: d.icon || 'Folder',
                    updatedAt: d.updatedAt, deletedAt: d.deletedAt || null
                })));
                if (error) throw error;
            });
        }

        // --- PUSH notes ---
        const allLocalNotes = await db.notes.toArray();
        const validNotes = allLocalNotes.filter(n => n.title);
        if (validNotes.length > 0) {
            await withRetry(async () => {
                const { error } = await supabase.from('notes').upsert(validNotes.map(n => ({
                    id: n.id, user_id: user.id, title: n.title, content: n.content,
                    x: n.x, y: n.y, color: n.color, taskId: n.taskId || null,
                    updatedAt: n.updatedAt, deletedAt: n.deletedAt || null
                })));
                if (error) throw error;
            });
        }

        // ================= PULL =================

        // --- PULL directions ---
        await withRetry(async () => {
            const { data, error } = await supabase
                .from('directions')
                .select('*')
                .eq('user_id', user.id);
            if (error) throw error;
            if (data && data.length > 0) {
                await db.directions.bulkPut(data.map(d => ({
                    id: d.id,
                    name: d.name,
                    icon: d.icon || 'Folder',
                    updatedAt: d.updatedAt ?? d.updated_at ?? Date.now(),
                    deletedAt: d.deletedAt ?? d.deleted_at ?? undefined,
                })));
            }
        });

        // --- PULL goals ---
        await withRetry(async () => {
            const { data, error } = await supabase
                .from('goals')
                .select('*')
                .eq('user_id', user.id);
            if (error) throw error;
            if (data && data.length > 0) {
                await db.goals.bulkPut(data.map(g => ({
                    id: g.id,
                    title: g.title,
                    year: g.year,
                    direction: g.direction,
                    isDone: g.isDone,
                    parentId: g.parentId ?? g.parent_id ?? null,
                    updatedAt: g.updatedAt ?? g.updated_at ?? Date.now(),
                    deletedAt: g.deletedAt ?? g.deleted_at ?? undefined,
                })));
            }
        });

        // --- PULL tasks ---
        await withRetry(async () => {
            const { data, error } = await supabase
                .from('tasks')
                .select('*')
                .eq('user_id', user.id);
            if (error) throw error;
            if (data && data.length > 0) {
                await db.tasks.bulkPut(data.map(t => ({
                    id: t.id,
                    title: t.title,
                    date: t.date,
                    isDone: t.isDone,
                    priority: t.priority,
                    importance: t.importance,
                    isFocus: t.isFocus,
                    pomodoroDone: t.pomodoroDone,
                    pomodoroPlan: t.pomodoroPlan,
                    monthPlanId: t.monthPlanId ?? t.month_plan_id ?? undefined,
                    seriesId: t.seriesId ?? t.series_id ?? undefined,
                    isOccurrenceCancelled: t.isOccurrenceCancelled ?? t.is_occurrence_cancelled ?? false,
                    imageUrls: t.imageUrls ?? t.image_urls ?? [],
                    updatedAt: t.updatedAt ?? t.updated_at ?? Date.now(),
                    deletedAt: t.deletedAt ?? t.deleted_at ?? undefined,
                })));
            }
        });

        // --- PULL events ---
        await withRetry(async () => {
            const { data, error } = await supabase
                .from('events')
                .select('*')
                .eq('user_id', user.id);
            if (error) throw error;
            if (data && data.length > 0) {
                await db.events.bulkPut(data.map(e => ({
                    id: e.id,
                    title: e.title,
                    date: e.date,
                    time: e.time ?? undefined,
                    updatedAt: e.updatedAt ?? e.updated_at ?? Date.now(),
                    deletedAt: e.deletedAt ?? e.deleted_at ?? undefined,
                })));
            }
        });

        // --- PULL monthPlans ---
        await withRetry(async () => {
            const { data, error } = await supabase
                .from('month_plans')
                .select('*')
                .eq('user_id', user.id);
            if (error) throw error;
            if (data && data.length > 0) {
                await db.monthPlans.bulkPut(data.map(mp => ({
                    id: mp.id,
                    title: mp.title,
                    month: mp.month,
                    goalId: mp.goalId ?? mp.goal_id ?? undefined,
                    isDone: mp.isDone,
                    updatedAt: mp.updatedAt ?? mp.updated_at ?? Date.now(),
                    deletedAt: mp.deletedAt ?? mp.deleted_at ?? undefined,
                })));
            }
        });

        // --- PULL notes ---
        await withRetry(async () => {
            const { data, error } = await supabase
                .from('notes')
                .select('*')
                .eq('user_id', user.id);
            if (error) throw error;
            if (data && data.length > 0) {
                await db.notes.bulkPut(data.map(n => ({
                    id: n.id,
                    title: n.title,
                    content: n.content,
                    x: n.x,
                    y: n.y,
                    color: n.color,
                    taskId: n.taskId ?? n.task_id ?? undefined,
                    eventId: n.eventId ?? n.event_id ?? undefined,
                    directionId: n.directionId ?? n.direction_id ?? undefined,
                    updatedAt: n.updatedAt ?? n.updated_at ?? Date.now(),
                    deletedAt: n.deletedAt ?? n.deleted_at ?? undefined,
                })));
            }
        });

        // --- PULL recurringSeries ---
        await withRetry(async () => {
            const { data, error } = await supabase
                .from('recurring_series')
                .select('*')
                .eq('user_id', user.id);
            if (error) throw error;
            if (data && data.length > 0) {
                await db.recurringSeries.bulkPut(data.map(rs => ({
                    id: rs.id,
                    title: rs.title,
                    rule: rs.rule,
                    startDate: rs.startDate ?? rs.start_date,
                    endDate: rs.endDate ?? rs.end_date ?? undefined,
                    priority: rs.priority,
                    updatedAt: rs.updatedAt ?? rs.updated_at ?? Date.now(),
                    deletedAt: rs.deletedAt ?? rs.deleted_at ?? undefined,
                })));
            }
        });

        // --- PULL sessions ---
        await withRetry(async () => {
            const { data, error } = await supabase
                .from('pomodoro_sessions')
                .select('*')
                .eq('user_id', user.id);
            if (error) throw error;
            if (data && data.length > 0) {
                await db.sessions.bulkPut(data.map(s => ({
                    id: s.id,
                    taskId: s.task_id ?? undefined,
                    durationMin: s.duration_min,
                    completedAt: s.completed_at,
                    date: s.date ?? undefined,
                    updatedAt: s.updated_at ?? Date.now(),
                    deletedAt: s.deleted_at ?? undefined,
                })));
            }
        });

        console.log('Синхронизация завершена!');
    } catch (error) {
        console.error('Ошибка синхронизации:', error);
    } finally {
        isSyncing = false;
    }
}