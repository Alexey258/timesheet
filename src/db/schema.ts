import Dexie, { type Table } from 'dexie';

export interface BaseEntity {
    id: string;
    updatedAt: number;
    deletedAt?: number;
}

export interface Goal extends BaseEntity {
    title: string;
    year: number;
    direction: string;
    isDone: boolean;
    parentId?: string;
}

export interface MonthPlan extends BaseEntity {
    title: string;
    month: string;
    goalId?: string;
    isDone: boolean;
}

export interface RecurringSeries extends BaseEntity {
    title: string;
    rule: 'daily' | 'weekly' | 'monthly' | 'half-year' | 'seasonal';
    daysOfWeek?: number[];
    startDate: string;
    endDate?: string;
    priority: 'low' | 'med' | 'high';
}

export interface Task extends BaseEntity {
    title: string;
    date: string;
    isDone: boolean;
    priority: 'low' | 'med' | 'high';
    importance: 'low' | 'med' | 'high';
    isFocus: boolean;
    pomodoroDone: number;
    pomodoroPlan: number;
    totalTimeMin?: number;
    monthPlanId?: string;
    seriesId?: string;
    isOccurrenceCancelled?: boolean;
    emoji?: string;
    imageUrl?: string;
    notes?: string;
}

export interface Note extends BaseEntity {
    title: string;
    content: string;
    color?: string;
}

export interface PomodoroSession extends BaseEntity {
    taskId?: string;
    durationMin: number;
    completedAt: string;
}

export interface Event extends BaseEntity {
    title: string;
    date: string;
    time?: string;
    description?: string;
}

export interface SyncQueueItem {
    id?: number;
    tableName: 'tasks' | 'goals' | 'monthPlans' | 'recurringSeries' | 'sessions' | 'events' | 'notes';
    recordId: string;
    action: 'upsert' | 'delete';
    timestamp: number;
}

class TimeSheetDB extends Dexie {
    tasks!: Table<Task, string>;
    goals!: Table<Goal, string>;
    monthPlans!: Table<MonthPlan, string>;
    recurringSeries!: Table<RecurringSeries, string>;
    sessions!: Table<PomodoroSession, string>;
    events!: Table<Event, string>;
    syncQueue!: Table<SyncQueueItem, number>;
    notes!: Table<Note, string>;

    constructor() {
        super('TimeSheetDB');

        this.version(6).stores({
            tasks: 'id, date, isDone, priority, monthPlanId, seriesId, deletedAt',
            goals: 'id, year, direction, deletedAt',
            monthPlans: 'id, month, goalId, deletedAt',
            recurringSeries: 'id, startDate, deletedAt',
            sessions: 'id, taskId, completedAt, deletedAt',
            syncQueue: '++id, tableName, recordId',
        });
        this.version(7).stores({
            tasks: 'id, date, isDone, priority, monthPlanId, seriesId, deletedAt',
            goals: 'id, year, direction, deletedAt',
            monthPlans: 'id, month, goalId, deletedAt',
            recurringSeries: 'id, startDate, deletedAt',
            sessions: 'id, taskId, completedAt, deletedAt',
            syncQueue: '++id, tableName, recordId',
            events: 'id, date, deletedAt',
        });
        this.version(8).stores({
            tasks: 'id, date, isDone, priority, monthPlanId, seriesId, deletedAt, [date+seriesId]',
            goals: 'id, year, direction, deletedAt',
            monthPlans: 'id, month, goalId, deletedAt',
            recurringSeries: 'id, startDate, deletedAt',
            sessions: 'id, taskId, completedAt, deletedAt',
            syncQueue: '++id, tableName, recordId',
            events: 'id, date, deletedAt',
        });
        this.version(9).stores({
            tasks: 'id, date, isDone, priority, monthPlanId, seriesId, deletedAt, [date+seriesId]',
            goals: 'id, year, direction, deletedAt',
            monthPlans: 'id, month, goalId, deletedAt',
            recurringSeries: 'id, startDate, deletedAt',
            sessions: 'id, taskId, completedAt, deletedAt',
            syncQueue: '++id, tableName, recordId',
            events: 'id, date, deletedAt',
        });
        this.version(10).stores({
            tasks: 'id, date, isDone, priority, monthPlanId, seriesId, deletedAt, [date+seriesId]',
            goals: 'id, year, direction, deletedAt',
            monthPlans: 'id, month, goalId, deletedAt',
            recurringSeries: 'id, startDate, deletedAt',
            sessions: 'id, taskId, completedAt, deletedAt',
            syncQueue: '++id, tableName, recordId',
            events: 'id, date, deletedAt',
        });
        // ВЕРСИЯ 11: добавлена таблица notes (миграция с v10 → v11 создаст её)
        this.version(11).stores({
            tasks: 'id, date, isDone, priority, monthPlanId, seriesId, deletedAt, [date+seriesId]',
            goals: 'id, year, direction, deletedAt',
            monthPlans: 'id, month, goalId, deletedAt',
            recurringSeries: 'id, startDate, deletedAt',
            sessions: 'id, taskId, completedAt, deletedAt',
            syncQueue: '++id, tableName, recordId',
            events: 'id, date, deletedAt',
            notes: 'id, deletedAt',
        });
    }
}

export const db = new TimeSheetDB();