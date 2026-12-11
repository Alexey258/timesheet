import { useTimerStore } from '../stores/timerStore';
import { updateTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';

export default function PomodoroModal() {
    const {
        showCompletionModal,
        setShowCompletionModal,
        activeTaskId,
        setActiveTaskId,
        stopBell
    } = useTimerStore();

    if (!showCompletionModal || !activeTaskId) return null;

    const handleComplete = async (isDone: boolean) => {
        stopBell();
        if (isDone) {
            // Помидор уже засчитан в timerStore.ts -> tick()
            // Здесь мы просто закрываем задачу
            await updateTask(activeTaskId, { isDone: true });
            syncData().catch(console.error);
        }

        setShowCompletionModal(false);
        setActiveTaskId(undefined);
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 max-w-md w-full shadow-2xl animate-in fade-in zoom-in duration-200 transition-colors">
                <div className="text-center mb-6">
                    <span className="text-6xl mb-4 block">🎉</span>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Помидор съеден!</h2>
                    <p className="text-slate-500 dark:text-slate-400">Вы выполнили задачу, над которой работали?</p>
                </div>

                <div className="flex flex-col gap-3">
                    <button
                        onClick={() => handleComplete(true)}
                        className="w-full py-3 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 transition-colors shadow-sm flex items-center justify-center gap-2"
                    >
                        <span>✅</span> Да, задача выполнена
                    </button>
                    <button
                        onClick={() => handleComplete(false)}
                        className="w-full py-3 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-semibold hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                    >
                        Нет, нужно еще время
                    </button>
                </div>
            </div>
        </div>
    );
}