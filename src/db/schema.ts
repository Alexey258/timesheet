import Dexie, { type Table } from 'dexie';

export interface BaseEntity {
    id: string;
    updatedAt: number;
    deletedAt?: number;
}

export interface Direction extends BaseEntity {
    name: string;
    icon?: string;
}

export interface Goal extends BaseEntity {
    title: string;
    year: number;
    direction: string;
    isDone: boolean;
    parentId?: string;
    priority?: 'low' | 'med' | 'high';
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
    imageUrls?: string[]; // <--- МАССИВ ФОТО
    notes?: string;
}

export interface PomodoroSession extends BaseEntity {
    taskId?: string;
    durationMin: number;
    completedAt: string;
    date?: string; // <--- ДОБАВЛЕНО ДЛЯ СТАТИСТИКИ
}

export interface Event extends BaseEntity {
    title: string;
    date: string;
    time?: string;
    description?: string;
}

export interface Note extends BaseEntity {
    title: string;
    content: string;
    x: number;
    y: number;
    color: string;
    width?: number;
    height?: number;
    taskId?: string;
    eventId?: string;
    directionId?: string;
}

export interface SyncQueueItem {
    id?: number;
    tableName: 'tasks' | 'goals' | 'monthPlans' | 'recurringSeries' | 'sessions' | 'events' | 'notes' | 'directions';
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
    notes!: Table<Note, string>;
    directions!: Table<Direction, string>;
    syncQueue!: Table<SyncQueueItem, number>;

    constructor() {
        super('TimeSheetDB');
        
        this.version(10).stores({
            tasks: 'id, date, isDone, priority, monthPlanId, seriesId, deletedAt, [date+seriesId]',
            goals: 'id, year, direction, deletedAt',
            monthPlans: 'id, month, goalId, deletedAt',
            recurringSeries: 'id, startDate, deletedAt',
            sessions: 'id, taskId, completedAt, deletedAt',
            syncQueue: '++id, tableName, recordId',
            events: 'id, date, deletedAt',
            notes: 'id, deletedAt',
        });

        this.version(11).stores({
            tasks: 'id, date, isDone, priority, monthPlanId, seriesId, deletedAt, [date+seriesId]',
            goals: 'id, year, direction, deletedAt',
            monthPlans: 'id, month, goalId, deletedAt',
            recurringSeries: 'id, startDate, deletedAt',
            sessions: 'id, taskId, completedAt, deletedAt',
            syncQueue: '++id, tableName, recordId',
            events: 'id, date, deletedAt',
            notes: 'id, deletedAt',
            directions: 'id, deletedAt',
        });

        this.version(12).stores({
            tasks: 'id, date, isDone, priority, monthPlanId, seriesId, deletedAt, [date+seriesId]',
            goals: 'id, year, direction, deletedAt',
            monthPlans: 'id, month, goalId, deletedAt',
            recurringSeries: 'id, startDate, deletedAt',
            sessions: 'id, taskId, completedAt, deletedAt',
            syncQueue: '++id, tableName, recordId',
            events: 'id, date, deletedAt',
            notes: 'id, deletedAt',
            directions: 'id, deletedAt',
        });

        this.version(13).stores({
            tasks: 'id, date, isDone, priority, monthPlanId, seriesId, deletedAt, [date+seriesId]',
            goals: 'id, year, direction, deletedAt',
            monthPlans: 'id, month, goalId, deletedAt',
            recurringSeries: 'id, startDate, deletedAt',
            sessions: 'id, taskId, completedAt, deletedAt',
            syncQueue: '++id, tableName, recordId',
            events: 'id, date, deletedAt',
            notes: 'id, deletedAt, taskId, eventId, directionId',
            directions: 'id, deletedAt',
        });

        this.version(14).stores({
            tasks: 'id, date, isDone, priority, monthPlanId, seriesId, deletedAt, [date+seriesId]',
            goals: 'id, year, direction, deletedAt',
            monthPlans: 'id, month, goalId, deletedAt',
            recurringSeries: 'id, startDate, deletedAt',
            sessions: 'id, taskId, completedAt, deletedAt, date',
            syncQueue: '++id, tableName, recordId',
            events: 'id, date, deletedAt',
            notes: 'id, deletedAt, taskId, eventId, directionId',
            directions: 'id, deletedAt',
        });
    }
}

export const db = new TimeSheetDB();