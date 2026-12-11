import { useState } from 'react';
import { useTimerStore } from '../stores/timerStore';
import { db } from '../db/schema';
import { useLiveQuery } from 'dexie-react-hooks';
import { GlassCard } from '../components/GlassCard';
import { PageHeader } from '../components/PageHeader';
import { Play, Pause, RotateCcw, Coffee, Brain, Circle, CheckCircle2, Target, Inbox } from 'lucide-react';

export default function PomodoroPage() {
    const {
        timeLeft, isRunning, mode, activeTaskId,
        toggleTimer, stopTimer, resetTimer, setMode,
        workDurationSec, breakDurationSec, setDurations,
        setActiveTaskId
    } = useTimerStore();

    const allTasks = useLiveQuery(
        () => db.tasks.filter(t => !t.isDone && !t.deletedAt).toArray()
    ) || [];

    const activeTask = allTasks.find(t => t.id === activeTaskId);

    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

    const totalTime = mode === 'work' ? workDurationSec : breakDurationSec;
    const progress = totalTime > 0 ? ((totalTime - timeLeft) / totalTime) * 100 : 0;

    const radius = 130; // Чуть увеличили круг
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    const focusTasks = allTasks.filter(t => t.isFocus);
    const otherTasks = allTasks.filter(t => !t.isFocus);

    return (
        <div className="max-w-6xl mx-auto h-[calc(100vh-140px)] flex flex-col">
            <PageHeader title="Помодоро" subtitle="Сфокусируйтесь на одной задаче" />

            {/* ДВЕ КОЛОНКИ: Слева таймер, справа задачи */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 overflow-hidden">

                {/* ЛЕВАЯ КОЛОНКА: ТАЙМЕР */}
                <GlassCard className="flex flex-col items-center justify-center p-6 sm:p-8 relative overflow-hidden h-full">
                    {/* Декоративный градиент на фоне */}
                    <div className={`absolute top-0 left-0 w-full h-1 ${mode === 'work' ? 'bg-red-500' : 'bg-green-500'}`} />

                    <div className="flex gap-2 mb-8 bg-slate-100/80 dark:bg-slate-900/80 p-1.5 rounded-2xl shadow-inner backdrop-blur-sm">
                        <button onClick={() => setMode('work')} className={`flex items-center gap-2 px-6 py-2.5 rounded-xl transition-all font-medium ${mode === 'work' ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>
                            <Brain className="w-5 h-5" /> Работа
                        </button>
                        <button onClick={() => setMode('break')} className={`flex items-center gap-2 px-6 py-2.5 rounded-xl transition-all font-medium ${mode === 'break' ? 'bg-white dark:bg-slate-700 shadow-sm text-green-600 dark:text-green-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>
                            <Coffee className="w-5 h-5" /> Отдых
                        </button>
                    </div>

                    <div className="relative flex items-center justify-center mb-10">
                        <svg className="transform -rotate-90 w-72 h-72 drop-shadow-sm">
                            <circle cx="144" cy="144" r={radius} stroke="currentColor" strokeWidth="12" fill="transparent" className="text-slate-100 dark:text-slate-800" />
                            <circle cx="144" cy="144" r={radius} stroke="currentColor" strokeWidth="12" fill="transparent" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} strokeLinecap="round" className={`transition-all duration-1000 ease-linear ${mode === 'work' ? 'text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]' : 'text-green-500 drop-shadow-[0_0_8px_rgba(34,197,94,0.5)]'}`} />
                        </svg>
                        <div className="absolute flex flex-col items-center">
                            <div className="text-7xl font-extrabold font-mono tracking-tighter text-slate-800 dark:text-white">{formattedTime}</div>
                        </div>
                    </div>

                    <div className="text-center mb-8 w-full max-w-sm">
                        {activeTask ? (
                            <div className="bg-indigo-50/50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800/50 rounded-xl p-3 shadow-sm truncate backdrop-blur-sm">
                                <p className="text-xs text-indigo-500 dark:text-indigo-400 uppercase tracking-wider mb-1 font-semibold">В работе:</p>
                                <p className="text-lg font-medium text-slate-900 dark:text-white truncate">{activeTask.title}</p>
                            </div>
                        ) : (
                            <div className="text-slate-400 dark:text-slate-500 text-sm italic py-2">
                                Задача не выбрана
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col items-center gap-3 w-full max-w-sm">
                        {isRunning && (
                            <button onClick={stopTimer} className="w-full py-2.5 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-xl font-bold hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors shadow-sm">
                                СТОП
                            </button>
                        )}
                        <div className="flex gap-3 w-full">
                            <button onClick={toggleTimer} className={`flex-1 py-3.5 rounded-xl text-white font-bold text-lg shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2 ${isRunning ? 'bg-amber-500 hover:bg-amber-600' : 'bg-indigo-600 hover:bg-indigo-700'}`}>
                                {isRunning ? <><Pause className="w-5 h-5" /> ПАУЗА</> : <><Play className="w-5 h-5" /> СТАРТ</>}
                            </button>
                            <button onClick={resetTimer} className="flex-1 py-3.5 rounded-xl text-slate-600 dark:text-slate-300 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-600 font-bold shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-transform flex items-center justify-center gap-2">
                                <RotateCcw className="w-5 h-5" /> СБРОС
                            </button>
                        </div>
                    </div>

                    <div className="flex gap-4 items-center bg-slate-50/50 dark:bg-slate-900/50 p-3 rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-sm backdrop-blur-sm mt-8">
                        <div className="flex flex-col items-center">
                            <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wide">Работа</label>
                            <div className="flex gap-1 items-center">
                                <input type="number" min="0" max="120" value={Math.floor(workDurationSec / 60)} onChange={(e) => setDurations((Number(e.target.value) * 60) + (workDurationSec % 60), breakDurationSec)} className="w-12 text-center border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-sm font-medium bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none transition-colors" />
                                <span className="text-slate-400 text-xs">:</span>
                                <input type="number" min="0" max="59" value={workDurationSec % 60} onChange={(e) => setDurations((Math.floor(workDurationSec / 60) * 60) + Number(e.target.value), breakDurationSec)} className="w-12 text-center border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-sm font-medium bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none transition-colors" />
                            </div>
                        </div>
                        <div className="w-px h-8 bg-slate-200 dark:bg-slate-700"></div>
                        <div className="flex flex-col items-center">
                            <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wide">Отдых</label>
                            <div className="flex gap-1 items-center">
                                <input type="number" min="0" max="60" value={Math.floor(breakDurationSec / 60)} onChange={(e) => setDurations(workDurationSec, (Number(e.target.value) * 60) + (breakDurationSec % 60))} className="w-12 text-center border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-sm font-medium bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none transition-colors" />
                                <span className="text-slate-400 text-xs">:</span>
                                <input type="number" min="0" max="59" value={breakDurationSec % 60} onChange={(e) => setDurations(workDurationSec, (Math.floor(breakDurationSec / 60) * 60) + Number(e.target.value))} className="w-12 text-center border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-sm font-medium bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none transition-colors" />
                            </div>
                        </div>
                    </div>
                </GlassCard>

                {/* ПРАВАЯ КОЛОНКА: СПИСОК ЗАДАЧ */}
                <GlassCard className="flex flex-col h-full overflow-hidden p-0">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-800/30">
                        <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                            <Target className="w-5 h-5 text-indigo-500" />
                            Выберите задачу
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Кликните на задачу, чтобы начать над ней работу</p>
                    </div>

                    <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
                        {allTasks.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 py-20">
                                <Inbox className="w-12 h-12 mb-3 opacity-50" />
                                <p className="text-sm">Нет активных задач</p>
                            </div>
                        ) : (
                            <div className="space-y-4 p-2">
                                {focusTasks.length > 0 && (
                                    <div>
                                        <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 px-1">🎯 Фокус дня</h3>
                                        <div className="space-y-2">
                                            {focusTasks.map(task => (
                                                <TaskSelectCard key={task.id} task={task} isActive={activeTaskId === task.id} onClick={() => setActiveTaskId(task.id)} />
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {otherTasks.length > 0 && (
                                    <div>
                                        <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 px-1 mt-4">Другие задачи</h3>
                                        <div className="space-y-2">
                                            {otherTasks.map(task => (
                                                <TaskSelectCard key={task.id} task={task} isActive={activeTaskId === task.id} onClick={() => setActiveTaskId(task.id)} />
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </GlassCard>
            </div>
        </div>
    );
}

// Вспомогательный компонент для карточки задачи в списке
function TaskSelectCard({ task, isActive, onClick }: { task: any, isActive: boolean, onClick: () => void }) {
    return (
        <div
            onClick={onClick}
            className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all border ${isActive ? 'bg-indigo-50/80 dark:bg-indigo-900/30 border-indigo-300 dark:border-indigo-700 shadow-sm ring-1 ring-indigo-500/20' : 'bg-white/50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm'}`}
        >
            <div className={`flex-shrink-0 ${isActive ? 'text-indigo-500' : 'text-slate-300 dark:text-slate-600'}`}>
                {isActive ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
            </div>
            <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium truncate ${isActive ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-700 dark:text-slate-300'}`}>
                    {task.title}
                </p>
                <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">{task.date}</span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 px-1.5 rounded">🍅 {task.pomodoroDone}/{task.pomodoroPlan}</span>
                </div>
            </div>
        </div>
    );
}