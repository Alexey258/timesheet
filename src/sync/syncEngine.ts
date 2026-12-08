import { supabase } from './supabaseClient';
import { db } from '../db/schema';

export async function syncData() {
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
        if (e.message === '403 Forbidden') throw e;
        return;
    }

    if (!user) return;

    try {       
        // --- 1. PUSH задачи ---
        const allLocalTasks = await db.tasks.toArray();
        if (allLocalTasks.length > 0) {
            await supabase.from('tasks').upsert(allLocalTasks.map(t => ({
                id: t.id, user_id: user.id, title: t.title, date: t.date, isDone: t.isDone,
                priority: t.priority, importance: t.importance, isFocus: t.isFocus,
                pomodoroDone: t.pomodoroDone, pomodoroPlan: t.pomodoroPlan,
                monthPlanId: t.monthPlanId, seriesId: t.seriesId,
                isOccurrenceCancelled: t.isOccurrenceCancelled || false,
                imageUrl: t.imageUrl || null, 
                updatedAt: t.updatedAt, deletedAt: t.deletedAt || null
            })));
        }

        // --- 2. PULL задачи ---
        const { data: remoteTasks } = await supabase.from('tasks').select('*').eq('user_id', user.id).limit(100);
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
                            imageUrl: rt.imageUrl || undefined, 
                            updatedAt: rt.updatedAt, deletedAt: rt.deletedAt || undefined
                        });
                    }
                }
            });
        }

        // --- 3. PUSH события ---
        const allLocalEvents = await db.events.toArray();
        if (allLocalEvents.length > 0) {
            await supabase.from('events').upsert(allLocalEvents.map(e => ({
                id: e.id, user_id: user.id, title: e.title, date: e.date,
                time: e.time || null, updatedAt: e.updatedAt, deletedAt: e.deletedAt || null
            })));
        }

        // --- 4. PULL события ---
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

        // --- 5. PUSH цели ---
        const allLocalGoals = await db.goals.toArray();
        if (allLocalGoals.length > 0) {
            await supabase.from('goals').upsert(allLocalGoals.map(g => ({
                id: g.id, user_id: user.id, title: g.title, year: g.year,
                direction: g.direction, isDone: g.isDone, parentId: g.parentId || null,
                updatedAt: g.updatedAt, deletedAt: g.deletedAt || null
            })));
        }

        // --- 6. PULL цели ---
        const { data: remoteGoals } = await supabase.from('goals').select('*').eq('user_id', user.id);
        if (remoteGoals) {
            await db.transaction('rw', db.goals, async () => {
                for (const rg of remoteGoals) {
                    const localGoal = await db.goals.get(rg.id);
                    if (!localGoal || rg.updatedAt > localGoal.updatedAt) {
                        await db.goals.put({
                            id: rg.id, title: rg.title, year: rg.year,
                            direction: rg.direction, isDone: rg.isDone, parentId: rg.parentId || undefined,
                            updatedAt: rg.updatedAt, deletedAt: rg.deletedAt || undefined
                        });
                    }
                }
            });
        }

        // --- 7. PUSH месячные планы ---
        const allLocalMonthPlans = await db.monthPlans.toArray();
        if (allLocalMonthPlans.length > 0) {
            await supabase.from('month_plans').upsert(allLocalMonthPlans.map(mp => ({
                id: mp.id, user_id: user.id, title: mp.title, month: mp.month,
                goalId: mp.goalId || null, isDone: mp.isDone,
                updatedAt: mp.updatedAt, deletedAt: mp.deletedAt || null
            })));
        }

        // --- 8. PULL месячные планы ---
        const { data: remoteMonthPlans } = await supabase.from('month_plans').select('*').eq('user_id', user.id);
        if (remoteMonthPlans) {
            await db.transaction('rw', db.monthPlans, async () => {
                for (const rmp of remoteMonthPlans) {
                    const localMP = await db.monthPlans.get(rmp.id);
                    if (!localMP || rmp.updatedAt > localMP.updatedAt) {
                        await db.monthPlans.put({
                            id: rmp.id, title: rmp.title, month: rmp.month,
                            goalId: rmp.goalId || undefined, isDone: rmp.isDone,
                            updatedAt: rmp.updatedAt, deletedAt: rmp.deletedAt || undefined
                        });
                    }
                }
            });
        }

        // --- 9. PUSH повторяющиеся серии ---
        const allLocalSeries = await db.recurringSeries.toArray();
        if (allLocalSeries.length > 0) {
            await supabase.from('recurring_series').upsert(allLocalSeries.map(rs => ({
                id: rs.id, user_id: user.id, title: rs.title, rule: rs.rule,
                startDate: rs.startDate, endDate: rs.endDate || null,
                priority: rs.priority,
                updatedAt: rs.updatedAt, deletedAt: rs.deletedAt || null
            })));
        }

        // --- 10. PULL повторяющиеся серии ---
        const { data: remoteSeries } = await supabase.from('recurring_series').select('*').eq('user_id', user.id);
        if (remoteSeries) {
            await db.transaction('rw', db.recurringSeries, async () => {
                for (const rs of remoteSeries) {
                    const localRS = await db.recurringSeries.get(rs.id);
                    if (!localRS || rs.updatedAt > localRS.updatedAt) {
                        await db.recurringSeries.put({
                            id: rs.id, title: rs.title, rule: rs.rule,
                            startDate: rs.startDate, endDate: rs.endDate || undefined,
                            priority: rs.priority,
                            updatedAt: rs.updatedAt, deletedAt: rs.deletedAt || undefined
                        });
                    }
                }
            });
        }

               // --- 11. PUSH сессии помодоро ---
        const allLocalSessions = await db.sessions.toArray();
        if (allLocalSessions.length > 0) {
            const sessionsToSync = allLocalSessions.map(s => ({
                id: s.id, 
                user_id: user.id, 
                task_id: s.taskId || null,
                // ПРИНУДИТЕЛЬНОЕ ОКРУГЛЕНИЕ
                duration_min: Math.round(Number(s.durationMin) || 0), 
                completed_at: s.completedAt,
                updated_at: s.updatedAt, 
                deleted_at: s.deletedAt || null
            }));

            // Отправляем только те, где duration_min > 0
            const validSessions = sessionsToSync.filter(s => s.duration_min > 0);

            if (validSessions.length > 0) {
                await supabase.from('pomodoro_sessions').upsert(validSessions);
            }
        }

        // --- 12. PULL сессии помодоро ---
        const { data: remoteSessions } = await supabase.from('pomodoro_sessions').select('*').eq('user_id', user.id);
        if (remoteSessions) {
            await db.transaction('rw', db.sessions, async () => {
                for (const rs of remoteSessions) {
                    const localSession = await db.sessions.get(rs.id);
                    if (!localSession || rs.updated_at > localSession.updatedAt) {
                        await db.sessions.put({
                            id: rs.id, taskId: rs.task_id || undefined,
                            durationMin: rs.duration_min, completedAt: rs.completed_at,
                            updatedAt: rs.updated_at, deletedAt: rs.deleted_at || undefined
                        });
                    }
                }
            });
        }

        // --- 13. PUSH направления ---
        const allDirections = await db.directions.toArray();
        if (allDirections.length > 0) {
            await supabase.from('directions').upsert(allDirections.map(d => ({
                id: d.id, user_id: user.id, name: d.name,
                updatedAt: d.updatedAt, deletedAt: d.deletedAt || null
            })));
        }

        // --- 14. PULL направления ---
        const { data: remoteDirections } = await supabase.from('directions').select('*').eq('user_id', user.id);
        if (remoteDirections) {
            await db.transaction('rw', db.directions, async () => {
                for (const rd of remoteDirections) {
                    const localDir = await db.directions.get(rd.id);
                    if (!localDir || rd.updatedAt > localDir.updatedAt) {
                        await db.directions.put({
                            id: rd.id, name: rd.name,
                            updatedAt: rd.updatedAt, deletedAt: rd.deletedAt || undefined
                        });
                    }
                }
            });
        }

        // --- 15. PUSH заметки ---
        const allLocalNotes = await db.notes.toArray();
        if (allLocalNotes.length > 0) {
            await supabase.from('notes').upsert(allLocalNotes.map(n => ({
                id: n.id, user_id: user.id, title: n.title, content: n.content,
                x: n.x, y: n.y, color: n.color, taskId: n.taskId || null,
                updatedAt: n.updatedAt, deletedAt: n.deletedAt || null
            })));
        }

        // --- 16. PULL заметки ---
        const { data: remoteNotes } = await supabase.from('notes').select('*').eq('user_id', user.id);
        if (remoteNotes) {
            await db.transaction('rw', db.notes, async () => {
                for (const rn of remoteNotes) {
                    const localNote = await db.notes.get(rn.id);
                    if (!localNote || rn.updatedAt > localNote.updatedAt) {
                        await db.notes.put({
                            id: rn.id, title: rn.title, content: rn.content,
                            x: rn.x, y: rn.y, color: rn.color, taskId: rn.taskId || undefined,
                            updatedAt: rn.updatedAt, deletedAt: rn.deletedAt || undefined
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