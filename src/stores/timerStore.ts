import { create } from 'zustand';
import { db } from '../db/schema';
import { updateTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';

// Функция для генерации звука "динь" (Web Audio API)
const playBell = () => {
    try {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime); // Нота Ля
        gain.gain.setValueAtTime(0.5, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.5); // Плавное затухание

        osc.start();
        osc.stop(ctx.currentTime + 1.5);
    } catch (e) {
        console.error("Аудио не поддерживается", e);
    }
};

interface TimerState {
    timeLeft: number;
    isRunning: boolean;
    mode: 'work' | 'break';
    activeTaskId?: string;

    workDuration: number;
    breakDuration: number;
    setDurations: (work: number, breakMins: number) => void;

    // НОВОЕ: Состояние для модального окна
    showCompletionModal: boolean;
    setShowCompletionModal: (show: boolean) => void;

    toggleTimer: () => void;
    resetTimer: () => void;
    setMode: (mode: 'work' | 'break') => void;
    setActiveTaskId: (id?: string) => void;
    tick: () => void;
}

export const useTimerStore = create<TimerState>((set, get) => ({
    timeLeft: 25 * 60,
    isRunning: false,
    mode: 'work',
    activeTaskId: undefined,
    workDuration: 25,
    breakDuration: 5,

    // Инициализация состояния модалки
    showCompletionModal: false,
    setShowCompletionModal: (show) => set({ showCompletionModal: show }),

    setDurations: (work, breakMins) => set((state) => {
        const newTimeLeft = !state.isRunning
            ? (state.mode === 'work' ? work * 60 : breakMins * 60)
            : state.timeLeft;

        return { workDuration: work, breakDuration: breakMins, timeLeft: newTimeLeft };
    }),

    toggleTimer: () => set((state) => ({ isRunning: !state.isRunning })),

    resetTimer: () => set((state) => ({
        isRunning: false,
        timeLeft: state.mode === 'work' ? state.workDuration * 60 : state.breakDuration * 60
    })),

    setMode: (mode) => set((state) => ({
        mode,
        timeLeft: mode === 'work' ? state.workDuration * 60 : state.breakDuration * 60,
        isRunning: false
    })),

    setActiveTaskId: (id) => set({ activeTaskId: id }),

    tick: async () => {
        const { timeLeft, isRunning, mode, activeTaskId, setMode, workDuration, setShowCompletionModal } = get();

        if (!isRunning || timeLeft <= 0) return;

        const nextTime = timeLeft - 1;
        set({ timeLeft: nextTime });

        if (nextTime === 0) {
            set({ isRunning: false });
            playBell(); // Включаем звук

            if (mode === 'work' && activeTaskId) {
                const now = Date.now();
                await db.sessions.add({
                    id: crypto.randomUUID(),
                    taskId: activeTaskId,
                    durationMin: workDuration,
                    completedAt: new Date().toISOString(),
                    updatedAt: now
                });

                const task = await db.tasks.get(activeTaskId);
                if (task) {
                    await updateTask(activeTaskId, {
                        pomodoroDone: (task.pomodoroDone || 0) + 1
                    });
                }

                syncData().catch(console.error);

                // Показываем модалку и переключаем на перерыв
                setShowCompletionModal(true);
                setMode('break');
            } else if (mode === 'break') {
                setMode('work');
            }
        }
    },
}));