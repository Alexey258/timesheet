import { useState, useEffect, useRef } from 'react';
import { db, type Task } from '../db/schema';
import { updateTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';
import { supabase } from '../sync/supabaseClient';
import { GlassCard } from './GlassCard';
import { AlertTriangle, Trash2, Upload, X } from 'lucide-react';

interface TaskEditModalProps {
    task: Task | null;
    isOpen: boolean;
    onClose: () => void;
    onDelete?: () => void;
}

export default function TaskEditModal({ task, isOpen, onClose, onDelete }: TaskEditModalProps) {
    const [title, setTitle] = useState('');
    const [notes, setNotes] = useState('');
    const [pomodoroPlan, setPomodoroPlan] = useState(1);
    const [priority, setPriority] = useState<'low' | 'med' | 'high'>('med');
    const [imageUrls, setImageUrls] = useState<string[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    useEffect(() => {
        if (task) {
            setTitle(task.title);
            setPomodoroPlan(task.pomodoroPlan ?? 1);
            setPriority(task.priority || 'med');
            setImageUrls(task.imageUrls || []);
            db.notes.where('taskId').equals(task.id).first().then(note => setNotes(note?.content || ''));
            setShowDeleteConfirm(false);
        }
    }, [task]);

    if (!isOpen || !task) return null;

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsUploading(true);
        try {
            const fileExt = file.name.split('.').pop();
            const fileName = `${Date.now()}.${fileExt}`;
            const { error } = await supabase.storage.from('task-images').upload(fileName, file);
            if (error) throw error;
            const { data } = supabase.storage.from('task-images').getPublicUrl(fileName);
            setImageUrls(prev => [...prev, data.publicUrl]);
        } catch (err) {
            alert("Ошибка загрузки фото");
        } finally {
            setIsUploading(false);
        }
    };

    const handleSave = async () => {
        await updateTask(task.id, { title, pomodoroPlan, priority, imageUrls });

        const existingNote = await db.notes.where('taskId').equals(task.id).first();
        if (existingNote) {
            await db.notes.update(existingNote.id, { content: notes, updatedAt: Date.now() });
        } else if (notes.trim()) {
            await db.notes.add({
                id: crypto.randomUUID(), title, content: notes,
                x: 50, y: 50, color: 'bg-yellow-100 border-yellow-300',
                taskId: task.id, updatedAt: Date.now(),
            });
        }
        syncData().catch(console.error);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
            {showDeleteConfirm ? (
                <GlassCard className="max-w-sm w-full p-6 text-center animate-in zoom-in-95">
                    <Trash2 className="w-12 h-12 text-red-500 mx-auto mb-4" />
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Удалить задачу?</h3>
                    <div className="flex gap-3 mt-6">
                        <button onClick={() => setShowDeleteConfirm(false)} className="flex-1 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl font-medium">Отмена</button>
                        <button onClick={() => { if (onDelete) onDelete(); onClose(); }} className="flex-1 py-2 bg-red-600 text-white rounded-xl font-medium">Удалить</button>
                    </div>
                </GlassCard>
            ) : (
                <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-lg w-full shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto custom-scrollbar">
                    <div className="flex justify-between items-start mb-4">
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white break-words pr-4">Редактировать задачу</h2>
                        {onDelete && (
                            <button onClick={() => setShowDeleteConfirm(true)} className="text-slate-400 hover:text-red-500 transition-colors p-1" title="Удалить задачу">
                                <Trash2 className="w-5 h-5" />
                            </button>
                        )}
                    </div>

                    <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-4 py-2 mb-3 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-medium" />

                    <div className="flex gap-3 mb-3">
                        <div className="flex-1">
                            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">План помидоров</label>
                            <select value={pomodoroPlan} onChange={(e) => setPomodoroPlan(Number(e.target.value))} className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                                <option value={0}>Без таймера</option>
                                <option value={1}>1 🍅</option>
                                <option value={2}>2 🍅</option>
                                <option value={3}>3 🍅</option>
                            </select>
                        </div>
                        <div className="flex-1">
                            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Приоритет</label>
                            <select value={priority} onChange={(e) => setPriority(e.target.value as any)} className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                                <option value="low">Низкий</option>
                                <option value="med">Средний</option>
                                <option value="high">Высокий</option>
                            </select>
                        </div>
                    </div>

                    <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Заметка..." rows={4} className="w-full px-4 py-2 mb-4 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm resize-none" />

                    <div className="mb-6">
                        <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Фотографии</label>
                        <div className="flex flex-wrap gap-2 mb-2">
                            {imageUrls.map((url, idx) => (
                                <div key={idx} className="relative w-20 h-20 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-600 group">
                                    <img src={url} alt="task" className="w-full h-full object-cover" />
                                    <button onClick={() => setImageUrls(prev => prev.filter((_, i) => i !== idx))} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <X className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}
                            <label className="w-20 h-20 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-600 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                                <Upload className="w-5 h-5 text-slate-400 mb-1" />
                                <span className="text-[10px] text-slate-500">Добавить</span>
                                <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={isUploading} />
                            </label>
                        </div>
                    </div>

                    <div className="flex gap-3 justify-end">
                        <button onClick={onClose} className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl font-medium transition-colors">Отмена</button>
                        <button onClick={handleSave} className="px-6 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium shadow-sm transition-colors">Сохранить</button>
                    </div>
                </div>
            )}
        </div>
    );
}