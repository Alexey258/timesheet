import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/schema';
import { Search, X, ListTodo, CalendarDays, Target, Folder, ArrowRight, Home, Calendar, CalendarRange, Timer, BarChart2, Settings, HelpCircle } from 'lucide-react';

interface CommandPaletteProps {
    isOpen: boolean;
    onClose: () => void;
}

interface CommandItem {
    id: string;
    label: string;
    icon: any;
    action: () => void;
    category: string;
}

export default function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
    const [query, setQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);
    const navigate = useNavigate();
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);

    const tasks = useLiveQuery(() => db.tasks.filter(t => !t.deletedAt).toArray()) || [];
    const events = useLiveQuery(() => db.events.filter(e => !e.deletedAt).toArray()) || [];
    const goals = useLiveQuery(() => db.goals.filter(g => !g.deletedAt).toArray()) || [];
    const notes = useLiveQuery(() => db.notes.filter(n => !n.deletedAt).toArray()) || [];

    const navigationItems: CommandItem[] = [
        { id: 'nav-today', label: 'Сегодня', icon: Home, action: () => { navigate('/'); onClose(); }, category: 'Навигация' },
        { id: 'nav-calendar', label: 'Календарь', icon: Calendar, action: () => { navigate('/calendar'); onClose(); }, category: 'Навигация' },
        { id: 'nav-week', label: 'Неделя', icon: CalendarDays, action: () => { navigate('/week'); onClose(); }, category: 'Навигация' },
        { id: 'nav-month', label: 'Месяц', icon: CalendarRange, action: () => { navigate('/month'); onClose(); }, category: 'Навигация' },
        { id: 'nav-year', label: 'Год', icon: Target, action: () => { navigate('/year'); onClose(); }, category: 'Навигация' },
        { id: 'nav-pomodoro', label: 'Помодоро', icon: Timer, action: () => { navigate('/pomodoro'); onClose(); }, category: 'Навигация' },
        { id: 'nav-stats', label: 'Статистика', icon: BarChart2, action: () => { navigate('/stats'); onClose(); }, category: 'Навигация' },
        { id: 'nav-notes', label: 'Заметки', icon: Folder, action: () => { navigate('/notes'); onClose(); }, category: 'Навигация' },
        { id: 'nav-settings', label: 'Настройки', icon: Settings, action: () => { navigate('/settings'); onClose(); }, category: 'Навигация' },
        { id: 'nav-help', label: 'Помощь', icon: HelpCircle, action: () => { navigate('/help'); onClose(); }, category: 'Навигация' },
    ];

    const allItems = useMemo(() => {
        const q = query.trim().toLowerCase();

        const taskItems: CommandItem[] = tasks
            .filter(t => !q || t.title.toLowerCase().includes(q))
            .slice(0, 10)
            .map(t => ({
                id: `task-${t.id}`,
                label: t.title,
                icon: ListTodo,
                action: () => { navigate('/', { state: { editTaskId: t.id } }); onClose(); },
                category: 'Задачи',
            }));

        const eventItems: CommandItem[] = events
            .filter(e => !q || e.title.toLowerCase().includes(q))
            .slice(0, 10)
            .map(e => ({
                id: `event-${e.id}`,
                label: `${e.title} (${e.date})`,
                icon: CalendarDays,
                action: () => { navigate('/', { state: { editEventId: e.id } }); onClose(); },
                category: 'События',
            }));

        const goalItems: CommandItem[] = goals
            .filter(g => !q || g.title.toLowerCase().includes(q))
            .slice(0, 10)
            .map(g => ({
                id: `goal-${g.id}`,
                label: g.title,
                icon: Target,
                action: () => { navigate('/year', { state: { editGoalId: g.id } }); onClose(); },
                category: 'Цели',
            }));

        const noteItems: CommandItem[] = notes
            .filter(n => !q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))
            .slice(0, 10)
            .map(n => ({
                id: `note-${n.id}`,
                label: n.title,
                icon: Folder,
                action: () => { navigate('/notes', { state: { editNoteId: n.id } }); onClose(); },
                category: 'Заметки',
            }));

        const navFiltered = navigationItems.filter(item =>
            !q || item.label.toLowerCase().includes(q)
        );

        return [...navFiltered, ...taskItems, ...eventItems, ...goalItems, ...noteItems];
    }, [query, tasks, events, goals, notes, navigate, onClose]);

    useEffect(() => {
        setSelectedIndex(0);
    }, [query]);

    useEffect(() => {
        if (isOpen) {
            setQuery('');
            setSelectedIndex(0);
            setTimeout(() => inputRef.current?.focus(), 50);
        }
    }, [isOpen]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isOpen) return;
            if (e.key === 'Escape') {
                onClose();
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex(i => Math.min(i + 1, allItems.length - 1));
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex(i => Math.max(i - 1, 0));
            } else if (e.key === 'Enter') {
                e.preventDefault();
                const item = allItems[selectedIndex];
                if (item) item.action();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, allItems, selectedIndex, onClose]);

    useEffect(() => {
        const el = listRef.current?.querySelector(`[data-index="${selectedIndex}"]`);
        el?.scrollIntoView({ block: 'nearest' });
    }, [selectedIndex]);

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[120] flex items-start justify-center pt-[15vh] px-4 bg-slate-900/50 backdrop-blur-sm"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ opacity: 0, y: -20, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -20, scale: 0.98 }}
                        transition={{ duration: 0.15 }}
                        onClick={(e) => e.stopPropagation()}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Командная палитра"
                        className="w-full max-w-2xl bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
                    >
                        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                            <Search className="w-5 h-5 text-slate-400 flex-shrink-0" />
                            <input
                                ref={inputRef}
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Поиск или команда..."
                                aria-label="Поиск или команда"
                                className="flex-1 bg-transparent outline-none text-slate-900 dark:text-white placeholder-slate-400 text-sm"
                            />
                            {query && (
                                <button
                                    onClick={() => setQuery('')}
                                    aria-label="Очистить"
                                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                            <button
                                onClick={onClose}
                                aria-label="Закрыть"
                                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div ref={listRef} className="max-h-[50vh] overflow-y-auto custom-scrollbar py-2">
                            {allItems.length === 0 ? (
                                <div className="px-4 py-8 text-center text-slate-400 text-sm">
                                    Ничего не найдено
                                </div>
                            ) : (
                                allItems.map((item, index) => {
                                    const Icon = item.icon;
                                    return (
                                        <button
                                            key={item.id}
                                            data-index={index}
                                            onClick={item.action}
                                            onMouseEnter={() => setSelectedIndex(index)}
                                            className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${index === selectedIndex
                                                ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                                }`}
                                        >
                                            <Icon className="w-4 h-4 flex-shrink-0 text-slate-400" />
                                            <span className="flex-1 truncate text-sm">{item.label}</span>
                                            <span className="text-[10px] text-slate-400 uppercase tracking-wider">{item.category}</span>
                                            <ArrowRight className="w-3 h-3 text-slate-300" />
                                        </button>
                                    );
                                })
                            )}
                        </div>

                        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 flex gap-4 flex-wrap">
                            <span><kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded">Ctrl+K</kbd> открыть</span>
                            <span><kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded">↑↓</kbd> выбор</span>
                            <span><kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded">Enter</kbd> перейти</span>
                            <span><kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded">Esc</kbd> закрыть</span>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}