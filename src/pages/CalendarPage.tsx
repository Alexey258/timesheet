import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Task } from '../db/schema';
import Calendar from '../components/Calendar';

export default function CalendarPage() {
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [newTitle, setNewTitle] = useState('');

  // Загружаем задачи для выбранной даты
  const tasks = useLiveQuery(
    () => db.tasks.where('date').equals(selectedDate).toArray()
  ) || [];

  // Функция добавления задачи на выбранную дату
  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    await db.tasks.add({
      title: newTitle.trim(),
      date: selectedDate, // Привязываем к выбранному дню!
      isDone: false,
      priority: 'med',
      importance: 'med',
      isFocus: false,
      pomodoroDone: 0,
      pomodoroPlan: 1,
      updatedAt: Date.now(),
    });

    setNewTitle('');
  };

  // Функция переключения статуса
  const toggleTask = async (task: Task) => {
    if (!task.id) return;
    await db.tasks.update(task.id, { 
      isDone: !task.isDone,
      updatedAt: Date.now()
    });
  };

  return (
    <div className="max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Левая колонка: Календарь */}
      <div>
        <h1 className="text-2xl font-semibold mb-6">Календарь</h1>
        <Calendar selectedDate={selectedDate} onSelectDate={setSelectedDate} />
      </div>

      {/* Правая колонка: Задачи на выбранный день */}
      <div>
        <h2 className="text-xl font-semibold mb-6">
          Задачи на {new Date(selectedDate).toLocaleDateString('ru-RU')}
        </h2>

        {/* Форма добавления */}
        <form onSubmit={addTask} className="flex gap-2 mb-4">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Добавить задачу на этот день..."
            className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-slate-500 text-sm"
          />
          <button type="submit" className="px-3 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 text-sm">
            +
          </button>
        </form>
        
        <div className="space-y-2">
          {tasks.length === 0 ? (
            <p className="text-slate-500">На этот день задач нет.</p>
          ) : (
            tasks.map(task => (
              <div 
                key={task.id} 
                onClick={() => toggleTask(task)}
                className={`p-3 bg-white border rounded-lg shadow-sm cursor-pointer hover:border-slate-400 transition-colors ${
                  task.isDone ? 'opacity-50' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    checked={task.isDone} 
                    readOnly 
                    className="w-4 h-4" 
                  />
                  <span className={task.isDone ? 'line-through text-slate-500' : ''}>
                    {task.title}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}