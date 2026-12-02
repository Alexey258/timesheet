import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type MonthPlan } from '../db/schema';
import { syncData } from '../sync/syncEngine';

export default function MonthPage() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [newPlanTitle, setNewPlanTitle] = useState('');

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth(); // 0-11

    const monthNames = [
        "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
        "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
    ];

    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

    // Получаем планы на текущий месяц
    const plans = useLiveQuery(
        () => db.monthPlans.where('month').equals(monthPrefix).filter(p => !p.deletedAt).toArray()
    ) || [];

    const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
    const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

    const addPlan = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newPlanTitle.trim()) return;

        await db.monthPlans.add({
            id: crypto.randomUUID(),
            title: newPlanTitle.trim(),
            month: monthPrefix,
            isDone: false,
            updatedAt: Date.now(),
        });

        syncData().catch(console.error);
        setNewPlanTitle('');
    };

    const togglePlan = async (plan: MonthPlan) => {
        await db.monthPlans.update(plan.id, { isDone: !plan.isDone, updatedAt: Date.now() });
        syncData().catch(console.error);
    };

    return (
        <div className="max-w-4xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <h1 className="text-2xl md:text-3xl font-semibold text-slate-900">
                    Планы на {monthNames[month]} {year}
                </h1>
                <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
                    <button
                        onClick={() => setCurrentDate(new Date())}
                        className="px-3 py-1.5 md:px-4 md:py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg hover:bg-indigo-100 font-medium text-xs md:text-sm whitespace-nowrap"
                    >
                        Текущий месяц
                    </button>
                    <button onClick={prevMonth} className="px-3 py-1.5 md:px-4 md:py-2 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 font-medium text-xs md:text-sm">
                        &larr; Пред.
                    </button>
                    <button onClick={nextMonth} className="px-3 py-1.5 md:px-4 md:py-2 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 font-medium text-xs md:text-sm">
                        След. &rarr;
                    </button>
                </div>
            </div>

            <form onSubmit={addPlan} className="flex gap-2 mb-8 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                <input
                    type="text"
                    value={newPlanTitle}
                    onChange={(e) => setNewPlanTitle(e.target.value)}
                    placeholder={`Добавить план на ${monthNames[month]} (например: "Написать диплом")`}
                    className="flex-1 px-4 py-2 border-none focus:outline-none bg-transparent text-sm sm:text-base"
                />
                <button type="submit" className="px-4 sm:px-6 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors text-sm sm:text-base">
                    Добавить
                </button>
            </form>

            {plans.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 border-dashed">
                    <p className="text-slate-400 text-lg">На этот месяц планов пока нет.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {plans.map(plan => (
                        <div key={plan.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-start gap-4">
                            <div
                                onClick={() => togglePlan(plan)}
                                className={`mt-1 w-6 h-6 rounded-full border-2 flex items-center justify-center cursor-pointer flex-shrink-0 transition-colors ${plan.isDone ? 'bg-indigo-500 border-indigo-500 text-white' : 'border-slate-300 hover:border-indigo-400'
                                    }`}
                            >
                                {plan.isDone && <span className="text-sm">✓</span>}
                            </div>
                            <div>
                                <h3 className={`text-lg font-medium ${plan.isDone ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                                    {plan.title}
                                </h3>
                                <p className="text-xs text-slate-400 mt-1">План на месяц</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}