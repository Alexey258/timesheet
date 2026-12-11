import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Task, type Event, type Note } from '../db/schema';
import { createTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';
import EditModal from '../components/EditModal';
import TaskEditModal from '../components/TaskEditModal';
import { GlassCard } from '../components/GlassCard';
import { PageHeader } from '../components/PageHeader';
import { CheckCircle2, Circle, Calendar as CalendarIcon, FileText } from 'lucide-react';

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toLocaleDateString('sv-SE'));

  // Состояния для задач и событий
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventTime, setNewEventTime] = useState('12:00');
  const [newEventNote, setNewEventNote] = useState(''); // Заметка при создании события

  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Модалка редактирования события
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [editEventTitle, setEditEventTitle] = useState('');
  const [editEventNote, setEditEventNote] = useState('');

  // Стандартная модалка (для удаления или простых действий)
  const [modalConfig, setModalConfig] = useState({
    isOpen: false, title: '', initialValue: '', isDelete: false, onSave: (val: string) => { },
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
    await createTask({ title: newTaskTitle.trim(), date: selectedDate, isDone: false, priority: 'med', importance: 'med', isFocus: false, pomodoroDone: 0, pomodoroPlan: 1 });
    syncData().catch(console.error);
    setNewTaskTitle('');
  };

  const toggleTask = async (e: React.MouseEvent, task: Task) => {
    e.stopPropagation();
    await db.tasks.update(task.id, { isDone: !task.isDone, updatedAt: Date.now() });
    syncData().catch(console.error);
  };

  // Добавление события с заметкой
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

    syncData().catch(console.error);
    setNewEventTitle('');
    setNewEventNote('');
  };

  // Сохранение отредактированного события
  const handleSaveEvent = async () => {
    if (!editingEvent) return;

    await db.events.update(editingEvent.id, { title: editEventTitle, updatedAt: Date.now() });

    const existingNote = allNotes.find(n => n.eventId === editingEvent.id);
    if (existingNote) {
      await db.notes.update(existingNote.id, { content: editEventNote, updatedAt: Date.now() });
    } else if (editEventNote.trim()) {
      await db.notes.add({
        id: crypto.randomUUID(), title: editEventTitle, content: editEventNote,
        x: 50, y: 50, color: 'bg-orange-100 border-orange-300',
        eventId: editingEvent.id, updatedAt: Date.now(),
      });
    }

    syncData().catch(console.error);
    setEditingEvent(null);
  };

  const deleteEvent = async (id: string) => {
    if (confirm('Удалить событие?')) {
      await db.events.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
      // Удаляем связанную заметку
      const note = allNotes.find(n => n.eventId === id);
      if (note) await db.notes.update(note.id, { deletedAt: Date.now(), updatedAt: Date.now() });

      syncData().catch(console.error);
    }
  };

  const deleteTask = async (id: string) => {
    await db.tasks.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
    syncData().catch(console.error);
  };

  const renderDays = () => {
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(<div key={`empty-${i}`} className="h-10"></div>);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isSelected = selectedDate === dateStr;
      const isToday = new Date().toLocaleDateString('sv-SE') === dateStr;
      const hasTasks = allTasks.some(t => t.date === dateStr);
      const hasEvents = allEvents.some(e => e.date === dateStr);

      days.push(
        <div key={d} onClick={() => setSelectedDate(dateStr)} className={`h-10 w-10 flex flex-col items-center justify-center rounded-full cursor-pointer relative transition-colors ${isSelected ? 'bg-indigo-600 text-white shadow-md' : isToday ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-bold' : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'}`}>
          <span>{d}</span>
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
    <div className="max-w-7xl mx-auto h-[calc(100vh-140px)] flex flex-col">
      <PageHeader title="Календарь" subtitle="Управляйте задачами и встречами" />

      <div className="flex flex-col md:flex-row gap-8 flex-1 overflow-hidden">
        {/* Левая колонка: Сетка календаря */}
        <GlassCard className="w-full md:w-1/2 p-6 flex-shrink-0 h-fit">
          <div className="flex items-center justify-between mb-6">
            <button onClick={prevMonth} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors text-slate-500 dark:text-slate-400">&larr;</button>
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">{monthNames[month]} {year}</h2>
            <button onClick={nextMonth} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors text-slate-500 dark:text-slate-400">&rarr;</button>
          </div>
          <div className="grid grid-cols-7 gap-1 mb-2 text-center text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase">
            <div>Пн</div><div>Вт</div><div>Ср</div><div>Чт</div><div>Пт</div><div>Сб</div><div>Вс</div>
          </div>
          <div className="grid grid-cols-7 gap-1 place-items-center">{renderDays()}</div>
        </GlassCard>

        {/* Правая колонка: События и Задачи */}
        <div className="w-full md:w-1/2 flex flex-col gap-6 overflow-y-auto custom-scrollbar pr-2">

          {/* События */}
          <GlassCard className="p-6">
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2"><CalendarIcon className="w-5 h-5 text-orange-500" /> События на {selectedDate.split('-').reverse().join('.')}</h3>
            <form onSubmit={handleAddEvent} className="flex flex-col gap-2 mb-4">
              <div className="flex gap-2 w-full">
                <input type="time" value={newEventTime} onChange={(e) => setNewEventTime(e.target.value)} className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl text-sm w-28 bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white" />
                <input type="text" value={newEventTitle} onChange={(e) => setNewEventTitle(e.target.value)} placeholder="Встреча, звонок..." className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl text-sm focus:outline-none bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white" />
              </div>
              <div className="flex gap-2">
                <input type="text" value={newEventNote} onChange={(e) => setNewEventNote(e.target.value)} placeholder="Заметка к событию (необязательно)" className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl text-sm focus:outline-none bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white" />
                <button type="submit" className="px-4 py-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 font-medium">+</button>
              </div>
            </form>

            <div className="space-y-2">
              {selectedDayEvents.length === 0 ? <p className="text-slate-400 dark:text-slate-500 text-sm italic">Событий нет.</p> : selectedDayEvents.map(event => {
                const note = allNotes.find(n => n.eventId === event.id);
                return (
                  <div key={event.id} className="flex flex-col p-3 bg-orange-50/50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-900/50 rounded-xl">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-orange-600 dark:text-orange-400 font-bold font-mono text-sm bg-orange-100 dark:bg-orange-900/50 px-2 py-0.5 rounded-md">{event.time}</span>
                        <span className="text-slate-700 dark:text-slate-200 text-sm font-medium">{event.title}</span>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => { setEditingEvent(event); setEditEventTitle(event.title); setEditEventNote(note?.content || ''); }} className="text-slate-400 hover:text-indigo-500 p-1" title="Редактировать">✏️</button>
                        <button onClick={() => deleteEvent(event.id)} className="text-slate-400 hover:text-red-500 p-1" title="Удалить">✕</button>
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
          </GlassCard>

          {/* Задачи */}
          <GlassCard className="p-6">
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-indigo-500" /> Задачи на этот день</h3>
            <form onSubmit={handleAddTask} className="flex flex-col sm:flex-row gap-2 mb-4">
              <input type="text" value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} placeholder="Новая задача..." className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl text-sm focus:outline-none bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white" />
              <button type="submit" className="w-full sm:w-auto px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium">+</button>
            </form>
            <div className="space-y-2">
              {selectedDayTasks.length === 0 ? <p className="text-slate-400 dark:text-slate-500 text-sm italic">Задач нет.</p> : selectedDayTasks.map(task => (
                <div key={task.id} onClick={() => setEditingTask(task)} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 cursor-pointer hover:shadow-md transition-all">
                  <div className="flex items-center gap-3 flex-1">
                    <button onClick={(e) => toggleTask(e, task)} className="flex-shrink-0 text-slate-400 hover:text-indigo-500">
                      {task.isDone ? <CheckCircle2 className="w-5 h-5 text-indigo-500" /> : <Circle className="w-5 h-5" />}
                    </button>
                    <span className={`text-sm font-medium ${task.isDone ? 'line-through text-slate-400' : ''}`}>{task.title}</span>
                  </div>
                  <div className="text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 px-2 py-1 rounded-lg">🍅 {task.pomodoroDone || 0}/{task.pomodoroPlan || 1}</div>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>

      {/* Модалка редактирования задачи с удалением */}
      <TaskEditModal
        task={editingTask}
        isOpen={!!editingTask}
        onClose={() => setEditingTask(null)}
        onDelete={() => editingTask && deleteTask(editingTask.id)}
      />

      {/* Модалка редактирования события */}
      {editingEvent && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-lg w-full shadow-2xl animate-in zoom-in-95 duration-200">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Редактировать событие</h2>

            <input type="text" value={editEventTitle} onChange={(e) => setEditEventTitle(e.target.value)} placeholder="Название события" className="w-full px-4 py-2 mb-3 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-medium" />

            <textarea value={editEventNote} onChange={(e) => setEditEventNote(e.target.value)} placeholder="Заметка к событию" rows={4} className="w-full px-4 py-2 mb-6 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm resize-none" />

            <div className="flex gap-3 justify-end">
              <button onClick={() => setEditingEvent(null)} className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl font-medium transition-colors">Отмена</button>
              <button onClick={handleSaveEvent} className="px-6 py-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 font-medium shadow-sm transition-colors">Сохранить</button>
            </div>
          </div>
        </div>
      )}

      <EditModal isOpen={modalConfig.isOpen} title={modalConfig.title} initialValue={modalConfig.initialValue} isDelete={modalConfig.isDelete} onSave={modalConfig.onSave} onClose={() => setModalConfig(prev => ({ ...prev, isOpen: false }))} />
    </div>
  );
}