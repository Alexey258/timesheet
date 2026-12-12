import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Task } from '../db/schema';
import { createTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';
import { GlassCard } from '../components/GlassCard';
import { PageHeader } from '../components/PageHeader';
import TaskEditModal from '../components/TaskEditModal';
import { CheckCircle2, Circle, Calendar } from 'lucide-react';

export default function MonthPage() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [editingTask, setEditingTask] = useState<Task | null>(null);

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const monthNames = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

    const allTasks = useLiveQuery(() => db.tasks.toArray()) || [];
    const tasks = allTasks.filter(task => {
        if (task.deletedAt) return false;
        return task.date && task.date.startsWith(monthPrefix);
    });

    const priorityOrder = { high: 0, med: 1, low: 2 };
    const tasksByDay = tasks.reduce((acc, task) => {
        if (!acc[task.date]) acc[task.date] = [];
        acc[task.date].push(task);
        return acc;
    }, {} as Record<string, Task[]>);

    Object.keys(tasksByDay).forEach(dateStr => {
        tasksByDay[dateStr].sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
    });

    const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
    const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

    const handleAddTask = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTaskTitle.trim()) return;
        const targetDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;
        await createTask({ title: newTaskTitle.trim(), date: targetDate, isDone: false, priority: 'med', importance: 'med', isFocus: false, pomodoroDone: 0, pomodoroPlan: 1 });
        syncData().catch(console.error);
        setNewTaskTitle('');
    };

    const deleteTask = async (id: string) => {
        await db.tasks.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
        syncData().catch(console.error);
    };

    return (
        <div className="max-w-6xl mx-auto h-[calc(100vh-140px)] flex flex-col">
            <PageHeader
                title={`План на ${monthNames[month]} ${year}`}
                rightContent={
                    <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
                        <button onClick={() => setCurrentDate(new Date())} className="px-4 py-2 bg-indigo-50/50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-xl hover:bg-indigo-100 dark:hover:bg-indigo-900/50 font-medium text-sm whitespace-nowrap transition-colors">Текущий</button>
                        <button onClick={prevMonth} className="px-4 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 font-medium text-sm transition-colors">&larr;</button>
                        <button onClick={nextMonth} className="px-4 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 font-medium text-sm transition-colors">&rarr;</button>
                    </div>
                }
            />

            <GlassCard className="flex gap-2 mb-6 p-2 flex-shrink-0">
                <form onSubmit={handleAddTask} className="flex w-full gap-2">
                    <input type="text" value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} placeholder={`Добавить задачу на ${monthNames[month]}...`} className="flex-1 px-4 py-2.5 border-none focus:outline-none bg-transparent text-sm sm:text-base text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500" />
                    <button type="submit" className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors text-sm font-medium shadow-sm">Добавить</button>
                </form>
            </GlassCard>

            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4">
                {Object.keys(tasksByDay).length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 py-20 bg-white/40 dark:bg-slate-800/40 rounded-3xl border border-slate-200 dark:border-slate-700 border-dashed bg-dots">
                        <Calendar className="w-12 h-12 mb-2 opacity-50" />
                        <p className="text-lg">На этот месяц задач пока нет.</p>
                    </div>
                ) : (
                    Object.keys(tasksByDay).sort().map(dateStr => {
                        const dateObj = new Date(dateStr);
                        const dayName = dateObj.toLocaleDateString('ru-RU', { weekday: 'short' });
                        const dayNum = dateObj.getDate();
                        const isToday = new Date().toLocaleDateString('sv-SE') === dateStr;

                        return (
                            <GlassCard key={dateStr} className="flex flex-col sm:flex-row gap-4 p-4 items-start">
                                <div className={`flex sm:flex-col items-center justify-center w-full sm:w-14 h-12 sm:h-16 rounded-xl border flex-shrink-0 gap-2 sm:gap-0 ${isToday ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'}`}>
                                    <span className="text-[10px] uppercase font-bold opacity-80">{dayName}</span>
                                    <span className="text-xl font-bold">{dayNum}</span>
                                </div>

                                <div className="flex-1 space-y-2 w-full">
                                    {tasksByDay[dateStr].map(task => {
                                        const priorityClasses = task.isDone
                                            ? 'opacity-50 bg-slate-100 dark:bg-slate-800/50 border-transparent text-slate-500'
                                            : task.priority === 'high' ? 'bg-white dark:bg-slate-800 border-l-4 border-l-red-500 shadow-sm hover:shadow-md' :
                                                task.priority === 'med' ? 'bg-white dark:bg-slate-800 border-l-4 border-l-orange-500 shadow-sm hover:shadow-md' :
                                                    'bg-white dark:bg-slate-800 border-l-4 border-l-emerald-500 shadow-sm hover:shadow-md';

                                        return (
                                            <div
                                                key={task.id}
                                                onClick={() => setEditingTask(task)}
                                                className={`flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer transition-all group ${priorityClasses}`}
                                            >
                                                <button className="flex-shrink-0 text-slate-400">
                                                    {task.isDone ? <CheckCircle2 className="w-5 h-5 text-indigo-500 fill-indigo-100 dark:fill-indigo-900/30" /> : <Circle className="w-5 h-5" />}
                                                </button>

                                                <span className="flex-1 text-sm font-medium">
                                                    {task.title} {task.seriesId && <span className="text-blue-400 text-xs ml-1">🔁</span>}
                                                </span>

                                                <span className="text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-600">
                                                    🍅 {task.pomodoroDone || 0}/{task.pomodoroPlan || 1}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </GlassCard>
                        );
                    })
                )}
            </div>

            <TaskEditModal
                task={editingTask}
                isOpen={!!editingTask}
                onClose={() => setEditingTask(null)}
                onDelete={() => editingTask && deleteTask(editingTask.id)}
            />
        </div>
    );
}