import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Task } from '../db/schema';
import { createTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';
import { GlassCard } from '../components/GlassCard';
import { PageHeader } from '../components/PageHeader';
import TaskEditModal from '../components/TaskEditModal';
import Toast from '../components/Toast';
import { CheckCircle2, Circle, Target, Folder, Briefcase, Heart, Book, Home, DollarSign, Activity, Inbox, Calendar, Plus } from 'lucide-react';
import ProgressRing from '../components/ProgressRing';

const ICON_OPTIONS: Record<string, any> = {
    Folder, Briefcase, Heart, Book, Home, DollarSign, Activity
};

export default function MonthPage() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [editingTask, setEditingTask] = useState<Task | null>(null);

    // Состояния для Drag & Drop
    const [draggingTask, setDraggingTask] = useState<Task | null>(null);
    const [dragOverColumn, setDragOverColumn] = useState<'todo' | 'done' | null>(null);

    // Состояния для Undo
    const [toast, setToast] = useState({ visible: false, message: '', onUndo: undefined as (() => void) | undefined });

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const monthNames = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

    const allTasks = useLiveQuery(() => db.tasks.filter(t => !t.deletedAt).toArray()) || [];
    const monthTasks = allTasks.filter(t => t.date.startsWith(monthPrefix));

    const goals = useLiveQuery(() => db.goals.where('year').equals(year).filter(g => !g.deletedAt).toArray()) || [];
    const directions = useLiveQuery(() => db.directions.filter(d => !d.deletedAt).toArray()) || [];

    const todoTasks = monthTasks.filter(t => !t.isDone);
    const doneTasks = monthTasks.filter(t => t.isDone);

    const activeDirections = directions.filter(d => goals.some(g => g.direction === d.name));

    const handleAddTask = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTaskTitle.trim()) return;
        const targetDate = `${monthPrefix}-01`;
        await createTask({ title: newTaskTitle.trim(), date: targetDate, isDone: false, priority: 'med', importance: 'med', isFocus: false, pomodoroDone: 0, pomodoroPlan: 1 });
        syncData().catch(console.error);
        setNewTaskTitle('');
    };

    const toggleTaskStatus = async (e: React.MouseEvent, task: Task) => {
        e.stopPropagation();
        await db.tasks.update(task.id, { isDone: !task.isDone, updatedAt: Date.now() });
        syncData().catch(console.error);
    };

    const deleteTask = async (id: string) => {
        const task = allTasks.find(t => t.id === id);
        await db.tasks.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
        syncData().catch(console.error);

        if (task) {
            setToast({
                visible: true,
                message: `Задача "${task.title}" удалена`,
                onUndo: async () => {
                    await db.tasks.update(id, { deletedAt: undefined, updatedAt: Date.now() });
                    syncData().catch(console.error);
                    setToast({ visible: false, message: '', onUndo: undefined });
                }
            });
        }
    };

    const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
    const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

    // --- DRAG & DROP ---
    const handleDragStart = (e: React.DragEvent, task: Task) => {
        setDraggingTask(task);
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e: React.DragEvent, column: 'todo' | 'done') => {
        e.preventDefault();
        setDragOverColumn(column);
    };

    const handleDragLeave = () => {
        setDragOverColumn(null);
    };

    const handleDrop = async (e: React.DragEvent, column: 'todo' | 'done') => {
        e.preventDefault();
        setDragOverColumn(null);

        if (!draggingTask) return;

        const newIsDone = column === 'done';
        if (draggingTask.isDone !== newIsDone) {
            await db.tasks.update(draggingTask.id, { isDone: newIsDone, updatedAt: Date.now() });
            syncData().catch(console.error);
        }
        setDraggingTask(null);
    };

    return (
        <div className="max-w-7xl mx-auto md:h-[calc(100vh-100px)] flex flex-col md:overflow-hidden pb-10 md:pb-2">
            <PageHeader
                title={`Обзор на ${monthNames[month]} ${year}`}
                subtitle="Ваши цели и канбан-доска на месяц"
                rightContent={
                    <div className="flex gap-2">
                        <button onClick={() => setCurrentDate(new Date())} className="px-4 py-2 bg-indigo-50/50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-xl hover:bg-indigo-100 dark:hover:bg-indigo-900/50 font-medium text-sm whitespace-nowrap transition-colors">Текущий</button>
                        <button onClick={prevMonth} className="px-4 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 font-medium text-sm transition-colors">&larr;</button>
                        <button onClick={nextMonth} className="px-4 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 font-medium text-sm transition-colors">&rarr;</button>
                    </div>
                }
            />

            <div className="mb-4 flex-shrink-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {activeDirections.length === 0 ? (
                        <div className="col-span-full text-slate-400 text-sm italic">Добавьте цели на год, чтобы видеть прогресс.</div>
                    ) : (
                        activeDirections.map(direction => {
                            const directionGoals = goals.filter(g => g.direction === direction.name);
                            const IconComponent = ICON_OPTIONS[direction.icon || 'Folder'] || Folder;
                            const totalGoals = directionGoals.length;
                            const doneGoals = directionGoals.filter(g => g.isDone).length;
                            const progress = totalGoals > 0 ? Math.round((doneGoals / totalGoals) * 100) : 0;

                            return (
                                <GlassCard key={direction.id} className="p-3 flex items-center gap-3">
                                    <ProgressRing progress={progress} size={48} strokeWidth={4} />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <IconComponent className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                                            <span className="font-bold text-sm text-slate-800 dark:text-white truncate">{direction.name}</span>
                                        </div>
                                        <div className="text-[10px] text-slate-400 mt-0.5">
                                            {doneGoals} из {totalGoals} целей
                                        </div>
                                    </div>
                                </GlassCard>
                            );
                        })
                    )}
                </div>
            </div>

            <GlassCard className="flex gap-2 mb-4 p-2 flex-shrink-0">
                <form onSubmit={handleAddTask} className="flex w-full gap-2">
                    <input type="text" value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} placeholder={`Добавить задачу на ${monthNames[month]}...`} className="flex-1 px-4 py-2.5 border-none focus:outline-none bg-transparent text-sm sm:text-base text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500" />
                    <button type="submit" className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors text-sm font-medium shadow-sm flex items-center gap-2">
                        <Plus className="w-4 h-4" /> Добавить
                    </button>
                </form>
            </GlassCard>

            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4 min-h-0 md:overflow-hidden">

                <div
                    className={`flex flex-col bg-slate-50/50 dark:bg-slate-900/30 rounded-2xl border h-[400px] md:h-full transition-colors ${dragOverColumn === 'todo' ? 'border-indigo-400 bg-indigo-50/50 dark:bg-indigo-900/20' : 'border-slate-200/60 dark:border-slate-800'}`}
                    onDragOver={(e) => handleDragOver(e, 'todo')}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, 'todo')}
                >
                    <div className="p-3 border-b border-slate-200/60 dark:border-slate-800 flex items-center justify-between flex-shrink-0">
                        <h3 className="text-sm font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-2">
                            <Inbox className="w-4 h-4" /> В планах
                        </h3>
                        <span className="bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold px-2 py-0.5 rounded-full">
                            {todoTasks.length}
                        </span>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
                        {todoTasks.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-8 text-center">
                                <Inbox className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-2" />
                                <p className="text-xs text-slate-400 italic">Нет активных задач</p>
                            </div>
                        ) : (
                            todoTasks.map(task => (
                                <div
                                    key={task.id}
                                    draggable
                                    onDragStart={(e) => handleDragStart(e, task)}
                                    onClick={() => setEditingTask(task)}
                                    className={`bg-white dark:bg-slate-800 p-3.5 rounded-xl border-l-2 shadow-sm cursor-grab active:cursor-grabbing hover:shadow-md transition-all group ${task.priority === 'high' ? 'border-l-red-500' :
                                        task.priority === 'med' ? 'border-l-orange-500' :
                                            'border-l-emerald-500'
                                        } border-y border-r border-slate-200 dark:border-slate-700 ${draggingTask?.id === task.id ? 'opacity-50' : ''}`}
                                >
                                    <div className="flex items-start gap-3">
                                        <button onClick={(e) => toggleTaskStatus(e, task)} className="mt-0.5 flex-shrink-0 text-slate-400 hover:text-indigo-500 transition-colors">
                                            <Circle className="w-5 h-5" />
                                        </button>
                                        <div className="flex-1 min-w-0">
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-100 break-words block leading-snug">
                                                {task.title}
                                            </span>
                                            <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                                <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded-md">
                                                    <Calendar className="w-3.5 h-3.5" /> {task.date}
                                                </span>
                                                <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded-md">
                                                    🍅 {task.pomodoroPlan}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div
                    className={`flex flex-col bg-emerald-50/30 dark:bg-emerald-900/10 rounded-2xl border h-[400px] md:h-full transition-colors ${dragOverColumn === 'done' ? 'border-emerald-400 bg-emerald-50/70 dark:bg-emerald-900/30' : 'border-emerald-200/50 dark:border-emerald-800/50'}`}
                    onDragOver={(e) => handleDragOver(e, 'done')}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, 'done')}
                >
                    <div className="p-3 border-b border-emerald-200/50 dark:border-emerald-800/50 flex items-center justify-between flex-shrink-0">
                        <h3 className="text-sm font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4" /> Сделано
                        </h3>
                        <span className="bg-emerald-200 dark:bg-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold px-2 py-0.5 rounded-full">
                            {doneTasks.length}
                        </span>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
                        {doneTasks.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-8 text-center">
                                <CheckCircle2 className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-2" />
                                <p className="text-xs text-slate-400 italic">Пока ничего не выполнено</p>
                            </div>
                        ) : (
                            doneTasks.map(task => (
                                <div
                                    key={task.id}
                                    draggable
                                    onDragStart={(e) => handleDragStart(e, task)}
                                    onClick={() => setEditingTask(task)}
                                    className={`bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-emerald-100 dark:border-emerald-900/30 shadow-sm cursor-grab active:cursor-grabbing hover:shadow-md transition-all group opacity-80 hover:opacity-100 ${draggingTask?.id === task.id ? 'opacity-50' : ''}`}
                                >
                                    <div className="flex items-start gap-3">
                                        <button onClick={(e) => toggleTaskStatus(e, task)} className="mt-0.5 flex-shrink-0 text-emerald-500">
                                            <CheckCircle2 className="w-5 h-5" />
                                        </button>
                                        <div className="flex-1 min-w-0">
                                            <span className="text-sm font-medium text-slate-500 dark:text-slate-400 line-through break-words block leading-snug">
                                                {task.title}
                                            </span>
                                            <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                                <span className="flex items-center gap-1">
                                                    <Calendar className="w-3.5 h-3.5" /> {task.date}
                                                </span>
                                                <span>🍅 {task.pomodoroDone}/{task.pomodoroPlan}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="flex flex-col bg-indigo-50/30 dark:bg-indigo-900/10 rounded-2xl border border-indigo-200/50 dark:border-indigo-800/50 h-[400px] md:h-full">
                    <div className="p-3 border-b border-indigo-200/50 dark:border-indigo-800/50 flex items-center justify-between flex-shrink-0">
                        <h3 className="text-sm font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-2">
                            <Target className="w-4 h-4" /> Цели
                        </h3>
                        <span className="bg-indigo-200 dark:bg-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-bold px-2 py-0.5 rounded-full">
                            {goals.length}
                        </span>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
                        {goals.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-8 text-center">
                                <Target className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-2" />
                                <p className="text-xs text-slate-400 italic">Нет целей на этот год</p>
                            </div>
                        ) : (
                            goals.map(goal => (
                                <div key={goal.id} className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-indigo-100 dark:border-indigo-900/30 shadow-sm">
                                    <div className="flex items-center gap-2">
                                        <Target className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                                        <span className="text-sm font-medium text-slate-800 dark:text-slate-100 break-words">{goal.title}</span>
                                    </div>
                                    <div className="mt-2 text-[10px] text-slate-400">
                                        Направление: {goal.direction}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            <TaskEditModal
                task={editingTask}
                isOpen={!!editingTask}
                onClose={() => setEditingTask(null)}
                onDelete={() => editingTask && deleteTask(editingTask.id)}
            />

            <Toast
                message={toast.message}
                isVisible={toast.visible}
                onClose={() => setToast({ visible: false, message: '', onUndo: undefined })}
                onUndo={toast.onUndo}
            />
        </div>
    );
}