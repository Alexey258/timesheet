import { useState, useEffect, useRef } from 'react';
import { useModalA11y } from '../hooks/useModalA11y';

interface EditModalProps {
    isOpen: boolean;
    title: string;
    initialValue: string;
    isDelete: boolean;
    onSave: (val: string) => void;
    onClose: () => void;
}

export default function EditModal({ isOpen, title, initialValue, isDelete, onSave, onClose }: EditModalProps) {
    const [value, setValue] = useState(initialValue);
    const inputRef = useRef<HTMLInputElement>(null);
    const modalProps = useModalA11y(isOpen, onClose);

    useEffect(() => {
        setValue(initialValue);
    }, [initialValue, isOpen]);

    useEffect(() => {
        if (isOpen) {
            setTimeout(() => inputRef.current?.focus(), 50);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(value);
        onClose();
    };

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
            onClick={onClose}
        >
            <div
                {...modalProps}
                className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">{title}</h2>
                <form onSubmit={handleSubmit}>
                    {isDelete ? (
                        <p className="text-slate-600 dark:text-slate-300 mb-6">
                            Вы уверены, что хотите удалить <strong>{initialValue}</strong>?
                        </p>
                    ) : (
                        <input
                            ref={inputRef}
                            type="text"
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            className="w-full px-4 py-2 mb-4 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                        />
                    )}
                    <div className="flex gap-3 justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl font-medium"
                        >
                            Отмена
                        </button>
                        <button
                            type="submit"
                            className={`px-6 py-2 text-white rounded-xl font-medium shadow-sm ${isDelete ? 'bg-red-600 hover:bg-red-700' : 'bg-indigo-600 hover:bg-indigo-700'
                                }`}
                        >
                            {isDelete ? 'Удалить' : 'Сохранить'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}