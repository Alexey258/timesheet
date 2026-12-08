import { create } from 'zustand';
import { db } from '../db/schema';
import { updateTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';

let bellInterval: any = null;

const startBell = () => {
    try {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioContext();
        const playTone = () => {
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
        };
        if (bellInterval) clearInterval(bellInterval);
        playTone();
        bellInterval = setInterval(playTone, 2000);
        setTimeout(() => { if (bellInterval) { clearInterval(bellInterval); bellInterval = null; } }, 60000);
    } catch (e) { console.error("Аудио не поддерживается", e); }
};

const stopBell = () => {
    if (bellInterval) { clearInterval(bellInterval); bellInterval = null; }
};

interface TimerState {
    timeLeft: number;
    isRunning: boolean;
    mode: 'work' | 'break';
    activeTaskId?: string;
    startedAt: number | null;

    workDurationSec: number;
    breakDurationSec: number;
    setDurations: (workSec: number, breakSec: number) => void;

    showCompletionModal: boolean;
    setShowCompletionModal: (show: boolean) => void;
    
    showStopModal: boolean;
    setShowStopModal: (show: boolean) => void;
    
    stopModalTaskId: string | null;
    stopModalStartedAt: number | null;

    toggleTimer: () => void;
    stopTimer: () => void;
    resetTimer: () => void;
    setMode: (mode: 'work' | 'break') => void;
    setActiveTaskId: (id?: string) => void;
    tick: () => void;
    stopBell: () => void;
}

export const useTimerStore = create<TimerState>((set, get) => ({
    timeLeft: 25 * 60,
    isRunning: false,
    mode: 'work',
    activeTaskId: undefined,
    workDurationSec: 25 * 60,
    breakDurationSec: 5 * 60,
    startedAt: null,
    stopModalTaskId: null,
    stopModalStartedAt: null,

    toggleTimer: () => set((state) => {
        if (!state.isRunning) {
            return { isRunning: true, startedAt: Date.now() };
        } else {
            const elapsedMs = state.startedAt ? Date.now() - state.startedAt : 0;
            const elapsedSec = Math.round(elapsedMs / 1000);
            
            if (elapsedSec > 0 && state.mode === 'work' && state.activeTaskId) {
                (async () => {
                    const task = await db.tasks.get(state.activeTaskId!);
                    if (task) {
                        const elapsedMin = Math.max(1, Math.ceil(elapsedSec / 60));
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

    // ИСПРАВЛЕНО: Сразу сбрасываем activeTaskId
    stopTimer: () => set((state) => {
        const currentStartedAt = state.startedAt;
        const currentTaskId = state.activeTaskId;
        
        const newState = { 
            isRunning: false, 
            startedAt: null,
            activeTaskId: undefined, // СБРАСЫВАЕМ СРАЗУ
            timeLeft: state.mode === 'work' ? state.workDurationSec : state.breakDurationSec
        };
        
        if (state.mode === 'work' && currentTaskId) {
            return { 
                ...newState, 
                showStopModal: true, 
                stopModalTaskId: currentTaskId,
                stopModalStartedAt: currentStartedAt
            };
        }
        
        stopBell();
        return newState;
    }),

    showCompletionModal: false,
    setShowCompletionModal: (show) => set({ showCompletionModal: show }),

    showStopModal: false,
    setShowStopModal: (show) => set({ showStopModal: show }),

    setDurations: (workSec, breakSec) => set((state) => {
        const newTimeLeft = !state.isRunning
            ? (state.mode === 'work' ? workSec : breakSec)
            : state.timeLeft;
        return { workDurationSec: workSec, breakDurationSec: breakSec, timeLeft: newTimeLeft };
    }),

    resetTimer: () => set((state) => {
        stopBell();
        return {
            isRunning: false,
            startedAt: null,
            activeTaskId: undefined,
            timeLeft: state.mode === 'work' ? state.workDurationSec : state.breakDurationSec
        };
    }),

    setMode: (mode) => set((state) => {
        stopBell();
        return {
            mode,
            timeLeft: mode === 'work' ? state.workDurationSec : state.breakDurationSec,
            isRunning: false,
            startedAt: null,
            activeTaskId: undefined
        };
    }),

    setActiveTaskId: (id) => set({ activeTaskId: id }),
    stopBell,

    tick: async () => {
        const { timeLeft, isRunning, mode, activeTaskId, setMode, workDurationSec, setShowCompletionModal, startedAt } = get();
        if (!isRunning || timeLeft <= 0) return;

        const nextTime = timeLeft - 1;
        set({ timeLeft: nextTime });

        if (nextTime === 0) {
            set({ isRunning: false, startedAt: null });
            startBell();

            if (Notification.permission === 'granted') {
                new Notification('Помидор съеден!', { body: 'Пора отдохнуть ☕️', icon: '/pwa-192x192.png' });
            }

            if (mode === 'work' && activeTaskId) {
                const now = Date.now();
                const elapsedMs = startedAt ? now - startedAt : workDurationSec * 1000;
                const elapsedSec = Math.round(elapsedMs / 1000);
                const elapsedMin = Math.max(1, Math.ceil(elapsedSec / 60));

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