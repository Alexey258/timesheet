import { useState } from 'react';
import { db } from '../db/schema';

export default function RecurringForm() {
    const [title, setTitle] = useState('');
    const [rule, setRule] = useState<'daily' | 'weekly'>('daily');
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [isOpen, setIsOpen] = useState(false);

    const addSeries = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) return;

        // Создаем саму серию
        const seriesId = await db.recurringSeries.add({
            title: title.trim(),
            rule,
            startDate,
            priority: 'med',
            updatedAt: Date.now(),
        });

        // Генерируем задачи на 8 недель вперед (как договаривались)
        const tasksToAdd = [];
        const start = new Date(startDate);

        for (let i = 0; i < 56; i++) { // 56 дней = 8 недель
            const currentDate = new Date(start);
            currentDate.setDate(start.getDate() + i);

            // Если правило "ежедневно" ИЛИ (правило "еженедельно" И день недели совпадает с началом)
            if (rule === 'daily' || (rule === 'weekly' && currentDate.getDay() === start.getDay())) {
                tasksToAdd.push({
                    title: title.trim(),
                    date: currentDate.toISOString().split('T')[0],
                    isDone: false,
                    priority: 'med' as const,
                    importance: 'med' as const,
                    isFocus: false,
                    pomodoroDone: 0,
                    pomodoroPlan: 1,
                    seriesId: seriesId,
                    isOccurrenceCancelled: false,
                    updatedAt: Date.now(),
                });
            }
        }

        await db.tasks.bulkAdd(tasksToAdd);

        setTitle('');
        setIsOpen(false);
        alert(`Создана серия! Сгенерировано задач: ${tasksToAdd.length}`);
    };

    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium mb-4"
            >
                + Добавить повторяющуюся задачу (рутину)
            </button>
        );
    }

    return (
        <form onSubmit={addSeries} className="bg-blue-50 border border-blue-200 p-4 rounded-xl mb-6">
            <h3 className="font-medium text-blue-900 mb-3">Новая повторяющаяся задача</h3>
            <div className="flex flex-col md:flex-row gap-2">
                <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Например: Зарядка"
                    className="flex-1 px-3 py-2 border border-blue-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
                <select
                    value={rule}
                    onChange={(e) => setRule(e.target.value as 'daily' | 'weekly')}
                    className="px-3 py-2 border border-blue-300 rounded-lg bg-white"
                >
                    <option value="daily">Каждый день</option>
                    <option value="weekly">Раз в неделю</option>
                </select>
                <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="px-3 py-2 border border-blue-300 rounded-lg bg-white"
                />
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