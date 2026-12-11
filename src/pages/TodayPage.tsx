import { useState, useRef, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Task } from '../db/schema';
import { createTask, updateTask } from '../db/dbHelpers';
import { useTimerStore } from '../stores/timerStore';
import { syncData } from '../sync/syncEngine';
import { supabase } from '../sync/supabaseClient';
import EditModal from '../components/EditModal';
import TaskEditModal from '../components/TaskEditModal';
import { TaskList } from '../components/TaskList';
import { PageHeader } from '../components/PageHeader';

const EMOJI_LIST = ['🔥', '🚀', '💡', '📚', '💻', '💪', '🎯', '📝', '☕️', '🧘', '🛠', '✅', '⚠️', '❤️', '👍', '🏆', '😀', '😎', '🤔', '😴', '🥳', '🤯', '😤', '🍎', '🍕', '🏃', '🏋️', '🚴'];

export default function TodayPage() {
    const [selectedDate, setSelectedDate] = useState(new Date().toLocaleDateString('sv-SE'));
    const [newTitle, setNewTitle] = useState('');
    const [newNotes, setNewNotes] = useState('');
    const [priority, setPriority] = useState<'low' | 'med' | 'high'>('med');
    const [pomodoroPlan, setPomodoroPlan] = useState<number>(1);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [showEmoji, setShowEmoji] = useState(false);
    const [viewingImage, setViewingImage] = useState<string | null>(null);

    // Состояние для модалки редактирования
    const [editingTask, setEditingTask] = useState<Task | null>(null);

    const [modalConfig, setModalConfig] = useState({
        isOpen: false,
        title: '',
        initialValue: '',
        isDelete: false,
        onSave: (_val: string) => { },
    });

    const { setActiveTaskId, toggleTimer, isRunning, activeTaskId, stopTimer } = useTimerStore();
    const emojiPickerRef = useRef<HTMLDivElement>(null);

    const getDateOptions = () => {
        const today = new Date();
        const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
        const dayAfter = new Date(today); dayAfter.setDate(today.getDate() + 2);
        return [
            { value: today.toLocaleDateString('sv-SE'), label: 'Сегодня' },
            { value: tomorrow.toLocaleDateString('sv-SE'), label: 'Завтра' },
            { value: dayAfter.toLocaleDateString('sv-SE'), label: 'Послезавтра' },
        ];
    };

    const dateOptions = getDateOptions();

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (showEmoji && emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
                setShowEmoji(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [showEmoji]);

    const tasks = useLiveQuery(() => db.tasks.where('date').equals(selectedDate).filter(t => !t.deletedAt).toArray(), [selectedDate]) || [];
    const allNotes = useLiveQuery(() => db.notes.filter(n => !n.deletedAt).toArray()) || [];

    const focusTasks = tasks.filter(t => t.isFocus);
    const otherTasks = tasks.filter(t => !t.isFocus).sort((a, b) => {
        const priorityOrder = { high: 0, med: 1, low: 2 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

    const openDeleteModal = (initialValue: string, onSave: (val: string) => void) => {
        setModalConfig({ isOpen: true, title: 'Подтверждение удаления', initialValue, isDelete: true, onSave });
    };

    const closeModal = () => setModalConfig(prev => ({ ...prev, isOpen: false }));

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

        const newTask = await createTask({
            title: newTitle.trim(),
            date: selectedDate,
            isDone: false,
            priority: priority,
            importance: 'med',
            isFocus: false,
            pomodoroDone: 0,
            pomodoroPlan: pomodoroPlan,
            imageUrl: imageUrl,
        });

        if (newNotes.trim()) {
            await db.notes.add({
                id: crypto.randomUUID(),
                title: newTitle.trim(),
                content: newNotes.trim(),
                x: Math.round(Math.random() * 400),
                y: Math.round(Math.random() * 400),
                color: 'bg-yellow-100 border-yellow-300 dark:bg-yellow-900/40 dark:border-yellow-700',
                taskId: newTask.id,
                updatedAt: Date.now(),
            });
        }

        syncData().catch(console.error);

        setNewTitle('');
        setNewNotes('');
        setPriority('med');
        setPomodoroPlan(1);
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
        if (activeTaskId === task.id && isRunning) {
            stopTimer();
        } else {
            setActiveTaskId(task.id);
            if (!isRunning) toggleTimer();
        }
    };

    const deleteTask = async (id: string, title: string) => {
        openDeleteModal(title, async () => {
            await updateTask(id, { deletedAt: Date.now() });

            const relatedNotes = await db.notes.where('taskId').equals(id).toArray();
            for (const note of relatedNotes) {
                await db.notes.update(note.id, { deletedAt: Date.now(), updatedAt: Date.now() });
            }

            syncData().catch(console.error);
        });
    };

    return (
        <div className="max-w-5xl mx-auto">
            <PageHeader
                title={dateOptions.find(o => o.value === selectedDate)?.label || selectedDate}
                rightContent={
                    <div className="flex bg-slate-200/50 dark:bg-slate-800/50 p-1 rounded-xl transition-colors backdrop-blur-md">
                        {dateOptions.map(option => (
                            <button
                                key={option.value}
                                onClick={() => setSelectedDate(option.value)}
                                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${selectedDate === option.value
                                    ? 'bg-white dark:bg-slate-700 shadow text-slate-900 dark:text-white'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                                    }`}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                }
            />

            <form onSubmit={addTask} className="flex flex-col gap-3 mb-10 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 transition-colors">
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1 flex w-full" ref={emojiPickerRef}>
                        <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Что нужно сделать?" className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 pr-10 text-base sm:text-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500" />
                        <button type="button" onClick={() => setShowEmoji(!showEmoji)} className="absolute right-3 top-1/2 -translate-y-1/2 text-2xl hover:scale-110 transition-transform">😀</button>

                        {showEmoji && (
                            <div className="absolute top-full left-0 mt-2 p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-20 w-72 grid grid-cols-6 gap-1 max-h-64 overflow-y-auto">
                                {EMOJI_LIST.map((emoji, index) => (
                                    <button key={`${emoji}-${index}`} type="button" onClick={() => { setNewTitle(prev => prev + emoji); setShowEmoji(false); }} className="text-2xl hover:bg-slate-100 dark:hover:bg-slate-700 p-1 rounded-lg transition-colors flex items-center justify-center">
                                        {emoji}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                        <select value={priority} onChange={(e) => setPriority(e.target.value as any)} className="px-3 py-3 border border-slate-300 dark:border-slate-600 rounded-xl bg-slate-50 dark:bg-slate-900 font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500/50 outline-none text-sm sm:text-base w-full sm:w-28">
                            <option value="low">Низкий</option>
                            <option value="med">Средний</option>
                            <option value="high">Высокий</option>
                        </select>

                        <select value={pomodoroPlan} onChange={(e) => setPomodoroPlan(Number(e.target.value))} className="px-3 py-3 border border-slate-300 dark:border-slate-600 rounded-xl bg-slate-50 dark:bg-slate-900 font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500/50 outline-none text-sm sm:text-base w-full sm:w-36">
                            <option value={0}>Без таймера</option>
                            <option value={1}>1 🍅</option>
                            <option value={2}>2 🍅</option>
                            <option value={3}>3 🍅</option>
                            <option value={4}>4 🍅</option>
                            <option value={5}>5 🍅</option>
                            <option value={6}>6 🍅</option>
                            <option value={8}>8 🍅</option>
                        </select>

                        <button type="submit" disabled={isUploading} className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 disabled:bg-indigo-400 shadow-sm transition-colors whitespace-nowrap text-sm sm:text-base w-full sm:w-auto">
                            {isUploading ? 'Загрузка...' : 'Добавить'}
                        </button>
                    </div>
                </div>

                <textarea value={newNotes} onChange={(e) => setNewNotes(e.target.value)} placeholder="Добавить заметку (появится на доске заметок)" rows={2} className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 resize-none" />

                <div className="flex items-center gap-4">
                    <label className="cursor-pointer flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 bg-slate-50 dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-slate-800 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors">
                        <span>🖼️</span>
                        {imageFile ? 'Фото выбрано' : 'Прикрепить фото'}
                        <input id="file-upload" type="file" accept="image/*" className="hidden" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
                    </label>
                    {imageFile && (
                        <button type="button" onClick={() => { setImageFile(null); const fileInput = document.getElementById('file-upload') as HTMLInputElement; if (fileInput) fileInput.value = ''; }} className="text-xs text-red-500 hover:text-red-700">Убрать фото</button>
                    )}
                </div>
            </form>

            {tasks.length === 0 ? (
                <div className="text-center py-20 bg-white/50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 border-dashed transition-colors bg-dots">
                    <p className="text-slate-400 dark:text-slate-500 text-lg">На этот день задач нет. Самое время отдохнуть! ☕️</p>
                </div>
            ) : (
                // Оборачиваем TaskList в контейнер, чтобы клики по задачам открывали модалку
                <div onClick={() => { }}>
                    <TaskList
                        focusTasks={focusTasks}
                        otherTasks={otherTasks}
                        allNotes={allNotes}
                        activeTaskId={activeTaskId}
                        isRunning={isRunning}
                        toggleTask={toggleTask}
                        toggleFocus={toggleFocus}
                        startPomodoro={startPomodoro}
                        setEditingTask={setEditingTask} // <--- ПЕРЕДАЕМ ФУНКЦИЮ ДЛЯ ОТКРЫТИЯ МОДАЛКИ
                        deleteTask={deleteTask}
                        setViewingImage={setViewingImage}
                    />
                </div>
            )}

            {viewingImage && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/90 p-4 backdrop-blur-sm cursor-zoom-out" onClick={() => setViewingImage(null)}>
                    <img src={viewingImage} alt="Просмотр" className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl cursor-default" onClick={(e) => e.stopPropagation()} />
                    <button onClick={() => setViewingImage(null)} className="absolute top-6 right-8 text-white/70 hover:text-white text-5xl transition-colors">&times;</button>
                </div>
            )}

            <EditModal isOpen={modalConfig.isOpen} title={modalConfig.title} initialValue={modalConfig.initialValue} isDelete={modalConfig.isDelete} onSave={modalConfig.onSave} onClose={closeModal} />

            {/* МОДАЛКА РЕДАКТИРОВАНИЯ */}
            <TaskEditModal
                task={editingTask}
                isOpen={!!editingTask}
                onClose={() => setEditingTask(null)}
            />
        </div>
    );
}