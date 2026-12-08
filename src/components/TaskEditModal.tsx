import { useState, useEffect } from 'react';
import { db, type Task } from '../db/schema';
import { updateTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';

interface TaskEditModalProps {
    task: Task | null;
    isOpen: boolean;
    onClose: () => void;
}

export default function TaskEditModal({ task, isOpen, onClose }: TaskEditModalProps) {
    const [title, setTitle] = useState('');
    const [notes, setNotes] = useState('');

    useEffect(() => {
        if (task) {
            setTitle(task.title);
            // Ищем заметку, привязанную к этой задаче
            db.notes.where('taskId').equals(task.id).first().then(note => {
                setNotes(note?.content || '');
            });
        }
    }, [task]);

    if (!isOpen || !task) return null;

    const handleSave = async () => {
        if (!task) return;

        // 1. Обновляем задачу
        await updateTask(task.id, { title });

        // 2. Обновляем или создаем заметку
        const existingNote = await db.notes.where('taskId').equals(task.id).first();
        if (existingNote) {
            await db.notes.update(existingNote.id, { content: notes, updatedAt: Date.now() });
        } else if (notes.trim()) {
            await db.notes.add({
                id: crypto.randomUUID(),
                title: title,
                content: notes,
                x: Math.round(Math.random() * 400),
                y: Math.round(Math.random() * 400),
                color: 'bg-yellow-100 border-yellow-300 dark:bg-yellow-900/40 dark:border-yellow-700',
                taskId: task.id,
                updatedAt: Date.now(),
            });
        }

        syncData().catch(console.error);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-lg w-full shadow-2xl">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Редактировать задачу</h2>

                <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Название"
                    className="w-full px-4 py-2 mb-3 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-medium"
                />

                <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Заметка (появится на доске заметок)"
                    rows={5}
                    className="w-full px-4 py-2 mb-6 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm resize-none"
                />

                <div className="flex gap-3 justify-end">
                    <button onClick={onClose} className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl font-medium">Отмена</button>
                    <button onClick={handleSave} className="px-6 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium">Сохранить</button>
                </div>
            </div>
        </div>
    );
}