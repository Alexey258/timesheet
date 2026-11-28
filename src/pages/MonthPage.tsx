import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Task } from '../db/schema';
import { createTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';

export default function MonthPage() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [newTaskTitle, setNewTaskTitle] = useState(''); // Для формы добавления

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth(); // 0-11

    const monthNames = [
        "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
        "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
    ];

    // Жесткая фильтрация по выбранному месяцу (YYYY-MM)
    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
    // Получаем ВСЕ задачи из базы и фильтруем их вручную по строке
    const allTasks = useLiveQuery(() => db.tasks.toArray()) || [];

    const tasks = allTasks.filter(task => {
        // Игнорируем удаленные
        if (task.deletedAt) return false;

        // Проверяем, что дата начинается с "2026-08" (или другого месяца)
        return task.date && task.date.startsWith(monthPrefix);
    });

    // Группировка по дням
    const tasksByDay = tasks.reduce((acc, task) => {
        if (!acc[task.date]) acc[task.date] = [];
        acc[task.date].push(task);
        return acc;
    }, {} as Record<string, Task[]>);

    // Переключение месяцев
    const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
    const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

    // Добавление задачи
    const handleAddTask = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTaskTitle.trim()) return;

        // Создаем задачу на 1-е число выбранного месяца
        const targetDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;

        await createTask({
            title: newTaskTitle.trim(),
            date: targetDate,
            isDone: false,
            priority: 'med',
            importance: 'med',
            isFocus: false,
            pomodoroDone: 0,
            pomodoroPlan: 1,
        });

        syncData().catch(console.error);
        setNewTaskTitle('');
    };

    return (
        <div className="max-w-5xl mx-auto">
            {/* ШАПКА С КНОПКАМИ */}
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-semibold text-slate-900">
                    План на {monthNames[month]} {year}
                </h1>
                <div className="flex gap-2">
                    <button
                        onClick={() => setCurrentDate(new Date())}
                        className="px-4 py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg hover:bg-indigo-100 font-medium text-sm transition-colors"
                    >
                        Текущий месяц
                    </button>
                    <button onClick={prevMonth} className="px-4 py-2 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 font-medium text-sm">
                        &larr; Пред.
                    </button>
                    <button onClick={nextMonth} className="px-4 py-2 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 font-medium text-sm">
                        След. &rarr;
                    </button>
                </div>
            </div>

            {/* ФОРМА ДОБАВЛЕНИЯ ЗАДАЧИ */}
            <form onSubmit={handleAddTask} className="flex gap-2 mb-8 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
                <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder={`Добавить задачу на ${monthNames[month]}...`}
                    className="flex-1 px-4 py-2 border-none focus:outline-none bg-transparent"
                />
                <button type="submit" className="px-6 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors">
                    Добавить
                </button>
            </form>

            {/* СПИСОК ЗАДАЧ */}
            {Object.keys(tasksByDay).length === 0 ? (
                <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 border-dashed">
                    <p className="text-slate-400 text-lg">На этот месяц задач пока нет.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {Object.keys(tasksByDay).sort().map(dateStr => {
                        const dateObj = new Date(dateStr);
                        const dayName = dateObj.toLocaleDateString('ru-RU', { weekday: 'short' });
                        const dayNum = dateObj.getDate();
                        const isToday = new Date().toLocaleDateString('sv-SE') === dateStr;

                        return (
                            <div key={dateStr} className="flex gap-4 p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
                                <div className={`flex flex-col items-center justify-center w-14 h-14 rounded-lg border flex-shrink-0 ${isToday ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 border-slate-200 text-slate-700'
                                    }`}>
                                    <span className="text-[10px] uppercase font-bold opacity-80">{dayName}</span>
                                    <span className="text-xl font-bold">{dayNum}</span>
                                </div>

                                <div className="flex-1 space-y-2">
                                    {tasksByDay[dateStr].map(task => (
                                        <div key={task.id} className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-lg transition-colors">
                                            <div className={`w-1.5 h-6 rounded-full flex-shrink-0 ${task.priority === 'high' ? 'bg-red-500' :
                                                task.priority === 'med' ? 'bg-amber-500' : 'bg-green-500'
                                                }`} />
                                            <span className={`flex-1 text-sm ${task.isDone ? 'line-through text-slate-400' : 'text-slate-700 font-medium'}`}>
                                                {task.title} {task.seriesId && <span className="text-blue-400 text-xs ml-1">🔁</span>}
                                            </span>
                                            <span className="text-xs font-medium bg-slate-100 text-slate-500 px-2 py-1 rounded-md">
                                                🍅 {task.pomodoroDone || 0}/{task.pomodoroPlan || 1}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}