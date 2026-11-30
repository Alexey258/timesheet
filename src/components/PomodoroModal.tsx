import { useTimerStore } from '../stores/timerStore';
import { db } from '../db/schema';
import { updateTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';

export default function PomodoroModal() {
    const {
        showCompletionModal,
        setShowCompletionModal,
        activeTaskId,
        setActiveTaskId
    } = useTimerStore();

    if (!showCompletionModal || !activeTaskId) return null;

    // Получаем информацию о задаче (через хук useLiveQuery нельзя, так как это не рендер списка, сделаем проще)
    const handleComplete = async (isDone: boolean) => {
        if (isDone) {
            await updateTask(activeTaskId, { isDone: true });
            syncData().catch(console.error);
        }

        setShowCompletionModal(false);
        setActiveTaskId(undefined);
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl animate-in fade-in zoom-in duration-200">
                <div className="text-center mb-6">
                    <span className="text-6xl mb-4 block">🎉</span>
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">Помидор съеден!</h2>
                    <p className="text-slate-500">Вы выполнили задачу, над которой работали?</p>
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
                        className="w-full py-3 bg-slate-100 text-slate-700 rounded-xl font-semibold hover:bg-slate-200 transition-colors"
                    >
                        Нет, нужно еще время
                    </button>
                </div>
            </div>
        </div>
    );
}