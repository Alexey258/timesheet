import { useLiveQuery } from 'dexie-react-hooks';
import { db, type RecurringSeries } from '../db/schema';
import { syncData } from '../sync/syncEngine';
import { GlassCard } from '../components/GlassCard';
import { PageHeader } from '../components/PageHeader';

export default function SeriesList() {
    const seriesList = useLiveQuery(
        () => db.recurringSeries.filter(s => !s.deletedAt).toArray()
    ) || [];

    const deleteSeries = async (id: string) => {
        if (confirm('Удалить всю серию? Все её задачи исчезнут.')) {
            await db.recurringSeries.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
            const tasksToDelete = await db.tasks.where('seriesId').equals(id).toArray();
            for (const t of tasksToDelete) {
                await db.tasks.update(t.id, { deletedAt: Date.now(), updatedAt: Date.now() });
            }
            syncData().catch(console.error);
        }
    };

    return (
        <div className="max-w-4xl mx-auto">
            <PageHeader title="Повторяющиеся задачи" subtitle="Управляйте своими рутинными задачами" />

            {seriesList.length === 0 ? (
                <div className="text-center py-20 bg-white/40 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700 border-dashed bg-dots">
                    <p className="text-slate-400 dark:text-slate-500 text-lg">У вас пока нет рутинных задач.</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {seriesList.map((series: RecurringSeries) => (
                        <GlassCard key={series.id} className="p-4 flex items-center justify-between">
                            <div>
                                <h3 className="font-medium text-slate-800 dark:text-white">{series.title}</h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                    {series.rule === 'daily' ? 'Каждый день' : 'Каждую неделю (Пн)'}
                                    {' • '} Приоритет: {series.priority}
                                </p>
                            </div>
                            <button onClick={() => deleteSeries(series.id)} className="text-red-500 hover:text-red-700 text-sm font-medium transition-colors">
                                Удалить серию
                            </button>
                        </GlassCard>
                    ))}
                </div>
            )}
        </div>
    );
}