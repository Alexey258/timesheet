import { useState } from 'react';

interface CalendarProps {
    selectedDate: string; // 'YYYY-MM-DD'
    onSelectDate: (date: string) => void;
}

export default function Calendar({ selectedDate, onSelectDate }: CalendarProps) {
    const [currentDate, setCurrentDate] = useState(new Date());

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    // Получаем первый день месяца и количество дней в нем
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Массив дней для отрисовки (пустые ячейки для смещения)
    const days = [];
    for (let i = 0; i < (firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1); i++) {
        days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
        days.push(i);
    }

    const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
    const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

    const monthNames = [
        'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
        'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
    ];

    const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

    // Проверяем, является ли день "сегодняшним"
    const todayStr = new Date().toISOString().split('T')[0];

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            {/* Шапка календаря */}
            <div className="flex justify-between items-center mb-6">
                <button onClick={prevMonth} className="p-2 hover:bg-slate-100 rounded-lg">&larr;</button>
                <h2 className="text-xl font-semibold">
                    {monthNames[month]} {year}
                </h2>
                <button onClick={nextMonth} className="p-2 hover:bg-slate-100 rounded-lg">&rarr;</button>
            </div>

            {/* Сетка календаря */}
            <div className="grid grid-cols-7 gap-1 text-center mb-2">
                {weekDays.map(day => (
                    <div key={day} className="text-sm text-slate-500 font-medium py-2">{day}</div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
                {days.map((day, index) => {
                    if (day === null) return <div key={`empty-${index}`} className="p-3"></div>;

                    // Формируем дату для этого дня в формате YYYY-MM-DD
                    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const isSelected = dateStr === selectedDate;
                    const isToday = dateStr === todayStr;

                    return (
                        <button
                            key={day}
                            onClick={() => onSelectDate(dateStr)}
                            className={`p-3 rounded-lg transition-colors ${isSelected
                                    ? 'bg-slate-900 text-white'
                                    : isToday
                                        ? 'bg-slate-200 font-bold text-slate-900'
                                        : 'hover:bg-slate-100 text-slate-700'
                                }`}
                        >
                            {day}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}