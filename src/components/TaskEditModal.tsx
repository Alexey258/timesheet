import { useState, useEffect, useRef } from 'react';
import { db, type Task } from '../db/schema';
import { updateTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';
import { GlassCard } from './GlassCard';
import { AlertTriangle, Trash2 } from 'lucide-react';

interface TaskEditModalProps {
    task: Task | null;
    isOpen: boolean;
    onClose: () => void;
    onDelete?: () => void; // Опциональный проп для удаления
}

export default function TaskEditModal({ task, isOpen, onClose, onDelete }: TaskEditModalProps) {
    const [title, setTitle] = useState('');
    const [notes, setNotes] = useState('');
    const [pomodoroPlan, setPomodoroPlan] = useState(1);
    const [showConfirm, setShowConfirm] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    const [initialTitle, setInitialTitle] = useState('');
    const [initialNotes, setInitialNotes] = useState('');
    const [initialPlan, setInitialPlan] = useState(1);

    const modalRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (task) {
            setTitle(task.title);
            setPomodoroPlan(task.pomodoroPlan ?? 1);
            db.notes.where('taskId').equals(task.id).first().then(note => {
                const n = note?.content || '';
                setNotes(n);
                setInitialNotes(n);
            });
            setInitialTitle(task.title);
            setInitialPlan(task.pomodoroPlan ?? 1);
            setShowConfirm(false);
            setShowDeleteConfirm(false);
        }
    }, [task]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
                attemptClose();
            }
        };
        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside);
        }
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [isOpen, title, notes, pomodoroPlan]);

    const attemptClose = () => {
        const hasChanges = title !== initialTitle || notes !== initialNotes || pomodoroPlan !== initialPlan;
        if (hasChanges) {
            setShowConfirm(true);
        } else {
            onClose();
        }
    };

    if (!isOpen || !task) return null;

    const handleSave = async () => {
        await updateTask(task.id, { title, pomodoroPlan });

        const existingNote = await db.notes.where('taskId').equals(task.id).first();
        if (existingNote) {
            await db.notes.update(existingNote.id, { content: notes, updatedAt: Date.now() });
        } else if (notes.trim()) {
            await db.notes.add({
                id: crypto.randomUUID(), title: title, content: notes,
                x: Math.round(Math.random() * 400), y: Math.round(Math.random() * 400),
                color: 'bg-yellow-100 border-yellow-300 dark:bg-yellow-900/40 dark:border-yellow-700',
                taskId: task.id, updatedAt: Date.now(),
            });
        }
        syncData().catch(console.error);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
            {/* Окно подтверждения закрытия */}
            {showConfirm ? (
                <GlassCard className="max-w-sm w-full p-6 text-center animate-in zoom-in-95">
                    <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Закрыть без сохранения?</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Вы изменили данные. Если закроете сейчас, изменения потеряются.</p>
                    <div className="flex gap-3">
                        <button onClick={() => setShowConfirm(false)} className="flex-1 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">Отмена</button>
                        <button onClick={onClose} className="flex-1 py-2 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 transition-colors">Закрыть</button>
                    </div>
                </GlassCard>
            ) : showDeleteConfirm ? (
                <GlassCard className="max-w-sm w-full p-6 text-center animate-in zoom-in-95">
                    <Trash2 className="w-12 h-12 text-red-500 mx-auto mb-4" />
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Удалить задачу?</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Это действие нельзя отменить.</p>
                    <div className="flex gap-3">
                        <button onClick={() => setShowDeleteConfirm(false)} className="flex-1 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">Отмена</button>
                        <button onClick={() => { if (onDelete) onDelete(); onClose(); }} className="flex-1 py-2 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 transition-colors">Удалить</button>
                    </div>
                </GlassCard>
            ) : (
                <div ref={modalRef} className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-lg w-full shadow-2xl animate-in zoom-in-95 duration-200">
                    <div className="flex justify-between items-start mb-4">
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white break-words pr-4">Редактировать задачу</h2>
                        {onDelete && (
                            <button onClick={() => setShowDeleteConfirm(true)} className="text-slate-400 hover:text-red-500 transition-colors p-1" title="Удалить задачу">
                                <Trash2 className="w-5 h-5" />
                            </button>
                        )}
                    </div>

                    <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Название" className="w-full px-4 py-2 mb-3 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-medium" />

                    <div className="mb-3">
                        <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">План помидоров</label>
                        <select value={pomodoroPlan} onChange={(e) => setPomodoroPlan(Number(e.target.value))} className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/50">
                            <option value={0}>Без таймера (0)</option>
                            <option value={1}>1 🍅</option>
                            <option value={2}>2 🍅</option>
                            <option value={3}>3 🍅</option>
                            <option value={4}>4 🍅</option>
                            <option value={5}>5 🍅</option>
                            <option value={6}>6 🍅</option>
                            <option value={8}>8 🍅</option>
                        </select>
                    </div>

                    <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Заметка (появится на доске заметок)" rows={4} className="w-full px-4 py-2 mb-6 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm resize-none" />

                    <div className="flex gap-3 justify-end">
                        <button onClick={attemptClose} className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl font-medium transition-colors">Отмена</button>
                        <button onClick={handleSave} className="px-6 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium shadow-sm transition-colors">Сохранить</button>
                    </div>
                </div>
            )}
        </div>
    );
}