import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Task } from '../db/schema';
import { createTask, updateTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';
import EditModal from '../components/EditModal';

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toLocaleDateString('sv-SE'));
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventTime, setNewEventTime] = useState('12:00');

  const [modalConfig, setModalConfig] = useState({
    isOpen: false,
    title: '',
    initialValue: '',
    isDelete: false,
    onSave: (val: string) => { },
  });

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthNames = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];

  const allTasks = useLiveQuery(() => db.tasks.filter(t => !t.deletedAt).toArray()) || [];
  const allEvents = useLiveQuery(() => db.events.filter(e => !e.deletedAt).toArray()) || [];

  const priorityOrder = { high: 0, med: 1, low: 2 };
  const selectedDayTasks = allTasks
    .filter(t => t.date === selectedDate)
    .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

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

  const openEditModal = (title: string, initialValue: string, onSave: (val: string) => void) => {
    setModalConfig({ isOpen: true, title, initialValue, isDelete: false, onSave });
  };

  const openDeleteModal = (initialValue: string, onSave: (val: string) => void) => {
    setModalConfig({ isOpen: true, title: 'Подтверждение удаления', initialValue, isDelete: true, onSave });
  };

  const closeModal = () => setModalConfig(prev => ({ ...prev, isOpen: false }));

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    await createTask({ title: newTaskTitle.trim(), date: selectedDate, isDone: false, priority: 'med', importance: 'med', isFocus: false, pomodoroDone: 0, pomodoroPlan: 1 });
    syncData().catch(console.error);
    setNewTaskTitle('');
  };

  const toggleTask = async (task: Task) => {
    await updateTask(task.id, { isDone: !task.isDone });
    syncData().catch(console.error);
  };

  const editTask = (task: Task) => {
    openEditModal('Редактировать задачу', task.title, async (newTitle) => {
      if (newTitle.trim()) {
        await updateTask(task.id, { title: newTitle.trim() });
        syncData().catch(console.error);
      }
    });
  };

  const deleteTask = (id: string, title: string) => {
    openDeleteModal(title, async () => {
      await updateTask(id, { deletedAt: Date.now() });
      syncData().catch(console.error);
    });
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventTitle.trim()) return;
    await db.events.add({ id: crypto.randomUUID(), title: newEventTitle.trim(), date: selectedDate, time: newEventTime, updatedAt: Date.now() });
    syncData().catch(console.error);
    setNewEventTitle('');
  };

  const editEvent = (event: any) => {
    openEditModal('Редактировать событие', event.title, async (newTitle) => {
      if (newTitle.trim()) {
        await db.events.update(event.id, { title: newTitle.trim(), updatedAt: Date.now() });
        syncData().catch(console.error);
      }
    });
  };

  const deleteEvent = (id: string, title: string) => {
    openDeleteModal(title, async () => {
      await db.events.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
      syncData().catch(console.error);
    });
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
    <div className="max-w-5xl mx-auto flex flex-col md:flex-row gap-8">
      <div className="w-full md:w-1/2 bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 transition-colors">
        <div className="flex items-center justify-between mb-6">
          <button onClick={prevMonth} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors text-slate-500 dark:text-slate-400">&larr;</button>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">{monthNames[month]} {year}</h2>
          <button onClick={nextMonth} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors text-slate-500 dark:text-slate-400">&rarr;</button>
        </div>
        <div className="grid grid-cols-7 gap-1 mb-2 text-center text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase">
          <div>Пн</div><div>Вт</div><div>Ср</div><div>Чт</div><div>Пт</div><div>Сб</div><div>Вс</div>
        </div>
        <div className="grid grid-cols-7 gap-1 place-items-center">{renderDays()}</div>
      </div>

      <div className="w-full md:w-1/2 flex flex-col gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 transition-colors">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2"><span>📅</span> События на {selectedDate.split('-').reverse().join('.')}</h3>
          <form onSubmit={handleAddEvent} className="flex flex-col sm:flex-row gap-2 mb-4">
            <div className="flex gap-2 w-full">
              <input type="time" value={newEventTime} onChange={(e) => setNewEventTime(e.target.value)} className="px-2 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm w-24 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />
              <input type="text" value={newEventTitle} onChange={(e) => setNewEventTitle(e.target.value)} placeholder="Встреча, звонок..." className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400" />
            </div>
            <button type="submit" className="w-full sm:w-auto px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 font-medium">+</button>
          </form>
          <div className="space-y-2">
            {selectedDayEvents.length === 0 ? <p className="text-slate-400 dark:text-slate-500 text-sm">Событий нет.</p> : selectedDayEvents.map(event => (
              <div key={event.id} className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-900/50 rounded-xl">
                <div className="flex items-center gap-3">
                  <span className="text-orange-600 dark:text-orange-400 font-bold font-mono text-sm">{event.time}</span>
                  <span className="text-slate-700 dark:text-slate-200 text-sm font-medium">{event.title}</span>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => editEvent(event)} className="text-slate-400 hover:text-indigo-500 p-1" title="Редактировать">✏️</button>
                  <button onClick={() => deleteEvent(event.id, event.title)} className="text-red-400 hover:text-red-600 p-1" title="Удалить">✕</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 transition-colors">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2"><span>✅</span> Задачи на этот день</h3>
          <form onSubmit={handleAddTask} className="flex flex-col sm:flex-row gap-2 mb-4">
            <input type="text" value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} placeholder="Новая задача..." className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400" />
            <button type="submit" className="w-full sm:w-auto px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium">+</button>
          </form>
          <div className="space-y-2">
            {selectedDayTasks.length === 0 ? <p className="text-slate-400 dark:text-slate-500 text-sm">Задач нет.</p> : selectedDayTasks.map(task => {
              const priorityClasses = task.isDone
                ? 'opacity-50 bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700'
                : task.priority === 'high' ? 'bg-white dark:bg-slate-800 border-[3px] border-red-500 dark:border-red-600' :
                  task.priority === 'med' ? 'bg-white dark:bg-slate-800 border-[3px] border-orange-500 dark:border-orange-600' :
                    'bg-white dark:bg-slate-800 border-[3px] border-emerald-500 dark:border-emerald-600';

              return (
                <div key={task.id} className={`flex items-center justify-between p-3 rounded-xl border transition-colors ${priorityClasses}`}>
                  <div className="flex items-center gap-3 flex-1 cursor-pointer" onClick={() => toggleTask(task)}>
                    <input type="checkbox" checked={task.isDone} readOnly className="w-4 h-4 rounded border-slate-300 dark:border-slate-600" />
                    <span className={task.isDone ? 'line-through text-slate-400 dark:text-slate-500 text-sm' : 'text-slate-700 dark:text-slate-200 text-sm'}>{task.title}</span>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={(e) => { e.stopPropagation(); editTask(task); }} className="text-slate-400 hover:text-indigo-500 p-1" title="Редактировать">✏️</button>
                    <button onClick={(e) => { e.stopPropagation(); deleteTask(task.id, task.title); }} className="text-slate-400 hover:text-red-500 p-1" title="Удалить">🗑</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <EditModal isOpen={modalConfig.isOpen} title={modalConfig.title} initialValue={modalConfig.initialValue} isDelete={modalConfig.isDelete} onSave={modalConfig.onSave} onClose={closeModal} />
    </div>
  );
}