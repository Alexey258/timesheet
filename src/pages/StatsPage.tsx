import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { GlassCard } from '../components/GlassCard';
import { PageHeader } from '../components/PageHeader';
import { CheckCircle2, Clock, Calendar } from 'lucide-react';

type Period = 'day' | 'week' | 'month' | 'year';
type ChartType = 'bar' | 'line';

export default function StatsPage() {
    const [period, setPeriod] = useState<Period>('day');
    const [chartType, setChartType] = useState<ChartType>('bar');

    // Состояние для выбранного дня (для детализации)
    const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null);

    const allSessions = useLiveQuery(() => db.sessions.filter(s => !s.deletedAt).toArray()) || [];
    const allTasks = useLiveQuery(() => db.tasks.filter(t => !t.deletedAt).toArray()) || [];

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
            dateStr: dateStr, // Сохраняем реальную дату для клика
            помидоры: daySessions.length,
            задачи: dayTasks.filter(t => t.isDone).length, // Считаем только выполненные
            минуты: daySessions.reduce((sum, s) => sum + s.durationMin, 0)
        };
    });

    const totalPomodoros = data.reduce((sum, d) => sum + d.помидоры, 0);
    const totalTasks = data.reduce((sum, d) => sum + d.задачи, 0);
    const totalMinutes = data.reduce((sum, d) => sum + d.минуты, 0);
    const totalTimeDisplay = totalMinutes < 60 ? `${totalMinutes} мин` : `${(totalMinutes / 60).toFixed(1)} ч`;

    // Получаем список задач для выбранного дня
    const getSelectedDayDetails = () => {
        if (!selectedDateStr) return null;

        // Фильтруем сессии за этот день
        const daySessions = allSessions.filter(s => s.completedAt?.startsWith(selectedDateStr));

        // Группируем время по задачам
        const taskTimeMap: Record<string, number> = {};
        daySessions.forEach(s => {
            if (s.taskId) {
                taskTimeMap[s.taskId] = (taskTimeMap[s.taskId] || 0) + s.durationMin;
            }
        });

        // Находим выполненные задачи за этот день
        const dayTasks = allTasks.filter(t => t.date === selectedDateStr && t.isDone);

        return dayTasks.map(task => ({
            ...task,
            timeSpent: taskTimeMap[task.id] || task.totalTimeMin || 0
        }));
    };

    const selectedDayTasks = getSelectedDayDetails();

    // Кастомный тултип для графика
    const CustomTooltip = ({ active, payload }: any) => {
        if (active && payload && payload.length) {
            const data = payload[0].payload;
            return (
                <div className="bg-slate-900/90 text-white p-3 rounded-xl shadow-xl text-sm backdrop-blur-sm border border-slate-700">
                    <p className="font-bold mb-1 border-b border-slate-700 pb-1">{data.name}</p>
                    <p className="text-red-400">🍅 Помидоры: {data.помидоры}</p>
                    <p className="text-indigo-400">✅ Задачи: {data.задачи}</p>
                    <p className="text-green-400">⏱ Время: {data.минуты} мин</p>
                    <p className="text-[10px] text-slate-400 mt-1 italic">Нажмите, чтобы увидеть детали</p>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="max-w-5xl mx-auto pb-10">
            <PageHeader
                title="Статистика"
                rightContent={
                    <div className="flex gap-2 bg-slate-200/50 dark:bg-slate-800/50 p-1 rounded-xl backdrop-blur-md">
                        <button onClick={() => { setPeriod('day'); setSelectedDateStr(null); }} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${period === 'day' ? 'bg-white dark:bg-slate-700 shadow text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}>День</button>
                        <button onClick={() => { setPeriod('week'); setSelectedDateStr(null); }} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${period === 'week' ? 'bg-white dark:bg-slate-700 shadow text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}>Неделя</button>
                        <button onClick={() => { setPeriod('month'); setSelectedDateStr(null); }} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${period === 'month' ? 'bg-white dark:bg-slate-700 shadow text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}>Месяц</button>
                        <button onClick={() => { setPeriod('year'); setSelectedDateStr(null); }} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${period === 'year' ? 'bg-white dark:bg-slate-700 shadow text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}>Год</button>
                    </div>
                }
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <GlassCard className="p-6 flex flex-col items-center justify-center">
                    <span className="text-3xl mb-1">🍅</span>
                    <span className="text-2xl font-bold text-slate-800 dark:text-white">{totalPomodoros}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Помидоров</span>
                </GlassCard>
                <GlassCard className="p-6 flex flex-col items-center justify-center">
                    <span className="text-3xl mb-1">⏱</span>
                    <span className="text-2xl font-bold text-slate-800 dark:text-white">{totalTimeDisplay}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">В фокусе</span>
                </GlassCard>
                <GlassCard className="p-6 flex flex-col items-center justify-center">
                    <span className="text-3xl mb-1">✅</span>
                    <span className="text-2xl font-bold text-slate-800 dark:text-white">{totalTasks}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Задач</span>
                </GlassCard>
            </div>

            <GlassCard className="p-6 mb-6">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-lg font-bold text-slate-800 dark:text-white">Активность</h2>
                    <div className="flex gap-1 bg-slate-100/50 dark:bg-slate-900/50 p-1 rounded-lg">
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
                                <Tooltip cursor={{ fill: 'transparent' }} content={<CustomTooltip />} />
                                <Bar
                                    dataKey="помидоры"
                                    fill="#f43f5e"
                                    radius={[4, 4, 0, 0]}
                                    name="Помидоры"
                                    barSize={40}
                                    onClick={(data: any) => setSelectedDateStr(data?.dateStr || null)}
                                    style={{ cursor: 'pointer' }}
                                />
                                <Bar
                                    dataKey="задачи"
                                    fill="#8b5cf6"
                                    radius={[4, 4, 0, 0]}
                                    name="Задачи"
                                    barSize={40}
                                    onClick={(data: any) => setSelectedDateStr(data?.dateStr || null)}
                                    style={{ cursor: 'pointer' }}
                                />
                            </BarChart>
                        ) : (
                            <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" strokeOpacity={0.2} />
                                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                                <Tooltip content={<CustomTooltip />} />
                                <Line
                                    type="monotone"
                                    dataKey="помидоры"
                                    stroke="#f43f5e"
                                    strokeWidth={3}
                                    dot={{ r: 4 }}
                                    name="Помидоры"
                                    onClick={(data: any) => setSelectedDateStr(data?.dateStr || null)}
                                    style={{ cursor: 'pointer' }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="задачи"
                                    stroke="#8b5cf6"
                                    strokeWidth={3}
                                    dot={{ r: 4 }}
                                    name="Задачи"
                                    onClick={(data: any) => setSelectedDateStr(data?.dateStr || null)}
                                    style={{ cursor: 'pointer' }}
                                />
                            </LineChart>
                        )}
                    </ResponsiveContainer>
                </div>
            </GlassCard>

            {/* СПИСОК ЗАДАЧ ЗА ВЫБРАННЫЙ ДЕНЬ */}
            {selectedDateStr && (
                <GlassCard className="p-6 animate-in slide-in-from-bottom-4 fade-in duration-300">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                            <Calendar className="w-5 h-5 text-indigo-500" />
                            Задачи за {selectedDateStr.split('-').reverse().join('.')}
                        </h2>
                        <button onClick={() => setSelectedDateStr(null)} className="text-sm text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                            Скрыть
                        </button>
                    </div>

                    {selectedDayTasks && selectedDayTasks.length > 0 ? (
                        <div className="space-y-2">
                            {selectedDayTasks.map(task => (
                                <div key={task.id} className="flex items-center justify-between p-3 bg-white/50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                                    <div className="flex items-center gap-3">
                                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                                        <span className="font-medium text-slate-700 dark:text-slate-200 line-through decoration-slate-300 dark:decoration-slate-600">
                                            {task.title}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1 rounded-lg">
                                        <Clock className="w-4 h-4" />
                                        {task.timeSpent > 0 ? `${task.timeSpent} мин` : 'Без таймера'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-slate-400 dark:text-slate-500">
                            <p>В этот день не было выполнено задач.</p>
                        </div>
                    )}
                </GlassCard>
            )}
        </div>
    );
}