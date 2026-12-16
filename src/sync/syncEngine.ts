import { supabase } from './supabaseClient';
import { db } from '../db/schema';
import { useSyncStore } from '../stores/syncStore';

let isSyncing = false;
let pendingSync = false;
let syncTimer: ReturnType<typeof setTimeout> | null = null;
let lastSyncAttemptAt = 0;

const SYNC_TIMEOUT_MS = 20000;
const REFRESH_THRESHOLD_MS = 60_000;
const MIN_SYNC_INTERVAL_MS = 15_000;

export function scheduleSync(delay = 3000, opts: { force?: boolean } = {}) {
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
        syncTimer = null;
        syncData({ pull: false, force: opts.force }).catch(console.error);
    }, delay);
}

async function withRetry<T>(fn: () => Promise<T>, retries = 3, delayMs = 1000): Promise<T | null> {
    for (let attempt = 0; attempt < retries; attempt++) {
        try {
            return await fn();
        } catch (e: any) {
            const status = e?.status ?? e?.code;
            const isClientError = typeof status === 'number' && status >= 400 && status < 500 && status !== 429;
            if (isClientError || attempt === retries - 1) {
                console.error(`Ошибка после ${attempt + 1} попыток:`, e);
                return null;
            }
            await new Promise(res => setTimeout(res, delayMs * Math.pow(2, attempt)));
        }
    }
    return null;
}

async function mergeByUpdatedAt<T extends { id: string; updatedAt?: number }>(
    table: any,
    remote: T[]
) {
    const localAll = await table.toArray();
    const localMap = new Map(localAll.map((l: any) => [l.id, l]));
    const toPut: T[] = [];

    for (const r of remote) {
        const local = localMap.get(r.id) as { updatedAt?: number } | undefined;
        if (!local || (r.updatedAt ?? 0) >= (local.updatedAt ?? 0)) {
            toPut.push(r);
        }
    }

    if (toPut.length > 0) {
        await table.bulkPut(toPut);
    }
}

export async function syncData(options: { pull?: boolean; force?: boolean } = {}) {
    if (isSyncing) {
        pendingSync = true;
        return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    const now = Date.now();
    if (!options.pull && !options.force && now - lastSyncAttemptAt < MIN_SYNC_INTERVAL_MS) {
        return;
    }
    lastSyncAttemptAt = now;

    const { setSyncing, setLastSync, setError } = useSyncStore.getState();

    let user = null;
    try {
        let { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) {
            console.warn('Ошибка getSession:', sessionError);
        }

        if (session?.expires_at) {
            const expiresAtMs = session.expires_at * 1000;
            if (expiresAtMs - Date.now() < REFRESH_THRESHOLD_MS) {
                const { data: refreshed, error: refreshError } = await supabase.auth.refreshSession();
                if (refreshError) {
                    console.warn('Не удалось обновить сессию:', refreshError);
                } else if (refreshed.session) {
                    session = refreshed.session;
                }
            }
        }

        if (!session) return;

        const { data, error } = await supabase.auth.getUser();
        if (error?.status === 403) throw new Error('403 Forbidden');
        user = data.user;
    } catch (e: any) {
        if (e.message === '403 Forbidden') throw e;
        return;
    }

    if (!user) return;

    isSyncing = true;
    setSyncing(true);
    setError(null);

    const timeout = setTimeout(() => {
        console.warn('Синхронизация превысила таймаут');
        isSyncing = false;
        setSyncing(false);
    }, SYNC_TIMEOUT_MS);

    try {
        // ================= PUSH =================

        // --- PUSH tasks ---
        const allLocalTasks = await db.tasks.toArray();
        const validTasks = allLocalTasks.filter(t => t.title && t.date);
        if (validTasks.length > 0) {
            await withRetry(async () => {
                const { error } = await supabase.from('tasks').upsert(validTasks.map(t => ({
                    id: t.id, user_id: user!.id, title: t.title, date: t.date,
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
                    id: e.id, user_id: user!.id, title: e.title, date: e.date,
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
                    id: g.id, user_id: user!.id, title: g.title, year: g.year,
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
                    id: mp.id, user_id: user!.id, title: mp.title, month: mp.month,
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
                    id: rs.id, user_id: user!.id, title: rs.title, rule: rs.rule,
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
                id: s.id, user_id: user!.id, task_id: s.taskId || null,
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
                    id: d.id, user_id: user!.id, name: d.name,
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
                    id: n.id, user_id: user!.id, title: n.title, content: n.content,
                    x: n.x, y: n.y, color: n.color,
                    taskId: n.taskId || null,
                    eventId: n.eventId || null,
                    directionId: n.directionId || null,
                    updatedAt: n.updatedAt, deletedAt: n.deletedAt || null
                })));
                if (error) throw error;
            });
        }

        // --- PUSH push_subscriptions (если таблица есть в Dexie) ---
        const pushTable = (db as any).pushSubscriptions;
        if (pushTable) {
            const allSubs = await pushTable.toArray();
            if (allSubs.length > 0) {
                await withRetry(async () => {
                    const { error } = await supabase.from('push_subscriptions').upsert(allSubs.map((s: any) => ({
                        id: s.id,
                        user_id: user!.id,
                        endpoint: s.endpoint,
                        p256dh: s.p256dh || s.keys?.p256dh || null,
                        auth: s.auth || s.keys?.auth || null,
                        updatedAt: s.updatedAt ?? Date.now(),
                    })));
                    if (error) throw error;
                }, 2, 800);
            }
        }

        // ================= PULL =================
        if (options.pull !== false) {
            await withRetry(async () => {
                const { data, error } = await supabase.from('directions').select('*').eq('user_id', user!.id);
                if (error) throw error;
                if (data?.length) {
                    await mergeByUpdatedAt(db.directions, data.map((d: any) => ({
                        id: d.id, name: d.name, icon: d.icon || 'Folder',
                        updatedAt: d.updatedAt ?? d.updated_at ?? Date.now(),
                        deletedAt: d.deletedAt ?? d.deleted_at ?? undefined,
                    })));
                }
            });

            await withRetry(async () => {
                const { data, error } = await supabase.from('goals').select('*').eq('user_id', user!.id);
                if (error) throw error;
                if (data?.length) {
                    await mergeByUpdatedAt(db.goals, data.map((g: any) => ({
                        id: g.id, title: g.title, year: g.year, direction: g.direction,
                        isDone: g.isDone, parentId: g.parentId ?? g.parent_id ?? null,
                        updatedAt: g.updatedAt ?? g.updated_at ?? Date.now(),
                        deletedAt: g.deletedAt ?? g.deleted_at ?? undefined,
                    })));
                }
            });

            await withRetry(async () => {
                const { data, error } = await supabase.from('tasks').select('*').eq('user_id', user!.id);
                if (error) throw error;
                if (data?.length) {
                    await mergeByUpdatedAt(db.tasks, data.map((t: any) => ({
                        id: t.id, title: t.title, date: t.date, isDone: t.isDone,
                        priority: t.priority, importance: t.importance, isFocus: t.isFocus,
                        pomodoroDone: t.pomodoroDone, pomodoroPlan: t.pomodoroPlan,
                        monthPlanId: t.monthPlanId ?? t.month_plan_id ?? undefined,
                        seriesId: t.seriesId ?? t.series_id ?? undefined,
                        isOccurrenceCancelled: t.isOccurrenceCancelled ?? t.is_occurrence_cancelled ?? false,
                        imageUrls: t.imageUrls ?? t.image_urls ?? [],
                        updatedAt: t.updatedAt ?? t.updated_at ?? Date.now(),
                        deletedAt: t.deletedAt ?? t.deleted_at ?? undefined,
                    })));
                }
            });

            await withRetry(async () => {
                const { data, error } = await supabase.from('events').select('*').eq('user_id', user!.id);
                if (error) throw error;
                if (data?.length) {
                    await mergeByUpdatedAt(db.events, data.map((e: any) => ({
                        id: e.id, title: e.title, date: e.date, time: e.time ?? undefined,
                        updatedAt: e.updatedAt ?? e.updated_at ?? Date.now(),
                        deletedAt: e.deletedAt ?? e.deleted_at ?? undefined,
                    })));
                }
            });

            await withRetry(async () => {
                const { data, error } = await supabase.from('month_plans').select('*').eq('user_id', user!.id);
                if (error) throw error;
                if (data?.length) {
                    await mergeByUpdatedAt(db.monthPlans, data.map((mp: any) => ({
                        id: mp.id, title: mp.title, month: mp.month,
                        goalId: mp.goalId ?? mp.goal_id ?? undefined, isDone: mp.isDone,
                        updatedAt: mp.updatedAt ?? mp.updated_at ?? Date.now(),
                        deletedAt: mp.deletedAt ?? mp.deleted_at ?? undefined,
                    })));
                }
            });

            await withRetry(async () => {
                const { data, error } = await supabase.from('notes').select('*').eq('user_id', user!.id);
                if (error) throw error;
                if (data?.length) {
                    await mergeByUpdatedAt(db.notes, data.map((n: any) => ({
                        id: n.id, title: n.title, content: n.content, x: n.x, y: n.y, color: n.color,
                        taskId: n.taskId ?? n.task_id ?? undefined,
                        eventId: n.eventId ?? n.event_id ?? undefined,
                        directionId: n.directionId ?? n.direction_id ?? undefined,
                        updatedAt: n.updatedAt ?? n.updated_at ?? Date.now(),
                        deletedAt: n.deletedAt ?? n.deleted_at ?? undefined,
                    })));
                }
            });

            await withRetry(async () => {
                const { data, error } = await supabase.from('recurring_series').select('*').eq('user_id', user!.id);
                if (error) throw error;
                if (data?.length) {
                    await mergeByUpdatedAt(db.recurringSeries, data.map((rs: any) => ({
                        id: rs.id, title: rs.title, rule: rs.rule,
                        startDate: rs.startDate ?? rs.start_date,
                        endDate: rs.endDate ?? rs.end_date ?? undefined,
                        priority: rs.priority,
                        updatedAt: rs.updatedAt ?? rs.updated_at ?? Date.now(),
                        deletedAt: rs.deletedAt ?? rs.deleted_at ?? undefined,
                    })));
                }
            });

            await withRetry(async () => {
                const { data, error } = await supabase.from('pomodoro_sessions').select('*').eq('user_id', user!.id);
                if (error) throw error;
                if (data?.length) {
                    await mergeByUpdatedAt(db.sessions, data.map((s: any) => ({
                        id: s.id, taskId: s.task_id ?? undefined,
                        durationMin: s.duration_min, completedAt: s.completed_at,
                        date: s.date ?? undefined,
                        updatedAt: s.updated_at ?? Date.now(),
                        deletedAt: s.deleted_at ?? undefined,
                    })));
                }
            });

            if (pushTable) {
                await withRetry(async () => {
                    const { data, error } = await supabase.from('push_subscriptions').select('*').eq('user_id', user!.id);
                    if (error) throw error;
                    if (data?.length) {
                        await mergeByUpdatedAt(pushTable, data.map((s: any) => ({
                            id: s.id,
                            endpoint: s.endpoint,
                            p256dh: s.p256dh ?? undefined,
                            auth: s.auth ?? undefined,
                            updatedAt: s.updatedAt ?? s.updated_at ?? Date.now(),
                        })));
                    }
                }, 2, 800);
            }
        }

        setLastSync(Date.now());
        console.log('Синхронизация завершена!');
    } catch (error: any) {
        console.error('Ошибка синхронизации:', error);
        setError(error?.message || 'Ошибка синхронизации');
    } finally {
        clearTimeout(timeout);
        isSyncing = false;
        setSyncing(false);
        if (pendingSync) {
            pendingSync = false;
            scheduleSync(100, { force: true });
        }
    }
}