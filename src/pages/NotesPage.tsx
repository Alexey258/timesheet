import { useState, useRef, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Note, type Task } from '../db/schema';
import { syncData } from '../sync/syncEngine';
import EditModal from '../components/EditModal';

const COLORS = [
    'bg-yellow-100 border-yellow-300 dark:bg-yellow-900/40 dark:border-yellow-700',
    'bg-pink-100 border-pink-300 dark:bg-pink-900/40 dark:border-pink-700',
    'bg-green-100 border-green-300 dark:bg-green-900/40 dark:border-green-700',
    'bg-blue-100 border-blue-300 dark:bg-blue-900/40 dark:border-blue-700',
    'bg-purple-100 border-purple-300 dark:bg-purple-900/40 dark:border-purple-700',
    'bg-orange-100 border-orange-300 dark:bg-orange-900/40 dark:border-orange-700',
    'bg-teal-100 border-teal-300 dark:bg-teal-900/40 dark:border-teal-700',
    'bg-red-100 border-red-300 dark:bg-red-900/40 dark:border-red-700',
];

export default function NotesPage() {
    const [isAdding, setIsAdding] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newContent, setNewContent] = useState('');
    const [newTaskId, setNewTaskId] = useState('');
    const [newColor, setNewColor] = useState(COLORS[0]);

    // Состояние для кастомного селекта
    const [isTaskSelectOpen, setIsTaskSelectOpen] = useState(false);
    const [taskSearch, setTaskSearch] = useState('');
    const [visibleTasksCount, setVisibleTasksCount] = useState(10);
    const taskDropdownRef = useRef<HTMLDivElement>(null);

    const [editingNote, setEditingNote] = useState<Note | null>(null);
    const [editTitle, setEditTitle] = useState('');
    const [editContent, setEditContent] = useState('');
    const [editColor, setEditColor] = useState('');
    const editTextareaRef = useRef<HTMLTextAreaElement>(null);

    const [draggingId, setDraggingId] = useState<string | null>(null);
    const dragOffset = useRef({ x: 0, y: 0 });

    const [modalConfig, setModalConfig] = useState({
        isOpen: false,
        title: '',
        initialValue: '',
        isDelete: false,
        onSave: (val: string) => { },
    });

    const notes = useLiveQuery(
        () => db.notes.filter(n => !n.deletedAt).toArray()
    ) || [];

    const allTasks = useLiveQuery(
        () => db.tasks.filter(t => !t.isDone && !t.deletedAt).toArray()
    ) || [];

    // Фильтрация и пагинация для списка задач
    const filteredTasks = allTasks.filter(t =>
        t.title.toLowerCase().includes(taskSearch.toLowerCase())
    );
    const displayedTasks = filteredTasks.slice(0, visibleTasksCount);

    // Закрытие кастомного селекта при клике вне его
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (taskDropdownRef.current && !taskDropdownRef.current.contains(event.target as Node)) {
                setIsTaskSelectOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Обработка скролла для пагинации
    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const bottom = e.currentTarget.scrollHeight - e.currentTarget.scrollTop === e.currentTarget.clientHeight;
        if (bottom && visibleTasksCount < filteredTasks.length) {
            setVisibleTasksCount(prev => prev + 10);
        }
    };

    const wrapText = (textarea: HTMLTextAreaElement | null, tagStart: string, tagEnd: string, setText: (val: string) => void) => {
        if (!textarea) return;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = textarea.value;
        const before = text.substring(0, start);
        const selected = text.substring(start, end);
        const after = text.substring(end);

        const newText = before + tagStart + selected + tagEnd + after;
        setText(newText);

        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(start + tagStart.length, end + tagStart.length);
        }, 0);
    };

    const openEditModal = (note: Note) => {
        setEditingNote(note);
        setEditTitle(note.title);
        setEditContent(note.content);
        setEditColor(note.color || COLORS[0]);
    };

    const closeEditModal = () => setEditingNote(null);

    const saveEdit = async () => {
        if (!editingNote) return;
        await db.notes.update(editingNote.id, {
            title: editTitle,
            content: editContent,
            color: editColor,
            updatedAt: Date.now()
        });
        syncData().catch(console.error);
        closeEditModal();
    };

    const deleteNote = (note: Note) => {
        setModalConfig({
            isOpen: true,
            title: 'Подтверждение удаления',
            initialValue: note.title,
            isDelete: true,
            onSave: async () => {
                await db.notes.update(note.id, { deletedAt: Date.now(), updatedAt: Date.now() });
                syncData().catch(console.error);
            }
        });
    };

    const closeModal = () => setModalConfig(prev => ({ ...prev, isOpen: false }));

    const handleMouseDown = (e: React.MouseEvent, note: Note) => {
        if ((e.target as HTMLElement).closest('button')) return;

        setDraggingId(note.id);
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        dragOffset.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!draggingId) return;

        const board = document.getElementById('notes-board');
        if (!board) return;
        const boardRect = board.getBoundingClientRect();

        const newX = e.clientX - boardRect.left - dragOffset.current.x;
        const newY = e.clientY - boardRect.top - dragOffset.current.y;

        const clampedX = Math.round(Math.max(0, Math.min(newX, boardRect.width - 220)));
        const clampedY = Math.round(Math.max(0, Math.min(newY, boardRect.height - 180)));

        db.notes.update(draggingId, { x: clampedX, y: clampedY });
    };

    const handleMouseUp = () => {
        if (draggingId) {
            syncData().catch(console.error);
            setDraggingId(null);
        }
    };

    const addNote = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim()) return;

        const board = document.getElementById('notes-board');
        const x = board ? Math.round(Math.random() * (board.clientWidth - 250)) : 20;
        const y = board ? Math.round(Math.random() * (board.clientHeight - 150)) : 20;

        await db.notes.add({
            id: crypto.randomUUID(),
            title: newTitle.trim(),
            content: newContent.trim(),
            x: Math.max(20, x),
            y: Math.max(20, y),
            color: newColor,
            taskId: newTaskId || undefined,
            updatedAt: Date.now(),
        });

        syncData().catch(console.error);
        setNewTitle('');
        setNewContent('');
        setNewTaskId('');
        setIsAdding(false);
    };

    const getTaskName = (taskId?: string) => {
        if (!taskId) return null;
        return allTasks.find(t => t.id === taskId)?.title;
    };

    return (
        <div className="h-[calc(100vh-100px)] flex flex-col">
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Доска заметок</h1>
                <button
                    onClick={() => setIsAdding(!isAdding)}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors font-medium shadow-sm"
                >
                    {isAdding ? 'Закрыть' : '+ Новый стикер'}
                </button>
            </div>

            {isAdding && (
                <form onSubmit={addNote} className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 mb-4 animate-in slide-in-from-top-2">
                    <div className="flex gap-2 mb-2">
                        <input
                            type="text"
                            value={newTitle}
                            onChange={(e) => setNewTitle(e.target.value)}
                            placeholder="Заголовок"
                            className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-medium"
                            autoFocus
                        />

                        {/* КАСТОМНЫЙ СЕЛЕКТ ЗАДАЧ */}
                        <div className="relative" ref={taskDropdownRef}>
                            <button
                                type="button"
                                onClick={() => setIsTaskSelectOpen(!isTaskSelectOpen)}
                                className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-sm w-[200px] text-left truncate flex justify-between items-center"
                            >
                                <span className="truncate">{newTaskId ? getTaskName(newTaskId) : 'Без задачи'}</span>
                                <span className="text-xs ml-1">▼</span>
                            </button>

                            {isTaskSelectOpen && (
                                <div className="absolute top-full right-0 mt-1 w-[300px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-50 flex flex-col">
                                    <div className="p-2 border-b border-slate-100 dark:border-slate-700">
                                        <input
                                            type="text"
                                            placeholder="Поиск задачи..."
                                            value={taskSearch}
                                            onChange={(e) => setTaskSearch(e.target.value)}
                                            className="w-full px-2 py-1 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-md focus:outline-none"
                                        />
                                    </div>
                                    <div
                                        className="max-h-60 overflow-y-auto p-1"
                                        onScroll={handleScroll}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => { setNewTaskId(''); setIsTaskSelectOpen(false); }}
                                            className="w-full text-left px-3 py-2 text-sm rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500"
                                        >
                                            Без задачи
                                        </button>
                                        {displayedTasks.map(task => (
                                            <button
                                                key={task.id}
                                                type="button"
                                                onClick={() => { setNewTaskId(task.id); setIsTaskSelectOpen(false); }}
                                                className={`w-full text-left px-3 py-2 text-sm rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 ${newTaskId === task.id ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300' : 'text-slate-700 dark:text-slate-300'}`}
                                            >
                                                <div className="font-medium line-clamp-2">{task.title}</div>
                                                <div className="text-[10px] text-slate-400">{task.date}</div>
                                            </button>
                                        ))}
                                        {visibleTasksCount < filteredTasks.length && (
                                            <div className="text-center text-xs text-slate-400 py-2">Прокрутите вниз...</div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                    <textarea
                        value={newContent}
                        onChange={(e) => setNewContent(e.target.value)}
                        placeholder="Текст заметки..."
                        rows={3}
                        className="w-full px-3 py-2 mb-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm resize-none"
                    />
                    <div className="flex justify-between items-center">
                        <div className="flex gap-1 flex-wrap">
                            {COLORS.map((c, i) => (
                                <button
                                    key={i}
                                    type="button"
                                    onClick={() => setNewColor(c)}
                                    className={`w-6 h-6 rounded-full border-2 ${c} ${newColor === c ? 'ring-2 ring-offset-2 ring-indigo-500' : ''}`}
                                />
                            ))}
                        </div>
                        <button type="submit" className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Создать</button>
                    </div>
                </form>
            )}

            <div
                id="notes-board"
                className="flex-1 relative bg-slate-100 dark:bg-slate-900 rounded-3xl overflow-hidden border-2 border-dashed border-slate-300 dark:border-slate-700"
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
            >
                {notes.length === 0 ? (
                    <div className="absolute inset-0 flex items-center justify-center text-slate-400 dark:text-slate-500">
                        <p>Доска пуста. Создайте первый стикер!</p>
                    </div>
                ) : (
                    notes.map((note: Note) => {
                        const taskName = getTaskName(note.taskId);
                        return (
                            <div
                                key={note.id}
                                onMouseDown={(e) => handleMouseDown(e, note)}
                                style={{
                                    left: `${note.x}px`,
                                    top: `${note.y}px`,
                                    width: '220px',
                                    height: '180px'
                                }}
                                className={`absolute p-3 rounded-lg shadow-md border-b-4 cursor-grab active:cursor-grabbing transition-shadow hover:shadow-xl ${note.color || COLORS[0]
                                    } ${draggingId === note.id ? 'shadow-2xl scale-105 z-50' : 'z-10'}`}
                            >
                                <div className="flex justify-between items-start mb-1">
                                    <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm truncate pr-2">{note.title}</h3>
                                    <div className="flex gap-1">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); openEditModal(note); }}
                                            className="text-slate-400 hover:text-indigo-600 transition-colors text-xs"
                                            title="Редактировать"
                                        >
                                            ✏️
                                        </button>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); deleteNote(note); }}
                                            className="text-slate-400 hover:text-red-600 transition-colors text-xs"
                                            title="Удалить"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                </div>

                                <div
                                    className="text-xs text-slate-700 dark:text-slate-300 overflow-hidden text-ellipsis h-[80px] prose prose-sm dark:prose-invert max-w-none"
                                    dangerouslySetInnerHTML={{ __html: note.content }}
                                />

                                {taskName && (
                                    <div className="absolute bottom-2 left-2 text-[10px] bg-white/50 dark:bg-black/20 px-2 py-0.5 rounded font-medium text-slate-700 dark:text-slate-300 truncate max-w-[180px]">
                                        📎 {taskName}
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            {/* МОДАЛЬНОЕ ОКНО РЕДАКТИРОВАНИЯ */}
            {editingNote && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
                    <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-lg w-full shadow-2xl">
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Редактировать заметку</h2>

                        <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="w-full px-4 py-2 mb-3 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-medium"
                        />

                        <div className="flex gap-2 mb-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-t-lg border-x border-t border-slate-300 dark:border-slate-600">
                            <button type="button" onClick={() => wrapText(editTextareaRef.current, '<b>', '</b>', setEditContent)} className="px-2 py-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded font-bold">B</button>
                            <button type="button" onClick={() => wrapText(editTextareaRef.current, '<i>', '</i>', setEditContent)} className="px-2 py-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded italic">I</button>
                            <button type="button" onClick={() => wrapText(editTextareaRef.current, '<u>', '</u>', setEditContent)} className="px-2 py-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded underline">U</button>
                        </div>

                        <textarea
                            ref={editTextareaRef}
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            rows={5}
                            className="w-full px-4 py-2 mb-3 border-x border-b border-slate-300 dark:border-slate-600 rounded-b-xl focus:outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm resize-none"
                        />

                        <div className="flex gap-1 mb-6 flex-wrap">
                            {COLORS.map((c, i) => (
                                <button
                                    key={i}
                                    type="button"
                                    onClick={() => setEditColor(c)}
                                    className={`w-8 h-8 rounded-full border-2 ${c} ${editColor === c ? 'ring-2 ring-offset-2 ring-indigo-500' : ''}`}
                                />
                            ))}
                        </div>

                        <div className="flex gap-3 justify-end">
                            <button onClick={closeEditModal} className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl font-medium">Отмена</button>
                            <button onClick={saveEdit} className="px-6 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium">Сохранить</button>
                        </div>
                    </div>
                </div>
            )}

            {/* МОДАЛЬНОЕ ОКНО УДАЛЕНИЯ */}
            <EditModal
                isOpen={modalConfig.isOpen}
                title={modalConfig.title}
                initialValue={modalConfig.initialValue}
                isDelete={modalConfig.isDelete}
                onSave={modalConfig.onSave}
                onClose={closeModal}
            />
        </div>
    );
}