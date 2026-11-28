import { db, type RecurringSeries } from '../db/schema';
import { createTask } from '../db/dbHelpers';

// Функция генерации задач на основе серии
export async function materializeSeries(series: RecurringSeries, startDate: Date, daysToGenerate = 14) {
    const tasksToCreate = [];
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + daysToGenerate);

    const startStr = startDate.toLocaleDateString('sv-SE');
    const endStr = endDate.toLocaleDateString('sv-SE');

    // ✅ ОДИН запрос на весь диапазон вместо запроса в цикле
    const existingTasks = await db.tasks
        .where('[date+seriesId]')
        .between([startStr, series.id], [endStr, series.id], true, true)
        .toArray();

    // Создаём Set для быстрого поиска
    const existingDates = new Set(existingTasks.map(t => t.date));

    let currentDate = new Date(startDate);

    // Проходим по каждому дню в диапазоне
    while (currentDate <= endDate) {
        const dateStr = currentDate.toLocaleDateString('sv-SE');
        const dayOfWeek = currentDate.getDay(); // 0 = Вс, 1 = Пн...

        let shouldCreate = false;

        if (series.rule === 'daily') {
            shouldCreate = true;
        } else if (series.rule === 'weekly') {
            // Если недельная, создаем по понедельникам (1)
            shouldCreate = dayOfWeek === 1;
        }

        // Проверяем, не вышли ли за endDate самой серии
        if (series.endDate && dateStr > series.endDate) {
            break;
        }

        // ✅ Проверяем через Set вместо запроса к БД
        if (shouldCreate && dateStr >= series.startDate && !existingDates.has(dateStr)) {
            tasksToCreate.push({
                title: series.title,
                date: dateStr,
                isDone: false,
                priority: series.priority,
                importance: 'med' as const,
                isFocus: false,
                pomodoroDone: 0,
                pomodoroPlan: 1,
                seriesId: series.id,
            });
        }

        currentDate.setDate(currentDate.getDate() + 1);
    }

    // Сохраняем все новые задачи разом
    for (const task of tasksToCreate) {
        await createTask(task);
    }

    return tasksToCreate.length;
}