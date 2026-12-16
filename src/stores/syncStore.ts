import { create } from 'zustand';

interface SyncState {
    isSyncing: boolean;
    lastSyncAt: number | null;
    syncError: string | null;
    setSyncing: (v: boolean) => void;
    setLastSync: (t: number) => void;
    setError: (e: string | null) => void;
}

export const useSyncStore = create<SyncState>((set) => ({
    isSyncing: false,
    lastSyncAt: null,
    syncError: null,
    setSyncing: (v) => set({ isSyncing: v }),
    setLastSync: (t) => set({ lastSyncAt: t }),
    setError: (e) => set({ syncError: e }),
}));