import { db, type RecurringSeries } from '../db/schema';
import { createTask } from '../db/dbHelpers';

export async function materializeSeries(series: RecurringSeries, startDate: Date, daysToGenerate = 14) {
    const tasksToCreate = [];
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + daysToGenerate);

    let currentDate = new Date(startDate);

    while (currentDate <= endDate) {
        const dateStr = currentDate.toLocaleDateString('sv-SE');
        const dayOfWeek = currentDate.getDay(); // 0 = Вс, 1 = Пн...
        const dayOfMonth = currentDate.getDate();

        let shouldCreate = false;

        if (series.rule === 'daily') {
            shouldCreate = true;
        } else if (series.rule === 'weekly') {
            // Если выбраны конкретные дни недели — проверяем их
            if (series.daysOfWeek && series.daysOfWeek.length > 0) {
                shouldCreate = series.daysOfWeek.includes(dayOfWeek);
            } else {
                // Иначе по умолчанию Пн
                shouldCreate = dayOfWeek === 1; 
            }
        } else if (series.rule === 'monthly') {
            // Создаем раз в месяц (в тот же день, что и startDate)
            const startDay = new Date(series.startDate).getDate();
            shouldCreate = dayOfMonth === startDay;
        } else if (series.rule === 'seasonal') {
            // Раз в 3 месяца (весна, лето, осень, зима)
            const startMonth = new Date(series.startDate).getMonth();
            const currentMonth = currentDate.getMonth();
            shouldCreate = dayOfMonth === new Date(series.startDate).getDate() && (currentMonth - startMonth) % 3 === 0;
        } else if (series.rule === 'half-year') {
            // Раз в 6 месяцев
            const startMonth = new Date(series.startDate).getMonth();
            const currentMonth = currentDate.getMonth();
            shouldCreate = dayOfMonth === new Date(series.startDate).getDate() && (currentMonth - startMonth) % 6 === 0;
        }

        if (series.endDate && dateStr > series.endDate) break;

        if (shouldCreate && dateStr >= series.startDate) {
            const existing = await db.tasks.where({ date: dateStr, seriesId: series.id }).first();
            
            if (!existing) {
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
        }
        currentDate.setDate(currentDate.getDate() + 1);
    }

    for (const task of tasksToCreate) {
        await createTask(task);
    }
    return tasksToCreate.length;
}