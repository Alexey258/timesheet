import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Task, type Event } from '../db/schema';
import { createTask, updateTask } from '../db/dbHelpers';
import { useTimerStore } from '../stores/timerStore';
import { scheduleSync } from '../sync/syncEngine';
import { supabase } from '../sync/supabaseClient';
import EditModal from '../components/EditModal';
import TaskEditModal from '../components/TaskEditModal';
import EventEditModal from '../components/EventEditModal';
import { TaskList } from '../components/TaskList';
import { PageHeader } from '../components/PageHeader';
import { GlassCard } from '../components/GlassCard';
import Toast from '../components/Toast';
import { useHotkey } from '../hooks/useHotkey';
import { FileText, Search, ListTodo, CalendarDays, Plus, X, ChevronDown, ChevronUp } from 'lucide-react';

const EMOJI_LIST = ['🔥', '🚀', '💡', '📚', '💻', '💪', '🎯', '📝', '☕️', '🧘', '🛠', '✅', '⚠️', '❤️', '👍', '🏆', '😀', '😎', '🤔', '😴', '🥳', '🤯', '😤', '🍎', '🍕', '🏃', '🏋️', '🚴'];

const MAX_TITLE_LENGTH = 200;

function validateTitle(title: string): string | null {
    const trimmed = title.trim();
    if (!trimmed) return 'Введите название';
    if (trimmed.length > MAX_TITLE_LENGTH) return `Название не должно превышать ${MAX_TITLE_LENGTH} символов`;
    return null;
}

type ViewMode = 'tasks' | 'events';

export default function TodayPage() {
    const [viewMode, setViewMode] = useState<ViewMode>('tasks');
    const [selectedDate, setSelectedDate] = useState(new Date().toLocaleDateString('sv-SE'));
    const [newTitle, setNewTitle] = useState('');
    const [newNotes, setNewNotes] = useState('');
    const [priority, setPriority] = useState<'low' | 'med' | 'high'>('med');
    const [pomodoroPlan, setPomodoroPlan] = useState<number>(1);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [showEmoji, setShowEmoji] = useState(false);
    const [viewingImage, setViewingImage] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [isFormOpen, setIsFormOpen] = useState(false);

    const [taskTitleError, setTaskTitleError] = useState<string | null>(null);
    const [eventTitleError, setEventTitleError] = useState<string | null>(null);

    const [editingTask, setEditingTask] = useState<Task | null>(null);
    const [editingEvent, setEditingEvent] = useState<Event | null>(null);

    const [modalConfig, setModalConfig] = useState({
        isOpen: false, title: '', initialValue: '', isDelete: false, onSave: (_val: string) => { },
    });

    const { setActiveTaskId, toggleTimer, isRunning, activeTaskId, stopTimer } = useTimerStore();
    const emojiPickerRef = useRef<HTMLDivElement>(null);
    const titleInputRef = useRef<HTMLInputElement>(null);

    const [newEventTitle, setNewEventTitle] = useState('');
    const [newEventTime, setNewEventTime] = useState('12:00');
    const [newEventNote, setNewEventNote] = useState('');

    const [toast, setToast] = useState({ visible: false, message: '', onUndo: undefined as (() => void) | undefined });

    const location = useLocation();
    const navigate = useNavigate();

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

    useHotkey('1', () => setSelectedDate(dateOptions[0].value));
    useHotkey('2', () => setSelectedDate(dateOptions[1].value));
    useHotkey('3', () => setSelectedDate(dateOptions[2].value));

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (showEmoji && emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
                setShowEmoji(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [showEmoji]);

    const tasksQuery = useLiveQuery(() => db.tasks.where('date').equals(selectedDate).filter(t => !t.deletedAt).toArray(), [selectedDate]);
    const tasks = tasksQuery || [];
    const isTasksLoading = tasksQuery === undefined;

    const allNotes = useLiveQuery(() => db.notes.filter(n => !n.deletedAt).toArray()) || [];
    const dayEvents = useLiveQuery(
        () => db.events.where('date').equals(selectedDate).filter(e => !e.deletedAt).toArray(),
        [selectedDate]
    ) || [];

    useEffect(() => {
        const state = location.state as { editTaskId?: string; editEventId?: string } | null;
        if (!state) return;

        if (state.editTaskId) {
            const task = tasks.find(t => t.id === state.editTaskId);
            if (task) setEditingTask(task);
        }
        if (state.editEventId) {
            const event = dayEvents.find(e => e.id === state.editEventId);
            if (event) setEditingEvent(event);
        }
        navigate(location.pathname, { replace: true, state: null });
    }, [location.state, tasks, dayEvents, navigate, location.pathname]);

    const filteredTasks = tasks.filter(t => t.title.toLowerCase().includes(searchQuery.toLowerCase()));
    const filteredEvents = dayEvents.filter(e => e.title.toLowerCase().includes(searchQuery.toLowerCase()));

    const focusTasks = filteredTasks.filter(t => t.isFocus);
    const otherTasks = filteredTasks.filter(t => !t.isFocus).sort((a, b) => {
        const priorityOrder = { high: 0, med: 1, low: 2 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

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
        const error = validateTitle(newTitle);
        if (error) {
            setTaskTitleError(error);
            return;
        }
        setTaskTitleError(null);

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
            imageUrls: imageUrl ? [imageUrl] : [],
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

        scheduleSync();

        setNewTitle('');
        setNewNotes('');
        setPriority('med');
        setPomodoroPlan(1);
        setImageFile(null);
        setShowEmoji(false);
        setIsFormOpen(false);
        const fileInput = document.getElementById('file-upload') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
        titleInputRef.current?.focus();
    };

    const addEvent = async (e: React.FormEvent) => {
        e.preventDefault();
        const error = validateTitle(newEventTitle);
        if (error) {
            setEventTitleError(error);
            return;
        }
        setEventTitleError(null);

        const eventId = crypto.randomUUID();
        await db.events.add({
            id: eventId,
            title: newEventTitle.trim(),
            date: selectedDate,
            time: newEventTime,
            updatedAt: Date.now(),
        });

        if (newEventNote.trim()) {
            await db.notes.add({
                id: crypto.randomUUID(),
                title: newEventTitle.trim(),
                content: newEventNote.trim(),
                x: Math.round(Math.random() * 400),
                y: Math.round(Math.random() * 400),
                color: 'bg-orange-100 border-orange-300 dark:bg-orange-900/40 dark:border-orange-700',
                eventId: eventId,
                updatedAt: Date.now(),
            });
        }

        scheduleSync();
        setNewEventTitle('');
        setNewEventTime('12:00');
        setNewEventNote('');
        setIsFormOpen(false);
    };

    const toggleTask = async (task: Task) => {
        await updateTask(task.id, { isDone: !task.isDone });
        scheduleSync();
    };

    const toggleFocus = async (task: Task) => {
        const currentFocusCount = tasks.filter(t => t.isFocus && !t.isDone).length;
        if (!task.isFocus && currentFocusCount >= 3) {
            alert("Нельзя выбрать больше 3 фокусных задач на день!");
            return;
        }
        await updateTask(task.id, { isFocus: !task.isFocus });
        scheduleSync();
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
        await updateTask(id, { deletedAt: Date.now() });
        const relatedNotes = await db.notes.where('taskId').equals(id).toArray();
        for (const note of relatedNotes) {
            await db.notes.update(note.id, { deletedAt: Date.now(), updatedAt: Date.now() });
        }
        scheduleSync();

        setToast({
            visible: true,
            message: `Задача "${title}" удалена`,
            onUndo: async () => {
                await db.tasks.update(id, { deletedAt: undefined, updatedAt: Date.now() });
                for (const note of relatedNotes) {
                    await db.notes.update(note.id, { deletedAt: undefined, updatedAt: Date.now() });
                }
                scheduleSync();
                setToast({ visible: false, message: '', onUndo: undefined });
            }
        });
    };

    const deleteEvent = async (id: string) => {
        await db.events.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
        scheduleSync();
    };

    return (
        <div className="max-w-5xl mx-auto min-h-[calc(100vh-100px)] flex flex-col">
            <PageHeader
                title={dateOptions.find(o => o.value === selectedDate)?.label || selectedDate}
                rightContent={
                    <div className="flex bg-slate-200/50 dark:bg-slate-800/50 p-1 rounded-xl transition-colors backdrop-blur-md overflow-x-auto no-scrollbar max-w-full">
                        {dateOptions.map(option => (
                            <button
                                key={option.value}
                                onClick={() => setSelectedDate(option.value)}
                                className={`px-2 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${selectedDate === option.value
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

            <div className="flex bg-slate-200/50 dark:bg-slate-800/50 p-1 rounded-xl mb-4 w-fit mx-auto flex-shrink-0">
                <button
                    onClick={() => setViewMode('tasks')}
                    className={`flex items-center gap-2 px-4 sm:px-6 py-2 rounded-lg text-sm font-semibold transition-all ${viewMode === 'tasks' ? 'bg-white dark:bg-slate-700 shadow text-indigo-600 dark:text-indigo-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}
                >
                    <ListTodo className="w-4 h-4" /> Задачи
                </button>
                <button
                    onClick={() => setViewMode('events')}
                    className={`flex items-center gap-2 px-4 sm:px-6 py-2 rounded-lg text-sm font-semibold transition-all ${viewMode === 'events' ? 'bg-white dark:bg-slate-700 shadow text-orange-600 dark:text-orange-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}
                >
                    <CalendarDays className="w-4 h-4" /> События
                </button>
            </div>

            {/* Кнопка-переключатель формы на мобиле */}
            <div className="md:hidden mb-3">
                <button
                    onClick={() => setIsFormOpen(!isFormOpen)}
                    aria-expanded={isFormOpen}
                    className="w-full flex items-center justify-between px-4 py-3 bg-indigo-600 text-white rounded-xl font-semibold shadow-sm hover:bg-indigo-700 transition-colors"
                >
                    <span className="flex items-center gap-2">
                        <Plus className="w-4 h-4" />
                        {viewMode === 'tasks' ? 'Добавить задачу' : 'Добавить событие'}
                    </span>
                    {isFormOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
            </div>

            {viewMode === 'tasks' ? (
                <form onSubmit={addTask} className={`${isFormOpen ? 'flex' : 'hidden'} md:flex flex-col gap-3 mb-6 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 transition-colors flex-shrink-0`}>
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1 flex w-full" ref={emojiPickerRef}>
                            <input
                                ref={titleInputRef}
                                type="text"
                                value={newTitle}
                                onChange={(e) => {
                                    setNewTitle(e.target.value);
                                    if (taskTitleError) setTaskTitleError(null);
                                }}
                                aria-invalid={!!taskTitleError}
                                aria-describedby={taskTitleError ? 'task-title-error' : undefined}
                                placeholder="Что нужно сделать?"
                                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 pr-10 text-base sm:text-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 ${taskTitleError ? 'border-red-400 dark:border-red-500 focus:ring-red-500/50' : 'border-slate-300 dark:border-slate-600 focus:ring-indigo-500/50'}`}
                            />
                            <button type="button" onClick={() => setShowEmoji(!showEmoji)} aria-label="Выбрать эмодзи" className="absolute right-3 top-1/2 -translate-y-1/2 text-2xl hover:scale-110 transition-transform">😀</button>

                            {showEmoji && (
                                <div className="absolute top-full left-0 mt-2 p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-20 w-72 grid grid-cols-6 gap-1 max-h-64 overflow-y-auto">
                                    {EMOJI_LIST.map((emoji, index) => (
                                        <button key={`${emoji}-${index}`} type="button" onClick={() => { setNewTitle(prev => prev + emoji); setShowEmoji(false); }} className="text-2xl hover:bg-slate-100 dark:hover:bg-slate-700 p-1 rounded-lg transition-colors flex items-center justify-center">
                                            {emoji}
                                        </button>
                                    ))}
                                </div>
                            )}
                            {newTitle.length > 150 && (
                                <span className={`absolute -bottom-5 right-2 text-[10px] ${newTitle.length > MAX_TITLE_LENGTH ? 'text-red-500' : 'text-slate-400'}`}>
                                    {newTitle.length}/{MAX_TITLE_LENGTH}
                                </span>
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

                    {taskTitleError && (
                        <p id="task-title-error" role="alert" className="text-sm text-red-500 dark:text-red-400">
                            {taskTitleError}
                        </p>
                    )}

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
            ) : (
                <GlassCard className={`${isFormOpen ? 'flex' : 'hidden'} md:flex flex-col gap-2 mb-6 p-4 flex-shrink-0`}>
                    <form onSubmit={addEvent} className="flex flex-col gap-2 w-full">
                        <div className="flex flex-col md:flex-row gap-2">
                            <input
                                type="text"
                                value={newEventTitle}
                                onChange={(e) => {
                                    setNewEventTitle(e.target.value);
                                    if (eventTitleError) setEventTitleError(null);
                                }}
                                aria-invalid={!!eventTitleError}
                                aria-describedby={eventTitleError ? 'event-title-error' : undefined}
                                placeholder="Название события..."
                                className={`w-full md:flex-1 px-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 text-sm sm:text-base bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white placeholder-slate-400 backdrop-blur-sm ${eventTitleError ? 'border-red-400 dark:border-red-500 focus:ring-red-500/50' : 'border-slate-300 dark:border-slate-600 focus:ring-orange-500/50'}`}
                            />
                            <div className="flex gap-2 w-full md:w-auto">
                                <input type="time" value={newEventTime} onChange={(e) => setNewEventTime(e.target.value)} className="w-full sm:w-32 px-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm sm:text-base backdrop-blur-sm cursor-pointer" />
                                <button type="submit" className="w-full sm:w-auto px-6 py-2.5 bg-orange-500 text-white rounded-xl hover:bg-orange-600 font-medium text-sm sm:text-base transition-colors whitespace-nowrap shadow-sm flex items-center gap-2 justify-center">
                                    <Plus className="w-4 h-4" /> Добавить
                                </button>
                            </div>
                        </div>
                        {eventTitleError && (
                            <p id="event-title-error" role="alert" className="text-sm text-red-500 dark:text-red-400">
                                {eventTitleError}
                            </p>
                        )}
                        <textarea
                            value={newEventNote}
                            onChange={(e) => setNewEventNote(e.target.value)}
                            placeholder="Заметка к событию (необязательно)"
                            rows={2}
                            className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/50 text-sm bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white placeholder-slate-400 resize-none backdrop-blur-sm"
                        />
                    </form>
                </GlassCard>
            )}

            <div className="relative mb-6 flex-shrink-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none z-10" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={viewMode === 'tasks' ? "Поиск по задачам..." : "Поиск по событиям..."}
                    className="w-full pl-10 pr-10 py-2.5 bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 backdrop-blur-md shadow-sm text-slate-900 dark:text-white placeholder-slate-400 transition-all"
                />
                {searchQuery && (
                    <button
                        onClick={() => setSearchQuery('')}
                        aria-label="Очистить поиск"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 z-10"
                    >
                        <X className="w-4 h-4" />
                    </button>
                )}
            </div>

            <div className="flex-1">
                {viewMode === 'tasks' ? (
                    isTasksLoading ? (
                        <TaskList
                            focusTasks={[]}
                            otherTasks={[]}
                            allNotes={allNotes}
                            activeTaskId={activeTaskId}
                            isRunning={isRunning}
                            toggleTask={toggleTask}
                            toggleFocus={toggleFocus}
                            startPomodoro={startPomodoro}
                            setEditingTask={setEditingTask}
                            deleteTask={deleteTask}
                            setViewingImage={setViewingImage}
                            isLoading={true}
                        />
                    ) : filteredTasks.length === 0 ? (
                        <div className="text-center py-20 bg-white/50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 border-dashed transition-colors bg-dots">
                            <div className="text-6xl mb-4 opacity-80">☕️</div>
                            <p className="text-slate-400 dark:text-slate-500 text-lg">
                                {searchQuery ? 'Ничего не найдено' : 'На этот день задач нет. Самое время отдохнуть!'}
                            </p>
                            {!searchQuery && (
                                <button
                                    onClick={() => { setIsFormOpen(true); titleInputRef.current?.focus(); }}
                                    className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors"
                                >
                                    + Добавить задачу
                                </button>
                            )}
                        </div>
                    ) : (
                        <TaskList
                            focusTasks={focusTasks}
                            otherTasks={otherTasks}
                            allNotes={allNotes}
                            activeTaskId={activeTaskId}
                            isRunning={isRunning}
                            toggleTask={toggleTask}
                            toggleFocus={toggleFocus}
                            startPomodoro={startPomodoro}
                            setEditingTask={setEditingTask}
                            deleteTask={deleteTask}
                            setViewingImage={setViewingImage}
                        />
                    )
                ) : (
                    filteredEvents.length === 0 ? (
                        <div className="text-center py-20 bg-white/50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 border-dashed transition-colors bg-dots">
                            <p className="text-slate-400 dark:text-slate-500 text-lg">
                                {searchQuery ? 'Ничего не найдено' : 'На этот день событий нет.'}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {filteredEvents.sort((a, b) => (a.time || '').localeCompare(b.time || '')).map(event => {
                                const note = allNotes.find(n => n.eventId === event.id);
                                return (
                                    <div
                                        key={event.id}
                                        onClick={() => setEditingEvent(event)}
                                        className="card-hover flex flex-col p-4 bg-orange-50/80 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-800/50 rounded-xl shadow-sm cursor-pointer mb-2"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="flex items-center justify-center bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300 font-bold font-mono text-sm px-3 py-1.5 rounded-lg min-w-[60px]">
                                                {event.time || 'Весь день'}
                                            </div>
                                            <div className="flex-1">
                                                <h3 className="font-medium text-slate-800 dark:text-slate-100">{event.title}</h3>
                                            </div>
                                        </div>
                                        {note && (
                                            <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 bg-white/50 dark:bg-black/20 p-2 rounded-lg flex items-start gap-2">
                                                <FileText className="w-3 h-3 mt-0.5 flex-shrink-0" />
                                                {note.content}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )
                )}
            </div>

            {viewingImage && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/90 p-4 backdrop-blur-sm cursor-zoom-out" onClick={() => setViewingImage(null)}>
                    <img src={viewingImage} alt="Просмотр" className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl cursor-default" onClick={(e) => e.stopPropagation()} />
                    <button onClick={() => setViewingImage(null)} aria-label="Закрыть просмотр" className="absolute top-6 right-8 text-white/70 hover:text-white text-5xl transition-colors">&times;</button>
                </div>
            )}

            <EditModal isOpen={modalConfig.isOpen} title={modalConfig.title} initialValue={modalConfig.initialValue} isDelete={modalConfig.isDelete} onSave={modalConfig.onSave} onClose={closeModal} />
            <TaskEditModal task={editingTask} isOpen={!!editingTask} onClose={() => setEditingTask(null)} />
            <EventEditModal event={editingEvent} isOpen={!!editingEvent} onClose={() => setEditingEvent(null)} onDelete={deleteEvent} />

            <Toast
                message={toast.message}
                isVisible={toast.visible}
                onClose={() => setToast({ visible: false, message: '', onUndo: undefined })}
                onUndo={toast.onUndo}
            />
        </div>
    );
}