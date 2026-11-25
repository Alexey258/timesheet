import { useEffect } from 'react';
import { useTimerStore } from '../stores/timerStore';
import { db } from '../db/schema';
import { useLiveQuery } from 'dexie-react-hooks';

export default function PomodoroPage() {
    const {
        timeLeft, isRunning, mode, activeTaskId,
        toggleTimer, resetTimer, setMode, setActiveTaskId, tick
    } = useTimerStore();

    const today = new Date().toISOString().split('T')[0];

    const todayTasks = useLiveQuery(
        () => db.tasks.where('date').equals(today).toArray()
    ) || [];

    // 1. Тикаем каждую секунду, если таймер запущен
    useEffect(() => {
        if (!isRunning) return;
        const interval = setInterval(() => tick(), 1000);
        return () => clearInterval(interval);
    }, [isRunning, tick]);

    // 2. Следим за завершением таймера (когда время дошло до 0)
    useEffect(() => {
        if (timeLeft === 0 && mode === 'work') {
            // Звук
            new Audio('https://actions.google.com/sounds/v1/alarms/beep_short.ogg').play().catch(() => { });

            // Сохраняем в базу
            const savePomodoro = async () => {
                // Записываем сессию
                await db.sessions.add({
                    taskId: activeTaskId || undefined,
                    durationMin: 25,
                    completedAt: new Date().toISOString(),
                    updatedAt: Date.now()
                });

                // Добавляем помидор к задаче
                if (activeTaskId) {
                    const task = await db.tasks.get(activeTaskId);
                    if (task && task.id) {
                        await db.tasks.update(task.id, {
                            pomodoroDone: (task.pomodoroDone || 0) + 1,
                            updatedAt: Date.now()
                        });
                    }
                }

                alert('Помидор засчитан! Отдыхайте.');
                setMode('break'); // Переключаем на отдых
            };

            savePomodoro();
        }
    }, [timeLeft, mode, activeTaskId, setMode]);

    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

    return (
        <div className="max-w-2xl mx-auto text-center">
            <h1 className="text-2xl font-semibold mb-6">Pomodoro</h1>

            <div className="flex justify-center gap-4 mb-8">
                <button onClick={() => setMode('work')} className={`px-4 py-2 rounded-lg font-medium ${mode === 'work' ? 'bg-red-500 text-white' : 'bg-slate-200 text-slate-700'}`}>
                    Работа (25 мин)
                </button>
                <button onClick={() => setMode('break')} className={`px-4 py-2 rounded-lg font-medium ${mode === 'break' ? 'bg-green-500 text-white' : 'bg-slate-200 text-slate-700'}`}>
                    Отдых (5 мин)
                </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-10 mb-8 shadow-sm">
                <div className={`text-8xl font-mono font-bold mb-6 ${mode === 'work' ? 'text-red-500' : 'text-green-500'}`}>
                    {formattedTime}
                </div>

                <div className="flex justify-center gap-4">
                    <button onClick={toggleTimer} className={`px-8 py-3 rounded-lg text-white font-medium text-lg ${isRunning ? 'bg-amber-500 hover:bg-amber-600' : 'bg-slate-900 hover:bg-slate-800'}`}>
                        {isRunning ? 'Пауза' : (timeLeft === 0 ? 'Заново' : 'Старт')}
                    </button>
                    <button onClick={resetTimer} className="px-6 py-3 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium">
                        Сброс
                    </button>
                </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
                <h2 className="text-lg font-medium mb-4 text-left">Над какой задачей работаем?</h2>
                <select
                    value={activeTaskId || ''}
                    onChange={(e) => setActiveTaskId(e.target.value ? Number(e.target.value) : undefined)}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:border-slate-500"
                >
                    <option value="">-- Без задачи --</option>
                    {todayTasks.filter(t => !t.isDone).map(task => (
                        <option key={task.id} value={task.id}>
                            {task.title} (🍅 {task.pomodoroDone || 0})
                        </option>
                    ))}
                </select>
            </div>
        </div>
    );
}