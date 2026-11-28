import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Task } from '../db/schema';
import RecurringForm from '../components/RecurringForm';
import { createTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';

export default function WeekPage() {
    const [newTitle, setNewTitle] = useState('');
    const [selectedPlanId, setSelectedPlanId] = useState<number | ''>('');
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

    const today = new Date();
    const startOfWeek = new Date(today);
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    startOfWeek.setDate(diff);

    const weekDays = [];
    for (let i = 0; i < 7; i++) {
        const d = new Date(startOfWeek);
        d.setDate(startOfWeek.getDate() + i);
        weekDays.push({
            dateStr: d.toISOString().split('T')[0],
            dayName: d.toLocaleDateString('ru-RU', { weekday: 'short' }),
            dayNumber: d.getDate(),
            isToday: d.toISOString().split('T')[0] === today.toISOString().split('T')[0]
        });
    }

    const tasks = useLiveQuery(
        () => db.tasks
            .where('date')
            .between(weekDays[0].dateStr, weekDays[6].dateStr, true, true)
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
            date: selectedDate, // <-- Используем состояние вашего компонента
            isDone: false,
            priority: 'med',
            importance: 'med',
            isFocus: false,
            pomodoroDone: 0,
            pomodoroPlan: 1,
            monthPlanId: selectedPlanId ? String(selectedPlanId) : undefined, // <-- Привязываем к месячному плану
        });

        syncData().catch(console.error); // Отправляем в облако
        setNewTitle('');
        setSelectedPlanId('');
    };

    const toggleTask = async (task: Task) => {
        if (!task.id) return;
        await db.tasks.update(task.id, {
            isDone: !task.isDone,
            updatedAt: Date.now()
        });
    };

    // НОВОЕ: Отмена конкретного вхождения
    const cancelOccurrence = async (e: React.MouseEvent, task: Task) => {
        e.stopPropagation(); // Чтобы не сработал toggleTask
        if (!task.id) return;

        if (confirm('Отменить только этот день? Остальные повторения останутся.')) {
            await db.tasks.update(task.id, {
                isOccurrenceCancelled: true,
                updatedAt: Date.now()
            });
        }
    };

    const getPlanTitle = (planId?: number) => {
        if (!planId) return null;
        return monthPlans.find(p => p.id === planId)?.title;
    };

    return (
        <div className="max-w-7xl">
            <h1 className="text-2xl font-semibold mb-6">Неделя</h1>

            {/* Форма обычной задачи */}
            <form onSubmit={addTask} className="flex flex-col md:flex-row gap-2 mb-4 bg-white p-4 rounded-xl border border-slate-200">
                <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Что нужно сделать?"
                    className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-slate-500"
                />
                <select value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg bg-white">
                    {weekDays.map(d => (
                        <option key={d.dateStr} value={d.dateStr}>{d.dayName}, {d.dayNumber}</option>
                    ))}
                </select>
                <select value={selectedPlanId} onChange={(e) => setSelectedPlanId(e.target.value ? Number(e.target.value) : '')} className="px-3 py-2 border border-slate-300 rounded-lg bg-white md:w-64">
                    <option value="">-- Без привязки --</option>
                    {monthPlans.filter(p => !p.isDone).map(plan => (
                        <option key={plan.id} value={plan.id}>{plan.title}</option>
                    ))}
                </select>
                <button type="submit" className="px-6 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800">
                    Добавить
                </button>
            </form>

            {/* Форма повторяющихся задач */}
            <RecurringForm />

            {/* Сетка */}
            <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
                {weekDays.map((day) => {
                    const dayTasks = tasks.filter(t => t.date === day.dateStr && !t.isOccurrenceCancelled);

                    return (
                        <div key={day.dateStr} className={`flex flex-col gap-3 ${day.isToday ? 'bg-slate-100 rounded-xl p-2 -m-2' : ''}`}>
                            <div className="text-center pb-2 border-b border-slate-300">
                                <div className="text-sm text-slate-500 uppercase tracking-wider">{day.dayName}</div>
                                <div className={`text-2xl font-semibold ${day.isToday ? 'text-red-500' : 'text-slate-900'}`}>
                                    {day.dayNumber}
                                </div>
                            </div>

                            <div className="space-y-2 flex-1">
                                {dayTasks.map(task => {
                                    const planTitle = getPlanTitle(task.monthPlanId);
                                    return (
                                        <div key={task.id} className={`p-2 text-xs bg-white border rounded shadow-sm group relative ${task.isDone ? 'opacity-50' : ''
                                            }`}>
                                            <div className="flex items-start gap-1 cursor-pointer" onClick={() => toggleTask(task)}>
                                                <input type="checkbox" checked={task.isDone} readOnly className="w-3 h-3 mt-0.5 flex-shrink-0" />
                                                <span className={`font-medium ${task.isDone ? 'line-through text-slate-500' : 'text-slate-800'}`}>
                                                    {task.title}
                                                    {task.seriesId && <span className="ml-1 text-blue-500" title="Повторяющаяся">🔁</span>}
                                                </span>
                                            </div>

                                            {planTitle && (
                                                <div className="mt-1.5 text-[10px] text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded truncate">
                                                    📅 {planTitle}
                                                </div>
                                            )}

                                            {/* Кнопка отмены вхождения */}
                                            {task.seriesId && (
                                                <button
                                                    onClick={(e) => cancelOccurrence(e, task)}
                                                    className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 transition-opacity"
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