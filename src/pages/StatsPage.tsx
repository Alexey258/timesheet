import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function StatsPage() {
    const tasks = useLiveQuery(() => db.tasks.toArray()) || [];

    // Функция для получения правильной локальной даты (YYYY-MM-DD)
    const getLocalDateStr = (d: Date) => {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };

    // 1. Считаем общие показатели
    const totalDone = tasks.filter(t => t.isDone).length;
    const totalPomodoros = tasks.reduce((sum, t) => sum + (t.pomodoroDone || 0), 0);

    // 2. Считаем стрик
    const doneDates = [...new Set(tasks.filter(t => t.isDone).map(t => t.date))].sort().reverse();
    let streak = 0;
    let checkDate = new Date();

    for (let i = 0; i < 365; i++) {
        const dateStr = getLocalDateStr(checkDate);

        if (doneDates.includes(dateStr)) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
        } else {
            // Если сегодня еще ничего не сделано, проверяем вчера
            if (i === 0) {
                checkDate.setDate(checkDate.getDate() - 1);
                continue;
            }
            break; // Стрик прерван
        }
    }

    // 3. Данные для графика за последние 7 дней
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = getLocalDateStr(d);

        const dayDone = tasks.filter(t => t.date === dateStr && t.isDone).length;
        const dayPomodoros = tasks.filter(t => t.date === dateStr).reduce((sum, t) => sum + (t.pomodoroDone || 0), 0);

        last7Days.push({
            name: d.toLocaleDateString('ru-RU', { weekday: 'short' }),
            Задачи: dayDone,
            Помидоры: dayPomodoros,
        });
    }

    return (
        <div className="max-w-4xl">
            <h1 className="text-2xl font-semibold mb-8">Статистика</h1>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <div className="text-slate-500 text-sm mb-1">Всего выполнено</div>
                    <div className="text-3xl font-bold text-slate-900">{totalDone} <span className="text-lg font-normal text-slate-400">задач</span></div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <div className="text-slate-500 text-sm mb-1">Съедено помидоров</div>
                    <div className="text-3xl font-bold text-red-500">{totalPomodoros} 🍅</div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <div className="text-slate-500 text-sm mb-1">Стрик (дней подряд)</div>
                    <div className="text-3xl font-bold text-orange-500 flex items-center gap-2">
                        {streak} <span className="text-2xl">🔥</span>
                    </div>
                </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h2 className="text-lg font-medium mb-6">Активность за последние 7 дней</h2>
                <div className="h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={last7Days} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} />
                            <YAxis axisLine={false} tickLine={false} allowDecimals={false} />
                            <Tooltip cursor={{ fill: '#f1f5f9' }} />
                            <Bar dataKey="Задачи" fill="#0f172a" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="Помидоры" fill="#ef4444" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}