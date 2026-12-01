import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Task, type Event } from '../db/schema';
import { createTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toLocaleDateString('sv-SE'));
  const [newTaskTitle, setNewTaskTitle] = useState('');

  // Состояния для создания события
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventTime, setNewEventTime] = useState('12:00');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];

  // Загружаем данные
  const allTasks = useLiveQuery(() => db.tasks.filter(t => !t.deletedAt).toArray()) || [];
  const allEvents = useLiveQuery(() => db.events.filter(e => !e.deletedAt).toArray()) || [];

  const selectedDayTasks = allTasks.filter(t => t.date === selectedDate);
  const selectedDayEvents = allEvents.filter(e => e.date === selectedDate).sort((a, b) => (a.time || '').localeCompare(b.time || ''));

  // Логика календаря
  const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y: number, m: number) => {
    const day = new Date(y, m, 1).getDay();
    return day === 0 ? 6 : day - 1;
  };

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  // Добавление задачи
  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    await createTask({
      title: newTaskTitle.trim(),
      date: selectedDate,
      isDone: false,
      priority: 'med',
      importance: 'med',
      isFocus: false,
      pomodoroDone: 0,
      pomodoroPlan: 1,
    });

    syncData().catch(console.error);
    setNewTaskTitle('');
  };

  // Добавление события
  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventTitle.trim()) return;

    await db.events.add({
      id: crypto.randomUUID(),
      title: newEventTitle.trim(),
      date: selectedDate,
      time: newEventTime,
      updatedAt: Date.now(),
    });

    syncData().catch(console.error);
    setNewEventTitle('');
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
        <div
          key={d}
          onClick={() => setSelectedDate(dateStr)}
          className={`h-10 w-10 flex flex-col items-center justify-center rounded-full cursor-pointer relative transition-colors ${isSelected ? 'bg-indigo-600 text-white shadow-md' :
              isToday ? 'bg-indigo-100 text-indigo-700 font-bold' : 'hover:bg-slate-100 text-slate-700'
            }`}
        >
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

      {/* ЛЕВАЯ КОЛОНКА: Календарь */}
      <div className="w-full md:w-1/2 bg-white p-6 rounded-2xl shadow-sm border border-slate-200 h-fit">
        <div className="flex items-center justify-between mb-6">
          <button onClick={prevMonth} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500">&larr;</button>
          <h2 className="text-xl font-bold text-slate-800">{monthNames[month]} {year}</h2>
          <button onClick={nextMonth} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500">&rarr;</button>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-2 text-center text-xs font-semibold text-slate-400 uppercase">
          <div>Пн</div><div>Вт</div><div>Ср</div><div>Чт</div><div>Пт</div><div>Сб</div><div>Вс</div>
        </div>

        <div className="grid grid-cols-7 gap-1 place-items-center">
          {renderDays()}
        </div>
      </div>

      {/* ПРАВАЯ КОЛОНКА: События и Задачи */}
      <div className="w-full md:w-1/2 flex flex-col gap-6">

        {/* БЛОК СОБЫТИЙ */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <span>📅</span> События на {selectedDate.split('-').reverse().join('.')}
          </h3>

          <form onSubmit={handleAddEvent} className="flex gap-2 mb-4">
            <input
              type="time"
              value={newEventTime}
              onChange={(e) => setNewEventTime(e.target.value)}
              className="px-2 py-2 border border-slate-300 rounded-lg text-sm w-24"
            />
            <input
              type="text"
              value={newEventTitle}
              onChange={(e) => setNewEventTitle(e.target.value)}
              placeholder="Встреча, звонок..."
              className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none"
            />
            <button type="submit" className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 font-medium">+</button>
          </form>

          <div className="space-y-2">
            {selectedDayEvents.length === 0 ? (
              <p className="text-slate-400 text-sm">Событий нет.</p>
            ) : (
              selectedDayEvents.map(event => (
                <div key={event.id} className="flex items-center gap-3 p-3 bg-orange-50 border border-orange-100 rounded-xl">
                  <span className="text-orange-600 font-bold font-mono text-sm">{event.time}</span>
                  <span className="text-slate-700 text-sm font-medium">{event.title}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* БЛОК ЗАДАЧ */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <span>✅</span> Задачи на этот день
          </h3>

          <form onSubmit={handleAddTask} className="flex gap-2 mb-4">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Новая задача..."
              className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none"
            />
            <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium">+</button>
          </form>

          <div className="space-y-2">
            {selectedDayTasks.length === 0 ? (
              <p className="text-slate-400 text-sm">Задач нет.</p>
            ) : (
              selectedDayTasks.map(task => (
                <div key={task.id} className="flex items-center gap-3 p-3 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-100">
                  <input type="checkbox" checked={task.isDone} readOnly className="w-4 h-4 rounded" />
                  <span className={task.isDone ? 'line-through text-slate-400 text-sm' : 'text-slate-700 text-sm'}>
                    {task.title}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}