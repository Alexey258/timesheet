import Dexie, { type Table } from 'dexie';

export interface BaseEntity {
    id?: number;
    updatedAt: number;
    deletedAt?: number;
}

export interface Goal extends BaseEntity {
    title: string;
    year: number;
    direction: string;
    isDone: boolean;
}

export interface MonthPlan extends BaseEntity {
    title: string;
    month: string;
    goalId?: number;
    isDone: boolean;
}

// НОВОЕ: Сама серия (правило повторения)
export interface RecurringSeries extends BaseEntity {
    title: string;
    rule: 'daily' | 'weekly'; // Пока поддерживаем только ежедневно и еженедельно
    startDate: string;        // Когда начинается
    endDate?: string;         // Когда заканчивается (опционально)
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
    monthPlanId?: number;

    // НОВОЕ: Связь с серией
    seriesId?: number;
    isOccurrenceCancelled?: boolean; // Флаг: отменено ли именно это вхождение
}
// НОВОЕ: Сессия Pomodoro
export interface PomodoroSession extends BaseEntity {
    taskId?: number;
    durationMin: number; // Фактическая длительность
    completedAt: string; // Дата и время завершения
}

class TimeSheetDB extends Dexie {
    tasks!: Table<Task, number>;
    goals!: Table<Goal, number>;
    monthPlans!: Table<MonthPlan, number>;
    recurringSeries!: Table<RecurringSeries, number>;
    sessions!: Table<PomodoroSession, number>; // <--- Новая таблица

    constructor() {
        super('TimeSheetDB');
        // Версия 5
        this.version(5).stores({
            tasks: '++id, date, isDone, priority, monthPlanId, seriesId',
            goals: '++id, year, direction',
            monthPlans: '++id, month, goalId',
            recurringSeries: '++id, startDate',
            sessions: '++id, taskId, completedAt' // <--- Добавили в схему
        });
    }
}

export const db = new TimeSheetDB();