import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';

export default function SeriesPage() {
    // Загружаем все серии
    const series = useLiveQuery(() => db.recurringSeries.toArray()) || [];

    // Функция удаления всей серии
    const deleteWholeSeries = async (seriesId: number) => {
        if (!confirm('Вы уверены, что хотите удалить всю серию? Все созданные задачи этой серии будут удалены.')) return;

        // Находим все задачи, привязанные к этой серии
        const tasksToDelete = await db.tasks.where('seriesId').equals(seriesId).toArray();

        // Удаляем их
        const taskIds = tasksToDelete.map(t => t.id).filter((id): id is number => id !== undefined);
        await db.tasks.bulkDelete(taskIds);

        // Удаляем саму серию
        await db.recurringSeries.delete(seriesId);
    };

    return (
        <div className="max-w-3xl">
            <h1 className="text-2xl font-semibold mb-6">Повторяющиеся задачи (Серии)</h1>

            {series.length === 0 ? (
                <p className="text-slate-500">У вас пока нет повторяющихся задач.</p>
            ) : (
                <div className="space-y-3">
                    {series.map(s => (
                        <div key={s.id} className="flex justify-between items-center p-4 bg-white border border-slate-200 rounded-lg shadow-sm">
                            <div>
                                <div className="font-medium text-slate-900">{s.title}</div>
                                <div className="text-sm text-slate-500">
                                    Правило: {s.rule === 'daily' ? 'Каждый день' : 'Раз в неделю'}
                                </div>
                            </div>
                            <button
                                onClick={() => s.id && deleteWholeSeries(s.id)}
                                className="px-3 py-1.5 text-sm bg-red-50 text-red-600 hover:bg-red-100 rounded-lg font-medium transition-colors"
                            >
                                Удалить серию
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}