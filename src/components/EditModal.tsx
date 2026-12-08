import { useState, useEffect } from 'react';

interface EditModalProps {
    isOpen: boolean;
    title: string;
    initialValue: string;
    onSave: (value: string) => void;
    onClose: () => void;
    isDelete?: boolean; // Если true — показываем окно подтверждения удаления
}

export default function EditModal({ isOpen, title, initialValue, onSave, onClose, isDelete }: EditModalProps) {
    const [value, setValue] = useState(initialValue);

    useEffect(() => {
        setValue(initialValue);
    }, [initialValue, isOpen]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl transition-colors">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">{title}</h2>

                {!isDelete ? (
                    <input
                        type="text"
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        className="w-full px-4 py-2 mb-4 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                        autoFocus
                    />
                ) : (
                    <p className="text-slate-600 dark:text-slate-300 mb-6">Вы уверены, что хотите удалить <b>{initialValue}</b>? Это действие нельзя отменить.</p>
                )}

                <div className="flex gap-3 justify-end">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors font-medium"
                    >
                        Отмена
                    </button>
                    <button
                        onClick={() => { onSave(value); onClose(); }}
                        className={`px-4 py-2 text-white rounded-xl transition-colors font-medium ${isDelete ? 'bg-red-600 hover:bg-red-700' : 'bg-indigo-600 hover:bg-indigo-700'
                            }`}
                    >
                        {isDelete ? 'Удалить' : 'Сохранить'}
                    </button>
                </div>
            </div>
        </div>
    );
}