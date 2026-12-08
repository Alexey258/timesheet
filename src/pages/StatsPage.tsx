import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

type Period = 'day' | 'week' | 'month' | 'year';
type ChartType = 'bar' | 'line';

export default function StatsPage() {
    const [period, setPeriod] = useState<Period>('day');
    const [chartType, setChartType] = useState<ChartType>('bar');

    const allSessions = useLiveQuery(() => db.sessions.filter(s => !s.deletedAt).toArray()) || [];
    const allTasks = useLiveQuery(() => db.tasks.filter(t => t.isDone && !t.deletedAt).toArray()) || [];

    const generateDates = () => {
        const dates = [];
        const now = new Date();
        const count = period === 'day' ? 1 : period === 'week' ? 7 : period === 'month' ? 30 : 12;

        for (let i = count - 1; i >= 0; i--) {
            const d = new Date(now);
            if (period === 'day') d.setDate(now.getDate());
            else if (period === 'week') d.setDate(now.getDate() - i);
            else if (period === 'month') d.setDate(now.getDate() - i);
            else d.setMonth(now.getMonth() - i);

            dates.push(d);
        }
        return dates;
    };

    const dates = generateDates();

    const data = dates.map(date => {
        const dateStr = date.toLocaleDateString('sv-SE');
        const monthStr = dateStr.substring(0, 7);

        const daySessions = allSessions.filter(s => {
            if (!s.completedAt) return false;
            const sDate = s.completedAt.substring(0, 10);
            return period === 'year' ? sDate.startsWith(monthStr) : sDate === dateStr;
        });

        const dayTasks = allTasks.filter(t => {
            return period === 'year' ? t.date.startsWith(monthStr) : t.date === dateStr;
        });

        const label = period === 'year'
            ? date.toLocaleDateString('ru-RU', { month: 'short' })
            : date.toLocaleDateString('ru-RU', { day: 'numeric', weekday: period === 'week' || period === 'day' ? 'short' : undefined });

        return {
            name: label,
            помидоры: daySessions.length,
            задачи: dayTasks.length,
            минуты: daySessions.reduce((sum, s) => sum + s.durationMin, 0)
        };
    });

    const totalPomodoros = data.reduce((sum, d) => sum + d.помидоры, 0);
    const totalTasks = data.reduce((sum, d) => sum + d.задачи, 0);
    const totalMinutes = data.reduce((sum, d) => sum + d.минуты, 0);
    const totalTimeDisplay = totalMinutes < 60 ? `${totalMinutes} мин` : `${(totalMinutes / 60).toFixed(1)} ч`;

    return (
        <div className="max-w-5xl mx-auto">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white transition-colors">Статистика</h1>

                <div className="flex gap-2 bg-slate-200 dark:bg-slate-800 p-1 rounded-xl transition-colors">
                    <button onClick={() => setPeriod('day')} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${period === 'day' ? 'bg-white dark:bg-slate-700 shadow text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}>День</button>
                    <button onClick={() => setPeriod('week')} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${period === 'week' ? 'bg-white dark:bg-slate-700 shadow text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}>Неделя</button>
                    <button onClick={() => setPeriod('month')} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${period === 'month' ? 'bg-white dark:bg-slate-700 shadow text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}>Месяц</button>
                    <button onClick={() => setPeriod('year')} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${period === 'year' ? 'bg-white dark:bg-slate-700 shadow text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}>Год</button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col items-center justify-center transition-colors">
                    <span className="text-3xl mb-1">🍅</span>
                    <span className="text-2xl font-bold text-slate-800 dark:text-white">{totalPomodoros}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Помидоров</span>
                </div>
                <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col items-center justify-center transition-colors">
                    <span className="text-3xl mb-1">⏱</span>
                    <span className="text-2xl font-bold text-slate-800 dark:text-white">{totalTimeDisplay}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">В фокусе</span>
                </div>
                <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col items-center justify-center transition-colors">
                    <span className="text-3xl mb-1">✅</span>
                    <span className="text-2xl font-bold text-slate-800 dark:text-white">{totalTasks}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Задач</span>
                </div>
            </div>

            <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm transition-colors">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-lg font-bold text-slate-800 dark:text-white">Активность</h2>
                    <div className="flex gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-lg transition-colors">
                        <button onClick={() => setChartType('bar')} className={`px-3 py-1 rounded text-xs font-medium transition-colors ${chartType === 'bar' ? 'bg-white dark:bg-slate-700 shadow text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>Столбцы</button>
                        <button onClick={() => setChartType('line')} className={`px-3 py-1 rounded text-xs font-medium transition-colors ${chartType === 'line' ? 'bg-white dark:bg-slate-700 shadow text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>График</button>
                    </div>
                </div>

                <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        {chartType === 'bar' ? (
                            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" strokeOpacity={0.2} />
                                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                                <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#f8fafc' }} />
                                <Bar dataKey="помидоры" fill="#f43f5e" radius={[4, 4, 0, 0]} name="Помидоры" />
                                <Bar dataKey="задачи" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Задачи" />
                            </BarChart>
                        ) : (
                            <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" strokeOpacity={0.2} />
                                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#f8fafc' }} />
                                <Line type="monotone" dataKey="помидоры" stroke="#f43f5e" strokeWidth={3} dot={{ r: 4 }} name="Помидоры" />
                                <Line type="monotone" dataKey="задачи" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4 }} name="Задачи" />
                            </LineChart>
                        )}
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}