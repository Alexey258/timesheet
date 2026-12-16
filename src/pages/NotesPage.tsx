import { useState, useRef, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { db, type Note } from '../db/schema';
import { scheduleSync } from '../sync/syncEngine';
import EditModal from '../components/EditModal';
import { PageHeader } from '../components/PageHeader';
import { Link2 } from 'lucide-react';

const COLORS = [
    'bg-yellow-100 border-yellow-300 dark:bg-yellow-800 dark:border-yellow-600 text-slate-800 dark:text-yellow-50',
    'bg-pink-100 border-pink-300 dark:bg-pink-800 dark:border-pink-600 text-slate-800 dark:text-pink-50',
    'bg-green-100 border-green-300 dark:bg-green-800 dark:border-green-600 text-slate-800 dark:text-green-50',
    'bg-blue-100 border-blue-300 dark:bg-blue-800 dark:border-blue-600 text-slate-800 dark:text-blue-50',
    'bg-purple-100 border-purple-300 dark:bg-purple-800 dark:border-purple-600 text-slate-800 dark:text-purple-50',
    'bg-orange-100 border-orange-300 dark:bg-orange-800 dark:border-orange-600 text-slate-800 dark:text-orange-50',
    'bg-teal-100 border-teal-300 dark:bg-teal-800 dark:border-teal-600 text-slate-800 dark:text-teal-50',
    'bg-red-100 border-red-300 dark:bg-red-800 dark:border-red-600 text-slate-800 dark:text-red-50',
];

const OFFSET = 2000;

export default function NotesPage() {
    const navigate = useNavigate();
    const [isAdding, setIsAdding] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newContent, setNewContent] = useState('');
    const [newColor, setNewColor] = useState(COLORS[0]);
    const [linkType, setLinkType] = useState<'none' | 'task' | 'event' | 'direction'>('none');
    const [linkedId, setLinkedId] = useState<string>('');

    const [editingNote, setEditingNote] = useState<Note | null>(null);
    const [editTitle, setEditTitle] = useState('');
    const [editContent, setEditContent] = useState('');
    const [editColor, setEditColor] = useState('');
    const [editLinkType, setEditLinkType] = useState<'none' | 'task' | 'event' | 'direction'>('none');
    const [editLinkedId, setEditLinkedId] = useState<string>('');

    const [draggingId, setDraggingId] = useState<string | null>(null);
    const dragOffset = useRef({ x: 0, y: 0 });
    const [resizingId, setResizingId] = useState<string | null>(null);
    const resizeStart = useRef({ x: 0, y: 0, w: 0, h: 0, left: 0, top: 0 });
    const [resizeDirection, setResizeDirection] = useState<string | null>(null);
    const [modalConfig, setModalConfig] = useState({ isOpen: false, title: '', initialValue: '', isDelete: false, onSave: (_val: string) => { } });

    const boardRef = useRef<HTMLDivElement>(null);
    const hasCentered = useRef(false);

    const notes = useLiveQuery(() => db.notes.filter(n => !n.deletedAt).toArray()) || [];
    const allTasks = useLiveQuery(() => db.tasks.filter(t => !t.isDone && !t.deletedAt).toArray()) || [];
    const allEvents = useLiveQuery(() => db.events.filter(e => !e.deletedAt).toArray()) || [];
    const allDirections = useLiveQuery(() => db.directions.filter(d => !d.deletedAt).toArray()) || [];
    const allGoals = useLiveQuery(() => db.goals.filter(g => !g.deletedAt).toArray()) || [];

    useEffect(() => {
        if (!hasCentered.current && boardRef.current && notes.length > 0) {
            let minX = Infinity;
            let minY = Infinity;
            notes.forEach(n => {
                if (n.x < minX) minX = n.x;
                if (n.y < minY) minY = n.y;
            });
            boardRef.current.scrollLeft = Math.max(0, OFFSET + minX - 100);
            boardRef.current.scrollTop = Math.max(0, OFFSET + minY - 100);
            hasCentered.current = true;
        } else if (!hasCentered.current && boardRef.current) {
            boardRef.current.scrollLeft = OFFSET;
            boardRef.current.scrollTop = OFFSET;
            hasCentered.current = true;
        }
    }, [notes]);

    const handleSaveNew = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim()) return;

        const newNote: Note = {
            id: crypto.randomUUID(),
            title: newTitle.trim(),
            content: newContent.trim(),
            x: OFFSET + (boardRef.current?.scrollLeft || 0) - OFFSET + 100,
            y: OFFSET + (boardRef.current?.scrollTop || 0) - OFFSET + 100,
            color: newColor,
            updatedAt: Date.now(),
            width: 220,
            height: 180,
        };

        if (linkType === 'task' && linkedId) newNote.taskId = linkedId;
        if (linkType === 'event' && linkedId) newNote.eventId = linkedId;
        if (linkType === 'direction' && linkedId) newNote.directionId = linkedId;

        await db.notes.add(newNote);
        scheduleSync();
        setNewTitle(''); setNewContent(''); setLinkType('none'); setLinkedId(''); setIsAdding(false);
    };

    const openEditModal = (note: Note) => {
        setEditingNote(note);
        setEditTitle(note.title);
        setEditContent(note.content);
        setEditColor(note.color || COLORS[0]);

        if (note.taskId) { setEditLinkType('task'); setEditLinkedId(note.taskId); }
        else if (note.eventId) { setEditLinkType('event'); setEditLinkedId(note.eventId); }
        else if (note.directionId) { setEditLinkType('direction'); setEditLinkedId(note.directionId); }
        else { setEditLinkType('none'); setEditLinkedId(''); }
    };

    const saveEdit = async () => {
        if (!editingNote) return;

        const updates: Partial<Note> = {
            title: editTitle, content: editContent, color: editColor, updatedAt: Date.now(),
            taskId: undefined, eventId: undefined, directionId: undefined
        };

        if (editLinkType === 'task' && editLinkedId) updates.taskId = editLinkedId;
        if (editLinkType === 'event' && editLinkedId) updates.eventId = editLinkedId;
        if (editLinkType === 'direction' && editLinkedId) updates.directionId = editLinkedId;

        await db.notes.update(editingNote.id, updates);
        scheduleSync();
        setEditingNote(null);
    };

    const handleLinkClick = (e: React.MouseEvent, note: Note) => {
        e.stopPropagation();
        if (note.taskId) navigate(`/?task=${note.taskId}`);
        else if (note.eventId) navigate(`/calendar?event=${note.eventId}`);
        else if (note.directionId) navigate(`/year?goal=${note.directionId}`);
    };

    // Pointer events — работают и на мыши, и на тач-экране
    const handlePointerDown = (e: React.PointerEvent, note: Note) => {
        if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('.resizer')) return;
        setDraggingId(note.id);
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        dragOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        if (resizingId && resizeDirection) {
            const deltaX = e.clientX - resizeStart.current.x;
            const deltaY = e.clientY - resizeStart.current.y;
            let newW = resizeStart.current.w;
            let newH = resizeStart.current.h;
            let newX = resizeStart.current.left;
            let newY = resizeStart.current.top;

            if (resizeDirection.includes('e')) newW = Math.max(150, resizeStart.current.w + deltaX);
            if (resizeDirection.includes('w')) {
                const potentialW = resizeStart.current.w - deltaX;
                if (potentialW > 150) { newW = potentialW; newX = resizeStart.current.left + deltaX; } else { newW = 150; }
            }
            if (resizeDirection.includes('s')) newH = Math.max(150, resizeStart.current.h + deltaY);
            if (resizeDirection.includes('n')) {
                const potentialH = resizeStart.current.h - deltaY;
                if (potentialH > 150) { newH = potentialH; newY = resizeStart.current.top + deltaY; } else { newH = 150; }
            }
            db.notes.update(resizingId, { width: newW, height: newH, x: newX, y: newY });
            return;
        }
        if (!draggingId) return;

        const board = document.getElementById('notes-board');
        if (!board) return;
        const boardRect = board.getBoundingClientRect();
        const newX = e.clientX - boardRect.left - dragOffset.current.x + board.scrollLeft - OFFSET;
        const newY = e.clientY - boardRect.top - dragOffset.current.y + board.scrollTop - OFFSET;
        db.notes.update(draggingId, { x: Math.round(newX), y: Math.round(newY) });
    };

    const handlePointerUp = () => {
        if (resizingId) { scheduleSync(); setResizingId(null); setResizeDirection(null); return; }
        if (draggingId) { scheduleSync(); setDraggingId(null); }
    };

    const handleResizePointerDown = (e: React.PointerEvent, note: Note, dir: string) => {
        e.stopPropagation();
        setResizingId(note.id);
        setResizeDirection(dir);
        resizeStart.current = { x: e.clientX, y: e.clientY, w: note.width || 220, h: note.height || 180, left: note.x, top: note.y };
    };

    const getLinkTitle = (note: Note) => {
        if (note.taskId) return allTasks.find(t => t.id === note.taskId)?.title;
        if (note.eventId) return allEvents.find(e => e.id === note.eventId)?.title;
        if (note.directionId) {
            const goal = allGoals.find(g => g.id === note.directionId);
            if (goal) return goal.title;
            return allDirections.find(d => d.id === note.directionId)?.name;
        }
        return null;
    };

    return (
        <div className="flex flex-col min-h-[calc(100vh-100px)] md:h-full">
            <PageHeader
                title="Доска заметок"
                rightContent={
                    <button onClick={() => setIsAdding(!isAdding)} className="px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium shadow-sm">
                        {isAdding ? 'Закрыть' : '+ Новый стикер'}
                    </button>
                }
            />

            {isAdding && (
                <div className="mb-4 p-4 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <form onSubmit={handleSaveNew}>
                        <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Заголовок" className="w-full px-3 py-2 mb-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white font-medium" autoFocus />
                        <div className="flex flex-col sm:flex-row gap-2 mb-2">
                            <select value={linkType} onChange={(e) => { setLinkType(e.target.value as any); setLinkedId(''); }} className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white/50 dark:bg-slate-900/50 text-sm">
                                <option value="none">Без связи</option>
                                <option value="task">Задача</option>
                                <option value="event">Событие</option>
                                <option value="direction">Цель / Направление</option>
                            </select>

                            {linkType === 'task' && (
                                <select value={linkedId} onChange={(e) => setLinkedId(e.target.value)} className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white/50 dark:bg-slate-900/50 text-sm">
                                    <option value="">Выберите задачу...</option>
                                    {allTasks.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
                                </select>
                            )}
                            {linkType === 'event' && (
                                <select value={linkedId} onChange={(e) => setLinkedId(e.target.value)} className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white/50 dark:bg-slate-900/50 text-sm">
                                    <option value="">Выберите событие...</option>
                                    {allEvents.map(e => <option key={e.id} value={e.id}>{e.title} ({e.date})</option>)}
                                </select>
                            )}
                            {linkType === 'direction' && (
                                <select value={linkedId} onChange={(e) => setLinkedId(e.target.value)} className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white/50 dark:bg-slate-900/50 text-sm">
                                    <option value="">Выберите цель...</option>
                                    {allGoals.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
                                </select>
                            )}
                        </div>
                        <textarea value={newContent} onChange={(e) => setNewContent(e.target.value)} placeholder="Текст заметки..." rows={3} className="w-full px-3 py-2 mb-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm resize-none" />
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                            <div className="flex gap-1 flex-wrap">
                                {COLORS.map((c, i) => (
                                    <button key={i} type="button" onClick={() => setNewColor(c)} className={`w-7 h-7 rounded-full border-2 ${c.split(' ')[0]} ${newColor === c ? 'ring-2 ring-offset-2 ring-indigo-500' : ''}`} />
                                ))}
                            </div>
                            <button type="submit" className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Создать</button>
                        </div>
                    </form>
                </div>
            )}

            {/* Мобильный список заметок */}
            <div className="md:hidden space-y-3 mb-4">
                {notes.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 dark:text-slate-500 text-sm">
                        Заметок пока нет. Нажмите «+ Новый стикер», чтобы создать.
                    </div>
                ) : (
                    notes.map(note => {
                        const linkTitle = getLinkTitle(note);
                        const colorIndex = COLORS.findIndex(c => c.includes(note.color?.split(' ')[0] || ''));
                        const currentColor = colorIndex !== -1 ? COLORS[colorIndex] : COLORS[0];

                        return (
                            <div
                                key={note.id}
                                className={`p-3 rounded-xl border-b-4 shadow-sm ${currentColor}`}
                                onClick={() => openEditModal(note)}
                            >
                                <div className="flex justify-between items-start mb-1">
                                    <h3 className="font-bold text-sm break-words pr-2">{note.title}</h3>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); openEditModal(note); }}
                                        aria-label="Редактировать заметку"
                                        className="p-1 text-xs opacity-70 hover:opacity-100"
                                    >
                                        ✏️
                                    </button>
                                </div>
                                {note.content && (
                                    <div className="text-xs prose prose-sm dark:prose-invert max-w-none line-clamp-4" dangerouslySetInnerHTML={{ __html: note.content }} />
                                )}
                                {linkTitle && (
                                    <div onClick={(e) => handleLinkClick(e, note)} className="mt-2 text-[10px] bg-white/60 dark:bg-black/40 px-2 py-0.5 rounded font-medium truncate max-w-full cursor-pointer hover:bg-white/90 dark:hover:bg-black/60 flex items-center gap-1 w-fit">
                                        <Link2 className="w-3 h-3" /> {linkTitle}
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            {/* Десктопная доска */}
            <div
                id="notes-board"
                ref={boardRef}
                className="hidden md:block flex-1 w-full relative bg-slate-100/50 dark:bg-slate-900/50 overflow-auto border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl touch-none"
                style={{
                    backgroundImage: 'radial-gradient(rgba(156, 163, 175, 0.4) 1px, transparent 1px)',
                    backgroundSize: '20px 20px',
                    minHeight: '600px'
                }}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
            >
                <div style={{ width: '10000px', height: '10000px' }} className="relative">
                    {notes.map(note => {
                        const linkTitle = getLinkTitle(note);
                        const colorIndex = COLORS.findIndex(c => c.includes(note.color?.split(' ')[0] || ''));
                        const currentColor = colorIndex !== -1 ? COLORS[colorIndex] : COLORS[0];

                        return (
                            <div
                                key={note.id}
                                onPointerDown={(e) => handlePointerDown(e, note)}
                                style={{
                                    left: `${note.x + OFFSET}px`,
                                    top: `${note.y + OFFSET}px`,
                                    width: `${note.width || 220}px`,
                                    height: `${note.height || 180}px`
                                }}
                                className={`absolute p-3 rounded-lg shadow-lg border-b-4 cursor-grab active:cursor-grabbing transition-shadow hover:shadow-xl group ${currentColor}`}
                            >
                                <div className="flex justify-between items-start mb-1">
                                    <h3 className="font-bold text-sm truncate pr-2">{note.title}</h3>
                                    <div className="flex gap-1">
                                        <button onClick={(e) => { e.stopPropagation(); openEditModal(note); }} className="hover:text-indigo-600 text-xs opacity-60 hover:opacity-100">✏️</button>
                                    </div>
                                </div>
                                <div className="text-xs overflow-hidden text-ellipsis prose prose-sm dark:prose-invert max-w-none h-[calc(100%-40px)]" dangerouslySetInnerHTML={{ __html: note.content }} />

                                {linkTitle && (
                                    <div onClick={(e) => handleLinkClick(e, note)} className="absolute bottom-2 left-2 text-[10px] bg-white/60 dark:bg-black/40 px-2 py-0.5 rounded font-medium truncate max-w-[180px] cursor-pointer hover:bg-white/90 dark:hover:bg-black/60 flex items-center gap-1">
                                        <Link2 className="w-3 h-3" /> {linkTitle}
                                    </div>
                                )}

                                <div onPointerDown={(e) => handleResizePointerDown(e, note, 'se')} className="resizer absolute -bottom-2 -right-2 w-5 h-5 bg-indigo-500 rounded-full cursor-se-resize opacity-0 group-hover:opacity-100 shadow-md border-2 border-white" />
                            </div>
                        );
                    })}
                </div>
            </div>

            {editingNote && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
                    <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto">
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Редактировать заметку</h2>

                        <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="w-full px-4 py-2 mb-3 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-medium" />

                        <div className="mb-4">
                            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Привязать к:</label>
                            <div className="flex flex-col sm:flex-row gap-2">
                                <select value={editLinkType} onChange={(e) => { setEditLinkType(e.target.value as any); setEditLinkedId(''); }} className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-900 text-sm">
                                    <option value="none">Без связи</option>
                                    <option value="task">Задача</option>
                                    <option value="event">Событие</option>
                                    <option value="direction">Цель / Направление</option>
                                </select>

                                {editLinkType === 'task' && (
                                    <select value={editLinkedId} onChange={(e) => setEditLinkedId(e.target.value)} className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-900 text-sm">
                                        <option value="">Выберите задачу...</option>
                                        {allTasks.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
                                    </select>
                                )}
                                {editLinkType === 'event' && (
                                    <select value={editLinkedId} onChange={(e) => setEditLinkedId(e.target.value)} className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-900 text-sm">
                                        <option value="">Выберите событие...</option>
                                        {allEvents.map(e => <option key={e.id} value={e.id}>{e.title} ({e.date})</option>)}
                                    </select>
                                )}
                                {editLinkType === 'direction' && (
                                    <select value={editLinkedId} onChange={(e) => setEditLinkedId(e.target.value)} className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-900 text-sm">
                                        <option value="">Выберите цель...</option>
                                        {allGoals.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
                                    </select>
                                )}
                            </div>
                        </div>

                        <textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} rows={5} className="w-full px-4 py-2 mb-3 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm resize-none" />

                        <div className="flex gap-1 mb-6 flex-wrap">
                            {COLORS.map((c, i) => (
                                <button key={i} type="button" onClick={() => setEditColor(c)} className={`w-8 h-8 rounded-full border-2 ${c.split(' ')[0]} ${editColor === c ? 'ring-2 ring-offset-2 ring-indigo-500' : ''}`} />
                            ))}
                        </div>

                        <div className="flex gap-3 justify-end">
                            <button onClick={() => setEditingNote(null)} className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl font-medium">Отмена</button>
                            <button onClick={saveEdit} className="px-6 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium">Сохранить</button>
                        </div>
                    </div>
                </div>
            )}

            <EditModal isOpen={modalConfig.isOpen} title={modalConfig.title} initialValue={modalConfig.initialValue} isDelete={modalConfig.isDelete} onSave={modalConfig.onSave} onClose={() => setModalConfig(prev => ({ ...prev, isOpen: false }))} />
        </div>
    );
}