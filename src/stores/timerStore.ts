import { create } from 'zustand';
import { db } from '../db/schema';
import { updateTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';

// Более настойчивый звук (3 сигнала)
const playBell = () => {
    try {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioContext();
        
        const playTone = (delay: number) => {
            setTimeout(() => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.type = 'sine';
                osc.frequency.setValueAtTime(880, ctx.currentTime);
                gain.gain.setValueAtTime(0.5, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.5);
                osc.start();
                osc.stop(ctx.currentTime + 1.5);
            }, delay);
        };

        playTone(0);    
        playTone(1000); 
        playTone(2000); 
    } catch (e) {
        console.error("Аудио не поддерживается", e);
    }
};

interface TimerState {
    timeLeft: number;
    isRunning: boolean;
    mode: 'work' | 'break';
    activeTaskId?: string;
    startedAt: number | null;

    workDuration: number;
    breakDuration: number;
    setDurations: (work: number, breakMins: number) => void;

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
    startedAt: null,

    // ЕДИНСТВЕННЫЙ toggleTimer (с логикой старта/паузы)
    toggleTimer: () => set((state) => {
        if (!state.isRunning) {
            return { isRunning: true, startedAt: Date.now() };
        } else {
            const elapsedMs = state.startedAt ? Date.now() - state.startedAt : 0;
            const elapsedMin = Math.round(elapsedMs / 60000);
            
            if (elapsedMin > 0 && state.mode === 'work' && state.activeTaskId) {
                (async () => {
                    const task = await db.tasks.get(state.activeTaskId!);
                    if (task) {
                        await updateTask(state.activeTaskId!, {
                            totalTimeMin: (task.totalTimeMin || 0) + elapsedMin
                        });
                        
                        await db.sessions.add({
                            id: crypto.randomUUID(),
                            taskId: state.activeTaskId,
                            durationMin: elapsedMin,
                            completedAt: new Date().toISOString(),
                            updatedAt: Date.now()
                        });
                        
                        syncData().catch(console.error);
                    }
                })();
            }

            return { isRunning: false, startedAt: null };
        }
    }),

    showCompletionModal: false,
    setShowCompletionModal: (show) => set({ showCompletionModal: show }),

    setDurations: (work, breakMins) => set((state) => {
        const newTimeLeft = !state.isRunning
            ? (state.mode === 'work' ? work * 60 : breakMins * 60)
            : state.timeLeft;

        return { workDuration: work, breakDuration: breakMins, timeLeft: newTimeLeft };
    }),

    resetTimer: () => set((state) => ({
        isRunning: false,
        startedAt: null,
        timeLeft: state.mode === 'work' ? state.workDuration * 60 : state.breakDuration * 60
    })),

    setMode: (mode) => set((state) => ({
        mode,
        timeLeft: mode === 'work' ? state.workDuration * 60 : state.breakDuration * 60,
        isRunning: false,
        startedAt: null
    })),

    setActiveTaskId: (id) => set({ activeTaskId: id }),

    tick: async () => {
        const { timeLeft, isRunning, mode, activeTaskId, setMode, workDuration, setShowCompletionModal, startedAt } = get();

        if (!isRunning || timeLeft <= 0) return;

        const nextTime = timeLeft - 1;
        set({ timeLeft: nextTime });

        if (nextTime === 0) {
            set({ isRunning: false, startedAt: null });
            playBell();

            if (mode === 'work' && activeTaskId) {
                const now = Date.now();
                const elapsedMs = startedAt ? now - startedAt : workDuration * 60000;
                const elapsedMin = Math.round(elapsedMs / 60000);

                await db.sessions.add({
                    id: crypto.randomUUID(),
                    taskId: activeTaskId,
                    durationMin: elapsedMin,
                    completedAt: new Date().toISOString(),
                    updatedAt: now
                });

                const task = await db.tasks.get(activeTaskId);
                if (task) {
                    await updateTask(activeTaskId, {
                        pomodoroDone: (task.pomodoroDone || 0) + 1,
                        totalTimeMin: (task.totalTimeMin || 0) + elapsedMin
                    });
                }

                syncData().catch(console.error);
                setShowCompletionModal(true);
                setMode('break');
            } else if (mode === 'break') {
                setMode('work');
            }
        }
    },
}));