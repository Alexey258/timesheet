import { useState, useEffect, useRef, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { db } from '../db/schema';
import { Search, X, ListTodo, CalendarDays, Target, FileText, Folder, ArrowRight } from 'lucide-react';

interface CommandPaletteProps {
    isOpen: boolean;
    onClose: () => void;
}

type ResultType = 'task' | 'event' | 'goal' | 'note' | 'direction';

interface SearchResult {
    id: string;
    type: ResultType;
    title: string;
    subtitle?: string;
    path: string;
}

export default function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
    const navigate = useNavigate();
    const [query, setQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const resultsRef = useRef<HTMLDivElement>(null);

    const allTasks = useLiveQuery(() => db.tasks.filter(t => !t.deletedAt).toArray()) || [];
    const allEvents = useLiveQuery(() => db.events.filter(e => !e.deletedAt).toArray()) || [];
    const allGoals = useLiveQuery(() => db.goals.filter(g => !g.deletedAt).toArray()) || [];
    const allNotes = useLiveQuery(() => db.notes.filter(n => !n.deletedAt).toArray()) || [];
    const allDirections = useLiveQuery(() => db.directions.filter(d => !d.deletedAt).toArray()) || [];

    const results: SearchResult[] = useMemo(() => {
        if (!query.trim()) return [];
        const q = query.toLowerCase();

        const taskResults: SearchResult[] = allTasks
            .filter(t => t.title.toLowerCase().includes(q))
            .slice(0, 5)
            .map(t => ({
                id: t.id,
                type: 'task',
                title: t.title,
                subtitle: `${t.date} • 🍅 ${t.pomodoroPlan}`,
                path: '/',
            }));

        const eventResults: SearchResult[] = allEvents
            .filter(e => e.title.toLowerCase().includes(q))
            .slice(0, 5)
            .map(e => ({
                id: e.id,
                type: 'event',
                title: e.title,
                subtitle: `${e.date} • ${e.time || 'Весь день'}`,
                path: '/calendar',
            }));

        const goalResults: SearchResult[] = allGoals
            .filter(g => g.title.toLowerCase().includes(q))
            .slice(0, 5)
            .map(g => ({
                id: g.id,
                type: 'goal',
                title: g.title,
                subtitle: `Цель на ${g.year} • ${g.direction}`,
                path: '/year',
            }));

        const noteResults: SearchResult[] = allNotes
            .filter(n => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))
            .slice(0, 5)
            .map(n => ({
                id: n.id,
                type: 'note',
                title: n.title,
                subtitle: n.content.substring(0, 50) + (n.content.length > 50 ? '...' : ''),
                path: '/notes',
            }));

        const directionResults: SearchResult[] = allDirections
            .filter(d => d.name.toLowerCase().includes(q))
            .slice(0, 5)
            .map(d => ({
                id: d.id,
                type: 'direction',
                title: d.name,
                subtitle: 'Направление',
                path: '/year',
            }));

        return [...taskResults, ...eventResults, ...goalResults, ...noteResults, ...directionResults];
    }, [query, allTasks, allEvents, allGoals, allNotes, allDirections]);

    useEffect(() => {
        if (isOpen) {
            setQuery('');
            setSelectedIndex(0);
            setTimeout(() => inputRef.current?.focus(), 50);
        }
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex(prev => Math.max(prev - 1, 0));
            } else if (e.key === 'Enter' && results[selectedIndex]) {
                e.preventDefault();
                handleSelect(results[selectedIndex]);
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, results, selectedIndex, onClose]);

    useEffect(() => {
        // Прокрутка к выбранному элементу
        if (resultsRef.current) {
            const selectedEl = resultsRef.current.children[selectedIndex] as HTMLElement;
            selectedEl?.scrollIntoView({ block: 'nearest' });
        }
    }, [selectedIndex]);

    const handleSelect = (result: SearchResult) => {
        navigate(result.path);
        onClose();
    };

    const getIcon = (type: ResultType) => {
        switch (type) {
            case 'task': return <ListTodo className="w-4 h-4 text-indigo-500" />;
            case 'event': return <CalendarDays className="w-4 h-4 text-orange-500" />;
            case 'goal': return <Target className="w-4 h-4 text-emerald-500" />;
            case 'note': return <FileText className="w-4 h-4 text-blue-500" />;
            case 'direction': return <Folder className="w-4 h-4 text-purple-500" />;
        }
    };

    const getTypeLabel = (type: ResultType) => {
        switch (type) {
            case 'task': return 'Задача';
            case 'event': return 'Событие';
            case 'goal': return 'Цель';
            case 'note': return 'Заметка';
            case 'direction': return 'Направление';
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[300] flex items-start justify-center bg-slate-900/50 backdrop-blur-sm p-4 pt-[10vh]" onClick={onClose}>
            <div
                className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-700 overflow-hidden animate-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Поиск */}
                <div className="flex items-center gap-3 p-4 border-b border-slate-200 dark:border-slate-700">
                    <Search className="w-5 h-5 text-slate-400 flex-shrink-0" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
                        placeholder="Поиск по задачам, событиям, целям, заметкам..."
                        className="flex-1 bg-transparent text-slate-900 dark:text-white placeholder-slate-400 outline-none text-base"
                    />
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Результаты */}
                <div ref={resultsRef} className="max-h-[50vh] overflow-y-auto custom-scrollbar">
                    {query.trim() === '' ? (
                        <div className="p-8 text-center text-slate-400 dark:text-slate-500">
                            <Search className="w-12 h-12 mx-auto mb-3 opacity-30" />
                            <p className="text-sm">Начните вводить текст для поиска</p>
                        </div>
                    ) : results.length === 0 ? (
                        <div className="p-8 text-center text-slate-400 dark:text-slate-500">
                            <p className="text-sm">Ничего не найдено по запросу «{query}»</p>
                        </div>
                    ) : (
                        results.map((result, idx) => (
                            <div
                                key={`${result.type}-${result.id}`}
                                onClick={() => handleSelect(result)}
                                onMouseEnter={() => setSelectedIndex(idx)}
                                className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors border-l-2 ${idx === selectedIndex
                                    ? 'bg-indigo-50 dark:bg-indigo-900/20 border-l-indigo-500'
                                    : 'border-l-transparent hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                    }`}
                            >
                                <div className="flex-shrink-0">{getIcon(result.type)}</div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                            {result.title}
                                        </span>
                                        <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex-shrink-0">
                                            {getTypeLabel(result.type)}
                                        </span>
                                    </div>
                                    {result.subtitle && (
                                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                            {result.subtitle}
                                        </div>
                                    )}
                                </div>
                                <ArrowRight className={`w-4 h-4 flex-shrink-0 transition-opacity ${idx === selectedIndex ? 'text-indigo-500 opacity-100' : 'opacity-0'}`} />
                            </div>
                        ))
                    )}
                </div>

                {/* Подсказки */}
                <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 flex items-center gap-4 text-[10px] text-slate-400 dark:text-slate-500">
                    <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded">↑</kbd><kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded">↓</kbd> навигация</span>
                    <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded">Enter</kbd> выбрать</span>
                    <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded">Esc</kbd> закрыть</span>
                </div>
            </div>
        </div>
    );
}