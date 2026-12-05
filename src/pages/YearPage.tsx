import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Goal } from '../db/schema';
import { syncData } from '../sync/syncEngine';

const DIRECTIONS = ['💼 Работа', '🏃 Здоровье', '📚 Обучение', '🏠 Личное', '💰 Финансы'];

export default function YearPage() {
    const [newGoalTitle, setNewGoalTitle] = useState('');
    const [selectedDirection, setSelectedDirection] = useState(DIRECTIONS[0]);
    const [parentId, setParentId] = useState<string>('');
    const currentYear = new Date().getFullYear();

    const goals = useLiveQuery(
        () => db.goals.where('year').equals(currentYear).filter(g => !g.deletedAt).toArray()
    ) || [];

    const rootGoals = goals.filter(g => !g.parentId);

    const addGoal = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newGoalTitle.trim()) return;

        await db.goals.add({
            id: crypto.randomUUID(),
            title: newGoalTitle.trim(),
            year: currentYear,
            direction: selectedDirection,
            isDone: false,
            parentId: parentId || undefined,
            updatedAt: Date.now(),
        });

        syncData().catch(console.error);
        setNewGoalTitle('');
        setParentId('');
    };

    const toggleGoal = async (goal: Goal) => {
        await db.goals.update(goal.id, { isDone: !goal.isDone, updatedAt: Date.now() });

        if (!goal.isDone) {
            const subGoals = goals.filter(g => g.parentId === goal.id);
            for (const sub of subGoals) {
                await db.goals.update(sub.id, { isDone: true, updatedAt: Date.now() });
            }
        }

        syncData().catch(console.error);
    };

    const renderGoalTree = (parentGoal: Goal, level = 0) => {
        const children = goals.filter(g => g.parentId === parentGoal.id);
        const doneChildren = children.filter(c => c.isDone).length;
        const progress = children.length > 0 ? Math.round((doneChildren / children.length) * 100) : (parentGoal.isDone ? 100 : 0);

        return (
            <div key={parentGoal.id} className="w-full">
                <div
                    className={`flex items-start gap-3 p-3 rounded-xl border transition-colors mb-2 ${parentGoal.isDone ? 'bg-slate-50 dark:bg-slate-800/50 border-transparent opacity-60' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-indigo-200 dark:hover:border-indigo-800'
                        }`}
                    style={{ marginLeft: `${level * 16}px` }}
                >
                    <div
                        onClick={() => toggleGoal(parentGoal)}
                        className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 cursor-pointer transition-colors ${parentGoal.isDone ? 'bg-indigo-500 border-indigo-500 text-white' : 'border-slate-300 dark:border-slate-600 hover:border-indigo-400'
                            }`}
                    >
                        {parentGoal.isDone && <span className="text-xs">✓</span>}
                    </div>
                    <div className="flex-1">
                        <div className={`font-medium text-sm sm:text-base ${parentGoal.isDone ? 'line-through text-slate-500 dark:text-slate-400' : 'text-slate-800 dark:text-slate-100'}`}>
                            {parentGoal.title}
                        </div>
                        {children.length > 0 && (
                            <div className="mt-2 flex items-center gap-2">
                                <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                    <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${progress}%` }}></div>
                                </div>
                                <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">{progress}%</span>
                            </div>
                        )}
                    </div>
                </div>
                {children.map(child => renderGoalTree(child, level + 1))}
            </div>
        );
    };

    return (
        <div className="max-w-5xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white transition-colors">Цели на {currentYear} год</h1>
                    <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 mt-1">Разбивайте большие цели на маленькие шаги</p>
                </div>
                <div className="sm:text-right bg-white dark:bg-slate-800 sm:bg-transparent sm:dark:bg-transparent p-4 sm:p-0 rounded-xl sm:rounded-none border sm:border-0 border-slate-200 dark:border-slate-700 transition-colors">
                    <div className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Выполнено</div>
                    <div className="text-xl sm:text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                        {goals.filter(g => g.isDone).length} <span className="text-slate-300 dark:text-slate-600">/</span> {goals.length}
                    </div>
                </div>
            </div>

            <form onSubmit={addGoal} className="flex flex-col gap-3 mb-10 bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 transition-colors">
                <div className="flex flex-col md:flex-row gap-3">
                    <select
                        value={selectedDirection}
                        onChange={(e) => setSelectedDirection(e.target.value)}
                        className="px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-xl bg-slate-50 dark:bg-slate-900 font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500/50 outline-none text-sm sm:text-base"
                    >
                        {DIRECTIONS.map(dir => (
                            <option key={dir} value={dir}>{dir}</option>
                        ))}
                    </select>
                    <input
                        type="text"
                        value={newGoalTitle}
                        onChange={(e) => setNewGoalTitle(e.target.value)}
                        placeholder="Название цели..."
                        className="flex-1 px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm sm:text-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400"
                    />
                    <button type="submit" className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 shadow-sm transition-colors text-sm sm:text-base">
                        Добавить
                    </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2 mt-1">
                    <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Сделать подцелью для:</span>
                    <select
                        value={parentId}
                        onChange={(e) => setParentId(e.target.value)}
                        className="px-3 py-1.5 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-300 outline-none w-full sm:w-auto"
                    >
                        <option value="">-- Нет (Главная цель) --</option>
                        {goals.map(g => (
                            <option key={g.id} value={g.id}>{g.title}</option>
                        ))}
                    </select>
                </div>
            </form>

            {rootGoals.length === 0 ? (
                <div className="text-center py-20 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 border-dashed transition-colors">
                    <p className="text-slate-400 dark:text-slate-500 text-lg">Целей пока нет. Добавьте первую!</p>
                </div>
            ) : (
                <div className="space-y-8">
                    {DIRECTIONS.map(direction => {
                        const dirGoals = rootGoals.filter(g => g.direction === direction);
                        if (dirGoals.length === 0) return null;

                        return (
                            <div key={direction} className="bg-slate-50/50 dark:bg-slate-900/50 p-4 sm:p-6 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 transition-colors">
                                <h2 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-white mb-4">{direction}</h2>
                                <div className="space-y-1">
                                    {dirGoals.map(goal => renderGoalTree(goal))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}