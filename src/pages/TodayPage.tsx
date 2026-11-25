import { syncData } from '../sync/syncEngine';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Task } from '../db/schema';

export default function TodayPage() {
    const [newTitle, setNewTitle] = useState('');
    const [priority, setPriority] = useState<'low' | 'med' | 'high'>('med');

    const today = new Date().toISOString().split('T')[0];

    const tasks = useLiveQuery(
        () => db.tasks.where('date').equals(today).toArray()
    ) || [];

    const addTask = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim()) return;

        // 1. Добавляем в локальную базу
        await db.tasks.add({
            title: newTitle.trim(),
            date: today,
            isDone: false,
            priority: priority,
            importance: 'med',
            isFocus: false,
            pomodoroDone: 0,
            pomodoroPlan: 1,
            updatedAt: Date.now(),
        });

        // 2. Отправляем в облако
        await syncData(); // <--- ДОБАВИТЬ ВОТ ЭТУ СТРОКУ

        setNewTitle('');
        setPriority('med');
    };

    const toggleTask = async (task: Task) => {
        if (!task.id) return;
        await db.tasks.update(task.id, {
            isDone: !task.isDone,
            updatedAt: Date.now()
        });
    };

    const addPomodoro = async (task: Task) => {
        if (!task.id) return;
        await db.tasks.update(task.id, {
            pomodoroDone: (task.pomodoroDone || 0) + 1,
            updatedAt: Date.now()
        });
    };

    return (
        <div className="max-w-2xl">
            <h1 className="text-2xl font-semibold mb-6">Сегодня</h1>

            {/* Форма добавления */}
            <form onSubmit={addTask} className="flex gap-2 mb-6">
                <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Что нужно сделать?"
                    className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-slate-500"
                />
                <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                    <option value="low">Низкий</option>
                    <option value="med">Средний</option>
                    <option value="high">Высокий</option>
                </select>
                <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800">
                    Добавить
                </button>
            </form>

            {/* Список задач */}
            <div className="space-y-2">
                {tasks.length === 0 ? (
                    <p className="text-slate-500 text-center py-8">На сегодня задач нет.</p>
                ) : (
                    tasks.map((task) => (
                        <div
                            key={task.id}
                            className={`flex items-center justify-between p-3 bg-white border rounded-lg transition-colors ${task.isDone ? 'opacity-50' : ''
                                } ${
                                // Красим левую границу в зависимости от приоритета
                                task.priority === 'high' ? 'border-l-4 border-l-red-500' :
                                    task.priority === 'med' ? 'border-l-4 border-l-amber-500' :
                                        'border-l-4 border-l-green-500'
                                }`}
                        >
                            <div className="flex items-center gap-3 flex-1 cursor-pointer" onClick={() => toggleTask(task)}>
                                <input
                                    type="checkbox"
                                    checked={task.isDone}
                                    readOnly
                                    className="w-5 h-5 cursor-pointer"
                                />
                                <span className={task.isDone ? 'line-through text-slate-500' : 'text-slate-900'}>
                                    {task.title}
                                </span>
                            </div>

                            {/* Блок с помидорами */}
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-slate-500" title="Помидоры">
                                    🍅 {task.pomodoroDone || 0} / {task.pomodoroPlan || 1}
                                </span>
                                <button
                                    onClick={() => addPomodoro(task)}
                                    className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200"
                                >
                                    +1
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}