import { useState } from 'react';
import { useTimerStore } from '../stores/timerStore';
import { db } from '../db/schema';
import { useLiveQuery } from 'dexie-react-hooks';

export default function PomodoroPage() {
    const {
        timeLeft, isRunning, mode, activeTaskId,
        toggleTimer, stopTimer, resetTimer, setMode,
        workDurationSec, breakDurationSec, setDurations,
        setActiveTaskId, stopBell
    } = useTimerStore();
    const [showTaskSelect, setShowTaskSelect] = useState(false);

    const allTasks = useLiveQuery(
        () => db.tasks.filter(t => !t.isDone && !t.deletedAt).toArray()
    ) || [];

    const activeTask = allTasks.find(t => t.id === activeTaskId);

    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

    const totalTime = mode === 'work' ? workDurationSec : breakDurationSec;
    const progress = totalTime > 0 ? ((totalTime - timeLeft) / totalTime) * 100 : 0;

    const radius = 120;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    const handleStop = () => {
        stopTimer();
    };

    return (
        <div className="flex flex-col items-center justify-center h-full max-w-lg mx-auto pt-10 pb-10 relative">

            <div className="flex gap-4 mb-10 bg-slate-200 dark:bg-slate-800 p-1 rounded-xl shadow-inner transition-colors">
                <button onClick={() => setMode('work')} className={`px-8 py-2 rounded-lg transition-all font-medium ${mode === 'work' ? 'bg-white dark:bg-slate-700 shadow text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>🧠 Работа</button>
                <button onClick={() => setMode('break')} className={`px-8 py-2 rounded-lg transition-all font-medium ${mode === 'break' ? 'bg-white dark:bg-slate-700 shadow text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>☕️ Отдых</button>
            </div>

            <div className="relative flex items-center justify-center mb-10">
                <svg className="transform -rotate-90 w-72 h-72">
                    <circle cx="144" cy="144" r={radius} stroke="currentColor" strokeWidth="12" fill="transparent" className="text-slate-200 dark:text-slate-700" />
                    <circle cx="144" cy="144" r={radius} stroke="currentColor" strokeWidth="12" fill="transparent" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} strokeLinecap="round" className={`transition-all duration-1000 ease-linear ${mode === 'work' ? 'text-red-500' : 'text-green-500'}`} />
                </svg>
                <div className="absolute flex flex-col items-center">
                    <div className="text-7xl font-bold font-mono tracking-tighter text-slate-800 dark:text-white">{formattedTime}</div>
                </div>
            </div>

            <div className="text-center mb-10 h-16 w-full px-4 relative">
                {activeTask ? (
                    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 shadow-sm truncate transition-colors">
                        <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">В работе:</p>
                        <p className="text-lg font-medium text-slate-900 dark:text-white truncate">{activeTask.title}</p>
                    </div>
                ) : (
                    <button
                        onClick={() => setShowTaskSelect(!showTaskSelect)}
                        className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
                    >
                        + Выбрать задачу
                    </button>
                )}

                {showTaskSelect && (
                    <div className="absolute top-full left-0 w-full mt-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl max-h-60 overflow-y-auto z-50">
                        {allTasks.length === 0 ? (
                            <div className="p-4 text-slate-400 dark:text-slate-500 text-sm">Нет активных задач</div>
                        ) : (
                            allTasks.map(t => (
                                <div
                                    key={t.id}
                                    onClick={() => { setActiveTaskId(t.id); setShowTaskSelect(false); }}
                                    className="p-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer text-left border-b border-slate-100 dark:border-slate-700 last:border-0 transition-colors"
                                >
                                    <div className="font-medium text-slate-800 dark:text-slate-200 text-sm">{t.title}</div>
                                    <div className="text-xs text-slate-400 dark:text-slate-500">{t.date}</div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>

            {isRunning && (
                <button
                    onClick={handleStop}
                    className="w-full max-w-sm mb-4 py-3 bg-red-600 text-white rounded-2xl font-bold shadow-lg hover:bg-red-700 transition-colors"
                >
                    СТОП
                </button>
            )}

            <div className="flex gap-3 w-full max-w-sm mb-14">
                <button
                    onClick={toggleTimer}
                    className={`flex-1 py-4 rounded-2xl text-white font-bold text-xl shadow-lg transition-transform active:scale-95 ${isRunning ? 'bg-amber-500 hover:bg-amber-600' : 'bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700'
                        }`}
                >
                    {isRunning ? 'ПАУЗА' : 'СТАРТ'}
                </button>
                <button
                    onClick={resetTimer}
                    className="flex-1 py-4 rounded-2xl text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 font-bold shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-transform"
                >
                    СБРОС
                </button>
            </div>

            <div className="flex gap-4 items-center bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm transition-colors">
                <div className="flex flex-col items-center">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Работа</label>
                    <div className="flex gap-1 items-center">
                        <input
                            type="number" min="0" max="120"
                            value={Math.floor(workDurationSec / 60)}
                            onChange={(e) => setDurations((Number(e.target.value) * 60) + (workDurationSec % 60), breakDurationSec)}
                            className="w-16 text-center border-2 border-slate-200 dark:border-slate-600 rounded-xl p-2 text-lg font-medium bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-slate-400 dark:focus:border-slate-500 focus:outline-none transition-colors"
                        />
                        <span>:</span>
                        <input
                            type="number" min="0" max="59"
                            value={workDurationSec % 60}
                            onChange={(e) => setDurations((Math.floor(workDurationSec / 60) * 60) + Number(e.target.value), breakDurationSec)}
                            className="w-16 text-center border-2 border-slate-200 dark:border-slate-600 rounded-xl p-2 text-lg font-medium bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-slate-400 dark:focus:border-slate-500 focus:outline-none transition-colors"
                        />
                    </div>
                </div>
                <div className="w-px h-12 bg-slate-200 dark:bg-slate-700"></div>
                <div className="flex flex-col items-center">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Отдых</label>
                    <div className="flex gap-1 items-center">
                        <input
                            type="number" min="0" max="60"
                            value={Math.floor(breakDurationSec / 60)}
                            onChange={(e) => setDurations(workDurationSec, (Number(e.target.value) * 60) + (breakDurationSec % 60))}
                            className="w-16 text-center border-2 border-slate-200 dark:border-slate-600 rounded-xl p-2 text-lg font-medium bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-slate-400 dark:focus:border-slate-500 focus:outline-none transition-colors"
                        />
                        <span>:</span>
                        <input
                            type="number" min="0" max="59"
                            value={breakDurationSec % 60}
                            onChange={(e) => setDurations(workDurationSec, (Math.floor(breakDurationSec / 60) * 60) + Number(e.target.value))}
                            className="w-16 text-center border-2 border-slate-200 dark:border-slate-600 rounded-xl p-2 text-lg font-medium bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-slate-400 dark:focus:border-slate-500 focus:outline-none transition-colors"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}