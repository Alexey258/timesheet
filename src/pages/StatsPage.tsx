import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

type Period = 'week' | 'month' | 'year';
type ChartType = 'bar' | 'line';

export default function StatsPage() {
    const [period, setPeriod] = useState<Period>('week');
    const [chartType, setChartType] = useState<ChartType>('bar');

    const allSessions = useLiveQuery(() => db.sessions.filter(s => !s.deletedAt).toArray()) || [];
    const allTasks = useLiveQuery(() => db.tasks.filter(t => t.isDone && !t.deletedAt).toArray()) || [];

    // Генерация дат в зависимости от периода
    const generateDates = () => {
        const dates = [];
        const now = new Date();
        const count = period === 'week' ? 7 : period === 'month' ? 30 : 12;

        for (let i = count - 1; i >= 0; i--) {
            const d = new Date(now);
            if (period === 'week') d.setDate(now.getDate() - i);
            else if (period === 'month') d.setDate(now.getDate() - i);
            else d.setMonth(now.getMonth() - i);

            dates.push(d);
        }
        return dates;
    };

    const dates = generateDates();

    const data = dates.map(date => {
        const dateStr = date.toLocaleDateString('sv-SE');
        const monthStr = dateStr.substring(0, 7); // YYYY-MM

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
            : date.toLocaleDateString('ru-RU', { day: 'numeric', weekday: period === 'week' ? 'short' : undefined });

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
                <h1 className="text-3xl font-bold text-slate-900">Статистика</h1>

                <div className="flex gap-2 bg-slate-200 p-1 rounded-xl">
                    <button onClick={() => setPeriod('week')} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${period === 'week' ? 'bg-white shadow text-slate-900' : 'text-slate-600 hover:text-slate-900'}`}>Неделя</button>
                    <button onClick={() => setPeriod('month')} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${period === 'month' ? 'bg-white shadow text-slate-900' : 'text-slate-600 hover:text-slate-900'}`}>Месяц</button>
                    <button onClick={() => setPeriod('year')} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${period === 'year' ? 'bg-white shadow text-slate-900' : 'text-slate-600 hover:text-slate-900'}`}>Год</button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center">
                    <span className="text-3xl mb-1">🍅</span>
                    <span className="text-2xl font-bold text-slate-800">{totalPomodoros}</span>
                    <span className="text-xs text-slate-500 font-medium">Помидоров</span>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center">
                    <span className="text-3xl mb-1">⏱</span>
                    <span className="text-2xl font-bold text-slate-800">{totalTimeDisplay}</span>
                    <span className="text-xs text-slate-500 font-medium">В фокусе</span>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center">
                    <span className="text-3xl mb-1">✅</span>
                    <span className="text-2xl font-bold text-slate-800">{totalTasks}</span>
                    <span className="text-xs text-slate-500 font-medium">Задач</span>
                </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-lg font-bold text-slate-800">Активность</h2>
                    <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
                        <button onClick={() => setChartType('bar')} className={`px-3 py-1 rounded text-xs font-medium ${chartType === 'bar' ? 'bg-white shadow' : 'text-slate-500'}`}>Столбцы</button>
                        <button onClick={() => setChartType('line')} className={`px-3 py-1 rounded text-xs font-medium ${chartType === 'line' ? 'bg-white shadow' : 'text-slate-500'}`}>График</button>
                    </div>
                </div>

                <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        {chartType === 'bar' ? (
                            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                <Tooltip cursor={{ fill: '#f1f5f9' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                <Bar dataKey="помидоры" fill="#f87171" radius={[4, 4, 0, 0]} name="Помидоры" />
                                <Bar dataKey="задачи" fill="#818cf8" radius={[4, 4, 0, 0]} name="Задачи" />
                            </BarChart>
                        ) : (
                            <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                <Line type="monotone" dataKey="помидоры" stroke="#f87171" strokeWidth={3} dot={{ r: 4 }} name="Помидоры" />
                                <Line type="monotone" dataKey="задачи" stroke="#818cf8" strokeWidth={3} dot={{ r: 4 }} name="Задачи" />
                            </LineChart>
                        )}
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}