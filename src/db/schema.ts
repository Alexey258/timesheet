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
    month: string; // формат "YYYY-MM"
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

class TimeSheetDB extends Dexie {
    tasks!: Table<Task, string>;
    goals!: Table<Goal, string>;
    monthPlans!: Table<MonthPlan, string>;
    recurringSeries!: Table<RecurringSeries, string>;
    sessions!: Table<PomodoroSession, string>;
    events!: Table<Event, string>;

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
        // Версия 9: удаляем syncQueue
        this.version(9).stores({
            tasks: 'id, date, isDone, priority, monthPlanId, seriesId, deletedAt, [date+seriesId]',
            goals: 'id, year, direction, deletedAt',
            monthPlans: 'id, month, goalId, deletedAt',
            recurringSeries: 'id, startDate, deletedAt',
            sessions: 'id, taskId, completedAt, deletedAt',
            events: 'id, date, deletedAt',
        });
    }
}

export const db = new TimeSheetDB();