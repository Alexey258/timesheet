import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Goal } from '../db/schema';
import { syncData } from '../sync/syncEngine';

const DIRECTIONS = ['💼 Работа', '🏃 Здоровье', '📚 Обучение', '🏠 Личное', '💰 Финансы'];

export default function YearPage() {
    const [newGoalTitle, setNewGoalTitle] = useState('');
    const [selectedDirection, setSelectedDirection] = useState(DIRECTIONS[0]);
    const [parentId, setParentId] = useState<string>(''); // Для выбора родительской цели
    const currentYear = new Date().getFullYear();

    // Получаем все цели на текущий год
    const goals = useLiveQuery(
        () => db.goals.where('year').equals(currentYear).filter(g => !g.deletedAt).toArray()
    ) || [];

    // Главные цели (без родителей)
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
            parentId: parentId || undefined, // Привязываем к родителю, если выбран
            updatedAt: Date.now(),
        });

        syncData().catch(console.error);
        setNewGoalTitle('');
        setParentId(''); // Сбрасываем выбор родителя
    };

    const toggleGoal = async (goal: Goal) => {
        await db.goals.update(goal.id, { isDone: !goal.isDone, updatedAt: Date.now() });

        // Если мы отмечаем родительскую цель, логично отметить и все её подцели
        if (!goal.isDone) {
            const subGoals = goals.filter(g => g.parentId === goal.id);
            for (const sub of subGoals) {
                await db.goals.update(sub.id, { isDone: true, updatedAt: Date.now() });
            }
        }

        syncData().catch(console.error);
    };

    // Рекурсивная функция для отрисовки дерева целей
    const renderGoalTree = (parentGoal: Goal, level = 0) => {
        // Находим всех детей этой цели
        const children = goals.filter(g => g.parentId === parentGoal.id);

        // Считаем прогресс (сколько детей выполнено)
        const doneChildren = children.filter(c => c.isDone).length;
        const progress = children.length > 0 ? Math.round((doneChildren / children.length) * 100) : (parentGoal.isDone ? 100 : 0);

        return (
            <div key={parentGoal.id} className="w-full">
                {/* Карточка самой цели */}
                <div
                    className={`flex items-start gap-3 p-3 rounded-xl border transition-colors mb-2 ${parentGoal.isDone ? 'bg-slate-50 border-transparent opacity-60' : 'bg-white border-slate-200 hover:border-indigo-200'
                        }`}
                    style={{ marginLeft: `${level * 24}px` }} // Отступ для вложенности
                >
                    <div
                        onClick={() => toggleGoal(parentGoal)}
                        className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 cursor-pointer transition-colors ${parentGoal.isDone ? 'bg-indigo-500 border-indigo-500 text-white' : 'border-slate-300 hover:border-indigo-400'
                            }`}
                    >
                        {parentGoal.isDone && <span className="text-xs">✓</span>}
                    </div>
                    <div className="flex-1">
                        <div className={`font-medium ${parentGoal.isDone ? 'line-through text-slate-500' : 'text-slate-800'}`}>
                            {parentGoal.title}
                        </div>
                        {/* Если есть подцели, показываем мини-прогресс */}
                        {children.length > 0 && (
                            <div className="mt-2 flex items-center gap-2">
                                <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                    <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${progress}%` }}></div>
                                </div>
                                <span className="text-xs text-slate-400 font-medium">{progress}%</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Рекурсивно рендерим подцели */}
                {children.map(child => renderGoalTree(child, level + 1))}
            </div>
        );
    };

    return (
        <div className="max-w-5xl mx-auto">
            <div className="flex items-end justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">Цели на {currentYear} год</h1>
                    <p className="text-slate-500 mt-1">Разбивайте большие цели на маленькие шаги</p>
                </div>
                <div className="text-right">
                    <div className="text-sm font-medium text-slate-500 uppercase tracking-wider mb-1">Выполнено</div>
                    <div className="text-2xl font-bold text-indigo-600">
                        {goals.filter(g => g.isDone).length} <span className="text-slate-300">/</span> {goals.length}
                    </div>
                </div>
            </div>

            {/* Форма добавления */}
            <form onSubmit={addGoal} className="flex flex-col gap-3 mb-10 bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
                <div className="flex flex-col md:flex-row gap-3">
                    <select
                        value={selectedDirection}
                        onChange={(e) => setSelectedDirection(e.target.value)}
                        className="px-4 py-3 border border-slate-300 rounded-xl bg-slate-50 font-medium focus:ring-2 focus:ring-indigo-500/50 outline-none"
                    >
                        {DIRECTIONS.map(dir => (
                            <option key={dir} value={dir}>{dir}</option>
                        ))}
                    </select>
                    <input
                        type="text"
                        value={newGoalTitle}
                        onChange={(e) => setNewGoalTitle(e.target.value)}
                        placeholder="Название цели (например: Выучить английский)"
                        className="flex-1 px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-lg"
                    />
                    <button type="submit" className="px-8 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 shadow-sm transition-colors">
                        Добавить
                    </button>
                </div>

                {/* Выбор родительской цели (для создания подцели) */}
                <div className="flex items-center gap-2 mt-1">
                    <span className="text-sm text-slate-500">Сделать подцелью для:</span>
                    <select
                        value={parentId}
                        onChange={(e) => setParentId(e.target.value)}
                        className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-sm text-slate-700 outline-none"
                    >
                        <option value="">-- Нет (Главная цель) --</option>
                        {goals.map(g => (
                            <option key={g.id} value={g.id}>{g.title}</option>
                        ))}
                    </select>
                </div>
            </form>

            {/* Рендер дерева целей */}
            {rootGoals.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 border-dashed">
                    <p className="text-slate-400 text-lg">Целей пока нет. Добавьте первую!</p>
                </div>
            ) : (
                <div className="space-y-8">
                    {DIRECTIONS.map(direction => {
                        // Берем только главные цели этого направления
                        const dirGoals = rootGoals.filter(g => g.direction === direction);
                        if (dirGoals.length === 0) return null;

                        return (
                            <div key={direction} className="bg-slate-50/50 p-6 rounded-2xl border border-slate-200/60">
                                <h2 className="text-xl font-bold text-slate-800 mb-4">{direction}</h2>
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