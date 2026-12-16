import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { motion, AnimatePresence } from 'framer-motion';
import { db, type Goal, type Direction } from '../db/schema';
import { scheduleSync } from '../sync/syncEngine';
import { useSyncStore } from '../stores/syncStore';
import EditModal from '../components/EditModal';
import { GlassCard } from '../components/GlassCard';
import { PageHeader } from '../components/PageHeader';
import ProgressRing from '../components/ProgressRing';
import { Folder, Briefcase, Heart, Book, Home, DollarSign, Activity, ChevronDown, ChevronRight, CheckCircle2, Circle, FileText, Music, Camera, Code, Plane, Coffee } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const MAX_TITLE_LENGTH = 200;

function validateTitle(title: string): string | null {
    const trimmed = title.trim();
    if (!trimmed) return 'Введите название';
    if (trimmed.length > MAX_TITLE_LENGTH) return `Название не должно превышать ${MAX_TITLE_LENGTH} символов`;
    return null;
}

const ICON_OPTIONS: { name: string; icon: LucideIcon }[] = [
    { name: 'Folder', icon: Folder },
    { name: 'Briefcase', icon: Briefcase },
    { name: 'Heart', icon: Heart },
    { name: 'Book', icon: Book },
    { name: 'Home', icon: Home },
    { name: 'DollarSign', icon: DollarSign },
    { name: 'Activity', icon: Activity },
    { name: 'Music', icon: Music },
    { name: 'Camera', icon: Camera },
    { name: 'Code', icon: Code },
    { name: 'Plane', icon: Plane },
    { name: 'Coffee', icon: Coffee },
];

const DIRECTION_GRADIENTS: Record<string, string> = {
    Folder: 'from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-900 border-slate-300 dark:border-slate-700',
    Briefcase: 'from-blue-100/80 to-blue-50/50 dark:from-blue-900/40 dark:to-slate-900 border-blue-300 dark:border-blue-700/50',
    Heart: 'from-rose-100/80 to-rose-50/50 dark:from-rose-900/40 dark:to-slate-900 border-rose-300 dark:border-rose-700/50',
    Book: 'from-amber-100/80 to-amber-50/50 dark:from-amber-900/40 dark:to-slate-900 border-amber-300 dark:border-amber-700/50',
    Home: 'from-emerald-100/80 to-emerald-50/50 dark:from-emerald-900/40 dark:to-slate-900 border-emerald-300 dark:border-emerald-700/50',
    DollarSign: 'from-indigo-100/80 to-indigo-50/50 dark:from-indigo-900/40 dark:to-slate-900 border-indigo-300 dark:border-indigo-700/50',
    Activity: 'from-purple-100/80 to-purple-50/50 dark:from-purple-900/40 dark:to-slate-900 border-purple-300 dark:border-purple-700/50',
    Music: 'from-fuchsia-100/80 to-fuchsia-50/50 dark:from-fuchsia-900/40 dark:to-slate-900 border-fuchsia-300 dark:border-fuchsia-700/50',
    Camera: 'from-cyan-100/80 to-cyan-50/50 dark:from-cyan-900/40 dark:to-slate-900 border-cyan-300 dark:border-cyan-700/50',
    Code: 'from-lime-100/80 to-lime-50/50 dark:from-lime-900/40 dark:to-slate-900 border-lime-300 dark:border-lime-700/50',
    Plane: 'from-sky-100/80 to-sky-50/50 dark:from-sky-900/40 dark:to-slate-900 border-sky-300 dark:border-sky-700/50',
    Coffee: 'from-orange-100/80 to-orange-50/50 dark:from-orange-900/40 dark:to-slate-900 border-orange-300 dark:border-orange-700/50',
};

export default function YearPage() {
    const [newGoalTitle, setNewGoalTitle] = useState('');
    const [newGoalPriority, setNewGoalPriority] = useState<'low' | 'med' | 'high'>('med');
    const [selectedDirection, setSelectedDirection] = useState('');
    const [parentId, setParentId] = useState<string>('');
    const [newDirectionName, setNewDirectionName] = useState('');
    const [newDirectionIcon, setNewDirectionIcon] = useState('Folder');
    const [isAddingDirection, setIsAddingDirection] = useState(false);
    const currentYear = new Date().getFullYear();

    const [goalTitleError, setGoalTitleError] = useState<string | null>(null);
    const [directionNameError, setDirectionNameError] = useState<string | null>(null);

    const [modalConfig, setModalConfig] = useState({
        isOpen: false, title: '', initialValue: '', isDelete: false, onSave: (_val: string) => { },
    });

    const [noteModalConfig, setNoteModalConfig] = useState({
        isOpen: false,
        title: '',
        initialValue: '',
        onSave: (_val: string) => { },
    });

    const directionsQuery = useLiveQuery(() => db.directions.filter(d => !d.deletedAt).toArray());
    const goalsQuery = useLiveQuery(
        () => db.goals.where('year').equals(currentYear).filter(g => !g.deletedAt).toArray(),
        [currentYear]
    );
    const allNotes = useLiveQuery(() => db.notes.filter(n => !n.deletedAt).toArray()) || [];

    const directions = directionsQuery || [];
    const goals = goalsQuery || [];
    const isDirectionsLoading = directionsQuery === undefined;
    const isGoalsLoading = goalsQuery === undefined;

    const isSyncing = useSyncStore(s => s.isSyncing);
    const lastSyncAt = useSyncStore(s => s.lastSyncAt);

    const [isTreeOpen, setIsTreeOpen] = useState(false);
    const [expandedNodes, setExpandedNodes] = useState<Set<string>>(() => new Set(goals.map(g => g.id)));
    const [collapsedGoalIds, setCollapsedGoalIds] = useState<Set<string>>(new Set());
    const treeRef = useRef<HTMLDivElement>(null);

    const location = useLocation();
    const navigate = useNavigate();

    useEffect(() => {
        setExpandedNodes(new Set(goals.map(g => g.id)));
    }, [goals.length]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (isTreeOpen && treeRef.current && !treeRef.current.contains(event.target as Node)) {
                setIsTreeOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [isTreeOpen]);

    const toggleNode = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        const newExpanded = new Set(expandedNodes);
        if (newExpanded.has(id)) newExpanded.delete(id);
        else newExpanded.add(id);
        setExpandedNodes(newExpanded);
    };

    const toggleCollapse = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        const newCollapsed = new Set(collapsedGoalIds);
        if (newCollapsed.has(id)) newCollapsed.delete(id);
        else newCollapsed.add(id);
        setCollapsedGoalIds(newCollapsed);
    };

    const renderSelectTree = (parentId: string | undefined, level = 0) => {
        const children = goals.filter(g => g.parentId === parentId);
        if (children.length === 0) return null;

        return children.map(child => {
            const hasChildren = goals.some(g => g.parentId === child.id);
            const isExpanded = expandedNodes.has(child.id);

            return (
                <div key={child.id}>
                    <div
                        className="flex items-center gap-1 px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer text-sm text-slate-700 dark:text-slate-300 transition-colors"
                        style={{ paddingLeft: `${12 + level * 16}px` }}
                        onClick={() => { setParentId(child.id); setIsTreeOpen(false); }}
                    >
                        {hasChildren ? (
                            <button onClick={(e) => toggleNode(e, child.id)} className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-600 rounded text-slate-400">
                                {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                            </button>
                        ) : (
                            <div className="w-5" />
                        )}
                        <span className="truncate">{child.title}</span>
                    </div>
                    {hasChildren && isExpanded && renderSelectTree(child.id, level + 1)}
                </div>
            );
        });
    };

    useEffect(() => {
        if (directions.length > 0 && !selectedDirection) setSelectedDirection(directions[0].name);
    }, [directions, selectedDirection]);

    const openEditModal = (title: string, initialValue: string, onSave: (val: string) => void) => {
        setModalConfig({ isOpen: true, title, initialValue, isDelete: false, onSave });
    };
    const openDeleteModal = (initialValue: string, onSave: (val: string) => void) => {
        setModalConfig({ isOpen: true, title: 'Подтверждение удаления', initialValue, isDelete: true, onSave });
    };
    const closeModal = () => setModalConfig(prev => ({ ...prev, isOpen: false }));

    const editGoal = (goal: Goal) => {
        openEditModal('Редактировать цель', goal.title, async (newTitle) => {
            if (newTitle.trim()) {
                await db.goals.update(goal.id, { title: newTitle.trim(), updatedAt: Date.now() });
                scheduleSync();
            }
        });
    };

    useEffect(() => {
        const state = location.state as { editGoalId?: string } | null;
        if (state?.editGoalId) {
            const goal = goals.find(g => g.id === state.editGoalId);
            if (goal) editGoal(goal);
            navigate(location.pathname, { replace: true, state: null });
        }
    }, [location.state, goals]);

    const openNoteModal = (goal: Goal) => {
        const existingNote = allNotes.find(n => n.title === goal.title && n.directionId === goal.direction);
        setNoteModalConfig({
            isOpen: true,
            title: `Заметка к цели "${goal.title}"`,
            initialValue: existingNote?.content || '',
            onSave: async (val: string) => {
                if (val.trim()) {
                    if (existingNote) {
                        await db.notes.update(existingNote.id, { content: val.trim(), updatedAt: Date.now() });
                    } else {
                        await db.notes.add({
                            id: crypto.randomUUID(),
                            title: goal.title,
                            content: val.trim(),
                            x: 50, y: 50,
                            color: 'bg-blue-100 border-blue-300',
                            directionId: goal.direction,
                            updatedAt: Date.now(),
                        });
                    }
                    scheduleSync();
                }
            }
        });
    };

    const addDirection = async (e: React.FormEvent) => {
        e.preventDefault();
        const error = validateTitle(newDirectionName);
        if (error) {
            setDirectionNameError(error);
            return;
        }
        if (directions.some(d => d.name === newDirectionName.trim())) {
            setDirectionNameError('Такое направление уже существует');
            return;
        }
        setDirectionNameError(null);
        await db.directions.add({ id: crypto.randomUUID(), name: newDirectionName.trim(), icon: newDirectionIcon, updatedAt: Date.now() });
        setNewDirectionName('');
        setIsAddingDirection(false);
        scheduleSync();
    };

    const editDirection = (direction: Direction) => {
        openEditModal('Переименовать направление', direction.name, async (newName) => {
            if (newName.trim() && newName !== direction.name) {
                await db.directions.update(direction.id, { name: newName.trim(), updatedAt: Date.now() });
                const goalsToUpdate = goals.filter(g => g.direction === direction.name);
                for (const goal of goalsToUpdate) await db.goals.update(goal.id, { direction: newName.trim(), updatedAt: Date.now() });
                scheduleSync();
            }
        });
    };

    const deleteDirection = (direction: Direction) => {
        openDeleteModal(`Все цели направления "${direction.name}"`, async () => {
            await db.directions.update(direction.id, { deletedAt: Date.now(), updatedAt: Date.now() });
            const goalsToDelete = goals.filter(g => g.direction === direction.name);
            for (const goal of goalsToDelete) await db.goals.update(goal.id, { deletedAt: Date.now(), updatedAt: Date.now() });
            scheduleSync();
        });
    };

    const addGoal = async (e: React.FormEvent) => {
        e.preventDefault();
        const error = validateTitle(newGoalTitle);
        if (error) {
            setGoalTitleError(error);
            return;
        }
        if (!selectedDirection) {
            setGoalTitleError('Выберите направление');
            return;
        }
        setGoalTitleError(null);

        await db.goals.add({
            id: crypto.randomUUID(), title: newGoalTitle.trim(), year: currentYear, direction: selectedDirection,
            priority: newGoalPriority, isDone: false, parentId: parentId || undefined, updatedAt: Date.now(),
        });

        scheduleSync();
        setNewGoalTitle('');
        setParentId('');
    };

    const toggleGoal = async (goal: Goal) => {
        await db.goals.update(goal.id, { isDone: !goal.isDone, updatedAt: Date.now() });
        if (!goal.isDone) {
            const subGoals = goals.filter(g => g.parentId === goal.id);
            for (const sub of subGoals) await db.goals.update(sub.id, { isDone: true, updatedAt: Date.now() });
        }
        scheduleSync();
    };

    const deleteGoal = (id: string, title: string) => {
        openDeleteModal(title, async () => {
            await db.goals.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
            const subGoals = goals.filter(g => g.parentId === id);
            for (const sub of subGoals) await db.goals.update(sub.id, { parentId: undefined, updatedAt: Date.now() });
            scheduleSync();
        });
    };

    const renderGoalTree = (parentGoal: Goal, level = 0) => {
        const children = goals.filter(g => g.parentId === parentGoal.id);
        const doneChildren = children.filter(c => c.isDone).length;
        const progress = children.length > 0 ? Math.round((doneChildren / children.length) * 100) : (parentGoal.isDone ? 100 : 0);
        const isCollapsed = collapsedGoalIds.has(parentGoal.id);

        const hasNote = allNotes.some(n => n.title === parentGoal.title && n.directionId === parentGoal.direction);

        const priorityColor = parentGoal.priority === 'high' ? 'border-l-red-500' :
            parentGoal.priority === 'med' ? 'border-l-orange-500' :
                'border-l-emerald-500';

        return (
            <motion.div
                key={parentGoal.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="w-full group"
            >
                <div
                    className={`flex items-start gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm transition-all hover:shadow-md mb-2 bg-white dark:bg-slate-800 ${parentGoal.isDone ? 'opacity-50' : ''
                        } border-l-4 ${priorityColor}`}
                    style={{ marginLeft: `${level * 24}px` }}
                >
                    {children.length > 0 ? (
                        <button
                            onClick={(e) => toggleCollapse(e, parentGoal.id)}
                            aria-label={isCollapsed ? 'Развернуть подцели' : 'Свернуть подцели'}
                            className="mt-1 text-slate-400 hover:text-indigo-500 p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                        >
                            {isCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                        </button>
                    ) : (
                        <div className="w-7" />
                    )}

                    <button
                        onClick={() => toggleGoal(parentGoal)}
                        aria-label={parentGoal.isDone ? 'Отметить невыполненной' : 'Отметить выполненной'}
                        className="mt-0.5 flex-shrink-0 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-full"
                    >
                        {parentGoal.isDone ? (
                            <CheckCircle2 className="w-6 h-6 text-indigo-500 fill-indigo-100 dark:fill-indigo-900/30" />
                        ) : (
                            <Circle className="w-6 h-6 text-slate-400 dark:text-slate-500 hover:text-indigo-500" />
                        )}
                    </button>

                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                            <div className={`font-semibold text-sm sm:text-base ${parentGoal.isDone ? 'line-through text-slate-500 dark:text-slate-400' : 'text-slate-800 dark:text-slate-100'}`}>
                                {parentGoal.title}
                            </div>
                        </div>
                        {children.length > 0 && (
                            <div className="mt-2 flex items-center gap-2">
                                <ProgressRing progress={progress} size={28} strokeWidth={3} showLabel={false} />
                                <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">{progress}%</span>
                            </div>
                        )}
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                            onClick={(e) => { e.stopPropagation(); openNoteModal(parentGoal); }}
                            aria-label="Заметка к цели"
                            title="Заметка к цели"
                            className={`icon-btn ${hasNote ? 'text-blue-500' : 'text-slate-400 hover:text-blue-500'}`}
                        >
                            <FileText className="w-4 h-4" />
                        </button>
                        <button
                            onClick={(e) => { e.stopPropagation(); editGoal(parentGoal); }}
                            aria-label="Редактировать цель"
                            title="Редактировать"
                            className="icon-btn text-slate-400 hover:text-indigo-500"
                        >
                            ✏️
                        </button>
                        <button
                            onClick={(e) => { e.stopPropagation(); deleteGoal(parentGoal.id, parentGoal.title); }}
                            aria-label="Удалить цель"
                            title="Удалить"
                            className="icon-btn text-slate-400 hover:text-red-500"
                        >
                            🗑
                        </button>
                    </div>
                </div>
                <AnimatePresence>
                    {!isCollapsed && children.map(child => renderGoalTree(child, level + 1))}
                </AnimatePresence>
            </motion.div>
        );
    };

    return (
        <div className="max-w-7xl mx-auto">
            <PageHeader
                title={`Цели на ${currentYear} год`}
                subtitle="Разбивайте большие цели на маленькие шаги"
                rightContent={
                    <>
                        <div className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Выполнено</div>
                        <div className="text-xl sm:text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
                            {goals.filter(g => g.isDone).length} <span className="text-slate-300 dark:text-slate-600">/</span> {goals.length}
                        </div>
                    </>
                }
            />

            {isAddingDirection ? (
                <GlassCard className="flex flex-col sm:flex-row gap-2 mb-6 p-4 border-indigo-200 dark:border-indigo-800">
                    <select value={newDirectionIcon} onChange={(e) => setNewDirectionIcon(e.target.value)} className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-900 text-sm font-medium">
                        {ICON_OPTIONS.map(opt => <option key={opt.name} value={opt.name}>{opt.name}</option>)}
                    </select>
                    <input
                        type="text"
                        value={newDirectionName}
                        onChange={(e) => {
                            setNewDirectionName(e.target.value);
                            if (directionNameError) setDirectionNameError(null);
                        }}
                        aria-invalid={!!directionNameError}
                        aria-describedby={directionNameError ? 'direction-name-error' : undefined}
                        placeholder="Название направления"
                        className={`flex-1 px-4 py-2 border rounded-xl focus:outline-none focus:ring-2 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-medium ${directionNameError ? 'border-red-400 dark:border-red-500 focus:ring-red-500/50' : 'border-slate-300 dark:border-slate-600 focus:ring-indigo-500'}`}
                        autoFocus
                    />
                    <button type="submit" onClick={addDirection} className="px-6 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-semibold shadow-md">Создать</button>
                    <button type="button" onClick={() => { setIsAddingDirection(false); setDirectionNameError(null); }} className="px-4 py-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl font-medium">Отмена</button>
                    {directionNameError && (
                        <p id="direction-name-error" role="alert" className="text-sm text-red-500 dark:text-red-400 sm:ml-2 self-center">
                            {directionNameError}
                        </p>
                    )}
                </GlassCard>
            ) : (
                <button onClick={() => setIsAddingDirection(true)} className="mb-6 text-sm text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">+ Добавить новое направление</button>
            )}

            <GlassCard className="flex flex-col gap-3 mb-10 p-4 border-slate-300 dark:border-slate-700">
                <div className="flex flex-col md:flex-row gap-3">
                    <select value={selectedDirection} onChange={(e) => setSelectedDirection(e.target.value)} className="px-4 py-3 border-2 border-slate-200 dark:border-slate-600 rounded-xl bg-slate-50 dark:bg-slate-900 font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none text-sm sm:text-base">
                        {directions.map(dir => <option key={dir.id} value={dir.name}>{dir.name}</option>)}
                    </select>
                    <input
                        type="text"
                        value={newGoalTitle}
                        onChange={(e) => {
                            setNewGoalTitle(e.target.value);
                            if (goalTitleError) setGoalTitleError(null);
                        }}
                        aria-invalid={!!goalTitleError}
                        aria-describedby={goalTitleError ? 'goal-title-error' : undefined}
                        placeholder="Название цели..."
                        className={`flex-1 px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 text-sm sm:text-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 font-medium ${goalTitleError ? 'border-red-400 dark:border-red-500 focus:ring-red-500/50' : 'border-slate-200 dark:border-slate-600 focus:ring-indigo-500'}`}
                    />
                    <select value={newGoalPriority} onChange={(e) => setNewGoalPriority(e.target.value as any)} className="px-4 py-3 border-2 border-slate-200 dark:border-slate-600 rounded-xl bg-slate-50 dark:bg-slate-900 font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none text-sm">
                        <option value="low">Низкий</option>
                        <option value="med">Средний</option>
                        <option value="high">Высокий</option>
                    </select>
                    <button onClick={addGoal} className="px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 shadow-md transition-colors text-sm sm:text-base">Добавить</button>
                </div>
                {goalTitleError && (
                    <p id="goal-title-error" role="alert" className="text-sm text-red-500 dark:text-red-400">
                        {goalTitleError}
                    </p>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center gap-2 mt-1">
                    <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">Сделать подцелью для:</span>

                    <div className="relative flex-1 sm:flex-none" ref={treeRef}>
                        <button
                            type="button"
                            onClick={() => setIsTreeOpen(!isTreeOpen)}
                            className="w-full sm:w-auto min-w-[200px] flex items-center justify-between px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-300 outline-none text-left font-medium"
                        >
                            <span className="truncate pr-4">
                                {parentId ? goals.find(g => g.id === parentId)?.title : '-- Нет (Главная цель) --'}
                            </span>
                            <ChevronDown className="w-4 h-4 ml-1 flex-shrink-0 text-slate-400" />
                        </button>

                        {isTreeOpen && (
                            <div className="absolute top-full left-0 mt-1 w-[300px] max-h-60 overflow-y-auto bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-[100] py-1 dropdown-scrollbar">
                                <div className="px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer text-sm text-slate-500 font-medium" onClick={() => { setParentId(''); setIsTreeOpen(false); }}>
                                    -- Нет (Главная цель) --
                                </div>
                                {renderSelectTree(undefined)}
                            </div>
                        )}
                    </div>
                </div>
            </GlassCard>

            {isDirectionsLoading || isGoalsLoading ? (
                <div className="flex items-center justify-center py-24 text-slate-400 dark:text-slate-500 text-sm">
                    Загрузка...
                </div>
            ) : directions.length === 0 ? (
                (isSyncing || !lastSyncAt) ? (
                    <div className="flex flex-col items-center justify-center py-24 text-slate-400 dark:text-slate-500">
                        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4" />
                        <p className="text-sm">Синхронизация данных...</p>
                    </div>
                ) : (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex flex-col items-center justify-center py-24 bg-white/40 dark:bg-slate-800/40 rounded-3xl border-2 border-slate-300 dark:border-slate-700 border-dashed bg-dots"
                    >
                        <div className="text-7xl mb-4 opacity-80">📂</div>
                        <h3 className="text-xl font-bold text-slate-700 dark:text-slate-200 mb-2">Здесь пока пусто</h3>
                        <p className="text-slate-500 dark:text-slate-400 mb-6 text-center max-w-xs font-medium">Создайте первое направление, чтобы начать ставить цели и раскладывать их на шаги.</p>
                        <button onClick={() => setIsAddingDirection(true)} className="px-6 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors shadow-md">
                            + Создать направление
                        </button>
                    </motion.div>
                )
            ) : (
                <div className="columns-1 lg:columns-2 gap-6 space-y-6">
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
                        const gradientClass = DIRECTION_GRADIENTS[direction.icon || 'Folder'] || DIRECTION_GRADIENTS['Folder'];

                        return (
                            <motion.div
                                key={direction.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.3 }}
                                className={`bg-gradient-to-br ${gradientClass} backdrop-blur-lg p-4 sm:p-6 rounded-2xl border-2 transition-all shadow-lg hover:shadow-xl break-inside-avoid`}
                            >
                                <div className="flex items-center justify-between mb-4 group">
                                    <div className="flex items-center gap-3 flex-1">
                                        <IconComponent className="w-5 h-5 text-indigo-500 flex-shrink-0" />
                                        <div className="min-w-0">
                                            <h2 className="text-lg sm:text-xl font-extrabold text-slate-800 dark:text-white truncate">
                                                {direction.name}
                                            </h2>
                                            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                {doneDirGoals} из {dirGoals.length} целей
                                            </div>
                                        </div>
                                        <ProgressRing progress={dirProgress} size={40} strokeWidth={4} className="flex-shrink-0 ml-2" />
                                    </div>
                                    <div className="flex gap-1 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                            onClick={() => editDirection(direction)}
                                            aria-label="Переименовать направление"
                                            title="Переименовать"
                                            className="icon-btn text-slate-500 hover:text-indigo-600 bg-white/50 dark:bg-slate-800/50 rounded-lg shadow-sm"
                                        >
                                            ✏️
                                        </button>
                                        <button
                                            onClick={() => deleteDirection(direction)}
                                            aria-label="Удалить направление"
                                            title="Удалить направление"
                                            className="icon-btn text-slate-500 hover:text-red-600 bg-white/50 dark:bg-slate-800/50 rounded-lg shadow-sm"
                                        >
                                            🗑
                                        </button>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    {dirGoals.length === 0 ? (
                                        <p className="text-sm text-slate-500 dark:text-slate-400 italic py-2 font-medium">В этом направлении пока нет целей. Добавьте первую!</p>
                                    ) : (
                                        dirGoals.map(goal => renderGoalTree(goal))
                                    )}
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            )}

            <EditModal
                isOpen={noteModalConfig.isOpen}
                title={noteModalConfig.title}
                initialValue={noteModalConfig.initialValue}
                isDelete={false}
                onSave={noteModalConfig.onSave}
                onClose={() => setNoteModalConfig(prev => ({ ...prev, isOpen: false }))}
            />

            <EditModal isOpen={modalConfig.isOpen} title={modalConfig.title} initialValue={modalConfig.initialValue} isDelete={modalConfig.isDelete} onSave={modalConfig.onSave} onClose={closeModal} />
        </div>
    );
}