import { useState, useRef, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Task } from '../db/schema';
import { createTask, updateTask } from '../db/dbHelpers';
import { useTimerStore } from '../stores/timerStore';
import { syncData } from '../sync/syncEngine';
import { supabase } from '../sync/supabaseClient';

const EMOJI_LIST = ['🔥', '🚀', '💡', '📚', '💻', '💪', '🎯', '📝', '☕️', '🧘', '🛠', '✅', '⚠️', '❤️', '👍', '🏆', '😀', '😎', '🤔', '😴', '🥳', '🤯', '😤', '🍎', '🍕', '🏃', '🏋️', '🚴'];

export default function TodayPage() {
    const [newTitle, setNewTitle] = useState('');
    const [newNotes, setNewNotes] = useState(''); // <--- НОВОЕ
    const [priority, setPriority] = useState<'low' | 'med' | 'high'>('med');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [showEmoji, setShowEmoji] = useState(false);
    const [viewingImage, setViewingImage] = useState<string | null>(null);

    const { setActiveTaskId, toggleTimer, isRunning, activeTaskId } = useTimerStore();
    const emojiPickerRef = useRef<HTMLDivElement>(null);

    const today = new Date().toLocaleDateString('sv-SE');

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (showEmoji && emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
                setShowEmoji(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [showEmoji]);

    const tasks = useLiveQuery(
        () => db.tasks.where('date').equals(today).filter(t => !t.deletedAt).toArray()
    ) || [];

    const focusTasks = tasks.filter(t => t.isFocus);
    const otherTasks = tasks.filter(t => !t.isFocus);

    const uploadImage = async (file: File): Promise<string | null> => {
        try {
            setIsUploading(true);
            const fileExt = file.name.split('.').pop();
            const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
            const { error: uploadError } = await supabase.storage.from('task-images').upload(fileName, file);
            if (uploadError) throw uploadError;
            const { data } = supabase.storage.from('task-images').getPublicUrl(fileName);
            return data.publicUrl;
        } catch (error) {
            console.error("Ошибка загрузки картинки:", error);
            alert("Не удалось загрузить картинку.");
            return null;
        } finally {
            setIsUploading(false);
        }
    };

    const addTask = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim()) return;

        let imageUrl = undefined;
        if (imageFile) {
            const url = await uploadImage(imageFile);
            if (url) imageUrl = url;
        }

        await createTask({
            title: newTitle.trim(),
            date: today,
            isDone: false,
            priority: priority,
            importance: 'med',
            isFocus: false,
            pomodoroDone: 0,
            pomodoroPlan: 1,
            imageUrl: imageUrl,
            notes: newNotes.trim() || undefined, // <--- ПЕРЕДАЕМ ЗАМЕТКУ
        });

        syncData().catch(console.error);
        setNewTitle('');
        setNewNotes(''); // <--- ОЧИЩАЕМ
        setPriority('med');
        setImageFile(null);
        setShowEmoji(false);
        const fileInput = document.getElementById('file-upload') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
    };

    const toggleTask = async (task: Task) => {
        await updateTask(task.id, { isDone: !task.isDone });
        syncData().catch(console.error);
    };

    const toggleFocus = async (task: Task) => {
        const currentFocusCount = tasks.filter(t => t.isFocus && !t.isDone).length;
        if (!task.isFocus && currentFocusCount >= 3) {
            alert("Нельзя выбрать больше 3 фокусных задач на день!");
            return;
        }
        await updateTask(task.id, { isFocus: !task.isFocus });
        syncData().catch(console.error);
    };

    const startPomodoro = (task: Task) => {
        setActiveTaskId(task.id);
        if (!isRunning) toggleTimer();
    };

    const TaskCard = ({ task }: { task: Task }) => (
        <div
            className={`flex flex-col p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm rounded-xl transition-all hover:shadow-md ${task.isDone ? 'opacity-60 bg-slate-50 dark:bg-slate-800/50' : ''} ${task.isFocus ? 'ring-2 ring-indigo-500/50 bg-indigo-50/30 dark:bg-indigo-900/20' : ''
                }`}
        >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1 cursor-pointer" onClick={() => toggleTask(task)}>
                    <input
                        type="checkbox"
                        checked={task.isDone}
                        readOnly
                        className="w-5 h-5 cursor-pointer rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-500 flex-shrink-0"
                    />
                    <div className="flex items-center gap-2">
                        <div className={`w-1.5 h-6 rounded-full flex-shrink-0 ${task.priority === 'high' ? 'bg-red-500' :
                                task.priority === 'med' ? 'bg-amber-500' : 'bg-green-500'
                            }`} />
                        <span className={`text-base sm:text-lg font-medium ${task.isDone ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-800 dark:text-slate-100'}`}>
                            {task.title}
                        </span>
                    </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto mt-2 sm:mt-0 pt-2 sm:pt-0 border-t sm:border-0 border-slate-100 dark:border-slate-700">
                    <div className="flex gap-2">
                        <button
                            onClick={() => toggleFocus(task)}
                            title="Фокус дня"
                            className={`text-xl transition-all ${task.isFocus ? 'opacity-100 scale-110 drop-shadow-md' : 'opacity-20 hover:opacity-100 hover:scale-110'}`}
                        >
                            🎯
                        </button>
                        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded-md text-sm text-slate-600 dark:text-slate-300 font-medium" title="Помидоры">
                            <span>🍅</span> {task.pomodoroDone || 0} / {task.pomodoroPlan || 1}
                        </div>
                        {task.totalTimeMin ? (
                            <div className="flex items-center gap-1 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-1 rounded-md text-sm text-indigo-600 dark:text-indigo-300 font-medium" title="Потрачено времени">
                                <span>⏱</span> {task.totalTimeMin} мин
                            </div>
                        ) : null}
                    </div>
                    <button
                        onClick={() => startPomodoro(task)}
                        className={`px-3 py-1.5 text-sm rounded-lg font-medium transition-colors ${activeTaskId === task.id && isRunning
                                ? 'bg-red-500 text-white shadow-inner'
                                : 'bg-indigo-50 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/70'
                            }`}
                    >
                        {activeTaskId === task.id && isRunning ? 'Стоп' : '▶ В работу'}
                    </button>
                </div>
            </div>

            {/* Вывод заметки */}
            {task.notes && (
                <div className="mt-3 p-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700 rounded-lg text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                    📝 {task.notes}
                </div>
            )}

            {task.imageUrl && (
                <div className="mt-4">
                    <div onClick={() => setViewingImage(task.imageUrl!)} className="inline-block group cursor-zoom-in">
                        <img
                            src={task.imageUrl}
                            alt="Фото"
                            className="max-h-40 rounded-lg border border-slate-200 dark:border-slate-600 object-cover group-hover:opacity-90 transition-opacity"
                        />
                    </div>
                </div>
            )}
        </div>
    );

    return (
        <div className="max-w-3xl mx-auto">
            <h1 className="text-2xl md:text-3xl font-bold mb-6 text-slate-900 dark:text-white">Сегодня</h1>

            <form onSubmit={addTask} className="flex flex-col gap-3 mb-10 bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 transition-colors">
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1 flex w-full" ref={emojiPickerRef}>
                        <input
                            type="text"
                            value={newTitle}
                            onChange={(e) => setNewTitle(e.target.value)}
                            placeholder="Что нужно сделать?"
                            className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 pr-10 text-base sm:text-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
                        />
                        <button
                            type="button"
                            onClick={() => setShowEmoji(!showEmoji)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-2xl hover:scale-110 transition-transform"
                        >
                            😀
                        </button>

                        {showEmoji && (
                            <div className="absolute top-full left-0 mt-2 p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-20 w-72 grid grid-cols-6 gap-1 max-h-64 overflow-y-auto">
                                {EMOJI_LIST.map((emoji, index) => (
                                    <button
                                        key={`${emoji}-${index}`}
                                        type="button"
                                        onClick={() => { setNewTitle(prev => prev + emoji); setShowEmoji(false); }}
                                        className="text-2xl hover:bg-slate-100 dark:hover:bg-slate-700 p-1 rounded-lg transition-colors flex items-center justify-center"
                                    >
                                        {emoji}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                        <select
                            value={priority}
                            onChange={(e) => setPriority(e.target.value as any)}
                            className="px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-xl bg-slate-50 dark:bg-slate-900 font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500/50 outline-none text-sm sm:text-base w-full sm:w-36"
                        >
                            <option value="low">Низкий</option>
                            <option value="med">Средний</option>
                            <option value="high">Высокий</option>
                        </select>

                        <button
                            type="submit"
                            disabled={isUploading}
                            className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 disabled:bg-indigo-400 shadow-sm transition-colors whitespace-nowrap text-sm sm:text-base w-full sm:w-auto"
                        >
                            {isUploading ? 'Загрузка...' : 'Добавить'}
                        </button>
                    </div>
                </div>

                {/* Поле для заметки */}
                <textarea
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    placeholder="Добавить заметку (необязательно)"
                    rows={2}
                    className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 resize-none"
                />

                <div className="flex items-center gap-4">
                    <label className="cursor-pointer flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 bg-slate-50 dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-slate-800 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors">
                        <span>🖼️</span>
                        {imageFile ? 'Фото выбрано' : 'Прикрепить фото'}
                        <input id="file-upload" type="file" accept="image/*" className="hidden" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
                    </label>

                    {imageFile && (
                        <button type="button" onClick={() => {
                            setImageFile(null);
                            const fileInput = document.getElementById('file-upload') as HTMLInputElement;
                            if (fileInput) fileInput.value = '';
                        }} className="text-xs text-red-500 hover:text-red-700">
                            Убрать фото
                        </button>
                    )}
                </div>
            </form>

            {tasks.length === 0 ? (
                <div className="text-center py-20 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 border-dashed transition-colors">
                    <p className="text-slate-400 dark:text-slate-500 text-lg">На сегодня задач нет. Самое время отдохнуть! ☕️</p>
                </div>
            ) : (
                <div className="space-y-8">
                    {focusTasks.length > 0 && (
                        <div>
                            <h2 className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                                <span>🎯</span> Фокус дня
                            </h2>
                            <div className="space-y-3">
                                {focusTasks.map(task => <TaskCard key={task.id} task={task} />)}
                            </div>
                        </div>
                    )}

                    {otherTasks.length > 0 && (
                        <div>
                            <h2 className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Другие задачи</h2>
                            <div className="space-y-3">
                                {otherTasks.map(task => <TaskCard key={task.id} task={task} />)}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {viewingImage && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/90 p-4 backdrop-blur-sm cursor-zoom-out" onClick={() => setViewingImage(null)}>
                    <img src={viewingImage} alt="Просмотр" className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl cursor-default" onClick={(e) => e.stopPropagation()} />
                    <button onClick={() => setViewingImage(null)} className="absolute top-6 right-8 text-white/70 hover:text-white text-5xl transition-colors">&times;</button>
                </div>
            )}
        </div>
    );
}