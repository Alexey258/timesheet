import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';

export default function StatsPage() {
    const allSessions = useLiveQuery(() => db.sessions.toArray()) || [];
    const allTasks = useLiveQuery(() => db.tasks.toArray()) || [];

    const doneTasks = allTasks.filter(t => t.isDone && !t.deletedAt);

    const getLast7Days = () => {
        const days = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            days.push(d.toLocaleDateString('sv-SE'));
        }
        return days;
    };

    const last7Days = getLast7Days();

    const statsByDay = last7Days.map(dateStr => {
        const daySessions = allSessions.filter(s => s.completedAt && s.completedAt.substring(0, 10) === dateStr);
        const dayTasks = doneTasks.filter(t => t.date === dateStr);

        const totalMinutes = daySessions.reduce((sum, s) => sum + (s.durationMin || 0), 0);
        const pomodoros = daySessions.length;

        const d = new Date(dateStr);
        const dayName = d.toLocaleDateString('ru-RU', { weekday: 'short' });
        const dayNum = d.getDate();

        return { dateStr, dayName, dayNum, totalMinutes, pomodoros, tasksDone: dayTasks.length };
    });

    const maxPomodoros = Math.max(...statsByDay.map(d => d.pomodoros), 1);
    const maxTasks = Math.max(...statsByDay.map(d => d.tasksDone), 1);

    const totalPomodoros = statsByDay.reduce((sum, d) => sum + d.pomodoros, 0);
    const totalMinutes = statsByDay.reduce((sum, d) => sum + d.totalMinutes, 0);
    const totalTasks = statsByDay.reduce((sum, d) => sum + d.tasksDone, 0);

    // Умный вывод времени (часы или минуты)
    const totalTimeDisplay = totalMinutes < 60
        ? `${totalMinutes} мин`
        : `${(totalMinutes / 60).toFixed(1)} ч`;

    // Компонент сетки для графиков
    const GridLines = () => (
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-2">
            {[0, 1, 2, 3].map((i) => (
                <div key={i} className="border-t border-slate-300 border-dashed w-full h-0"></div>
            ))}
        </div>
    );

    return (
        <div className="max-w-5xl mx-auto">
            <h1 className="text-3xl font-bold text-slate-900 mb-8">Статистика за неделю</h1>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center">
                    <span className="text-4xl mb-2">🍅</span>
                    <span className="text-3xl font-bold text-slate-800">{totalPomodoros}</span>
                    <span className="text-sm text-slate-500 font-medium mt-1">Помидоров съедено</span>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center">
                    <span className="text-4xl mb-2">⏱</span>
                    {/* ВОТ ЗДЕСЬ ИСПОЛЬЗУЕТСЯ ПРАВИЛЬНАЯ ПЕРЕМЕННАЯ */}
                    <span className="text-3xl font-bold text-slate-800">{totalTimeDisplay}</span>
                    <span className="text-sm text-slate-500 font-medium mt-1">Времени в фокусе</span>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center">
                    <span className="text-4xl mb-2">✅</span>
                    <span className="text-3xl font-bold text-slate-800">{totalTasks}</span>
                    <span className="text-sm text-slate-500 font-medium mt-1">Задач выполнено</span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                {/* Помидоры */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <h2 className="text-lg font-bold text-slate-800 mb-6">Помидоры по дням</h2>

                    <div className="relative h-48 border-b-2 border-slate-100 flex items-end justify-between px-2 gap-2">
                        <GridLines />

                        {statsByDay.map((day) => {
                            const heightPercent = day.pomodoros > 0 ? Math.max((day.pomodoros / maxPomodoros) * 100, 2) : 0;
                            return (
                                <div key={day.dateStr} className="relative flex-1 flex flex-col items-center h-full justify-end group z-10">
                                    <span className="absolute -top-6 text-xs font-bold text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                        {day.pomodoros}
                                    </span>
                                    <div
                                        className={`w-full max-w-[32px] rounded-t-md transition-all duration-500 ${day.pomodoros > 0 ? 'bg-red-400 hover:bg-red-500' : 'bg-transparent'}`}
                                        style={{ height: `${heightPercent}%` }}
                                    ></div>
                                    <div className="absolute -bottom-10 text-center w-full">
                                        <div className="text-xs text-slate-400 uppercase">{day.dayName}</div>
                                        <div className="text-sm font-bold text-slate-700">{day.dayNum}</div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <div className="h-8"></div>
                </div>

                {/* Задачи */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <h2 className="text-lg font-bold text-slate-800 mb-6">Выполненные задачи</h2>

                    <div className="relative h-48 border-b-2 border-slate-100 flex items-end justify-between px-2 gap-2">
                        <GridLines />

                        {statsByDay.map((day) => {
                            const heightPercent = day.tasksDone > 0 ? Math.max((day.tasksDone / maxTasks) * 100, 2) : 0;
                            return (
                                <div key={day.dateStr} className="relative flex-1 flex flex-col items-center h-full justify-end group z-10">
                                    <span className="absolute -top-6 text-xs font-bold text-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                        {day.tasksDone}
                                    </span>
                                    <div
                                        className={`w-full max-w-[32px] rounded-t-md transition-all duration-500 ${day.tasksDone > 0 ? 'bg-indigo-400 hover:bg-indigo-500' : 'bg-transparent'}`}
                                        style={{ height: `${heightPercent}%` }}
                                    ></div>
                                    <div className="absolute -bottom-10 text-center w-full">
                                        <div className="text-xs text-slate-400 uppercase">{day.dayName}</div>
                                        <div className="text-sm font-bold text-slate-700">{day.dayNum}</div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <div className="h-8"></div>
                </div>

            </div>
        </div>
    );
}