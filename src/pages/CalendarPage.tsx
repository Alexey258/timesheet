import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Task, type Event } from '../db/schema';
import { createTask } from '../db/dbHelpers';
import { scheduleSync } from '../sync/syncEngine';
import EditModal from '../components/EditModal';
import TaskEditModal from '../components/TaskEditModal';
import EventEditModal from '../components/EventEditModal';
import { GlassCard } from '../components/GlassCard';
import { PageHeader } from '../components/PageHeader';
import { CheckCircle2, Circle, Calendar as CalendarIcon, FileText } from 'lucide-react';

export default function CalendarPage() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<string>(new Date().toLocaleDateString('sv-SE'));

    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [newTaskNote, setNewTaskNote] = useState('');
    const [newEventTitle, setNewEventTitle] = useState('');
    const [newEventTime, setNewEventTime] = useState('12:00');
    const [newEventNote, setNewEventNote] = useState('');

    const [editingTask, setEditingTask] = useState<Task | null>(null);
    const [editingEvent, setEditingEvent] = useState<Event | null>(null);

    const [modalConfig, setModalConfig] = useState({
        isOpen: false, title: '', initialValue: '', isDelete: false, onSave: (_val: string) => { },
    });

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const monthNames = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];

    const allTasks = useLiveQuery(() => db.tasks.filter(t => !t.deletedAt).toArray()) || [];
    const allEvents = useLiveQuery(() => db.events.filter(e => !e.deletedAt).toArray()) || [];
    const allNotes = useLiveQuery(() => db.notes.filter(n => !n.deletedAt).toArray()) || [];

    const priorityOrder = { high: 0, med: 1, low: 2 };
    const selectedDayTasks = allTasks.filter(t => t.date === selectedDate).sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
    const selectedDayEvents = allEvents.filter(e => e.date === selectedDate).sort((a, b) => (a.time || '').localeCompare(b.time || ''));

    const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
    const getFirstDayOfMonth = (y: number, m: number) => {
        const day = new Date(y, m, 1).getDay();
        return day === 0 ? 6 : day - 1;
    };

    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);

    const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
    const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

    const handleAddTask = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTaskTitle.trim()) return;

        const newTask = await createTask({
            title: newTaskTitle.trim(),
            date: selectedDate,
            isDone: false,
            priority: 'med',
            importance: 'med',
            isFocus: false,
            pomodoroDone: 0,
            pomodoroPlan: 1
        });

        if (newTaskNote.trim()) {
            await db.notes.add({
                id: crypto.randomUUID(),
                title: newTaskTitle.trim(),
                content: newTaskNote.trim(),
                x: Math.round(Math.random() * 400),
                y: Math.round(Math.random() * 400),
                color: 'bg-yellow-100 border-yellow-300',
                taskId: newTask.id,
                updatedAt: Date.now(),
            });
        }

        scheduleSync();
        setNewTaskTitle('');
        setNewTaskNote('');
    };

    const toggleTask = async (e: React.MouseEvent, task: Task) => {
        e.stopPropagation();
        await db.tasks.update(task.id, { isDone: !task.isDone, updatedAt: Date.now() });
        scheduleSync();
    };

    const handleAddEvent = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newEventTitle.trim()) return;

        const eventId = crypto.randomUUID();
        await db.events.add({
            id: eventId, title: newEventTitle.trim(), date: selectedDate, time: newEventTime, updatedAt: Date.now()
        });

        if (newEventNote.trim()) {
            await db.notes.add({
                id: crypto.randomUUID(), title: newEventTitle.trim(), content: newEventNote.trim(),
                x: 50, y: 50, color: 'bg-orange-100 border-orange-300',
                eventId: eventId, updatedAt: Date.now(),
            });
        }

        scheduleSync();
        setNewEventTitle(''); setNewEventNote('');
    };

    const deleteTask = async (id: string) => {
        await db.tasks.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
        scheduleSync();
    };

    const deleteEvent = async (id: string) => {
        await db.events.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
        scheduleSync();
    };

    const renderDays = () => {
        const days = [];
        for (let i = 0; i < firstDay; i++) days.push(<div key={`empty-${i}`} className="h-9 sm:h-10"></div>);
        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const isSelected = selectedDate === dateStr;
            const isToday = new Date().toLocaleDateString('sv-SE') === dateStr;
            const hasTasks = allTasks.some(t => t.date === dateStr);
            const hasEvents = allEvents.some(e => e.date === dateStr);

            days.push(
                <div key={d} onClick={() => setSelectedDate(dateStr)} className={`h-9 w-9 sm:h-10 sm:w-10 flex flex-col items-center justify-center rounded-full cursor-pointer relative transition-colors ${isSelected ? 'bg-indigo-600 text-white shadow-md' : isToday ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-bold' : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'}`}>
                    <span className="text-sm">{d}</span>
                    <div className="absolute bottom-1 flex gap-1">
                        {hasTasks && <div className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-indigo-500'}`}></div>}
                        {hasEvents && <div className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-orange-500'}`}></div>}
                    </div>
                </div>
            );
        }
        return days;
    };

    return (
        <div className="max-w-7xl mx-auto min-h-[calc(100vh-140px)] md:h-[calc(100vh-140px)] flex flex-col">
            <PageHeader title="Календарь" subtitle="Управляйте задачами и встречами" />

            <div className="flex flex-col md:flex-row gap-4 md:gap-8 flex-1 md:overflow-hidden">
                <GlassCard className="w-full md:w-1/2 p-4 sm:p-6 flex-shrink-0 h-fit">
                    <div className="flex items-center justify-between mb-4 sm:mb-6">
                        <button onClick={prevMonth} aria-label="Предыдущий месяц" className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors text-slate-500 dark:text-slate-400">&larr;</button>
                        <h2 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-white">{monthNames[month]} {year}</h2>
                        <button onClick={nextMonth} aria-label="Следующий месяц" className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors text-slate-500 dark:text-slate-400">&rarr;</button>
                    </div>
                    <div className="grid grid-cols-7 gap-1 mb-2 text-center text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase">
                        <div>Пн</div><div>Вт</div><div>Ср</div><div>Чт</div><div>Пт</div><div>Сб</div><div>Вс</div>
                    </div>
                    <div className="grid grid-cols-7 gap-1 place-items-center">{renderDays()}</div>
                </GlassCard>

                <div className="w-full md:w-1/2 flex flex-col gap-4 sm:gap-6 md:overflow-y-auto md:custom-scrollbar md:pr-2">

                    <GlassCard className="p-4 sm:p-6">
                        <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2"><CalendarIcon className="w-5 h-5 text-orange-500" /> События</h3>
                        <form onSubmit={handleAddEvent} className="flex flex-col gap-2 mb-6">
                            <div className="flex gap-2 w-full">
                                <input type="time" value={newEventTime} onChange={(e) => setNewEventTime(e.target.value)} className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl text-sm w-24 sm:w-28 bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white" />
                                <input type="text" value={newEventTitle} onChange={(e) => setNewEventTitle(e.target.value)} placeholder="Встреча..." className="flex-1 min-w-0 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl text-sm focus:outline-none bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white" />
                            </div>
                            <div className="flex gap-2">
                                <input type="text" value={newEventNote} onChange={(e) => setNewEventNote(e.target.value)} placeholder="Заметка к событию" className="flex-1 min-w-0 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl text-sm focus:outline-none bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white" />
                                <button type="submit" aria-label="Добавить событие" className="px-4 py-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 font-medium">+</button>
                            </div>
                        </form>
                        <div className="space-y-2">
                            {selectedDayEvents.length === 0 ? <p className="text-slate-400 dark:text-slate-500 text-sm italic">Событий нет.</p> : selectedDayEvents.map(event => {
                                const note = allNotes.find(n => n.eventId === event.id);
                                return (
                                    <div key={event.id} onClick={() => setEditingEvent(event)} className="flex flex-col p-3 bg-orange-50/50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-900/50 rounded-xl cursor-pointer hover:shadow-sm transition-all mb-2">
                                        <div className="flex items-center gap-3">
                                            <span className="text-orange-600 dark:text-orange-400 font-bold font-mono text-sm bg-orange-100 dark:bg-orange-900/50 px-2 py-0.5 rounded-md">{event.time}</span>
                                            <span className="text-slate-700 dark:text-slate-200 text-sm font-medium">{event.title}</span>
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
                    </GlassCard>

                    <GlassCard className="p-4 sm:p-6">
                        <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-indigo-500" /> Задачи</h3>
                        <form onSubmit={handleAddTask} className="flex flex-col gap-2 mb-6">
                            <div className="flex gap-2 w-full">
                                <input type="text" value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} placeholder="Новая задача..." className="flex-1 min-w-0 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl text-sm focus:outline-none bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white" />
                                <button type="submit" aria-label="Добавить задачу" className="px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium">+</button>
                            </div>
                            <div className="flex gap-2">
                                <input type="text" value={newTaskNote} onChange={(e) => setNewTaskNote(e.target.value)} placeholder="Заметка к задаче (необязательно)" className="flex-1 min-w-0 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl text-sm focus:outline-none bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white" />
                            </div>
                        </form>
                        <div className="space-y-2">
                            {selectedDayTasks.length === 0 ? <p className="text-slate-400 dark:text-slate-500 text-sm italic">Задач нет.</p> : selectedDayTasks.map(task => {
                                const taskNote = allNotes.find(n => n.taskId === task.id);
                                const priorityClasses = task.isDone
                                    ? 'opacity-50 bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700'
                                    : task.priority === 'high' ? 'bg-white/80 dark:bg-slate-800/80 border-l-4 border-l-red-500' :
                                        task.priority === 'med' ? 'bg-white/80 dark:bg-slate-800/80 border-l-4 border-l-orange-500' :
                                            'bg-white/80 dark:bg-slate-800/80 border-l-4 border-l-emerald-500';

                                return (
                                    <div key={task.id} onClick={() => setEditingTask(task)} className={`flex flex-col p-3 rounded-xl border transition-colors cursor-pointer hover:shadow-md ${priorityClasses} mb-2`}>
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                                <button onClick={(e) => toggleTask(e, task)} aria-label={task.isDone ? 'Отметить невыполненной' : 'Отметить выполненной'} className="flex-shrink-0 text-slate-400 hover:text-indigo-500">
                                                    {task.isDone ? <CheckCircle2 className="w-5 h-5 text-indigo-500" /> : <Circle className="w-5 h-5" />}
                                                </button>
                                                <span className={`text-sm font-medium break-words ${task.isDone ? 'line-through text-slate-400' : ''}`}>{task.title}</span>
                                            </div>
                                            <div className="text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 px-2 py-1 rounded-lg flex-shrink-0">🍅 {task.pomodoroDone || 0}/{task.pomodoroPlan || 1}</div>
                                        </div>
                                        {taskNote && (
                                            <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 bg-white/50 dark:bg-black/20 p-2 rounded-lg flex items-start gap-2">
                                                <FileText className="w-3 h-3 mt-0.5 flex-shrink-0" />
                                                {taskNote.content}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </GlassCard>
                </div>
            </div>

            <TaskEditModal
                task={editingTask}
                isOpen={!!editingTask}
                onClose={() => setEditingTask(null)}
                onDelete={() => editingTask && deleteTask(editingTask.id)}
            />

            <EventEditModal
                event={editingEvent}
                isOpen={!!editingEvent}
                onClose={() => setEditingEvent(null)}
                onDelete={deleteEvent}
            />

            <EditModal isOpen={modalConfig.isOpen} title={modalConfig.title} initialValue={modalConfig.initialValue} isDelete={modalConfig.isDelete} onSave={modalConfig.onSave} onClose={() => setModalConfig(prev => ({ ...prev, isOpen: false }))} />
        </div>
    );
}