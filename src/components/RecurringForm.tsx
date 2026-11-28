import { useState } from 'react';
import { db } from '../db/schema';
import { materializeSeries } from '../domain/recurrence';
import { syncData } from '../sync/syncEngine';

export default function RecurringForm() {
    const [isOpen, setIsOpen] = useState(false);
    const [title, setTitle] = useState('');
    const [rule, setRule] = useState<'daily' | 'weekly'>('daily');
    const [priority, setPriority] = useState<'low' | 'med' | 'high'>('med');
    const [startDate, setStartDate] = useState(new Date().toLocaleDateString('sv-SE'));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) return;

        const newSeries = {
            id: crypto.randomUUID(),
            title: title.trim(),
            rule,
            priority,
            startDate,
            updatedAt: Date.now(),
        };

        // 1. Сохраняем саму серию
        await db.recurringSeries.add(newSeries);

        // 2. Генерируем задачи на 14 дней вперед
        const count = await materializeSeries(newSeries, new Date(startDate), 14);

        // 3. Синхронизируем
        syncData().catch(console.error);

        alert(`Серия создана! Сгенерировано задач: ${count}`);
        setTitle('');
        setIsOpen(false);
    };

    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="mb-6 text-sm text-blue-600 hover:text-blue-800 font-medium underline underline-offset-2"
            >
                + Добавить повторяющуюся задачу (рутину)
            </button>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="mb-6 bg-blue-50 p-4 border border-blue-200 rounded-xl flex flex-col md:flex-row gap-3 items-end">
            <div className="flex-1 w-full">
                <label className="text-xs text-blue-800 font-medium block mb-1">Название рутины</label>
                <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Например: Зарядка или Планерка"
                    className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:outline-none focus:border-blue-500 bg-white"
                    autoFocus
                />
            </div>

            <div>
                <label className="text-xs text-blue-800 font-medium block mb-1">Повторение</label>
                <select
                    value={rule}
                    onChange={(e) => setRule(e.target.value as any)}
                    className="px-3 py-2 border border-blue-300 rounded-lg bg-white"
                >
                    <option value="daily">Каждый день</option>
                    <option value="weekly">Каждую неделю (Пн)</option>
                </select>
            </div>

            <div>
                <label className="text-xs text-blue-800 font-medium block mb-1">Приоритет</label>
                <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="px-3 py-2 border border-blue-300 rounded-lg bg-white"
                >
                    <option value="low">Низкий</option>
                    <option value="med">Средний</option>
                    <option value="high">Высокий</option>
                </select>
            </div>

            <div className="flex gap-2">
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                    Создать
                </button>
                <button type="button" onClick={() => setIsOpen(false)} className="px-4 py-2 text-blue-600 hover:bg-blue-100 rounded-lg">
                    Отмена
                </button>
            </div>
        </form>
    );
}