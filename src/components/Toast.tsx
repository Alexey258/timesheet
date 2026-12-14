import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, X } from 'lucide-react';

interface ToastProps {
    message: string;
    isVisible: boolean;
    onClose: () => void;
    onUndo?: () => void;
}

export default function Toast({ message, isVisible, onClose, onUndo }: ToastProps) {
    useEffect(() => {
        if (isVisible) {
            const timer = setTimeout(() => {
                onClose();
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [isVisible, onClose]);

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 50 }}
                    className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] flex items-center gap-4 bg-slate-900 dark:bg-slate-700 text-white px-5 py-3 rounded-xl shadow-2xl border border-slate-700 dark:border-slate-600"
                >
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                    <span className="text-sm font-medium">{message}</span>
                    {onUndo && (
                        <button
                            onClick={onUndo}
                            className="text-indigo-300 hover:text-indigo-200 text-sm font-semibold underline"
                        >
                            Отменить
                        </button>
                    )}
                    <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors ml-2">
                        <X className="w-4 h-4" />
                    </button>
                </motion.div>
            )}
        </AnimatePresence>
    );
}