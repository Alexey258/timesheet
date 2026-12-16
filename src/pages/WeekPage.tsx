import { useState, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Task, type Event } from '../db/schema';
import RecurringForm from '../components/RecurringForm';
import { createTask } from '../db/dbHelpers';
import { scheduleSync } from '../sync/syncEngine';
import { GlassCard } from '../components/GlassCard';
import { PageHeader } from '../components/PageHeader';
import TaskEditModal from '../components/TaskEditModal';
import EventEditModal from '../components/EventEditModal';
import Toast from '../components/Toast';
import { useHotkey } from '../hooks/useHotkey';
import { SkeletonList } from '../components/Skeleton';
import { formatTaskDate } from '../lib/dateFormat';
import { Inbox, CheckCircle2, Circle, Trash2, X, Clock, ListTodo, CalendarDays, Plus, FileText, Search } from 'lucide-react';

type ViewMode = 'tasks' | 'events';

const MAX_TITLE_LENGTH = 200;

function validateTitle(title: string): string | null {
    const trimmed = title.trim();
    if (!trimmed) return 'Введите название';
    if (trimmed.length > MAX_TITLE_LENGTH) return `Название не должно превышать ${MAX_TITLE_LENGTH} символов`;
    return null;
}

export default function WeekPage() {
    const [viewMode, setViewMode] = useState<ViewMode>('tasks');
    const [searchQuery, setSearchQuery] = useState('');
    const taskInputRef = useRef<HTMLInputElement>(null);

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

    const [newTitle, setNewTitle] = useState('');
    const [selectedPlanId, setSelectedPlanId] = useState<string | ''>('');
    const [selectedDate, setSelectedDate] = useState(new Date().toLocaleDateString('sv-SE'));
    const [pomodoroPlan, setPomodoroPlan] = useState<number>(1);
    const [editingTask, setEditingTask] = useState<Task | null>(null);
    const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);

    const [taskTitleError, setTaskTitleError] = useState<string | null>(null);
    const [eventTitleError, setEventTitleError] = useState<string | null>(null);

    const [newEventTitle, setNewEventTitle] = useState('');
    const [newEventTime, setNewEventTime] = useState('12:00');
    const [newEventDate, setNewEventDate] = useState(new Date().toLocaleDateString('sv-SE'));
    const [editingEvent, setEditingEvent] = useState<Event | null>(null);

    const [draggingTask, setDraggingTask] = useState<Task | null>(null);
    const [dragOverDay, setDragOverDay] = useState<string | null>(null);

    const [toast, setToast] = useState({ visible: false, message: '', onUndo: undefined as (() => void) | undefined });

    useHotkey('1', () => setViewMode('tasks'));
    useHotkey('2', () => setViewMode('events'));

    const tasksQuery = useLiveQuery(
        () => db.tasks.where('date').between(weekDays[0].dateStr, weekDays[6].dateStr, true, true).filter(t => !t.deletedAt).toArray(),
        [weekDays[0].dateStr, weekDays[6].dateStr]
    );
    const tasks = tasksQuery || [];
    const isTasksLoading = tasksQuery === undefined;

    const weekEvents = useLiveQuery(
        () => db.events.where('date').between(weekDays[0].dateStr, weekDays[6].dateStr, true, true).filter(e => !e.deletedAt).toArray(),
        [weekDays[0].dateStr, weekDays[6].dateStr]
    ) || [];
    const monthPlans = useLiveQuery(() => db.monthPlans.where('month').equals(new Date().toISOString().slice(0, 7)).toArray()) || [];
    const allNotes = useLiveQuery(() => db.notes.filter(n => !n.deletedAt).toArray()) || [];

    const filteredTasks = tasks.filter(t => t.title.toLowerCase().includes(searchQuery.toLowerCase()));
    const filteredEvents = weekEvents.filter(e => e.title.toLowerCase().includes(searchQuery.toLowerCase()));

    const addTask = async (e: React.FormEvent) => {
        e.preventDefault();
        const error = validateTitle(newTitle);
        if (error) {
            setTaskTitleError(error);
            return;
        }
        setTaskTitleError(null);

        await createTask({
            title: newTitle.trim(), date: selectedDate, isDone: false, priority: 'med', importance: 'med', isFocus: false,
            pomodoroDone: 0, pomodoroPlan: pomodoroPlan, monthPlanId: selectedPlanId ? String(selectedPlanId) : undefined
        });
        scheduleSync();
        setNewTitle(''); setSelectedPlanId(''); setPomodoroPlan(1);
        taskInputRef.current?.focus();
    };

    const toggleTask = async (e: React.MouseEvent, task: Task) => {
        e.stopPropagation();
        if (!task.id) return;
        await db.tasks.update(task.id, { isDone: !task.isDone, updatedAt: Date.now() });
        scheduleSync();
    };

    const handleDeleteTaskClick = (e: React.MouseEvent, task: Task) => {
        e.stopPropagation();
        setTaskToDelete(task);
    };

    const confirmDeleteSingle = async () => {
        if (!taskToDelete?.id) return;
        if (taskToDelete.seriesId) {
            await db.tasks.update(taskToDelete.id, { isOccurrenceCancelled: true, updatedAt: Date.now() });
        } else {
            await db.tasks.update(taskToDelete.id, { deletedAt: Date.now(), updatedAt: Date.now() });
        }
        scheduleSync();

        const deletedTask = taskToDelete;
        setTaskToDelete(null);

        setToast({
            visible: true,
            message: `Задача "${deletedTask.title}" удалена`,
            onUndo: async () => {
                if (deletedTask.seriesId) {
                    await db.tasks.update(deletedTask.id, { isOccurrenceCancelled: false, updatedAt: Date.now() });
                } else {
                    await db.tasks.update(deletedTask.id, { deletedAt: undefined, updatedAt: Date.now() });
                }
                scheduleSync();
                setToast({ visible: false, message: '', onUndo: undefined });
            }
        });
    };

    const confirmDeleteSeries = async () => {
        if (!taskToDelete?.seriesId) return;
        await db.recurringSeries.update(taskToDelete.seriesId, { deletedAt: Date.now(), updatedAt: Date.now() });
        const tasksToDelete = await db.tasks.where('seriesId').equals(taskToDelete.seriesId).toArray();
        for (const t of tasksToDelete) {
            await db.tasks.update(t.id, { deletedAt: Date.now(), updatedAt: Date.now() });
        }
        scheduleSync();
        setTaskToDelete(null);
    };

    const getPlanTitle = (planId?: string) => {
        if (!planId) return null;
        return monthPlans.find(p => p.id === planId)?.title;
    };

    const addEvent = async (e: React.FormEvent) => {
        e.preventDefault();
        const error = validateTitle(newEventTitle);
        if (error) {
            setEventTitleError(error);
            return;
        }
        setEventTitleError(null);

        await db.events.add({
            id: crypto.randomUUID(),
            title: newEventTitle.trim(),
            date: newEventDate,
            time: newEventTime,
            updatedAt: Date.now(),
        });
        scheduleSync();
        setNewEventTitle('');
        setNewEventTime('12:00');
    };

    const deleteEvent = async (id: string) => {
        await db.events.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
        scheduleSync();
    };

    const handleDragStart = (e: React.DragEvent, task: Task) => {
        setDraggingTask(task);
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e: React.DragEvent, dateStr: string) => {
        e.preventDefault();
        setDragOverDay(dateStr);
    };

    const handleDragLeave = () => {
        setDragOverDay(null);
    };

    const handleDrop = async (e: React.DragEvent, dateStr: string) => {
        e.preventDefault();
        setDragOverDay(null);

        if (!draggingTask) return;

        if (draggingTask.date !== dateStr) {
            await db.tasks.update(draggingTask.id, { date: dateStr, updatedAt: Date.now() });
            scheduleSync();
        }
        setDraggingTask(null);
    };

    return (
        <div className="max-w-7xl mx-auto min-h-[calc(100vh-100px)] md:h-[calc(100vh-100px)] flex flex-col md:overflow-hidden pb-2">
            <PageHeader title="Неделя" subtitle="Планируйте свои задачи по дням" />

            <div className="flex bg-slate-200/50 dark:bg-slate-800/50 p-1 rounded-xl mb-4 w-fit mx-auto flex-shrink-0">
                <button
                    onClick={() => setViewMode('tasks')}
                    className={`flex items-center gap-2 px-4 sm:px-6 py-2 rounded-lg text-sm font-semibold transition-all ${viewMode === 'tasks' ? 'bg-white dark:bg-slate-700 shadow text-indigo-600 dark:text-indigo-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}
                >
                    <ListTodo className="w-4 h-4" /> Задачи
                </button>
                <button
                    onClick={() => setViewMode('events')}
                    className={`flex items-center gap-2 px-4 sm:px-6 py-2 rounded-lg text-sm font-semibold transition-all ${viewMode === 'events' ? 'bg-white dark:bg-slate-700 shadow text-orange-600 dark:text-orange-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}
                >
                    <CalendarDays className="w-4 h-4" /> События
                </button>
            </div>

            <div className="relative mb-4 flex-shrink-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={viewMode === 'tasks' ? 'Поиск по задачам...' : 'Поиск по событиям...'}
                    className="w-full pl-9 pr-4 py-2 bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
            </div>

            {viewMode === 'tasks' ? (
                <GlassCard className="flex flex-col md:flex-row gap-2 mb-4 p-3 flex-shrink-0">
                    <form onSubmit={addTask} className="flex flex-col md:flex-row gap-2 w-full">
                        <div className="w-full md:flex-1">
                            <input
                                ref={taskInputRef}
                                type="text"
                                value={newTitle}
                                onChange={(e) => {
                                    setNewTitle(e.target.value);
                                    if (taskTitleError) setTaskTitleError(null);
                                }}
                                aria-invalid={!!taskTitleError}
                                aria-describedby={taskTitleError ? 'week-task-title-error' : undefined}
                                placeholder="Что нужно сделать?"
                                className={`w-full px-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 text-sm sm:text-base bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white placeholder-slate-400 backdrop-blur-sm ${taskTitleError ? 'border-red-400 dark:border-red-500 focus:ring-red-500/50' : 'border-slate-300 dark:border-slate-600 focus:ring-indigo-500/50'}`}
                            />
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                            <input
                                type="date"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                className="w-full sm:w-auto px-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm sm:text-base backdrop-blur-sm cursor-pointer"
                            />
                            <select value={selectedPlanId} onChange={(e) => setSelectedPlanId(e.target.value)} className="w-full sm:w-auto px-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm sm:text-base md:w-48 backdrop-blur-sm cursor-pointer">
                                <option value="">-- Без привязки --</option>
                                {monthPlans.filter(p => !p.isDone).map(plan => <option key={plan.id} value={plan.id}>{plan.title}</option>)}
                            </select>
                            <select value={pomodoroPlan} onChange={(e) => setPomodoroPlan(Number(e.target.value))} className="w-full sm:w-32 px-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm sm:text-base backdrop-blur-sm cursor-pointer">
                                <option value={0}>Без таймера</option>
                                <option value={1}>1 🍅</option>
                                <option value={2}>2 🍅</option>
                                <option value={3}>3 🍅</option>
                                <option value={4}>4 🍅</option>
                            </select>
                            <button type="submit" className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium text-sm sm:text-base transition-colors whitespace-nowrap shadow-sm">Добавить</button>
                        </div>
                    </form>
                    {taskTitleError && (
                        <p id="week-task-title-error" role="alert" className="text-sm text-red-500 dark:text-red-400 md:ml-4">
                            {taskTitleError}
                        </p>
                    )}
                </GlassCard>
            ) : (
                <GlassCard className="flex flex-col md:flex-row gap-2 mb-4 p-3 flex-shrink-0">
                    <form onSubmit={addEvent} className="flex flex-col md:flex-row gap-2 w-full">
                        <div className="w-full md:flex-1">
                            <input
                                type="text"
                                value={newEventTitle}
                                onChange={(e) => {
                                    setNewEventTitle(e.target.value);
                                    if (eventTitleError) setEventTitleError(null);
                                }}
                                aria-invalid={!!eventTitleError}
                                aria-describedby={eventTitleError ? 'week-event-title-error' : undefined}
                                placeholder="Название события..."
                                className={`w-full px-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 text-sm sm:text-base bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white placeholder-slate-400 backdrop-blur-sm ${eventTitleError ? 'border-red-400 dark:border-red-500 focus:ring-red-500/50' : 'border-slate-300 dark:border-slate-600 focus:ring-orange-500/50'}`}
                            />
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                            <input type="date" value={newEventDate} onChange={(e) => setNewEventDate(e.target.value)} className="w-full sm:w-auto px-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm sm:text-base backdrop-blur-sm cursor-pointer" />
                            <input type="time" value={newEventTime} onChange={(e) => setNewEventTime(e.target.value)} className="w-full sm:w-32 px-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm sm:text-base backdrop-blur-sm cursor-pointer" />
                            <button type="submit" className="w-full sm:w-auto px-6 py-2.5 bg-orange-500 text-white rounded-xl hover:bg-orange-600 font-medium text-sm sm:text-base transition-colors whitespace-nowrap shadow-sm flex items-center gap-2 justify-center">
                                <Plus className="w-4 h-4" /> Добавить
                            </button>
                        </div>
                    </form>
                    {eventTitleError && (
                        <p id="week-event-title-error" role="alert" className="text-sm text-red-500 dark:text-red-400 md:ml-4">
                            {eventTitleError}
                        </p>
                    )}
                </GlassCard>
            )}

            {viewMode === 'tasks' && (
                <div className="flex-shrink-0 mb-4">
                    <RecurringForm />
                </div>
            )}

            {isTasksLoading && viewMode === 'tasks' ? (
                <div className="p-4"><SkeletonList count={4} /></div>
            ) : (
                <div className="flex-1 grid grid-cols-1 md:grid-cols-7 gap-3 md:min-h-0 md:overflow-hidden">
                    {weekDays.map((day) => {
                        const priorityOrder = { high: 0, med: 1, low: 2 };
                        const dayTasks = filteredTasks
                            .filter(t => t.date === day.dateStr && !t.isOccurrenceCancelled)
                            .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

                        const dayEvents = filteredEvents
                            .filter(e => e.date === day.dateStr)
                            .sort((a, b) => (a.time || '').localeCompare(b.time || ''));

                        return (
                            <div
                                key={day.dateStr}
                                className={`flex flex-col rounded-2xl min-h-[140px] md:h-full md:min-h-0 min-w-0 transition-colors ${day.isToday ? 'bg-indigo-50/50 dark:bg-indigo-900/10 border border-indigo-200 dark:border-indigo-800/50' :
                                    dragOverDay === day.dateStr ? 'bg-indigo-50 dark:bg-indigo-900/30 border-2 border-indigo-400' :
                                        'bg-slate-50/50 dark:bg-slate-900/30 border border-slate-200/60 dark:border-slate-800'
                                    }`}
                                onDragOver={(e) => handleDragOver(e, day.dateStr)}
                                onDragLeave={handleDragLeave}
                                onDrop={(e) => handleDrop(e, day.dateStr)}
                            >
                                <div className={`p-3 text-center border-b flex md:flex-col items-center justify-center gap-2 md:gap-1 flex-shrink-0 ${day.isToday ? 'border-indigo-200 dark:border-indigo-800/50' : 'border-slate-200/60 dark:border-slate-800'}`}>
                                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{day.dayName}</div>
                                    <div className={`text-xl md:text-2xl font-bold ${day.isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-900 dark:text-white'}`}>{day.dayNumber}</div>
                                </div>

                                <div className="flex-1 p-2 min-h-0 md:overflow-y-auto md:custom-scrollbar">
                                    {viewMode === 'events' && (
                                        <div className="space-y-2">
                                            {dayEvents.length === 0 ? (
                                                <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 py-10">
                                                    <CalendarDays className="w-8 h-8 mb-1 opacity-60" />
                                                    <span className="text-xs">Нет событий</span>
                                                </div>
                                            ) : (
                                                dayEvents.map(event => {
                                                    const note = allNotes.find(n => n.eventId === event.id);
                                                    return (
                                                        <div
                                                            key={event.id}
                                                            onClick={() => setEditingEvent(event)}
                                                            className="card-hover flex flex-col p-2 bg-orange-100/80 dark:bg-orange-900/30 border border-orange-200 dark:border-orange-800/50 rounded-lg shadow-sm cursor-pointer break-words"
                                                        >
                                                            <div className="flex items-center gap-1.5 text-[10px] font-bold text-orange-700 dark:text-orange-300 mb-0.5">
                                                                <Clock className="w-3 h-3 flex-shrink-0" />
                                                                {event.time || 'Весь день'}
                                                            </div>
                                                            <div className="text-xs font-medium text-slate-800 dark:text-slate-100 break-words">
                                                                {event.title}
                                                            </div>
                                                            {note && (
                                                                <div className="mt-1.5 text-[9px] text-slate-600 dark:text-slate-400 bg-white/50 dark:bg-black/20 p-1.5 rounded-md flex items-start gap-1">
                                                                    <FileText className="w-2.5 h-2.5 mt-0.5 flex-shrink-0" />
                                                                    <span className="line-clamp-2">{note.content}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })
                                            )}
                                        </div>
                                    )}

                                    {viewMode === 'tasks' && (
                                        <div className="space-y-2">
                                            {dayTasks.length === 0 ? (
                                                <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 py-10">
                                                    <Inbox className="w-8 h-8 mb-1 opacity-60" />
                                                    <span className="text-xs">Пусто</span>
                                                </div>
                                            ) : (
                                                dayTasks.map(task => {
                                                    const planTitle = getPlanTitle(task.monthPlanId);

                                                    const priorityClasses = task.isDone
                                                        ? 'opacity-50 bg-slate-100 dark:bg-slate-800/50 border-transparent'
                                                        : task.priority === 'high' ? 'bg-white dark:bg-slate-800 border-l-4 border-l-red-500 shadow-sm hover:shadow-md' :
                                                            task.priority === 'med' ? 'bg-white dark:bg-slate-800 border-l-4 border-l-orange-500 shadow-sm hover:shadow-md' :
                                                                'bg-white dark:bg-slate-800 border-l-4 border-l-emerald-500 shadow-sm hover:shadow-md';

                                                    return (
                                                        <div
                                                            key={task.id}
                                                            draggable
                                                            onDragStart={(e) => handleDragStart(e, task)}
                                                            onClick={() => setEditingTask(task)}
                                                            className={`p-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 cursor-grab active:cursor-grabbing transition-all group relative break-words card-hover ${priorityClasses} ${draggingTask?.id === task.id ? 'opacity-50' : ''}`}
                                                        >
                                                            <div className="flex items-start gap-2">
                                                                <button
                                                                    onClick={(e) => toggleTask(e, task)}
                                                                    aria-label={task.isDone ? 'Отметить невыполненной' : 'Отметить выполненной'}
                                                                    className="mt-0.5 flex-shrink-0 text-slate-400 hover:text-indigo-500 transition-colors"
                                                                >
                                                                    {task.isDone ? <CheckCircle2 className="w-4 h-4 text-indigo-500 fill-indigo-100 dark:fill-indigo-900/30" /> : <Circle className="w-4 h-4" />}
                                                                </button>

                                                                <span className={`font-medium leading-snug break-words flex-1 pr-6 ${task.isDone ? 'line-through text-slate-500 dark:text-slate-400' : 'text-slate-800 dark:text-slate-100'}`}>
                                                                    {task.title}
                                                                    {task.seriesId && <span className="ml-1 text-blue-500 text-xs" title="Повторяющаяся">🔁</span>}
                                                                </span>
                                                            </div>

                                                            <div className="mt-1 text-[9px] text-slate-400">
                                                                {formatTaskDate(task.date)}
                                                            </div>

                                                            {planTitle && (
                                                                <div className="mt-1.5 text-[9px] text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-1.5 py-0.5 rounded-md truncate w-fit font-medium">
                                                                    📅 {planTitle}
                                                                </div>
                                                            )}

                                                            <button
                                                                onClick={(e) => handleDeleteTaskClick(e, task)}
                                                                aria-label="Удалить задачу"
                                                                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-all p-1.5 bg-white/80 dark:bg-slate-800/80 rounded-md shadow-sm"
                                                                title="Удалить"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    );
                                                })
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <TaskEditModal
                task={editingTask}
                isOpen={!!editingTask}
                onClose={() => setEditingTask(null)}
            />

            <EventEditModal
                event={editingEvent}
                isOpen={!!editingEvent}
                onClose={() => setEditingEvent(null)}
                onDelete={deleteEvent}
            />

            {taskToDelete && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
                    <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-full">
                                <Trash2 className="w-6 h-6 text-red-600 dark:text-red-400" />
                            </div>
                            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                                {taskToDelete.seriesId ? 'Удалить повторяющуюся?' : 'Удалить задачу?'}
                            </h2>
                        </div>

                        <p className="text-slate-600 dark:text-slate-300 mb-6">
                            Задача: <strong>{taskToDelete.title}</strong>
                        </p>

                        {taskToDelete.seriesId ? (
                            <div className="flex flex-col gap-2">
                                <button onClick={confirmDeleteSingle} className="w-full py-3 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-xl font-semibold hover:bg-amber-200 dark:hover:bg-amber-900/50 transition-colors flex items-center justify-center gap-2">
                                    <X className="w-5 h-5" /> Удалить только в этот день
                                </button>
                                <button onClick={confirmDeleteSeries} className="w-full py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-colors flex items-center justify-center gap-2 shadow-sm">
                                    <Trash2 className="w-5 h-5" /> Удалить всю серию
                                </button>
                                <button onClick={() => setTaskToDelete(null)} className="w-full py-3 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl font-medium transition-colors mt-2">
                                    Отмена
                                </button>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-2">
                                <button onClick={confirmDeleteSingle} className="w-full py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-colors flex items-center justify-center gap-2 shadow-sm">
                                    <Trash2 className="w-5 h-5" /> Да, удалить
                                </button>
                                <button onClick={() => setTaskToDelete(null)} className="w-full py-3 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl font-medium transition-colors">
                                    Отмена
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            <Toast
                message={toast.message}
                isVisible={toast.visible}
                onClose={() => setToast({ visible: false, message: '', onUndo: undefined })}
                onUndo={toast.onUndo}
            />
        </div>
    );
}