import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Task } from '../db/schema';
import { createTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';

export default function MonthPage() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [newTaskTitle, setNewTaskTitle] = useState('');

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

    return (
        <div className="max-w-5xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <h1 className="text-2xl md:text-3xl font-semibold text-slate-900 dark:text-white transition-colors">План на {monthNames[month]} {year}</h1>
                <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
                    <button onClick={() => setCurrentDate(new Date())} className="px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/50 font-medium text-xs md:text-sm whitespace-nowrap transition-colors">Текущий месяц</button>
                    <button onClick={prevMonth} className="px-3 py-1.5 md:px-4 md:py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 font-medium text-xs md:text-sm transition-colors">&larr; Пред.</button>
                    <button onClick={nextMonth} className="px-3 py-1.5 md:px-4 md:py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 font-medium text-xs md:text-sm transition-colors">След. &rarr;</button>
                </div>
            </div>

            <form onSubmit={handleAddTask} className="flex gap-2 mb-8 bg-white dark:bg-slate-800 p-2 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm transition-colors">
                <input type="text" value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} placeholder={`Добавить задачу на ${monthNames[month]}...`} className="flex-1 px-4 py-2 border-none focus:outline-none bg-transparent text-sm sm:text-base text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500" />
                <button type="submit" className="px-4 sm:px-6 py-2 bg-slate-900 dark:bg-indigo-600 text-white rounded-lg hover:bg-slate-800 dark:hover:bg-indigo-700 transition-colors text-sm sm:text-base">Добавить</button>
            </form>

            {Object.keys(tasksByDay).length === 0 ? (
                <div className="text-center py-20 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 border-dashed transition-colors">
                    <p className="text-slate-400 dark:text-slate-500 text-lg">На этот месяц задач пока нет.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {Object.keys(tasksByDay).sort().map(dateStr => {
                        const dateObj = new Date(dateStr);
                        const dayName = dateObj.toLocaleDateString('ru-RU', { weekday: 'short' });
                        const dayNum = dateObj.getDate();
                        const isToday = new Date().toLocaleDateString('sv-SE') === dateStr;

                        return (
                            <div key={dateStr} className="flex flex-col sm:flex-row gap-2 sm:gap-4 p-3 sm:p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm transition-colors">
                                <div className={`flex sm:flex-col items-center justify-center w-full sm:w-14 h-10 sm:h-14 rounded-lg border flex-shrink-0 gap-2 sm:gap-0 ${isToday ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'}`}>
                                    <span className="text-[10px] uppercase font-bold opacity-80">{dayName}</span>
                                    <span className="text-lg sm:text-xl font-bold">{dayNum}</span>
                                </div>

                                <div className="flex-1 space-y-2 mt-2 sm:mt-0">
                                    {tasksByDay[dateStr].map(task => {
                                        // ЦВЕТНОЙ ТЕКСТ И РАМКА
                                        const priorityClasses = task.isDone
                                            ? 'line-through text-slate-400 dark:text-slate-500 border-l-4 border-slate-300 dark:border-slate-600 pl-2'
                                            : task.priority === 'high' ? 'text-red-500 dark:text-red-400 font-medium border-l-4 border-red-500 pl-2' :
                                                task.priority === 'med' ? 'text-orange-500 dark:text-orange-400 font-medium border-l-4 border-orange-500 pl-2' :
                                                    'text-emerald-500 dark:text-emerald-400 font-medium border-l-4 border-emerald-500 pl-2';

                                        return (
                                            <div key={task.id} className="flex items-center gap-3 p-2 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-lg transition-colors">
                                                <span className={`flex-1 text-sm ${priorityClasses}`}>
                                                    {task.title} {task.seriesId && <span className="text-blue-400 text-xs ml-1">🔁</span>}
                                                </span>
                                                <span className="text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 px-2 py-1 rounded-md">
                                                    🍅 {task.pomodoroDone || 0}/{task.pomodoroPlan || 1}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}