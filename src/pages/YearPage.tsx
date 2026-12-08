import { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Goal, type Direction } from '../db/schema';
import { syncData } from '../sync/syncEngine';
import EditModal from '../components/EditModal';
import { Folder, Briefcase, Heart, Book, Home, DollarSign, Activity } from 'lucide-react';

const ICON_OPTIONS = [
    { name: 'Folder', icon: Folder },
    { name: 'Briefcase', icon: Briefcase },
    { name: 'Heart', icon: Heart },
    { name: 'Book', icon: Book },
    { name: 'Home', icon: Home },
    { name: 'DollarSign', icon: DollarSign },
    { name: 'Activity', icon: Activity },
];

export default function YearPage() {
    const [newGoalTitle, setNewGoalTitle] = useState('');
    const [newGoalPriority, setNewGoalPriority] = useState<'low' | 'med' | 'high'>('med');
    const [selectedDirection, setSelectedDirection] = useState('');
    const [parentId, setParentId] = useState<string>('');
    const [newDirectionName, setNewDirectionName] = useState('');
    const [newDirectionIcon, setNewDirectionIcon] = useState('Folder');
    const [isAddingDirection, setIsAddingDirection] = useState(false);
    const currentYear = new Date().getFullYear();

    const [modalConfig, setModalConfig] = useState({
        isOpen: false,
        title: '',
        initialValue: '',
        isDelete: false,
        onSave: (val: string) => { },
    });

    const directions = useLiveQuery(() => db.directions.filter(d => !d.deletedAt).toArray()) || [];
    const goals = useLiveQuery(() => db.goals.where('year').equals(currentYear).filter(g => !g.deletedAt).toArray()) || [];
    const rootGoals = goals.filter(g => !g.parentId);

    useEffect(() => {
        if (directions.length > 0 && !selectedDirection) {
            setSelectedDirection(directions[0].name);
        }
    }, [directions, selectedDirection]);

    const openEditModal = (title: string, initialValue: string, onSave: (val: string) => void) => {
        setModalConfig({ isOpen: true, title, initialValue, isDelete: false, onSave });
    };

    const openDeleteModal = (initialValue: string, onSave: (val: string) => void) => {
        setModalConfig({ isOpen: true, title: 'Подтверждение удаления', initialValue, isDelete: true, onSave });
    };

    const closeModal = () => setModalConfig(prev => ({ ...prev, isOpen: false }));

    const addDirection = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newDirectionName.trim()) return;
        if (directions.some(d => d.name === newDirectionName.trim())) {
            alert('Такое направление уже существует!');
            return;
        }
        await db.directions.add({
            id: crypto.randomUUID(),
            name: newDirectionName.trim(),
            icon: newDirectionIcon,
            updatedAt: Date.now(),
        });
        setNewDirectionName('');
        setIsAddingDirection(false);
        syncData().catch(console.error);
    };

    const editDirection = (direction: Direction) => {
        openEditModal('Переименовать направление', direction.name, async (newName) => {
            if (newName.trim() && newName !== direction.name) {
                await db.directions.update(direction.id, { name: newName.trim(), updatedAt: Date.now() });
                const goalsToUpdate = goals.filter(g => g.direction === direction.name);
                for (const goal of goalsToUpdate) {
                    await db.goals.update(goal.id, { direction: newName.trim(), updatedAt: Date.now() });
                }
                syncData().catch(console.error);
            }
        });
    };

    const deleteDirection = (direction: Direction) => {
        openDeleteModal(`Все цели направления "${direction.name}"`, async () => {
            await db.directions.update(direction.id, { deletedAt: Date.now(), updatedAt: Date.now() });
            const goalsToDelete = goals.filter(g => g.direction === direction.name);
            for (const goal of goalsToDelete) {
                await db.goals.update(goal.id, { deletedAt: Date.now(), updatedAt: Date.now() });
            }
            syncData().catch(console.error);
        });
    };

    const addGoal = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newGoalTitle.trim() || !selectedDirection) return;

        await db.goals.add({
            id: crypto.randomUUID(),
            title: newGoalTitle.trim(),
            year: currentYear,
            direction: selectedDirection,
            priority: newGoalPriority,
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

    const editGoal = (goal: Goal) => {
        openEditModal('Редактировать цель', goal.title, async (newTitle) => {
            if (newTitle.trim()) {
                await db.goals.update(goal.id, { title: newTitle.trim(), updatedAt: Date.now() });
                syncData().catch(console.error);
            }
        });
    };

    const deleteGoal = (id: string, title: string) => {
        openDeleteModal(title, async () => {
            await db.goals.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
            const subGoals = goals.filter(g => g.parentId === id);
            for (const sub of subGoals) {
                await db.goals.update(sub.id, { parentId: undefined, updatedAt: Date.now() });
            }
            syncData().catch(console.error);
        });
    };

    const renderGoalTree = (parentGoal: Goal, level = 0) => {
        const children = goals.filter(g => g.parentId === parentGoal.id);
        const doneChildren = children.filter(c => c.isDone).length;
        const progress = children.length > 0 ? Math.round((doneChildren / children.length) * 100) : (parentGoal.isDone ? 100 : 0);

        return (
            <div key={parentGoal.id} className="w-full">
                <div
                    className={`flex items-start gap-3 p-3 rounded-xl border transition-colors mb-2 ${parentGoal.isDone ? 'bg-slate-50 dark:bg-slate-800/50 border-transparent opacity-60' :
                            parentGoal.priority === 'high' ? 'bg-white dark:bg-slate-800 border-2 border-red-500' :
                                parentGoal.priority === 'med' ? 'bg-white dark:bg-slate-800 border-2 border-orange-500' :
                                    'bg-white dark:bg-slate-800 border-2 border-emerald-500'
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
                        <div className="flex items-center gap-2 mb-1">
                            <div className={`w-1.5 h-6 rounded-full flex-shrink-0 ${parentGoal.priority === 'high' ? 'bg-red-500' :
                                    parentGoal.priority === 'med' ? 'bg-orange-500' : 'bg-emerald-500'
                                }`} />
                            <div className={`font-medium text-sm sm:text-base ${parentGoal.isDone ? 'line-through text-slate-500 dark:text-slate-400' : 'text-slate-800 dark:text-slate-100'}`}>
                                {parentGoal.title}
                            </div>
                        </div>

                        {children.length > 0 && (
                            <div className="mt-2 flex items-center gap-2 w-full">
                                <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                    <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${progress}%` }}></div>
                                </div>
                                <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">{progress}%</span>
                            </div>
                        )}
                    </div>
                    <div className="flex gap-1">
                        <button onClick={(e) => { e.stopPropagation(); editGoal(parentGoal); }} className="text-slate-400 hover:text-indigo-500 p-1" title="Редактировать">✏️</button>
                        <button onClick={(e) => { e.stopPropagation(); deleteGoal(parentGoal.id, parentGoal.title); }} className="text-slate-400 hover:text-red-500 p-1" title="Удалить">🗑</button>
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

            {isAddingDirection ? (
                <form onSubmit={addDirection} className="flex flex-col sm:flex-row gap-2 mb-6 bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
                    <select
                        value={newDirectionIcon}
                        onChange={(e) => setNewDirectionIcon(e.target.value)}
                        className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl bg-slate-50 dark:bg-slate-900 text-sm"
                    >
                        {ICON_OPTIONS.map(opt => (
                            <option key={opt.name} value={opt.name}>{opt.name}</option>
                        ))}
                    </select>
                    <input type="text" value={newDirectionName} onChange={(e) => setNewDirectionName(e.target.value)} placeholder="Название направления" className="flex-1 px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white" autoFocus />
                    <button type="submit" className="px-6 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700">Создать</button>
                    <button type="button" onClick={() => setIsAddingDirection(false)} className="px-4 py-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl">Отмена</button>
                </form>
            ) : (
                <button onClick={() => setIsAddingDirection(true)} className="mb-6 text-sm text-indigo-600 dark:text-indigo-400 font-medium hover:underline">
                    + Добавить новое направление
                </button>
            )}

            <form onSubmit={addGoal} className="flex flex-col gap-3 mb-10 bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 transition-colors">
                <div className="flex flex-col md:flex-row gap-3">
                    <select value={selectedDirection} onChange={(e) => setSelectedDirection(e.target.value)} className="px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-xl bg-slate-50 dark:bg-slate-900 font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500/50 outline-none text-sm sm:text-base">
                        {directions.map(dir => <option key={dir.id} value={dir.name}>{dir.name}</option>)}
                    </select>
                    <input type="text" value={newGoalTitle} onChange={(e) => setNewGoalTitle(e.target.value)} placeholder="Название цели..." className="flex-1 px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm sm:text-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400" />
                    <select value={newGoalPriority} onChange={(e) => setNewGoalPriority(e.target.value as any)} className="px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-xl bg-slate-50 dark:bg-slate-900 font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500/50 outline-none text-sm">
                        <option value="low">Низкий</option>
                        <option value="med">Средний</option>
                        <option value="high">Высокий</option>
                    </select>
                    <button type="submit" className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 shadow-sm transition-colors text-sm sm:text-base">Добавить</button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2 mt-1">
                    <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Сделать подцелью для:</span>
                    <select value={parentId} onChange={(e) => setParentId(e.target.value)} className="px-3 py-1.5 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-300 outline-none w-full sm:w-auto">
                        <option value="">-- Нет (Главная цель) --</option>
                        {goals.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
                    </select>
                </div>
            </form>

            {directions.length === 0 ? (
                <div className="text-center py-20 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 border-dashed">
                    <p className="text-slate-400 dark:text-slate-500 text-lg">Создайте первое направление, чтобы начать!</p>
                </div>
            ) : (
                <div className="space-y-8">
                    {directions.map(direction => {
                        const priorityOrder: Record<string, number> = { high: 0, med: 1, low: 2 };
                        const dirGoals = goals
                            .filter(g => g.direction === direction.name && !g.parentId)
                            .sort((a, b) => {
                                const pA = priorityOrder[a.priority || 'med'] ?? 1;
                                const pB = priorityOrder[b.priority || 'med'] ?? 1;
                                return pA - pB;
                            });

                        const doneDirGoals = dirGoals.filter(g => g.isDone).length;
                        const dirProgress = dirGoals.length > 0 ? Math.round((doneDirGoals / dirGoals.length) * 100) : 0;
                        const IconComponent = ICON_OPTIONS.find(o => o.name === direction.icon)?.icon || Folder;

                        return (
                            <div key={direction.id} className="bg-slate-50/50 dark:bg-slate-900/50 p-4 sm:p-6 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 transition-colors">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex-1">
                                        <h2 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                                            <IconComponent className="w-5 h-5 text-indigo-500" />
                                            {direction.name}
                                        </h2>
                                        <div className="mt-2 flex items-center gap-2 w-full">
                                            <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                                                <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${dirProgress}%` }}></div>
                                            </div>
                                            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{dirProgress}%</span>
                                        </div>
                                    </div>
                                    <div className="flex gap-2 ml-4">
                                        <button onClick={() => editDirection(direction)} className="text-slate-400 hover:text-indigo-500 p-1" title="Переименовать">✏️</button>
                                        <button onClick={() => deleteDirection(direction)} className="text-slate-400 hover:text-red-500 p-1" title="Удалить направление">🗑</button>
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    {dirGoals.length === 0 ? (
                                        <p className="text-sm text-slate-400 dark:text-slate-500 italic py-2">В этом направлении пока нет целей. Добавьте первую!</p>
                                    ) : (
                                        dirGoals.map(goal => renderGoalTree(goal))
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <EditModal isOpen={modalConfig.isOpen} title={modalConfig.title} initialValue={modalConfig.initialValue} isDelete={modalConfig.isDelete} onSave={modalConfig.onSave} onClose={closeModal} />
        </div>
    );
}