import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Circle, Trash2, Target, Play, Pause, FileText } from 'lucide-react';
import type { Task, Note } from '../db/schema';

interface TaskListProps {
    focusTasks: Task[];
    otherTasks: Task[];
    allNotes: Note[];
    activeTaskId: string | null | undefined;
    isRunning: boolean;
    toggleTask: (task: Task) => void;
    toggleFocus: (task: Task) => void;
    startPomodoro: (task: Task) => void;
    setEditingTask: (task: Task) => void;
    deleteTask: (id: string, title: string) => void;
    setViewingImage: (url: string | null) => void;
    isLoading?: boolean;
}

function TaskCard({
    task,
    allNotes,
    activeTaskId,
    isRunning,
    toggleTask,
    toggleFocus,
    startPomodoro,
    setEditingTask,
    deleteTask,
    setViewingImage,
}: {
    task: Task;
    allNotes: Note[];
    activeTaskId: string | null | undefined;
    isRunning: boolean;
    toggleTask: (task: Task) => void;
    toggleFocus: (task: Task) => void;
    startPomodoro: (task: Task) => void;
    setEditingTask: (task: Task) => void;
    deleteTask: (id: string, title: string) => void;
    setViewingImage: (url: string | null) => void;
}) {
    const note = allNotes.find(n => n.taskId === task.id);
    const isActive = activeTaskId === task.id && isRunning;
    const hasImage = task.imageUrls && task.imageUrls.length > 0;

    const priorityColor =
        task.priority === 'high' ? 'border-l-red-500' :
            task.priority === 'med' ? 'border-l-orange-500' :
                'border-l-emerald-500';

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.15 }}
            onClick={() => setEditingTask(task)}
            className={`group relative bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 border-l-4 ${priorityColor} shadow-sm hover:shadow-md cursor-pointer transition-all ${task.isDone ? 'opacity-50' : ''} ${isActive ? 'ring-2 ring-indigo-500' : ''}`}
        >
            <div className="flex items-start gap-3">
                <button
                    onClick={(e) => { e.stopPropagation(); toggleTask(task); }}
                    aria-label={task.isDone ? 'Отметить невыполненной' : 'Отметить выполненной'}
                    className="mt-0.5 flex-shrink-0 text-slate-400 hover:text-indigo-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-full"
                >
                    {task.isDone
                        ? <CheckCircle2 className="w-5 h-5 text-indigo-500 fill-indigo-100 dark:fill-indigo-900/30" />
                        : <Circle className="w-5 h-5" />}
                </button>

                <div className="flex-1 min-w-0">
                    <div className={`font-medium break-words ${task.isDone ? 'line-through text-slate-500 dark:text-slate-400' : 'text-slate-800 dark:text-slate-100'}`}>
                        {task.title}
                    </div>

                    {note && (
                        <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50 p-2 rounded-lg flex items-start gap-2">
                            <FileText className="w-3 h-3 mt-0.5 flex-shrink-0" />
                            <span className="line-clamp-2">{note.content}</span>
                        </div>
                    )}

                    {hasImage && (
                        <div className="mt-2 flex gap-2">
                            {task.imageUrls!.map((url, i) => (
                                <button
                                    key={i}
                                    onClick={(e) => { e.stopPropagation(); setViewingImage(url); }}
                                    aria-label="Открыть изображение"
                                    className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 hover:opacity-80 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                >
                                    <img src={url} alt="" className="w-full h-full object-cover" />
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="mt-2 flex items-center gap-2 flex-wrap">
                        {task.isFocus && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 px-2 py-0.5 rounded-md">
                                <Target className="w-3 h-3" /> Фокус
                            </span>
                        )}
                        {task.pomodoroPlan > 0 && (
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-md">
                                🍅 {task.pomodoroDone}/{task.pomodoroPlan}
                            </span>
                        )}
                        {task.priority === 'high' && (
                            <span className="text-[10px] font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30 px-2 py-0.5 rounded-md">
                                Высокий
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                        onClick={(e) => { e.stopPropagation(); toggleFocus(task); }}
                        aria-label={task.isFocus ? 'Снять фокус' : 'Сделать фокусной'}
                        title={task.isFocus ? 'Снять фокус' : 'Сделать фокусной'}
                        className={`icon-btn ${task.isFocus ? 'text-amber-500' : 'text-slate-400 hover:text-amber-500'}`}
                    >
                        <Target className="w-4 h-4" />
                    </button>

                    {task.pomodoroPlan > 0 && (
                        <button
                            onClick={(e) => { e.stopPropagation(); startPomodoro(task); }}
                            aria-label={isActive ? 'Остановить помодоро' : 'Запустить помодоро'}
                            title={isActive ? 'Остановить помодоро' : 'Запустить помодоро'}
                            className={`icon-btn ${isActive ? 'text-indigo-500' : 'text-slate-400 hover:text-indigo-500'}`}
                        >
                            {isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        </button>
                    )}

                    <button
                        onClick={(e) => { e.stopPropagation(); deleteTask(task.id, task.title); }}
                        aria-label="Удалить задачу"
                        title="Удалить"
                        className="icon-btn text-slate-400 hover:text-red-500"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </motion.div>
    );
}

export function TaskList({
    focusTasks,
    otherTasks,
    allNotes,
    activeTaskId,
    isRunning,
    toggleTask,
    toggleFocus,
    startPomodoro,
    setEditingTask,
    deleteTask,
    setViewingImage,
    isLoading = false,
}: TaskListProps) {
    if (isLoading) {
        return (
            <div className="space-y-3">
                {[1, 2, 3].map(i => (
                    <div key={i} className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 animate-pulse">
                        <div className="flex items-start gap-3">
                            <div className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700" />
                            <div className="flex-1 space-y-2">
                                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
                                <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {focusTasks.length > 0 && (
                <div>
                    <h3 className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <Target className="w-4 h-4" /> Фокус дня
                    </h3>
                    <div className="space-y-3">
                        <AnimatePresence initial={false}>
                            {focusTasks.map(task => (
                                <TaskCard
                                    key={task.id}
                                    task={task}
                                    allNotes={allNotes}
                                    activeTaskId={activeTaskId}
                                    isRunning={isRunning}
                                    toggleTask={toggleTask}
                                    toggleFocus={toggleFocus}
                                    startPomodoro={startPomodoro}
                                    setEditingTask={setEditingTask}
                                    deleteTask={deleteTask}
                                    setViewingImage={setViewingImage}
                                />
                            ))}
                        </AnimatePresence>
                    </div>
                </div>
            )}

            {otherTasks.length > 0 && (
                <div>
                    {focusTasks.length > 0 && (
                        <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
                            Остальные задачи
                        </h3>
                    )}
                    <div className="space-y-3">
                        <AnimatePresence initial={false}>
                            {otherTasks.map(task => (
                                <TaskCard
                                    key={task.id}
                                    task={task}
                                    allNotes={allNotes}
                                    activeTaskId={activeTaskId}
                                    isRunning={isRunning}
                                    toggleTask={toggleTask}
                                    toggleFocus={toggleFocus}
                                    startPomodoro={startPomodoro}
                                    setEditingTask={setEditingTask}
                                    deleteTask={deleteTask}
                                    setViewingImage={setViewingImage}
                                />
                            ))}
                        </AnimatePresence>
                    </div>
                </div>
            )}
        </div>
    );
}