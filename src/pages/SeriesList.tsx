import { useLiveQuery } from 'dexie-react-hooks';
import { db, type RecurringSeries } from '../db/schema';
import { syncData } from '../sync/syncEngine';

export default function SeriesList() {
    const seriesList = useLiveQuery(
        () => db.recurringSeries.filter(s => !s.deletedAt).toArray()
    ) || [];

    const deleteSeries = async (id: string) => {
        if (confirm('Удалить всю серию? Все её задачи исчезнут.')) {
            await db.recurringSeries.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });

            // Удаляем все сгенерированные задачи этой серии
            const tasksToDelete = await db.tasks.where('seriesId').equals(id).toArray();
            for (const t of tasksToDelete) {
                await db.tasks.update(t.id, { deletedAt: Date.now(), updatedAt: Date.now() });
            }

            syncData().catch(console.error);
        }
    };

    return (
        <div className="max-w-4xl mx-auto">
            <h1 className="text-2xl font-bold text-slate-900 mb-6">Повторяющиеся задачи</h1>

            {seriesList.length === 0 ? (
                <p className="text-slate-500">У вас пока нет рутинных задач.</p>
            ) : (
                <div className="space-y-3">
                    {seriesList.map((series: RecurringSeries) => (
                        <div key={series.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                            <div>
                                <h3 className="font-medium text-slate-800">{series.title}</h3>
                                <p className="text-xs text-slate-500 mt-1">
                                    {series.rule === 'daily' ? 'Каждый день' : 'Каждую неделю (Пн)'}
                                    {' • '} Приоритет: {series.priority}
                                </p>
                            </div>
                            <button
                                onClick={() => deleteSeries(series.id)}
                                className="text-red-500 hover:text-red-700 text-sm font-medium"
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