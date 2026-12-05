import { db, type Task, type Note } from './schema';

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

    await db.tasks.add(newTask);

    return newTask;
};

// 2. Обновление задачи
export const updateTask = async (id: string, changes: Partial<Task>) => {
    const now = Date.now();

    await db.tasks.update(id, { ...changes, updatedAt: now });
};

// 3. Удаление задачи (soft-delete)
export const softDeleteTask = async (id: string) => {
    const now = Date.now();

    await db.tasks.update(id, { deletedAt: now, updatedAt: now });
};

// 4. Создание заметки
export const createNote = async (noteData: Omit<Note, 'id' | 'updatedAt' | 'deletedAt'>) => {
    const now = Date.now();
    const newNote: Note = {
        ...noteData,
        id: generateId(),
        updatedAt: now,
    };

    await db.notes.add(newNote);

    return newNote;
};

// 5. Обновление заметки
export const updateNote = async (id: string, changes: Partial<Note>) => {
    const now = Date.now();

    await db.notes.update(id, { ...changes, updatedAt: now });
};

// 6. Удаление заметки (soft-delete)
export const softDeleteNote = async (id: string) => {
    const now = Date.now();

    await db.notes.update(id, { deletedAt: now, updatedAt: now });
};