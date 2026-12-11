import { useState } from 'react';
import { GlassCard } from '../components/GlassCard';
import { PageHeader } from '../components/PageHeader';

const HelpItem = ({ title, children }: { title: string, children: React.ReactNode }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <GlassCard className="mb-3 overflow-hidden p-0">
            <button onClick={() => setIsOpen(!isOpen)} className="w-full px-6 py-4 text-left flex justify-between items-center hover:bg-white/40 dark:hover:bg-slate-800/40 transition-colors">
                <span className="font-semibold text-slate-800 dark:text-slate-100">{title}</span>
                <span className={`text-slate-400 transform transition-transform ${isOpen ? 'rotate-180' : ''}`}>▼</span>
            </button>
            {isOpen && (
                <div className="px-6 pb-4 pt-2 text-slate-600 dark:text-slate-300 text-sm leading-relaxed border-t border-slate-200/50 dark:border-slate-700/50">
                    {children}
                </div>
            )}
        </GlassCard>
    );
};

export default function HelpPage() {
    return (
        <div className="max-w-3xl mx-auto pb-20">
            <PageHeader title="Как пользоваться" subtitle="Краткое руководство по вашему личному трекеру целей и времени." />

            <div className="space-y-2">
                <HelpItem title="🎨 Темная тема">
                    <p>В левом меню (рядом с логотипом) есть кнопка <b>🌙/☀️</b>. Нажмите на неё, чтобы переключить приложение в темный режим. Выбор сохраняется.</p>
                </HelpItem>

                <HelpItem title="🎯 Направления и Цели (Год)">
                    <p className="mb-2">На странице «Год» вы работаете с направлениями и целями:</p>
                    <ul className="list-disc pl-5 space-y-1">
                        <li><b>Направления:</b> Это категории (Работа, Здоровье). Вы можете создавать свои направления, переименовывать их и удалять.</li>
                        <li><b>Цели:</b> Внутри каждого направления вы создаете цели. Их можно разбивать на подцели.</li>
                        <li><b>Прогресс:</b> Автоматически считается по выполненным подцелям.</li>
                    </ul>
                </HelpItem>

                <HelpItem title="📅 Задачи на завтра и послезавтра">
                    <p className="mb-2">На странице «Сегодня» есть переключатель дней:</p>
                    <ul className="list-disc pl-5 space-y-1">
                        <li><b>Сегодня:</b> задачи на текущий день.</li>
                        <li><b>Завтра:</b> задачи на следующий день.</li>
                        <li><b>Послезавтра:</b> задачи на день после следующего.</li>
                    </ul>
                </HelpItem>

                <HelpItem title="🍅 Метод Помодоро и Учет времени">
                    <p className="mb-2">На странице «Помодоро» вы можете выбрать <b>любую активную задачу</b> и запустить таймер.</p>
                    <ul className="list-disc pl-5 space-y-1">
                        <li>Когда время выйдет, прозвучит сигнал, а задача получит <b>+1 🍅</b>.</li>
                        <li>Вы можете <b>перетаскивать</b> мини-таймер по экрану.</li>
                        <li>Кнопка <b>СТОП</b> позволяет завершить задачу, записав время, или просто остановить таймер.</li>
                    </ul>
                </HelpItem>

                <HelpItem title="📊 Статистика и Графики">
                    <p>Страница «Статистика» показывает вашу продуктивность.</p>
                    <ul className="list-disc pl-5 space-y-1 mt-2">
                        <li>Переключайте периоды: <b>День, Неделя, Месяц, Год</b>.</li>
                        <li>Меняйте тип графика: <b>Столбцы или Линия</b>.</li>
                    </ul>
                </HelpItem>

                <HelpItem title="🎯 Фокус дня (не более 3 задач)">
                    <p>На странице «Сегодня» нажмите на иконку <b>🎯</b> у самых важных задач. Система не даст выбрать больше трех.</p>
                </HelpItem>

                <HelpItem title="🔁 Повторяющиеся задачи (Рутина и Бытовые дела)">
                    <p>На странице «Неделя» нажмите <b>«+ Повторяющееся событие»</b>.</p>
                    <ul className="list-disc pl-5 space-y-1 mt-2">
                        <li><b>По дням недели:</b> выберите нужные дни (Пн, Ср, Пт).</li>
                        <li><b>Раз в месяц/сезон/полгода:</b> для бытовых дел (замена фильтра, шины).</li>
                        <li>Система сама создаст задачи на 2 месяца вперед.</li>
                    </ul>
                </HelpItem>

                <HelpItem title="📝 Заметки (доска и в задачах)">
                    <p className="mb-2">У вас есть два вида заметок:</p>
                    <ul className="list-disc pl-5 space-y-2">
                        <li><b>Доска заметок:</b> Перейдите на страницу <b>«Заметки»</b>. Вы можете создавать стикеры, перетаскивать их, менять цвет и форматировать текст.</li>
                        <li><b>Заметки к задачам:</b> При создании или редактировании задачи (✏️) вы можете добавить заметку.</li>
                    </ul>
                </HelpItem>

                <HelpItem title="☁️ Синхронизация, Безопасность и Локальные данные">
                    <p className="mb-2">Приложение работает по принципу <b>Offline-First</b>:</p>
                    <ul className="list-disc pl-5 space-y-2">
                        <li><b>Локальные записи:</b> Все ваши действия сохраняются в <b>локальную базу браузера (IndexedDB)</b>.</li>
                        <li><b>Фоновая синхронизация:</b> Как только интернет появляется, приложение автоматически отправляет изменения в облако (Supabase).</li>
                    </ul>
                </HelpItem>
            </div>
        </div>
    );
}