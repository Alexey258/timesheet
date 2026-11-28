import { db, type Task } from './schema';

// Генератор UUID для браузера
const generateId = () => {
    if (typeof window !== 'undefined' && window.crypto && window.crypto.randomUUID) {
        return window.crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
};

// 1. Создание задачи
export const createTask = async (taskData: Omit<Task, 'id' | 'updatedAt' | 'deletedAt'>) => {
    const now = Date.now();
    const newTask: Task = {
        ...taskData,
        id: generateId(),
        updatedAt: now,
    };

    await db.transaction('rw', db.tasks, db.syncQueue, async () => {
        await db.tasks.add(newTask);
        await db.syncQueue.add({
            tableName: 'tasks',
            recordId: newTask.id,
            action: 'upsert',
            timestamp: now
        });
    });

    return newTask;
}; // <--- ЗДЕСЬ ЗАКРЫВАЕТСЯ ФУНКЦИЯ createTask

// 2. Обновление задачи
export const updateTask = async (id: string, changes: Partial<Task>) => {
    const now = Date.now();

    await db.transaction('rw', db.tasks, db.syncQueue, async () => {
        await db.tasks.update(id, { ...changes, updatedAt: now });
        await db.syncQueue.add({
            tableName: 'tasks',
            recordId: id,
            action: 'upsert',
            timestamp: now
        });
    });
}; // <--- ЗДЕСЬ ЗАКРЫВАЕТСЯ ФУНКЦИЯ updateTask

// 3. Удаление задачи (soft-delete)
export const softDeleteTask = async (id: string) => {
    const now = Date.now();

    await db.transaction('rw', db.tasks, db.syncQueue, async () => {
        await db.tasks.update(id, { deletedAt: now, updatedAt: now });
        await db.syncQueue.add({
            tableName: 'tasks',
            recordId: id,
            action: 'delete',
            timestamp: now
        });
    });
};