import { useState } from 'react';
import { useTimerStore } from '../stores/timerStore';
import { db } from '../db/schema';
import { useLiveQuery } from 'dexie-react-hooks';

export default function PomodoroPage() {
    const { timeLeft, isRunning, mode, activeTaskId, toggleTimer, resetTimer, setMode, workDuration, breakDuration, setDurations, setActiveTaskId } = useTimerStore();
    const [showTaskSelect, setShowTaskSelect] = useState(false);

    // Получаем ВСЕ активные задачи (не только на сегодня)
    const allTasks = useLiveQuery(
        () => db.tasks.filter(t => !t.isDone && !t.deletedAt).toArray()
    ) || [];

    const activeTask = allTasks.find(t => t.id === activeTaskId);

    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

    const totalTime = mode === 'work' ? workDuration * 60 : breakDuration * 60;
    const progress = totalTime > 0 ? ((totalTime - timeLeft) / totalTime) * 100 : 0;

    const radius = 120;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    return (
        <div className="flex flex-col items-center justify-center h-full max-w-lg mx-auto pt-10 pb-10 relative">

            <div className="flex gap-4 mb-10 bg-slate-200 p-1 rounded-xl shadow-inner">
                <button onClick={() => setMode('work')} className={`px-8 py-2 rounded-lg transition-all font-medium ${mode === 'work' ? 'bg-white shadow text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}>🧠 Работа</button>
                <button onClick={() => setMode('break')} className={`px-8 py-2 rounded-lg transition-all font-medium ${mode === 'break' ? 'bg-white shadow text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}>☕️ Отдых</button>
            </div>

            <div className="relative flex items-center justify-center mb-10">
                <svg className="transform -rotate-90 w-72 h-72">
                    <circle cx="144" cy="144" r={radius} stroke="currentColor" strokeWidth="12" fill="transparent" className="text-slate-200" />
                    <circle cx="144" cy="144" r={radius} stroke="currentColor" strokeWidth="12" fill="transparent" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} strokeLinecap="round" className={`transition-all duration-1000 ease-linear ${mode === 'work' ? 'text-red-500' : 'text-green-500'}`} />
                </svg>
                <div className="absolute flex flex-col items-center">
                    <div className="text-7xl font-bold font-mono tracking-tighter text-slate-800">{formattedTime}</div>
                </div>
            </div>

            {/* Блок выбора задачи */}
            <div className="text-center mb-10 h-16 w-full px-4 relative">
                {activeTask ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm truncate">
                        <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">В работе:</p>
                        <p className="text-lg font-medium text-slate-900 truncate">{activeTask.title}</p>
                    </div>
                ) : (
                    <button
                        onClick={() => setShowTaskSelect(!showTaskSelect)}
                        className="text-indigo-600 font-medium hover:underline"
                    >
                        + Выбрать задачу
                    </button>
                )}

                {/* Выпадающий список задач */}
                {showTaskSelect && (
                    <div className="absolute top-full left-0 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 overflow-y-auto z-50">
                        {allTasks.length === 0 ? (
                            <div className="p-4 text-slate-400 text-sm">Нет активных задач</div>
                        ) : (
                            allTasks.map(t => (
                                <div
                                    key={t.id}
                                    onClick={() => { setActiveTaskId(t.id); setShowTaskSelect(false); }}
                                    className="p-3 hover:bg-slate-50 cursor-pointer text-left border-b border-slate-100 last:border-0"
                                >
                                    <div className="font-medium text-slate-800 text-sm">{t.title}</div>
                                    <div className="text-xs text-slate-400">{t.date}</div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>

            <div className="flex gap-4 mb-14">
                <button onClick={toggleTimer} className={`px-12 py-4 rounded-2xl text-white font-bold text-xl shadow-lg transition-transform active:scale-95 ${isRunning ? 'bg-amber-500 hover:bg-amber-600' : 'bg-slate-900 hover:bg-slate-800'}`}>
                    {isRunning ? 'ПАУЗА' : 'СТАРТ'}
                </button>
                <button onClick={resetTimer} className="px-8 py-4 rounded-2xl text-slate-600 bg-white border border-slate-300 font-bold shadow-sm hover:bg-slate-50 active:scale-95 transition-transform">
                    СБРОС
                </button>
            </div>

            <div className="flex gap-8 items-center bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex flex-col items-center">
                    <label className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Работа (мин)</label>
                    <input type="number" min="1" max="120" value={workDuration} onChange={(e) => setDurations(Number(e.target.value), breakDuration)} className="w-20 text-center border-2 border-slate-200 rounded-xl p-2 text-lg font-medium focus:border-slate-400 focus:outline-none" />
                </div>
                <div className="w-px h-12 bg-slate-200"></div>
                <div className="flex flex-col items-center">
                    <label className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Отдых (мин)</label>
                    <input type="number" min="1" max="60" value={breakDuration} onChange={(e) => setDurations(workDuration, Number(e.target.value))} className="w-20 text-center border-2 border-slate-200 rounded-xl p-2 text-lg font-medium focus:border-slate-400 focus:outline-none" />
                </div>
            </div>
        </div>
    );
}