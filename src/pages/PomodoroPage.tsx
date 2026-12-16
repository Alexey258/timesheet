import { useState, useMemo, useRef, useEffect } from 'react';
import { useTimerStore } from '../stores/timerStore';
import { db, type Task } from '../db/schema';
import { useLiveQuery } from 'dexie-react-hooks';
import { GlassCard } from '../components/GlassCard';
import { PageHeader } from '../components/PageHeader';
import TaskEditModal from '../components/TaskEditModal';
import { Play, Pause, RotateCcw, Coffee, Brain, Circle, CheckCircle2, Target, Inbox, Calendar, Star, ListFilter, ChevronDown, Check } from 'lucide-react';

type PeriodFilter = 'all' | 'today' | 'tomorrow' | 'week';
type FocusFilter = 'all' | 'focusOnly';
type PriorityFilter = 'all' | 'high' | 'med' | 'low';

export default function PomodoroPage() {
    const {
        timeLeft, isRunning, mode, activeTaskId,
        toggleTimer, stopTimer, resetTimer, setMode,
        workDurationSec, breakDurationSec,
        setActiveTaskId
    } = useTimerStore();

    const [editingTask, setEditingTask] = useState<Task | null>(null);

    const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all');
    const [focusFilter, setFocusFilter] = useState<FocusFilter>('all');
    const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');

    const [openDropdown, setOpenDropdown] = useState<'period' | 'focus' | 'priority' | null>(null);
    const filtersRef = useRef<HTMLDivElement>(null);

    const allTasks = useLiveQuery(
        () => db.tasks.filter(t => !t.isDone && !t.deletedAt).toArray()
    ) || [];

    const activeTask = allTasks.find(t => t.id === activeTaskId);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (filtersRef.current && !filtersRef.current.contains(event.target as Node)) {
                setOpenDropdown(null);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

    const totalTime = mode === 'work' ? workDurationSec : breakDurationSec;
    const progress = totalTime > 0 ? ((totalTime - timeLeft) / totalTime) * 100 : 0;
    const radius = 110;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    const filteredTasks = useMemo(() => {
        const todayStr = new Date().toLocaleDateString('sv-SE');
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toLocaleDateString('sv-SE');

        const startOfWeek = new Date();
        const day = startOfWeek.getDay();
        const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
        startOfWeek.setDate(diff);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);

        return allTasks.filter(task => {
            let matchesPeriod = true;
            if (periodFilter === 'today') matchesPeriod = task.date === todayStr;
            else if (periodFilter === 'tomorrow') matchesPeriod = task.date === tomorrowStr;
            else if (periodFilter === 'week') {
                const taskDate = new Date(task.date);
                matchesPeriod = taskDate >= startOfWeek && taskDate <= endOfWeek;
            }

            let matchesFocus = true;
            if (focusFilter === 'focusOnly') matchesFocus = task.isFocus;

            let matchesPriority = true;
            if (priorityFilter !== 'all') matchesPriority = task.priority === priorityFilter;

            return matchesPeriod && matchesFocus && matchesPriority;
        });
    }, [allTasks, periodFilter, focusFilter, priorityFilter]);

    const focusTasks = filteredTasks.filter(t => t.isFocus);
    const otherTasks = filteredTasks.filter(t => !t.isFocus);

    const getPeriodLabel = () => {
        switch (periodFilter) {
            case 'all': return 'Все время';
            case 'today': return 'Сегодня';
            case 'tomorrow': return 'Завтра';
            case 'week': return 'На неделе';
        }
    };

    const getFocusLabel = () => focusFilter === 'all' ? 'Все задачи' : 'Только фокус';

    const getPriorityLabel = () => {
        switch (priorityFilter) {
            case 'all': return 'Любой';
            case 'high': return 'Высокий';
            case 'med': return 'Средний';
            case 'low': return 'Низкий';
        }
    };

    return (
        <div className="max-w-6xl mx-auto min-h-[calc(100vh-100px)] lg:h-[calc(100vh-100px)] flex flex-col">
            <PageHeader title="Помодоро" subtitle="Сфокусируйтесь на одной задаче" />

            <div className="flex-1 flex flex-col lg:grid lg:grid-cols-2 gap-4 lg:gap-6 lg:overflow-hidden">
                {/* Таймер */}
                <GlassCard className="flex flex-col items-center justify-center p-4 sm:p-8 relative overflow-hidden">
                    <div className="flex gap-2 mb-4 sm:mb-8 bg-slate-100/80 dark:bg-slate-900/80 p-1.5 rounded-2xl shadow-inner backdrop-blur-sm">
                        <button onClick={() => setMode('work')} className={`flex items-center gap-2 px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl transition-all font-medium text-sm sm:text-base ${mode === 'work' ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'}`}>
                            <Brain className="w-4 h-4 sm:w-5 sm:h-5" /> Работа
                        </button>
                        <button onClick={() => setMode('break')} className={`flex items-center gap-2 px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl transition-all font-medium text-sm sm:text-base ${mode === 'break' ? 'bg-white dark:bg-slate-700 shadow-sm text-green-600 dark:text-green-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'}`}>
                            <Coffee className="w-4 h-4 sm:w-5 sm:h-5" /> Отдых
                        </button>
                    </div>

                    <div className="relative flex items-center justify-center mb-6 sm:mb-10">
                        <svg className="transform -rotate-90 w-48 h-48 sm:w-64 sm:h-64 md:w-72 md:h-72 drop-shadow-sm">
                            <circle cx="50%" cy="50%" r={radius} stroke="currentColor" strokeWidth="12" fill="transparent" className="text-slate-100 dark:text-slate-800" />
                            <circle cx="50%" cy="50%" r={radius} stroke="currentColor" strokeWidth="12" fill="transparent" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} strokeLinecap="round" className={`transition-all duration-1000 ease-linear ${mode === 'work' ? 'text-red-500' : 'text-green-500'}`} />
                        </svg>
                        <div className="absolute flex flex-col items-center">
                            <div className="text-5xl sm:text-6xl md:text-7xl font-extrabold font-mono tracking-tighter text-slate-800 dark:text-white">{formattedTime}</div>
                        </div>
                    </div>

                    <div className="text-center mb-6 sm:mb-8 w-full max-w-sm">
                        {activeTask ? (
                            <div className="bg-indigo-50/50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800/50 rounded-xl p-3 shadow-sm truncate">
                                <p className="text-xs text-indigo-500 uppercase tracking-wider mb-1 font-semibold">В работе:</p>
                                <p className="text-base sm:text-lg font-medium text-slate-900 dark:text-white truncate">{activeTask.title}</p>
                            </div>
                        ) : (
                            <div className="text-slate-400 text-sm italic py-2">Задача не выбрана</div>
                        )}
                    </div>

                    <div className="flex flex-col items-center gap-3 w-full max-w-sm">
                        {isRunning && <button onClick={stopTimer} className="w-full py-2.5 bg-red-100 dark:bg-red-900/30 text-red-600 rounded-xl font-bold hover:bg-red-200">СТОП</button>}
                        <div className="flex gap-3 w-full">
                            <button onClick={toggleTimer} className={`flex-1 py-3 sm:py-3.5 rounded-xl text-white font-bold text-base sm:text-lg shadow-lg active:scale-95 ${isRunning ? 'bg-amber-500' : 'bg-indigo-600'}`}>
                                {isRunning ? <><Pause className="w-5 h-5 inline mr-2" /> ПАУЗА</> : <><Play className="w-5 h-5 inline mr-2" /> СТАРТ</>}
                            </button>
                            <button onClick={resetTimer} className="flex-1 py-3 sm:py-3.5 rounded-xl text-slate-600 dark:text-slate-300 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-600 font-bold text-base sm:text-lg"><RotateCcw className="w-5 h-5 inline mr-2" /> СБРОС</button>
                        </div>
                    </div>
                </GlassCard>

                {/* Список задач */}
                <GlassCard className="flex flex-col lg:h-full lg:overflow-hidden p-0">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                            <h2 className="text-base sm:text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                                <Target className="w-5 h-5 text-indigo-500" /> Выберите задачу
                            </h2>
                        </div>

                        {/* Фильтры: на мобиле горизонтальный скролл, на десктопе — в ряд */}
                        <div className="flex gap-2 relative z-20 w-full overflow-x-auto no-scrollbar pb-1 sm:pb-0" ref={filtersRef}>
                            {/* Период */}
                            <div className="relative flex-shrink-0 min-w-[120px] sm:flex-1 sm:min-w-0">
                                <button
                                    onClick={() => setOpenDropdown(openDropdown === 'period' ? null : 'period')}
                                    className="w-full flex items-center justify-between px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-sm"
                                >
                                    <div className="flex items-center gap-1.5 truncate">
                                        <Calendar className="w-4 h-4 text-slate-400 flex-shrink-0" />
                                        <span className="truncate">{getPeriodLabel()}</span>
                                    </div>
                                    <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
                                </button>
                                {openDropdown === 'period' && (
                                    <div className="absolute top-full left-0 mt-1 w-40 sm:w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 z-30">
                                        {(['all', 'today', 'tomorrow', 'week'] as PeriodFilter[]).map(f => (
                                            <button key={f} onClick={() => { setPeriodFilter(f); setOpenDropdown(null); }} className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center justify-between ${periodFilter === f ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-300 font-semibold' : 'text-slate-700 dark:text-slate-300'}`}>
                                                {f === 'all' ? 'Все время' : f === 'today' ? 'Сегодня' : f === 'tomorrow' ? 'Завтра' : 'На неделе'}
                                                {periodFilter === f && <Check className="w-4 h-4" />}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Фокус */}
                            <div className="relative flex-shrink-0 min-w-[120px] sm:flex-1 sm:min-w-0">
                                <button
                                    onClick={() => setOpenDropdown(openDropdown === 'focus' ? null : 'focus')}
                                    className="w-full flex items-center justify-between px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-sm"
                                >
                                    <div className="flex items-center gap-1.5 truncate">
                                        <Star className="w-4 h-4 text-slate-400 flex-shrink-0" />
                                        <span className="truncate">{getFocusLabel()}</span>
                                    </div>
                                    <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
                                </button>
                                {openDropdown === 'focus' && (
                                    <div className="absolute top-full left-0 mt-1 w-40 sm:w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 z-30">
                                        <button onClick={() => { setFocusFilter('all'); setOpenDropdown(null); }} className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center justify-between ${focusFilter === 'all' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-300 font-semibold' : 'text-slate-700 dark:text-slate-300'}`}>
                                            Все задачи
                                            {focusFilter === 'all' && <Check className="w-4 h-4" />}
                                        </button>
                                        <button onClick={() => { setFocusFilter('focusOnly'); setOpenDropdown(null); }} className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center justify-between ${focusFilter === 'focusOnly' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-300 font-semibold' : 'text-slate-700 dark:text-slate-300'}`}>
                                            Только фокус
                                            {focusFilter === 'focusOnly' && <Check className="w-4 h-4" />}
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Приоритет */}
                            <div className="relative flex-shrink-0 min-w-[120px] sm:flex-1 sm:min-w-0">
                                <button
                                    onClick={() => setOpenDropdown(openDropdown === 'priority' ? null : 'priority')}
                                    className="w-full flex items-center justify-between px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-sm"
                                >
                                    <div className="flex items-center gap-1.5 truncate">
                                        <ListFilter className="w-4 h-4 text-slate-400 flex-shrink-0" />
                                        <span className="truncate">{getPriorityLabel()}</span>
                                    </div>
                                    <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
                                </button>
                                {openDropdown === 'priority' && (
                                    <div className="absolute top-full left-0 mt-1 w-36 sm:w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 z-30">
                                        {(['all', 'high', 'med', 'low'] as PriorityFilter[]).map(f => (
                                            <button key={f} onClick={() => { setPriorityFilter(f); setOpenDropdown(null); }} className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center justify-between ${priorityFilter === f ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-300 font-semibold' : 'text-slate-700 dark:text-slate-300'}`}>
                                                {f === 'all' ? 'Любой' : f === 'high' ? 'Высокий' : f === 'med' ? 'Средний' : 'Низкий'}
                                                {priorityFilter === f && <Check className="w-4 h-4" />}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex-1 lg:overflow-y-auto p-2 custom-scrollbar">
                        {filteredTasks.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 py-12 sm:py-20">
                                <Inbox className="w-12 h-12 mb-3 opacity-50" />
                                <p className="text-sm">Задач с такими фильтрами нет</p>
                            </div>
                        ) : (
                            <div className="space-y-4 p-2">
                                {focusTasks.length > 0 && (
                                    <div>
                                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 px-1">🎯 Фокус дня</h3>
                                        <div className="space-y-2">
                                            {focusTasks.map(task => (
                                                <TaskSelectCard key={task.id} task={task} isActive={activeTaskId === task.id} onClick={() => setActiveTaskId(task.id)} onEdit={() => setEditingTask(task)} />
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {otherTasks.length > 0 && (
                                    <div>
                                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 px-1 mt-4">Другие задачи</h3>
                                        <div className="space-y-2">
                                            {otherTasks.map(task => (
                                                <TaskSelectCard key={task.id} task={task} isActive={activeTaskId === task.id} onClick={() => setActiveTaskId(task.id)} onEdit={() => setEditingTask(task)} />
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </GlassCard>
            </div>

            <TaskEditModal
                task={editingTask}
                isOpen={!!editingTask}
                onClose={() => setEditingTask(null)}
                onDelete={() => { if (editingTask) { db.tasks.update(editingTask.id, { deletedAt: Date.now() }); } }}
            />
        </div>
    );
}

function TaskSelectCard({ task, isActive, onClick, onEdit }: { task: Task, isActive: boolean, onClick: () => void, onEdit: () => void }) {
    const priorityColor =
        task.priority === 'high' ? 'border-l-red-500' :
            task.priority === 'med' ? 'border-l-orange-500' :
                'border-l-emerald-500';

    return (
        <div onClick={onClick} className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all border-l-4 ${priorityColor} ${isActive ? 'bg-indigo-50/80 dark:bg-indigo-900/30 border border-indigo-300 dark:border-indigo-700 shadow-sm' : 'bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 hover:bg-white'}`}>
            <div className={`flex-shrink-0 ${isActive ? 'text-indigo-500' : 'text-slate-300'}`}>{isActive ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}</div>
            <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium truncate ${isActive ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-700 dark:text-slate-300'}`}>{task.title}</p>
                <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-slate-400">{task.date}</span>
                    <span className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 rounded">🍅 {task.pomodoroDone}/{task.pomodoroPlan}</span>
                    {task.imageUrls && task.imageUrls.length > 0 && <span className="text-[10px] text-blue-500 bg-blue-50 dark:bg-blue-900/30 px-1.5 rounded">📷 {task.imageUrls.length}</span>}
                </div>
            </div>
            <button onClick={(e) => { e.stopPropagation(); onEdit(); }} aria-label="Редактировать задачу" className="p-2 text-slate-400 hover:text-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg">✏️</button>
        </div>
    );
}