import { supabase } from '../sync/supabaseClient';
import { db } from '../db/schema';

export default function SettingsPage() {

    // 1. Функция экспорта (скачать файл с данными)
    const exportData = async () => {
        try {
            const tasks = await db.tasks.toArray();
            const goals = await db.goals.toArray();
            const monthPlans = await db.monthPlans.toArray();
            const series = await db.recurringSeries.toArray();

            const backup = { tasks, goals, monthPlans, series };
            const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);

            const a = document.createElement('a');
            a.href = url;
            a.download = `timesheet_backup_${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (error) {
            alert('Ошибка при экспорте данных');
            console.error(error);
        }
    };

    // 2. Функция импорта (загрузить файл с данными)
    const importData = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!confirm('Внимание! Это перезапишет все текущие данные. Продолжить?')) return;

        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const content = event.target?.result as string;
                const backup = JSON.parse(content);

                // Очищаем текущую базу
                await db.tasks.clear();
                await db.goals.clear();
                await db.monthPlans.clear();
                await db.recurringSeries.clear();

                // Загружаем новые данные
                if (backup.tasks) await db.tasks.bulkAdd(backup.tasks);
                if (backup.goals) await db.goals.bulkAdd(backup.goals);
                if (backup.monthPlans) await db.monthPlans.bulkAdd(backup.monthPlans);
                if (backup.series) await db.recurringSeries.bulkAdd(backup.series);

                alert('Данные успешно загружены!');
                window.location.reload();
            } catch (error) {
                alert('Ошибка при чтении файла. Возможно, он поврежден.');
                console.error(error);
            }
        };
        reader.readAsText(file);
    };

    // 3. Очистка всех данных
    const clearAllData = async () => {
        if (!confirm('Вы уверены? Это удалит ВСЕ задачи, цели и планы без возможности восстановления.')) return;

        await db.tasks.clear();
        await db.goals.clear();
        await db.monthPlans.clear();
        await db.recurringSeries.clear();

        alert('Все данные удалены.');
        window.location.reload();
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        window.location.href = '/'; // Перезагружаем страницу, чтобы вернуться на экран входа
    };
    return (
        <div className="max-w-2xl">
            <h1 className="text-2xl font-semibold mb-8">Настройки</h1>

            <div className="space-y-8">
                {/* Блок бэкапа */}
                <section className="bg-white p-6 rounded-xl border border-slate-200">
                    <h2 className="text-lg font-medium mb-2">Резервная копия (Бэкап)</h2>
                    <p className="text-sm text-slate-500 mb-4">
                        Скачайте файл с вашими данными, чтобы не потерять их при очистке браузера или перенести на другое устройство.
                    </p>

                    <div className="flex gap-4">
                        <button
                            onClick={exportData}
                            className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 font-medium"
                        >
                            Экспорт (Скачать)
                        </button>

                        <label className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-medium cursor-pointer">
                            Импорт (Загрузить)
                            <input type="file" accept=".json" onChange={importData} className="hidden" />
                        </label>
                    </div>
                </section>
                {/* Блок аккаунта */}
                <section className="bg-white p-6 rounded-xl border border-slate-200">
                    <h2 className="text-lg font-medium mb-2">Аккаунт</h2>
                    <p className="text-sm text-slate-500 mb-4">
                        Вы вошли в систему. Синхронизация включена.
                    </p>
                    <button
                        onClick={handleLogout}
                        className="px-4 py-2 bg-slate-200 text-slate-800 rounded-lg hover:bg-slate-300 font-medium"
                    >
                        Выйти из аккаунта
                    </button>
                </section>
                {/* Опасная зона */}
                <section className="bg-red-50 p-6 rounded-xl border border-red-200">
                    <h2 className="text-lg font-medium text-red-900 mb-2">Опасная зона</h2>
                    <p className="text-sm text-red-700 mb-4">
                        Полное удаление всех данных из браузера. Действие необратимо.
                    </p>
                    <button
                        onClick={clearAllData}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
                    >
                        Очистить всю базу данных
                    </button>
                </section>
            </div>
        </div>
    );
}