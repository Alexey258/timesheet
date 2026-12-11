import { useTimerStore } from '../stores/timerStore';
import { db } from '../db/schema';
import { updateTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';

export default function StopTimerModal() {
    const {
        showStopModal, setShowStopModal, stopModalTaskId,
        stopModalStartedAt, stopTimer, setActiveTaskId
    } = useTimerStore();

    if (!showStopModal || !stopModalTaskId) return null;

    const handleConfirm = async () => {
        setShowStopModal(false);

        const elapsedMs = stopModalStartedAt ? Date.now() - stopModalStartedAt : 0;
        const elapsedSec = Math.round(elapsedMs / 1000);
        const elapsedMin = Math.max(1, Math.ceil(elapsedSec / 60));

        const task = await db.tasks.get(stopModalTaskId);
        if (task) {
            // Засчитываем помидор, если работали хотя бы 1 секунду
            const newPomDone = elapsedSec > 0 ? (task.pomodoroDone || 0) + 1 : task.pomodoroDone;

            await updateTask(stopModalTaskId, {
                isDone: true,
                totalTimeMin: (task.totalTimeMin || 0) + elapsedMin,
                pomodoroDone: newPomDone
            });

            await db.sessions.add({
                id: crypto.randomUUID(),
                taskId: stopModalTaskId,
                durationMin: elapsedMin,
                completedAt: new Date().toISOString(),
                updatedAt: Date.now()
            });
            syncData().catch(console.error);
        }

        stopTimer();
        setActiveTaskId(undefined);
    };

    const handleCancel = async () => {
        setShowStopModal(false);

        const elapsedMs = stopModalStartedAt ? Date.now() - stopModalStartedAt : 0;
        const elapsedSec = Math.round(elapsedMs / 1000);
        const elapsedMin = Math.max(1, Math.ceil(elapsedSec / 60));

        if (elapsedSec >= 60) {
            const task = await db.tasks.get(stopModalTaskId);
            if (task) {
                await updateTask(stopModalTaskId, {
                    totalTimeMin: (task.totalTimeMin || 0) + elapsedMin,
                    pomodoroDone: (task.pomodoroDone || 0) + 1
                });
                await db.sessions.add({
                    id: crypto.randomUUID(),
                    taskId: stopModalTaskId,
                    durationMin: elapsedMin,
                    completedAt: new Date().toISOString(),
                    updatedAt: Date.now()
                });
                syncData().catch(console.error);
            }
        }

        stopTimer();
        setActiveTaskId(undefined);
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 max-w-md w-full shadow-2xl animate-in fade-in zoom-in duration-200">
                <div className="text-center mb-6">
                    <span className="text-6xl mb-4 block">🤔</span>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Вы завершили задачу?</h2>
                    <p className="text-slate-500 dark:text-slate-400">
                        Время с таймера будет записано, а задача закрыта.
                    </p>
                </div>

                <div className="flex flex-col gap-3">
                    <button
                        onClick={handleConfirm}
                        className="w-full py-3 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 transition-colors shadow-sm flex items-center justify-center gap-2"
                    >
                        <span>✅</span> Да, задача выполнена
                    </button>
                    <button
                        onClick={handleCancel}
                        className="w-full py-3 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-semibold hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                    >
                        Нет, просто остановить
                    </button>
                </div>
            </div>
        </div>
    );
}