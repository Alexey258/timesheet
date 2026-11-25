import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type MonthPlan } from '../db/schema';

export default function MonthPage() {
    const [newTitle, setNewTitle] = useState('');
    const [selectedGoalId, setSelectedGoalId] = useState<number | ''>('');

    // Получаем текущий месяц в формате YYYY-MM
    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthName = new Date().toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });

    // Загружаем все годовые цели (чтобы к ним привязываться)
    const goals = useLiveQuery(() => db.goals.toArray()) || [];

    // Загружаем месячные планы на текущий месяц
    const plans = useLiveQuery(
        () => db.monthPlans.where('month').equals(currentMonth).toArray()
    ) || [];

    const addPlan = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim()) return;

        await db.monthPlans.add({
            title: newTitle.trim(),
            month: currentMonth,
            goalId: selectedGoalId === '' ? undefined : Number(selectedGoalId),
            isDone: false,
            updatedAt: Date.now(),
        });

        setNewTitle('');
    };

    const togglePlan = async (plan: MonthPlan) => {
        if (!plan.id) return;
        await db.monthPlans.update(plan.id, {
            isDone: !plan.isDone,
            updatedAt: Date.now()
        });
    };

    // Находим название цели по её ID
    const getGoalTitle = (goalId?: number) => {
        if (!goalId) return null;
        const goal = goals.find(g => g.id === goalId);
        return goal ? goal.title : null;
    };

    return (
        <div className="max-w-3xl">
            <h1 className="text-2xl font-semibold mb-2 capitalize">План на {monthName}</h1>
            <p className="text-slate-500 mb-8">Разбейте годовые цели на измеримые шаги.</p>

            {/* Форма добавления */}
            <form onSubmit={addPlan} className="flex flex-col md:flex-row gap-2 mb-8">
                <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Что нужно сделать в этом месяце?..."
                    className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-slate-500"
                />
                <select
                    value={selectedGoalId}
                    onChange={(e) => setSelectedGoalId(e.target.value ? Number(e.target.value) : '')}
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white md:w-64"
                >
                    <option value="">-- Без привязки к цели --</option>
                    {goals.filter(g => !g.isDone).map(goal => (
                        <option key={goal.id} value={goal.id}>{goal.title}</option>
                    ))}
                </select>
                <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800">
                    Добавить
                </button>
            </form>

            {/* Список планов */}
            <div className="space-y-3">
                {plans.length === 0 ? (
                    <p className="text-slate-500 text-center py-8">На этот месяц планов пока нет.</p>
                ) : (
                    plans.map(plan => {
                        const goalTitle = getGoalTitle(plan.goalId);
                        return (
                            <div
                                key={plan.id}
                                className={`p-4 bg-white border rounded-lg transition-colors ${plan.isDone ? 'opacity-50' : ''
                                    }`}
                            >
                                <div className="flex items-start gap-3">
                                    <input
                                        type="checkbox"
                                        checked={plan.isDone}
                                        onChange={() => togglePlan(plan)}
                                        className="w-5 h-5 mt-0.5 cursor-pointer"
                                    />
                                    <div>
                                        <span className={`block font-medium ${plan.isDone ? 'line-through text-slate-500' : 'text-slate-900'}`}>
                                            {plan.title}
                                        </span>
                                        {goalTitle && (
                                            <span className="inline-block mt-2 text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded">
                                                🎯 Цель: {goalTitle}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}