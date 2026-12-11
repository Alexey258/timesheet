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
    const tasks = allTasks.filter(task => !task.deletedAt && task.date && task.date.startsWith(monthPrefix));

    const priorityOrder = { high: 0, med: 1, low: 2 };
    const tasksByDay = tasks.reduce((acc, task) => {
        if (!acc[task.date]) acc[task.date] = [];
        acc[task.date].push(task);
        return acc;
    }, {} as Record<string, Task[]>);

    Object.keys(tasksByDay).forEach(dateStr => {
        tasksByDay[dateStr].sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
    });

    // ... функции навигации и добавления задачи ...

    return (
        <div className="max-w-6xl mx-auto h-[calc(100vh-140px)] flex flex-col">
            <PageHeader title={`План на ${monthNames[month]} ${year}`} />

            {/* Форма добавления */}
            <GlassCard className="flex gap-2 mb-6 p-2 flex-shrink-0">
                <form onSubmit={(e) => { /* addTask */ }} className="flex w-full gap-2">
                    <input type="text" value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} placeholder={`Добавить задачу...`} className="flex-1 px-4 py-2.5 border-none focus:outline-none bg-transparent text-sm sm:text-base text-slate-900 dark:text-white" />
                    <button type="submit" className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium">Добавить</button>
                </form>
            </GlassCard>

            {/* Список задач по дням */}
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4">
                {Object.keys(tasksByDay).sort().map(dateStr => {
                    const dateObj = new Date(dateStr);
                    const dayName = dateObj.toLocaleDateString('ru-RU', { weekday: 'short' });
                    const dayNum = dateObj.getDate();

                    return (
                        <GlassCard key={dateStr} className="flex flex-col sm:flex-row gap-4 p-4 items-start">
                            <div className={`flex sm:flex-col items-center justify-center w-full sm:w-14 h-12 sm:h-16 rounded-xl border flex-shrink-0 gap-2 sm:gap-0 bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300`}>
                                <span className="text-[10px] uppercase font-bold opacity-80">{dayName}</span>
                                <span className="text-xl font-bold">{dayNum}</span>
                            </div>

                            <div className="flex-1 space-y-2 w-full">
                                {tasksByDay[dateStr].map(task => (
                                    <div key={task.id} onClick={() => setEditingTask(task)} className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer transition-all hover:shadow-md bg-white dark:bg-slate-800">
                                        <div className="flex-1 text-sm font-medium">{task.title}</div>
                                    </div>
                                ))}
                            </div>
                        </GlassCard>
                    );
                })}
            </div>

            <TaskEditModal 
                task={editingTask} 
                isOpen={!!editingTask} 
                onClose={() => setEditingTask(null)} 
                onDelete={() => {
                    if (editingTask) {
                        db.tasks.update(editingTask.id, { deletedAt: Date.now(), updatedAt: Date.now() });
                        syncData().catch(console.error);
                    }
                }}
            />
        </div>
    );
}