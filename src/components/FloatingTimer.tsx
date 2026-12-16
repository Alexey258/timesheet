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
        const handlePointerMove = (e: PointerEvent) => {
            if (!isDragging || !dragRef.current) return;

            const newRight = window.innerWidth - e.clientX - (dragRef.current.offsetWidth - offsetRef.current.x);
            const newBottom = window.innerHeight - e.clientY - (dragRef.current.offsetHeight - offsetRef.current.y);

            const clampedRight = Math.max(10, Math.min(newRight, window.innerWidth - 100));
            // На мобиле не опускаем ниже нижней таб-панели (~64px + safe area)
            const minBottom = window.innerWidth < 768 ? 80 : 10;
            const clampedBottom = Math.max(minBottom, Math.min(newBottom, window.innerHeight - 60));

            currentPosRef.current = { right: clampedRight, bottom: clampedBottom };

            dragRef.current.style.right = `${clampedRight}px`;
            dragRef.current.style.bottom = `${clampedBottom}px`;

            setHasDragged(true);
        };

        const handlePointerUp = () => {
            if (isDragging) {
                setPosition(currentPosRef.current);
                setIsDragging(false);
            }
        };

        if (isDragging) {
            document.addEventListener('pointermove', handlePointerMove);
            document.addEventListener('pointerup', handlePointerUp);
            document.addEventListener('pointercancel', handlePointerUp);
        }

        return () => {
            document.removeEventListener('pointermove', handlePointerMove);
            document.removeEventListener('pointerup', handlePointerUp);
            document.removeEventListener('pointercancel', handlePointerUp);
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

    const handlePointerDown = (e: React.PointerEvent) => {
        setIsDragging(true);
        setHasDragged(false);
        if (dragRef.current) {
            const rect = dragRef.current.getBoundingClientRect();
            offsetRef.current = {
                x: e.clientX - rect.left,
                y: e.clientY - rect.top
            };
            currentPosRef.current = position;
            (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        }
    };

    return (
        <div
            ref={dragRef}
            style={{ right: '24px', bottom: window.innerWidth < 768 ? '88px' : '24px' }}
            className={`fixed z-50 flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-full shadow-2xl border border-slate-700 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
            onPointerDown={handlePointerDown}
            onClick={() => {
                if (!hasDragged) navigate('/pomodoro');
            }}
            title="Перетащите, чтобы переместить. Кликните, чтобы открыть."
        >
            <div className={`w-3 h-3 rounded-full ${mode === 'work' ? 'bg-red-500' : 'bg-green-500'} ${isRunning ? 'animate-pulse' : ''}`}></div>
            <span className="font-mono text-lg font-bold tracking-wider select-none">{formattedTime}</span>

            <button
                onClick={(e) => { e.stopPropagation(); toggleTimer(); }}
                aria-label={isRunning ? 'Пауза' : 'Продолжить'}
                className="ml-1 text-slate-400 hover:text-white transition-colors p-1"
            >
                {isRunning ? '⏸' : '▶'}
            </button>

            <button
                onClick={(e) => { e.stopPropagation(); stopTimer(); }}
                aria-label="Завершить"
                className="ml-1 text-red-400 hover:text-red-300 transition-colors p-1"
                title="Завершить"
            >
                ⏹
            </button>
        </div>
    );
}