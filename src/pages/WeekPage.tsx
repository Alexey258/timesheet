import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Task } from '../db/schema';
import RecurringForm from '../components/RecurringForm';
import { createTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';

export default function WeekPage() {
    const [newTitle, setNewTitle] = useState('');
    const [selectedPlanId, setSelectedPlanId] = useState<string | ''>('');
    const [selectedDate, setSelectedDate] = useState(new Date().toLocaleDateString('sv-SE'));

    const today = new Date();
    const startOfWeek = new Date(today);
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    startOfWeek.setDate(diff);

    const weekDays: { dateStr: string; dayName: string; dayNumber: number; isToday: boolean }[] = [];
    for (let i = 0; i < 7; i++) {
        const d = new Date(startOfWeek);
        d.setDate(startOfWeek.getDate() + i);
        weekDays.push({
            dateStr: d.toLocaleDateString('sv-SE'),
            dayName: d.toLocaleDateString('ru-RU', { weekday: 'short' }),
            dayNumber: d.getDate(),
            isToday: d.toLocaleDateString('sv-SE') === today.toLocaleDateString('sv-SE')
        });
    }

    const tasks = useLiveQuery(
        () => db.tasks
            .where('date')
            .between(weekDays[0].dateStr, weekDays[6].dateStr, true, true)
            .filter(t => !t.deletedAt)
            .toArray()
    ) || [];

    const monthPlans = useLiveQuery(
        () => db.monthPlans.where('month').equals(new Date().toISOString().slice(0, 7)).toArray()
    ) || [];

    const addTask = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim()) return;

        await createTask({
            title: newTitle.trim(),
            date: selectedDate,
            isDone: false,
            priority: 'med',
            importance: 'med',
            isFocus: false,
            pomodoroDone: 0,
            pomodoroPlan: 1,
            monthPlanId: selectedPlanId ? String(selectedPlanId) : undefined,
        });

        syncData().catch(console.error);
        setNewTitle('');
        setSelectedPlanId('');
    };

    const toggleTask = async (task: Task) => {
        if (!task.id) return;
        await db.tasks.update(task.id, {
            isDone: !task.isDone,
            updatedAt: Date.now()
        });
        syncData().catch(console.error);
    };

    const cancelOccurrence = async (e: React.MouseEvent, task: Task) => {
        e.stopPropagation();
        if (!task.id) return;

        if (confirm('Отменить только этот день? Остальные повторения останутся.')) {
            await db.tasks.update(task.id, {
                isOccurrenceCancelled: true,
                updatedAt: Date.now()
            });
            syncData().catch(console.error);
        }
    };

    const getPlanTitle = (planId?: string) => {
        if (!planId) return null;
        return monthPlans.find(p => p.id === planId)?.title;
    };

    return (
        <div className="max-w-7xl mx-auto">
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mb-6">Неделя</h1>

            <form onSubmit={addTask} className="flex flex-col md:flex-row gap-2 mb-4 bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm transition-colors">
                <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Что нужно сделать?"
                    className="flex-1 px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm sm:text-base bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400"
                />
                <div className="flex flex-col sm:flex-row gap-2">
                    <select
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm sm:text-base"
                    >
                        {weekDays.map(d => (
                            <option key={d.dateStr} value={d.dateStr}>{d.dayName}, {d.dayNumber}</option>
                        ))}
                    </select>
                    <select
                        value={selectedPlanId}
                        onChange={(e) => setSelectedPlanId(e.target.value)}
                        className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm sm:text-base md:w-64"
                    >
                        <option value="">-- Без привязки --</option>
                        {monthPlans.filter(p => !p.isDone).map(plan => (
                            <option key={plan.id} value={plan.id}>{plan.title}</option>
                        ))}
                    </select>
                    <button type="submit" className="px-6 py-2 bg-slate-900 dark:bg-indigo-600 text-white rounded-xl hover:bg-slate-800 dark:hover:bg-indigo-700 font-medium text-sm sm:text-base transition-colors">
                        Добавить
                    </button>
                </div>
            </form>

            <RecurringForm />

            <div className="grid grid-cols-1 md:grid-cols-7 gap-4 mt-6">
                {weekDays.map((day) => {
                    const dayTasks = tasks.filter(t => t.date === day.dateStr && !t.isOccurrenceCancelled);

                    return (
                        <div key={day.dateStr} className={`flex flex-col gap-3 p-3 md:p-0 rounded-xl md:rounded-none ${day.isToday ? 'bg-indigo-50/50 dark:bg-indigo-900/20 md:bg-slate-100 md:dark:bg-slate-800 border border-indigo-100 dark:border-indigo-800 md:border-0' : ''}`}>
                            <div className={`text-center pb-2 border-b flex md:flex-col items-center justify-center gap-2 md:gap-0 ${day.isToday ? 'border-indigo-200 dark:border-indigo-800 md:border-slate-300 md:dark:border-slate-700' : 'border-slate-200 dark:border-slate-700'}`}>
                                <div className="text-xs md:text-sm text-slate-500 dark:text-slate-400 uppercase tracking-wider">{day.dayName}</div>
                                <div className={`text-xl md:text-2xl font-semibold ${day.isToday ? 'text-indigo-600 dark:text-indigo-400 md:text-red-500' : 'text-slate-900 dark:text-white'}`}>
                                    {day.dayNumber}
                                </div>
                            </div>

                            <div className="space-y-2 flex-1">
                                {dayTasks.map(task => {
                                    const planTitle = getPlanTitle(task.monthPlanId);
                                    return (
                                        <div key={task.id} className={`p-3 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm group relative transition-colors ${task.isDone ? 'opacity-50' : ''}`}>
                                            <div className="flex items-start gap-2 cursor-pointer" onClick={() => toggleTask(task)}>
                                                <input type="checkbox" checked={task.isDone} readOnly className="w-4 h-4 mt-0.5 flex-shrink-0 rounded border-slate-300 dark:border-slate-600" />
                                                <span className={`font-medium ${task.isDone ? 'line-through text-slate-500 dark:text-slate-400' : 'text-slate-800 dark:text-slate-100'}`}>
                                                    {task.title}
                                                    {task.seriesId && <span className="ml-1 text-blue-500" title="Повторяющаяся">🔁</span>}
                                                </span>
                                            </div>

                                            {planTitle && (
                                                <div className="mt-2 text-[10px] text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-1 rounded-md truncate">
                                                    📅 {planTitle}
                                                </div>
                                            )}

                                            {task.seriesId && (
                                                <button
                                                    onClick={(e) => cancelOccurrence(e, task)}
                                                    className="absolute top-2 right-2 opacity-100 md:opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 transition-opacity p-1"
                                                    title="Отменить только этот день"
                                                >
                                                    ✕
                                                </button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}