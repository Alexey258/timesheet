import { useState } from 'react';
import { db } from '../db/schema';
import { materializeSeries } from '../domain/recurrence';
import { syncData } from '../sync/syncEngine';

const DAYS = [
    { label: 'Пн', value: 1 }, { label: 'Вт', value: 2 }, { label: 'Ср', value: 3 },
    { label: 'Чт', value: 4 }, { label: 'Пт', value: 5 }, { label: 'Сб', value: 6 }, { label: 'Вс', value: 0 }
];

export default function RecurringForm() {
    const [isOpen, setIsOpen] = useState(false);
    const [title, setTitle] = useState('');
    const [rule, setRule] = useState<'daily' | 'weekly' | 'monthly' | 'half-year' | 'seasonal'>('daily');
    const [selectedDays, setSelectedDays] = useState<number[]>([1]); // По умолчанию Пн
    const [priority, setPriority] = useState<'low' | 'med' | 'high'>('med');
    const [startDate] = useState(new Date().toLocaleDateString('sv-SE'));

    const toggleDay = (day: number) => {
        setSelectedDays(prev =>
            prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
        );
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) return;

        const newSeries = {
            id: crypto.randomUUID(),
            title: title.trim(),
            rule,
            daysOfWeek: rule === 'weekly' ? selectedDays : undefined,
            priority,
            startDate,
            updatedAt: Date.now(),
        };

        await db.recurringSeries.add(newSeries);
        const count = await materializeSeries(newSeries, new Date(startDate), 60); // Генерируем на 2 месяца вперед
        syncData().catch(console.error);

        alert(`Серия создана! Сгенерировано задач: ${count}`);
        setTitle('');
        setIsOpen(false);
    };

    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="mb-6 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium underline underline-offset-2"
            >
                + Добавить бытовую или повторяющуюся задачу
            </button>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="mb-6 bg-blue-50 dark:bg-slate-800 p-4 border border-blue-200 dark:border-slate-700 rounded-xl flex flex-col gap-3 transition-colors">
            <div className="flex flex-col md:flex-row gap-3 items-end">
                <div className="flex-1 w-full">
                    <label className="text-xs text-blue-800 dark:text-slate-400 font-medium block mb-1">Название (например: Полить цветы)</label>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Что нужно делать?"
                        className="w-full px-3 py-2 border border-blue-300 dark:border-slate-600 rounded-lg focus:outline-none focus:border-blue-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                        autoFocus
                    />
                </div>

                <div>
                    <label className="text-xs text-blue-800 dark:text-slate-400 font-medium block mb-1">Периодичность</label>
                    <select
                        value={rule}
                        onChange={(e) => setRule(e.target.value as any)}
                        className="px-3 py-2 border border-blue-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    >
                        <option value="daily">Каждый день</option>
                        <option value="weekly">По дням недели</option>
                        <option value="monthly">Раз в месяц</option>
                        <option value="seasonal">Раз в 3 месяца (сезон)</option>
                        <option value="half-year">Раз в полгода</option>
                    </select>
                </div>

                <div>
                    <label className="text-xs text-blue-800 dark:text-slate-400 font-medium block mb-1">Приоритет</label>
                    <select
                        value={priority}
                        onChange={(e) => setPriority(e.target.value as any)}
                        className="px-3 py-2 border border-blue-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    >
                        <option value="low">Низкий</option>
                        <option value="med">Средний</option>
                        <option value="high">Высокий</option>
                    </select>
                </div>
            </div>

            {/* Выбор дней недели (только если rule === 'weekly') */}
            {rule === 'weekly' && (
                <div className="flex gap-1 mt-2">
                    {DAYS.map(day => (
                        <button
                            key={day.value}
                            type="button"
                            onClick={() => toggleDay(day.value)}
                            className={`w-8 h-8 rounded-full text-xs font-medium transition-colors ${selectedDays.includes(day.value)
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-300 dark:border-slate-600'
                                }`}
                        >
                            {day.label}
                        </button>
                    ))}
                </div>
            )}

            <div className="flex gap-2 justify-end mt-2">
                <button type="button" onClick={() => setIsOpen(false)} className="px-4 py-2 text-blue-600 dark:text-slate-400 hover:bg-blue-100 dark:hover:bg-slate-700 rounded-lg">
                    Отмена
                </button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                    Создать
                </button>
            </div>
        </form>
    );
}