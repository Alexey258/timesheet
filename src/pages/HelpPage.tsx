import { useState } from 'react';

const HelpItem = ({ title, children }: { title: string, children: React.ReactNode }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 overflow-hidden mb-3 shadow-sm transition-colors">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full px-6 py-4 text-left flex justify-between items-center hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
            >
                <span className="font-semibold text-slate-800 dark:text-slate-100">{title}</span>
                <span className={`text-slate-400 transform transition-transform ${isOpen ? 'rotate-180' : ''}`}>
                    ▼
                </span>
            </button>
            {isOpen && (
                <div className="px-6 pb-4 pt-2 text-slate-600 dark:text-slate-300 text-sm leading-relaxed border-t border-slate-100 dark:border-slate-700">
                    {children}
                </div>
            )}
        </div>
    );
};

export default function HelpPage() {
    return (
        <div className="max-w-3xl mx-auto pb-20">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Как пользоваться</h1>
            <p className="text-slate-500 dark:text-slate-400 mb-8">Краткое руководство по вашему личному трекеру целей и времени.</p>

            <div className="space-y-2">
                <HelpItem title="🎨 Темная тема">
                    <p>В левом меню (рядом с логотипом) есть кнопка <b>🌙/☀️</b>. Нажмите на неё, чтобы переключить приложение в темный режим. Выбор сохраняется, и при следующем открытии приложение будет таким же.</p>
                </HelpItem>

                <HelpItem title="⏱ Глобальные горизонты (Год -> Месяц -> Неделя)">
                    <p className="mb-2">Ваш трекер работает сверху вниз:</p>
                    <ul className="list-disc pl-5 space-y-1">
                        <li><b>Год:</b> Глобальные цели.</li>
                        <li><b>Месяц:</b> Крупные планы.</li>
                        <li><b>Неделя:</b> Задачи и привязка к планам.</li>
                        <li><b>Сегодня:</b> Выполнение задач.</li>
                    </ul>
                </HelpItem>

                <HelpItem title="🍅 Метод Помодоро и Учет времени">
                    <p className="mb-2">На странице «Помодоро» вы можете выбрать <b>любую активную задачу</b> и запустить таймер.</p>
                    <ul className="list-disc pl-5 space-y-1">
                        <li>Когда время выйдет, прозвучит тройной сигнал, а задача получит <b>+1 🍅</b>.</li>
                        <li>Если вы работали 10 минут и нажали «Пауза», к задаче прибавится <b>10 минут</b>.</li>
                        <li>На карточке задачи появится бейдж <b>⏱ X мин</b> (фактическое время).</li>
                    </ul>
                </HelpItem>
                <HelpItem title="📝 Заметки (в задачах и отдельно)">
                    <p className="mb-2">У вас есть два вида заметок:</p>
                    <ul className="list-disc pl-5 space-y-2">
                        <li>
                            <b>Заметки к задачам:</b> При создании задачи на странице «Сегодня» введите текст в поле <b>«Добавить заметку»</b>. Она появится прямо в карточке задачи с иконкой 📝.
                        </li>
                        <li>
                            <b>Свободные заметки:</b> Перейдите на страницу <b>«Заметки»</b> (в левом меню). Здесь вы можете создавать любые записи, не привязанные к задачам (например, идеи, списки покупок, ссылки). Они выглядят как желтые стикеры.
                        </li>
                    </ul>
                </HelpItem>

                <HelpItem title="📊 Статистика и Графики">
                    <p>Страница «Статистика» показывает вашу продуктивность.</p>
                    <ul className="list-disc pl-5 space-y-1 mt-2">
                        <li>Переключайте периоды: <b>Неделя, Месяц, Год</b>.</li>
                        <li>Меняйте тип графика: <b>Столбцы или Линия</b>.</li>
                        <li>Данные сохраняются в базе, поэтому графики не пропадут после перезагрузки.</li>
                    </ul>
                </HelpItem>

                <HelpItem title="🎯 Фокус дня (не более 3 задач)">
                    <p>На странице «Сегодня» нажмите на иконку <b>🎯</b> у самых важных задач. Система не даст выбрать больше трех.</p>
                </HelpItem>

                <HelpItem title="🔁 Повторяющиеся задачи (Рутина)">
                    <p>На странице «Неделя» нажмите <b>«+ Добавить повторяющуюся задачу»</b>. Система сама рассыплет их по дням. Чтобы пропустить один день — нажмите крестик на задаче.</p>
                </HelpItem>

                <HelpItem title="📅 Календарь и события">
                    <p>Страница «Календарь» служит для планирования встреч и звонков с точным временем.</p>
                </HelpItem>

                <HelpItem title="🔔 Push-уведомления">
                    <p>Включите уведомления в <b>Настройках</b>, чтобы получать напоминания о событиях, даже когда приложение закрыто.</p>
                </HelpItem>

                <HelpItem title="☁️ Синхронизация, Безопасность и Локальные данные">
                    <p className="mb-2">Приложение работает по принципу <b>Offline-First</b>:</p>
                    <ul className="list-disc pl-5 space-y-2">
                        <li>
                            <b>Локальные записи:</b> Все ваши действия (создание задач, заметок, отметки о выполнении) сначала сохраняются в <b>локальную базу браузера (IndexedDB)</b>. Это значит, что вы можете пользоваться трекером в самолете, метро или при плохом интернете.
                        </li>
                        <li>
                            <b>Фоновая синхронизация:</b> Как только интернет появляется, приложение автоматически отправляет накопленные изменения в облако (Supabase). Вам не нужно ничего нажимать, это происходит в фоне.
                        </li>
                        <li>
                            <b>Безопасность:</b> В облаке ваши данные защищены. Другие пользователи не видят ваши задачи. Ваша сессия не вылетает при закрытии вкладки.
                        </li>
                        <li>
                            <b>Несколько устройств:</b> Если вы создали задачу на телефоне в оффлайне, а потом открыли приложение на компьютере, вы увидите её после того, как телефон синхронизируется с сетью.
                        </li>
                    </ul>
                </HelpItem>
            </div>
        </div>
    );
}