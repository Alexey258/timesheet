import { useState, useRef, useEffect } from 'react';
import { useTimerStore } from '../stores/timerStore';
import { useLocation, useNavigate } from 'react-router-dom';

export default function FloatingTimer() {
    const { timeLeft, isRunning, mode, toggleTimer, stopTimer } = useTimerStore();
    const location = useLocation();
    const navigate = useNavigate();

    const [position, setPosition] = useState({ right: 24, bottom: 24 });
    const [isDragging, setIsDragging] = useState(false);
    const [hasDragged, setHasDragged] = useState(false);
    const dragRef = useRef<HTMLDivElement>(null);
    const offsetRef = useRef({ x: 0, y: 0 });
    const currentPosRef = useRef({ right: 24, bottom: 24 });

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!isDragging || !dragRef.current) return;

            const newRight = window.innerWidth - e.clientX - (dragRef.current.offsetWidth - offsetRef.current.x);
            const newBottom = window.innerHeight - e.clientY - (dragRef.current.offsetHeight - offsetRef.current.y);

            const clampedRight = Math.max(10, Math.min(newRight, window.innerWidth - 100));
            const clampedBottom = Math.max(10, Math.min(newBottom, window.innerHeight - 60));

            currentPosRef.current = { right: clampedRight, bottom: clampedBottom };

            dragRef.current.style.right = `${clampedRight}px`;
            dragRef.current.style.bottom = `${clampedBottom}px`;

            setHasDragged(true);
        };

        const handleMouseUp = () => {
            if (isDragging) {
                setPosition(currentPosRef.current);
                setIsDragging(false);
            }
        };

        if (isDragging) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging]);

    useEffect(() => {
        if (dragRef.current) {
            dragRef.current.style.right = `${position.right}px`;
            dragRef.current.style.bottom = `${position.bottom}px`;
        }
    }, []);

    const isPomodoroPage = location.pathname === '/pomodoro';

    if (isPomodoroPage || !isRunning) return null;

    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

    const handleMouseDown = (e: React.MouseEvent) => {
        setIsDragging(true);
        setHasDragged(false);
        if (dragRef.current) {
            const rect = dragRef.current.getBoundingClientRect();
            offsetRef.current = {
                x: e.clientX - rect.left,
                y: e.clientY - rect.top
            };
            currentPosRef.current = position;
        }
    };

    return (
        <div
            ref={dragRef}
            style={{ right: '24px', bottom: '24px' }}
            className={`fixed z-50 flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-full shadow-2xl border border-slate-700 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
            onMouseDown={handleMouseDown}
            onClick={() => {
                if (!hasDragged) navigate('/pomodoro');
            }}
            title="Перетащите, чтобы переместить. Кликните, чтобы открыть."
        >
            <div className={`w-3 h-3 rounded-full ${mode === 'work' ? 'bg-red-500' : 'bg-green-500'} ${isRunning ? 'animate-pulse' : ''}`}></div>
            <span className="font-mono text-lg font-bold tracking-wider select-none">{formattedTime}</span>

            <button
                onClick={(e) => { e.stopPropagation(); toggleTimer(); }}
                className="ml-1 text-slate-400 hover:text-white transition-colors"
            >
                {isRunning ? '⏸' : '▶'}
            </button>

            <button
                onClick={(e) => { e.stopPropagation(); stopTimer(); }}
                className="ml-1 text-red-400 hover:text-red-300 transition-colors"
                title="Завершить"
            >
                ⏹
            </button>
        </div>
    );
}