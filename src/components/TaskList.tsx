import { memo } from 'react';
import { motion } from 'framer-motion';
import { Target, Play, Pause, Clock, Pencil, Trash2, Check, FileText } from 'lucide-react';
import type { Task, Note } from '../db/schema';
import { SkeletonList } from './Skeleton';

interface TaskListProps {
    focusTasks: Task[];
    otherTasks: Task[];
    allNotes: Note[];
    activeTaskId?: string;
    isRunning: boolean;
    toggleTask: (task: Task) => void;
    toggleFocus: (task: Task) => void;
    startPomodoro: (task: Task) => void;
    setEditingTask: (task: Task) => void;
    deleteTask: (id: string, title: string) => void;
    setViewingImage: (url: string | null) => void;
    isLoading?: boolean;
}

const TaskCard = ({
    task, taskNote, activeTaskId, isRunning,
    toggleTask, toggleFocus, startPomodoro, setEditingTask, deleteTask, setViewingImage
}: {
    task: Task;
    taskNote?: Note;
    activeTaskId?: string;
    isRunning: boolean;
    toggleTask: (task: Task) => void;
    toggleFocus: (task: Task) => void;
    startPomodoro: (task: Task) => void;
    setEditingTask: (task: Task) => void;
    deleteTask: (id: string, title: string) => void;
    setViewingImage: (url: string | null) => void;
}) => {
    const baseClasses = "group flex flex-col px-6 py-5 bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.05)] transition-all hover:shadow-md hover:border-indigo-100 dark:hover:border-indigo-900/50";

    const priorityClasses = task.isDone
        ? 'opacity-60 bg-slate-50/50 dark:bg-slate-800/50'
        : task.priority === 'high' ? 'border-l-4 border-l-red-500' :
            task.priority === 'med' ? 'border-l-4 border-l-amber-500' :
                'border-l-4 border-l-emerald-500';

    const progressPercent = task.pomodoroPlan > 0
        ? Math.min(100, (task.pomodoroDone / task.pomodoroPlan) * 100)
        : 0;

    const firstImage = task.imageUrls && task.imageUrls.length > 0 ? task.imageUrls[0] : null;

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className={`${baseClasses} ${priorityClasses} ${task.isFocus ? 'ring-2 ring-indigo-500/20 bg-indigo-50/30 dark:bg-indigo-900/10' : ''}`}
        >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">

                <div className="flex items-start gap-4 flex-1 cursor-pointer" onClick={() => toggleTask(task)}>
                    <div className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 transition-colors ${task.isDone
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'border-slate-300 hover:border-indigo-500 dark:border-slate-600'
                        }`}>
                        {task.isDone && <Check className="w-3.5 h-3.5" />}
                    </div>

                    <div className="flex flex-col">
                        <span className={`text-base font-medium transition-colors ${task.isDone ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-800 dark:text-slate-100'}`}>
                            {task.title}
                        </span>

                        {task.pomodoroPlan > 0 && (
                            <div className="flex items-center gap-3 mt-2">
                                <div className="w-24 h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 rounded-full transition-all duration-300"
                                        style={{ width: `${progressPercent}%` }}
                                    />
                                </div>
                                <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                                    🍅 {task.pomodoroDone} / {task.pomodoroPlan}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto mt-2 sm:mt-0 pt-3 sm:pt-0 border-t sm:border-0 border-slate-100 dark:border-slate-700">

                    <div className="flex items-center gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
                        <button onClick={() => toggleFocus(task)} title="Фокус дня" className={`p-1.5 rounded-lg transition-colors ${task.isFocus ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-900/30' : 'text-slate-400 hover:text-indigo-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
                            <Target className="w-4 h-4" />
                        </button>

                        {task.totalTimeMin ? (
                            <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 font-medium px-2">
                                <Clock className="w-3.5 h-3.5" /> {task.totalTimeMin}м
                            </div>
                        ) : null}

                        <button onClick={(e) => { e.stopPropagation(); setEditingTask(task); }} className="p-1.5 text-slate-400 hover:text-indigo-500 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors" title="Редактировать">
                            <Pencil className="w-4 h-4" />
                        </button>

                        <button onClick={(e) => { e.stopPropagation(); deleteTask(task.id, task.title); }} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors" title="Удалить">
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>

                    <button
                        onClick={() => startPomodoro(task)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm rounded-lg font-medium transition-colors ${activeTaskId === task.id && isRunning
                            ? 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400 shadow-inner'
                            : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-300 dark:hover:bg-indigo-900/50'
                            }`}
                    >
                        {activeTaskId === task.id && isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        {activeTaskId === task.id && isRunning ? 'Стоп' : 'В работу'}
                    </button>
                </div>
            </div>

            {taskNote && (
                <div className="mt-4 p-4 bg-slate-50/80 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50 rounded-lg text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap flex gap-3">
                    <FileText className="w-4 h-4 flex-shrink-0 mt-0.5 text-slate-400" />
                    {taskNote.content}
                </div>
            )}

            {firstImage && (
                <div className="mt-4 relative">
                    <div onClick={() => setViewingImage(firstImage)} className="inline-block group/img cursor-zoom-in">
                        <img src={firstImage} alt="Фото" className="max-h-40 rounded-lg border border-slate-200 dark:border-slate-600 object-cover group-hover/img:opacity-90 transition-opacity" />
                    </div>
                    {task.imageUrls && task.imageUrls.length > 1 && (
                        <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded-md backdrop-blur-sm">
                            +{task.imageUrls.length - 1} фото
                        </div>
                    )}
                </div>
            )}
        </motion.div>
    );
};

export const TaskList = memo(({
    focusTasks, otherTasks, allNotes, activeTaskId, isRunning,
    toggleTask, toggleFocus, startPomodoro, setEditingTask, deleteTask, setViewingImage, isLoading
}: TaskListProps) => {

    if (isLoading) {
        return <SkeletonList count={4} />;
    }

    const getTaskNote = (taskId: string) => allNotes.find(n => n.taskId === taskId);

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
            {focusTasks.length > 0 && (
                <div>
                    <h2 className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <span>🎯</span> Фокус дня
                    </h2>
                    <div className="space-y-4">
                        {focusTasks.map(task => (
                            <TaskCard
                                key={task.id}
                                task={task}
                                taskNote={getTaskNote(task.id)}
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
                    </div>
                </div>
            )}

            {otherTasks.length > 0 && (
                <div>
                    <h2 className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">Другие задачи</h2>
                    <div className="space-y-4">
                        {otherTasks.map(task => (
                            <TaskCard
                                key={task.id}
                                task={task}
                                taskNote={getTaskNote(task.id)}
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
                    </div>
                </div>
            )}
        </motion.div>
    );
});