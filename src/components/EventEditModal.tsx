import { useState, useEffect, useRef } from 'react';
import { db, type Event } from '../db/schema';
import { syncData } from '../sync/syncEngine';
import { GlassCard } from './GlassCard';
import { Trash2, FileText } from 'lucide-react';

interface EventEditModalProps {
    event: Event | null;
    isOpen: boolean;
    onClose: () => void;
    onDelete?: (id: string) => void;
}

export default function EventEditModal({ event, isOpen, onClose, onDelete }: EventEditModalProps) {
    const [title, setTitle] = useState('');
    const [time, setTime] = useState('12:00');
    const [noteContent, setNoteContent] = useState('');
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const modalRef = useRef<HTMLDivElement>(null);

    // Загружаем данные события и связанную заметку
    useEffect(() => {
        if (event) {
            setTitle(event.title);
            setTime(event.time || '12:00');
            setShowDeleteConfirm(false);

            // Ищем заметку, привязанную к событию
            db.notes.where('eventId').equals(event.id).first().then(note => {
                setNoteContent(note?.content || '');
            });
        }
    }, [event]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
                onClose();
            }
        };
        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside);
        }
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [isOpen, onClose]);

    if (!isOpen || !event) return null;

    const handleSave = async () => {
        if (!title.trim()) return;

        // 1. Обновляем само событие
        await db.events.update(event.id, { title: title.trim(), time, updatedAt: Date.now() });

        // 2. Обновляем или создаем заметку
        const existingNote = await db.notes.where('eventId').equals(event.id).first();
        if (existingNote) {
            await db.notes.update(existingNote.id, { content: noteContent, updatedAt: Date.now() });
        } else if (noteContent.trim()) {
            await db.notes.add({
                id: crypto.randomUUID(),
                title: title.trim(),
                content: noteContent,
                x: 50, y: 50, // Позиция по умолчанию на доске
                color: 'bg-orange-100 border-orange-300 dark:bg-orange-900/40 dark:border-orange-700',
                eventId: event.id,
                updatedAt: Date.now(),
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
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Удалить событие?</h3>
                    <div className="flex gap-3 mt-6">
                        <button onClick={() => setShowDeleteConfirm(false)} className="flex-1 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl font-medium">Отмена</button>
                        <button onClick={() => { if (onDelete) onDelete(event.id); onClose(); }} className="flex-1 py-2 bg-red-600 text-white rounded-xl font-medium">Удалить</button>
                    </div>
                </GlassCard>
            ) : (
                <div ref={modalRef} className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-lg w-full shadow-2xl animate-in zoom-in-95 duration-200">
                    <div className="flex justify-between items-start mb-4">
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white break-words pr-4">Редактировать событие</h2>
                        {onDelete && (
                            <button onClick={() => setShowDeleteConfirm(true)} className="text-slate-400 hover:text-red-500 transition-colors p-1" title="Удалить событие">
                                <Trash2 className="w-5 h-5" />
                            </button>
                        )}
                    </div>

                    <div className="flex gap-3 mb-3">
                        <div className="w-1/3">
                            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Время</label>
                            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />
                        </div>
                        <div className="flex-1">
                            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Название</label>
                            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Название события" className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-medium" />
                        </div>
                    </div>

                    {/* БЛОК ЗАМЕТКИ */}
                    <div className="mb-4">
                        <label className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                            <FileText className="w-3.5 h-3.5" /> Заметка к событию
                        </label>
                        <textarea
                            value={noteContent}
                            onChange={(e) => setNoteContent(e.target.value)}
                            placeholder="Добавьте детали, ссылку или комментарий..."
                            rows={4}
                            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm resize-none"
                        />
                    </div>

                    <div className="flex gap-3 justify-end mt-6">
                        <button onClick={onClose} className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl font-medium transition-colors">Отмена</button>
                        <button onClick={handleSave} className="px-6 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium shadow-sm transition-colors">Сохранить</button>
                    </div>
                </div>
            )}
        </div>
    );
}