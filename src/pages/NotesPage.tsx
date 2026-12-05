import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Note } from '../db/schema';

export default function NotesPage() {
    const [newTitle, setNewTitle] = useState('');
    const [newContent, setNewContent] = useState('');

    const notes = useLiveQuery(
        () => db.notes.filter(n => !n.deletedAt).reverse().sortBy('updatedAt')
    ) || [];

    const addNote = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim() || !newContent.trim()) return;

        await db.notes.add({
            id: crypto.randomUUID(),
            title: newTitle.trim(),
            content: newContent.trim(),
            updatedAt: Date.now(),
        });

        setNewTitle('');
        setNewContent('');
    };

    const deleteNote = async (id: string) => {
        if (confirm('Удалить эту заметку?')) {
            await db.notes.update(id, { deletedAt: Date.now(), updatedAt: Date.now() });
        }
    };

    return (
        <div className="max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-8">Заметки</h1>

            <form onSubmit={addNote} className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 mb-8 transition-colors">
                <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Заголовок заметки..."
                    className="w-full px-4 py-2 mb-3 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 font-medium"
                />
                <textarea
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    placeholder="Текст заметки..."
                    rows={4}
                    className="w-full px-4 py-2 mb-3 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 resize-none"
                />
                <button type="submit" className="px-6 py-2 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors">
                    Сохранить заметку
                </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {notes.length === 0 ? (
                    <div className="col-span-full text-center py-20 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 border-dashed">
                        <p className="text-slate-400 dark:text-slate-500 text-lg">У вас пока нет заметок. Создайте первую!</p>
                    </div>
                ) : (
                    notes.map((note: Note) => (
                        <div key={note.id} className="bg-yellow-50 dark:bg-slate-800 border border-yellow-200 dark:border-slate-700 rounded-2xl p-5 relative group transition-colors">
                            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2 pr-8">{note.title}</h3>
                            <p className="text-slate-600 dark:text-slate-300 text-sm whitespace-pre-wrap">{note.content}</p>
                            <button
                                onClick={() => deleteNote(note.id)}
                                className="absolute top-4 right-4 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Удалить"
                            >
                                🗑
                            </button>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}