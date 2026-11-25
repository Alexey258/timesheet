import { create } from 'zustand';

interface TimerState {
    timeLeft: number;
    isRunning: boolean;
    mode: 'work' | 'break';
    activeTaskId?: number;
    toggleTimer: () => void;
    resetTimer: () => void;
    setMode: (mode: 'work' | 'break') => void;
    setActiveTaskId: (id?: number) => void;
    tick: () => void;
}

export const useTimerStore = create<TimerState>((set, get) => ({
    timeLeft: 25 * 60, // 10 секунд для теста
    isRunning: false,
    mode: 'work',
    activeTaskId: undefined,

    toggleTimer: () => set((state) => ({ isRunning: !state.isRunning })),

    resetTimer: () => set((state) => ({
        isRunning: false,
        timeLeft: state.mode === 'work' ? 25 * 60 : 5 * 60
    })),

    setMode: (mode) => set({
        mode,
        timeLeft: mode === 'work' ? 25 * 60 : 5 * 60,
        isRunning: false // При смене режима останавливаем таймер
    }),

    setActiveTaskId: (id) => set({ activeTaskId: id }),

    tick: () => {
        const { timeLeft, isRunning } = get();

        // Если таймер не запущен или время вышло — ничего не делаем
        if (!isRunning || timeLeft <= 0) return;

        // Вычитаем одну секунду
        set({ timeLeft: timeLeft - 1 });
    },
}));