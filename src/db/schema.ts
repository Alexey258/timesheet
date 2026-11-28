import Dexie, { type Table } from 'dexie';


export interface BaseEntity {
    id: string; // <--- ТЕПЕРЬ UUID (строка)
    updatedAt: number;
    deletedAt?: number; // <--- Для soft-delete
}

export interface Goal extends BaseEntity {
    title: string;
    year: number;
    direction: string;
    isDone: boolean;
    parentId?: string; // <--- НОВОЕ: ID родительской цели (если есть)
}

export interface MonthPlan extends BaseEntity {
    title: string;
    month: string;
    goalId?: string;
    isDone: boolean;
}

export interface RecurringSeries extends BaseEntity {
    title: string;
    rule: 'daily' | 'weekly';
    startDate: string;
    endDate?: string;
    priority: 'low' | 'med' | 'high';
}

// Найдите интерфейс Task и добавьте в него:
export interface Task extends BaseEntity {
    title: string;
    date: string;
    isDone: boolean;
    priority: 'low' | 'med' | 'high';
    importance: 'low' | 'med' | 'high';
    isFocus: boolean;
    pomodoroDone: number;
    pomodoroPlan: number;
    monthPlanId?: string;
    seriesId?: string;
    isOccurrenceCancelled?: boolean;

    // НОВОЕ:
    emoji?: string;       // Стикер/эмодзи
    imageUrl?: string;    // Ссылка на картинку
}

export interface PomodoroSession extends BaseEntity {
    taskId?: string;
    durationMin: number;
    completedAt: string;
}

// <--- НОВОЕ: Очередь синхронизации (Outbox)
export interface SyncQueueItem {
    id?: number; // автоинкремент
    tableName: 'tasks' | 'goals' | 'monthPlans' | 'recurringSeries' | 'sessions';
    recordId: string;
    action: 'upsert' | 'delete';
    timestamp: number;
}

class TimeSheetDB extends Dexie {
    tasks!: Table<Task, string>; // <--- Теперь первичный ключ string (UUID)
    goals!: Table<Goal, string>;
    monthPlans!: Table<MonthPlan, string>;
    recurringSeries!: Table<RecurringSeries, string>;
    sessions!: Table<PomodoroSession, string>;
    syncQueue!: Table<SyncQueueItem, number>; // <--- Новая таблица

    constructor() {
        super('TimeSheetDB');
        // Версия 6 - переход на UUID и очередь
        this.version(6).stores({
            tasks: 'id, date, isDone, priority, monthPlanId, seriesId, deletedAt',
            goals: 'id, year, direction, deletedAt',
            monthPlans: 'id, month, goalId, deletedAt',
            recurringSeries: 'id, startDate, deletedAt',
            sessions: 'id, taskId, completedAt, deletedAt',
            syncQueue: '++id, tableName, recordId' // <--- Добавили очередь
        });

        // Версия 7 - добавлен составной индекс [date+seriesId] для оптимизации запросов
        this.version(7).stores({
            tasks: 'id, date, isDone, priority, monthPlanId, seriesId, deletedAt, [date+seriesId]',
            goals: 'id, year, direction, deletedAt',
            monthPlans: 'id, month, goalId, deletedAt',
            recurringSeries: 'id, startDate, deletedAt',
            sessions: 'id, taskId, completedAt, deletedAt',
            syncQueue: '++id, tableName, recordId'
        });
    }
}

export const db = new TimeSheetDB();