import { motion, AnimatePresence } from 'framer-motion';
import { Undo2, X } from 'lucide-react';

interface ToastProps {
    message: string;
    isVisible: boolean;
    onClose: () => void;
    onUndo?: () => void;
}

export default function Toast({ message, isVisible, onClose, onUndo }: ToastProps) {
    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 0, y: 20, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 20, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    role="status"
                    aria-live="polite"
                    className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[150] bg-slate-900 dark:bg-slate-800 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 max-w-[90vw] sm:max-w-md"
                >
                    <span className="text-sm flex-1">{message}</span>

                    {onUndo && (
                        <button
                            onClick={onUndo}
                            aria-label="Отменить действие"
                            className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                        >
                            <Undo2 className="w-4 h-4" />
                            Отменить
                        </button>
                    )}

                    <button
                        onClick={onClose}
                        aria-label="Закрыть уведомление"
                        className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </motion.div>
            )}
        </AnimatePresence>
    );
}