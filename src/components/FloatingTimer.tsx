import { useTimerStore } from '../stores/timerStore';
import { useLocation, useNavigate } from 'react-router-dom';

export default function FloatingTimer() {
    const { timeLeft, isRunning, mode, toggleTimer, workDuration } = useTimerStore();
    const location = useLocation();
    const navigate = useNavigate();

    const initialTime = mode === 'work' ? workDuration * 60 : 5 * 60;
    const isPomodoroPage = location.pathname === '/pomodoro';

    // Не показываем, если мы на странице Помодоро или таймер не запущен/не менялся
    if (isPomodoroPage || (!isRunning && timeLeft === initialTime)) return null;

    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

    return (
        <div
            className="fixed bottom-6 right-6 bg-slate-900 text-white px-5 py-3 rounded-full shadow-2xl flex items-center gap-3 cursor-pointer hover:scale-105 hover:bg-slate-800 transition-all z-50 border border-slate-700 animate-fade-in"
            onClick={() => navigate('/pomodoro')}
            title="Перейти к таймеру"
        >
            <div className={`w-3 h-3 rounded-full ${mode === 'work' ? 'bg-red-500' : 'bg-green-500'} ${isRunning ? 'animate-pulse' : ''}`}></div>
            <span className="font-mono text-lg font-bold tracking-wider">{formattedTime}</span>
            <button
                onClick={(e) => { e.stopPropagation(); toggleTimer(); }}
                className="ml-2 text-slate-400 hover:text-white transition-colors"
            >
                {isRunning ? '⏸' : '▶'}
            </button>
        </div>
    );
}