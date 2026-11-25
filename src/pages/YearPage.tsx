import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Goal } from '../db/schema';

export default function YearPage() {
    const [newTitle, setNewTitle] = useState('');
    const [direction, setDirection] = useState('Работа');

    const currentYear = new Date().getFullYear();

    // Загружаем цели на текущий год
    const goals = useLiveQuery(
        () => db.goals.where('year').equals(currentYear).toArray()
    ) || [];

    const addGoal = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim()) return;

        await db.goals.add({
            title: newTitle.trim(),
            year: currentYear,
            direction: direction,
            isDone: false,
            updatedAt: Date.now(),
        });

        setNewTitle('');
    };

    const toggleGoal = async (goal: Goal) => {
        if (!goal.id) return;
        await db.goals.update(goal.id, {
            isDone: !goal.isDone,
            updatedAt: Date.now()
        });
    };

    // Группируем цели по направлениям для красоты
    const groupedGoals = goals.reduce((acc, goal) => {
        if (!acc[goal.direction]) acc[goal.direction] = [];
        acc[goal.direction].push(goal);
        return acc;
    }, {} as Record<string, Goal[]>);

    return (
        <div className="max-w-3xl">
            <h1 className="text-2xl font-semibold mb-6">Цели на {currentYear} год</h1>

            {/* Форма добавления цели */}
            <form onSubmit={addGoal} className="flex gap-2 mb-8">
                <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Глобальная цель (например, Выучить React)..."
                    className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-slate-500"
                />
                <select
                    value={direction}
                    onChange={(e) => setDirection(e.target.value)}
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                    <option value="Работа">Работа</option>
                    <option value="Здоровье">Здоровье</option>
                    <option value="Обучение">Обучение</option>
                    <option value="Личное">Личное</option>
                </select>
                <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800">
                    Добавить
                </button>
            </form>

            {/* Список целей по категориям */}
            <div className="space-y-8">
                {Object.entries(groupedGoals).map(([dir, dirGoals]) => (
                    <div key={dir}>
                        <h2 className="text-lg font-medium text-slate-700 mb-3 border-b pb-2">{dir}</h2>
                        <div className="space-y-2">
                            {dirGoals.map(goal => (
                                <div
                                    key={goal.id}
                                    onClick={() => toggleGoal(goal)}
                                    className={`flex items-center gap-3 p-3 bg-white border rounded-lg cursor-pointer hover:border-slate-400 transition-colors ${goal.isDone ? 'opacity-50' : ''
                                        }`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={goal.isDone}
                                        readOnly
                                        className="w-5 h-5 cursor-pointer"
                                    />
                                    <span className={goal.isDone ? 'line-through text-slate-500' : 'text-slate-900 font-medium'}>
                                        {goal.title}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
                {goals.length === 0 && (
                    <p className="text-slate-500 text-center py-8">На этот год целей пока нет. Пора мечтать!</p>
                )}
            </div>
        </div>
    );
}