import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { createTask } from '../db/dbHelpers';
import { syncData } from '../sync/syncEngine';

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  // Выбранный день (по умолчанию — сегодня)
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toLocaleDateString('sv-SE'));
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
    "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
  ];

  // Получаем ВСЕ задачи из базы (кроме удаленных)
  const allTasks = useLiveQuery(
    () => db.tasks.filter(t => !t.deletedAt).toArray()
  ) || [];

  // ФИЛЬТРАЦИЯ: Оставляем только задачи на выбранный день
  const selectedDayTasks = allTasks.filter(t => t.date === selectedDate);

  // Логика генерации сетки календаря
  const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y: number, m: number) => {
    const day = new Date(y, m, 1).getDay();
    return day === 0 ? 6 : day - 1; // Пн = 0, Вс = 6
  };

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  // Добавление задачи на выбранный день
  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    await createTask({
      title: newTaskTitle.trim(),
      date: selectedDate, // Привязываем к выбранному дню!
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

  const renderDays = () => {
    const days = [];
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="h-10"></div>);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isSelected = selectedDate === dateStr;
      const isToday = new Date().toLocaleDateString('sv-SE') === dateStr;

      // Считаем задачи именно на этот день
      const dayTasksCount = allTasks.filter(t => t.date === dateStr).length;

      days.push(
        <div
          key={d}
          onClick={() => setSelectedDate(dateStr)}
          className={`h-10 w-10 flex flex-col items-center justify-center rounded-full cursor-pointer relative transition-colors ${isSelected ? 'bg-indigo-600 text-white shadow-md' :
              isToday ? 'bg-indigo-100 text-indigo-700 font-bold' : 'hover:bg-slate-100 text-slate-700'
            }`}
        >
          <span>{d}</span>
          {dayTasksCount > 0 && (
            <div className={`absolute bottom-1 w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-indigo-500'}`}></div>
          )}
        </div>
      );
    }
    return days;
  };

  // Форматируем дату для красивого вывода (29.11.2026)
  const formattedSelectedDate = selectedDate.split('-').reverse().join('.');

  return (
    <div className="max-w-5xl mx-auto flex flex-col md:flex-row gap-8">

      {/* ЛЕВАЯ КОЛОНКА: Календарь */}
      <div className="w-full md:w-1/2 bg-white p-6 rounded-2xl shadow-sm border border-slate-200 h-fit">
        <div className="flex items-center justify-between mb-6">
          <button onClick={prevMonth} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500">
            &larr;
          </button>
          <h2 className="text-xl font-bold text-slate-800">
            {monthNames[month]} {year}
          </h2>
          <button onClick={nextMonth} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500">
            &rarr;
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-2 text-center text-xs font-semibold text-slate-400 uppercase">
          <div>Пн</div><div>Вт</div><div>Ср</div><div>Чт</div><div>Пт</div><div>Сб</div><div>Вс</div>
        </div>

        <div className="grid grid-cols-7 gap-1 place-items-center">
          {renderDays()}
        </div>
      </div>

      {/* ПРАВАЯ КОЛОНКА: Задачи на выбранный день */}
      <div className="w-full md:w-1/2 flex flex-col gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-lg font-bold text-slate-800 mb-4">
            Задачи на {formattedSelectedDate}
          </h3>

          {/* Форма быстрого добавления прямо в календаре */}
          <form onSubmit={handleAddTask} className="flex gap-2 mb-6">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Добавить задачу на этот день..."
              className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500 text-sm"
            />
            <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">
              +
            </button>
          </form>

          {/* СПИСОК ЗАДАЧ (только на выбранный день) */}
          <div className="space-y-2">
            {selectedDayTasks.length === 0 ? (
              <p className="text-slate-400 text-sm py-4 text-center">На этот день задач нет.</p>
            ) : (
              selectedDayTasks.map(task => (
                <div key={task.id} className="flex items-center gap-3 p-3 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors border border-slate-100">
                  <input
                    type="checkbox"
                    checked={task.isDone}
                    readOnly
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className={task.isDone ? 'line-through text-slate-400' : 'text-slate-700'}>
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