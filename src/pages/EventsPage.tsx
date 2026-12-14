import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Event } from '../db/schema';
import { syncData } from '../sync/syncEngine';
import { GlassCard } from '../components/GlassCard';
import { PageHeader } from '../components/PageHeader';
import EventEditModal from '../components/EventEditModal';
import { Calendar, Clock, Plus } from 'lucide-react';

export default function EventsPage() {
    const [newTitle, setNewTitle] = useState('');
    const [newTime, setNewTime] = useState('12:00');
    const [newDate, setNewDate] = useState(new Date().toLocaleDateString('sv-SE'));
    const [editingEvent, setEditingEvent] = useState<Event | null>(null);

    const allEvents = useLiveQuery(() => db.events.filter(e => !e.deletedAt).toArray()) || [];

    const handleAddEvent = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim()) return;

        await db.events.add({
            id: crypto.randomUUID(),
            title: newTitle.trim(),
            date: newDate,
            time: newTime,
            updatedAt: Date.now(),
        });

        syncData().catch(console.error);
        setNewTitle('');
        setNewTime('12:00');
    };

    const deleteEvent = async (id: string) => {
        await db.events.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
        syncData().catch(console.error);
    };

    const eventsByDay = allEvents.reduce((acc, event) => {
        if (!acc[event.date]) acc[event.date] = [];
        acc[event.date].push(event);
        return acc;
    }, {} as Record<string, Event[]>);

    const sortedDays = Object.keys(eventsByDay).sort();

    return (
        <div className="max-w-4xl mx-auto h-[calc(100vh-140px)] flex flex-col">
            <PageHeader title="События" subtitle="Управляйте встречами и важными датами" />

            <GlassCard className="flex flex-col sm:flex-row gap-2 mb-6 p-2 flex-shrink-0">
                <form onSubmit={handleAddEvent} className="flex flex-col sm:flex-row gap-2 w-full">
                    <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="px-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm sm:text-base backdrop-blur-sm cursor-pointer" />
                    <input type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)} className="px-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white text-sm sm:text-base backdrop-blur-sm cursor-pointer w-24" />
                    <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Название события..." className="flex-1 px-4 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/50 text-sm sm:text-base bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white placeholder-slate-400" />
                    <button type="submit" className="px-6 py-2.5 bg-orange-500 text-white rounded-xl hover:bg-orange-600 font-medium text-sm sm:text-base transition-colors shadow-sm flex items-center gap-2 justify-center">
                        <Plus className="w-4 h-4" /> Добавить
                    </button>
                </form>
            </GlassCard>

            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-6">
                {sortedDays.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 py-20 bg-white/40 dark:bg-slate-800/40 rounded-3xl border border-slate-200 dark:border-slate-700 border-dashed bg-dots">
                        <Calendar className="w-12 h-12 mb-2 opacity-50" />
                        <p className="text-lg">У вас пока нет событий.</p>
                    </div>
                ) : (
                    sortedDays.map(dateStr => {
                        const dayEvents = eventsByDay[dateStr].sort((a, b) => (a.time || '').localeCompare(b.time || ''));
                        const dateObj = new Date(dateStr);
                        const dayName = dateObj.toLocaleDateString('ru-RU', { weekday: 'long' });
                        const dayNum = dateObj.getDate();
                        const monthName = dateObj.toLocaleDateString('ru-RU', { month: 'long' });
                        const isToday = new Date().toLocaleDateString('sv-SE') === dateStr;

                        return (
                            <GlassCard key={dateStr} className="flex flex-col sm:flex-row gap-4 p-4 items-start">
                                <div className={`flex sm:flex-col items-center justify-center w-full sm:w-20 h-12 sm:h-20 rounded-xl border flex-shrink-0 gap-2 sm:gap-0 ${isToday ? 'bg-orange-500 text-white border-orange-500 shadow-md' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'}`}>
                                    <span className="text-[10px] uppercase font-bold opacity-80">{dayName}</span>
                                    <span className="text-xl sm:text-2xl font-bold">{dayNum}</span>
                                    <span className="text-[10px] uppercase font-bold opacity-80">{monthName}</span>
                                </div>

                                <div className="flex-1 space-y-2 w-full">
                                    {dayEvents.map(event => (
                                        <div key={event.id} onClick={() => setEditingEvent(event)} className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 cursor-pointer hover:shadow-md transition-all group">
                                            <div className="flex items-center gap-1 text-xs font-bold text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/30 px-2 py-1 rounded-lg">
                                                <Clock className="w-3.5 h-3.5" /> {event.time || 'Весь день'}
                                            </div>
                                            <span className="flex-1 text-sm font-medium text-slate-800 dark:text-slate-100">{event.title}</span>
                                        </div>
                                    ))}
                                </div>
                            </GlassCard>
                        );
                    })
                )}
            </div>

            <EventEditModal event={editingEvent} isOpen={!!editingEvent} onClose={() => setEditingEvent(null)} onDelete={deleteEvent} />
        </div>
    );
}