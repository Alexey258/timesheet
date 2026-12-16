import { useState } from 'react';
import { GlassCard } from '../components/GlassCard';
import { PageHeader } from '../components/PageHeader';
import { ChevronDown } from 'lucide-react';

const HelpItem = ({ title, children }: { title: string, children: React.ReactNode }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <GlassCard className="mb-3 overflow-hidden p-0">
            <button
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
                className="w-full px-6 py-4 text-left flex justify-between items-center hover:bg-white/40 dark:hover:bg-slate-800/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
                <span className="font-semibold text-slate-800 dark:text-slate-100">{title}</span>
                <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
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
            <PageHeader
                title="Как пользоваться"
                subtitle="Краткое руководство по вашему личному трекеру целей и времени."
            />

            <div className="space-y-2">
                <HelpItem title="🎨 Тёмная тема и интерфейс">
                    <p className="mb-2">
                        В левом меню (рядом с логотипом) есть кнопка <b>🌙/☀️</b>. Нажмите на неё, чтобы переключить тему. Выбор сохраняется.
                    </p>
                    <p>
                        На телефоне меню открывается кнопкой <b>☰</b> в хедере. Внизу экрана есть таб-панель с основными разделами
                        (Сегодня, Неделя, Месяц, Год, Помодоро) и кнопкой «Ещё» для остальных.
                    </p>
                </HelpItem>

                <HelpItem title="🎯 Направления и Цели (Год)">
                    <p className="mb-2">На странице «Год» вы работаете с направлениями и целями:</p>
                    <ul className="list-disc pl-5 space-y-1">
                        <li><b>Направления:</b> категории (Здоровье, Работа, Личное). Можно создавать, переименовывать, удалять. При создании выбирается одна из <b>12 иконок</b> — от неё зависит цвет карточки и иконка.</li>
                        <li><b>Цели:</b> внутри направления. Можно разбивать на <b>подцели</b> (выберите «Сделать подцелью для» в форме).</li>
                        <li><b>Прогресс:</b> показывается <b>кольцом</b> (<i>ProgressRing</i>) у направления и у родительских целей; процент считается по выполненным подцелям.</li>
                        <li><b>Приоритет:</b> цветная полоска слева (красный — высокий, оранжевый — средний, зелёный — низкий).</li>
                        <li><b>Заметка к цели:</b> иконка <b>📄</b> у цели — открывает текстовую заметку, привязанную к цели.</li>
                    </ul>
                    <p className="mt-2 text-xs text-slate-400">
                        Названия ограничены <b>200 символами</b>; пустое название не сохранится — появится подсказка под полем.
                    </p>
                </HelpItem>

                <HelpItem title="📅 Задачи на сегодня, завтра и послезавтра">
                    <p className="mb-2">На странице «Сегодня» есть переключатель дней:</p>
                    <ul className="list-disc pl-5 space-y-1">
                        <li><b>Сегодня / Завтра / Послезавтра</b> — переключение кнопками справа вверху или клавишами <b>1</b>, <b>2</b>, <b>3</b>.</li>
                        <li><b>Поиск</b> — поле под формой, фильтрует задачи и события; крестик очищает запрос.</li>
                        <li><b>Заметка к задаче</b> — можно добавить прямо при создании; она появится на доске заметок.</li>
                        <li><b>Фото</b> — кнопка «Прикрепить фото» (загружается в Supabase Storage).</li>
                    </ul>
                </HelpItem>

                <HelpItem title="🍅 Метод Помодоро и учёт времени">
                    <p className="mb-2">На странице «Помодоро» можно выбрать <b>любую активную задачу</b> и запустить таймер.</p>
                    <ul className="list-disc pl-5 space-y-1">
                        <li>Когда время выйдет, прозвучит сигнал, а задача получит <b>+1 🍅</b>.</li>
                        <li>Мини-таймер можно <b>перетаскивать</b> по экрану.</li>
                        <li>Кнопка <b>СТОП</b> завершает задачу, записывая время, или просто останавливает таймер.</li>
                        <li>Запустить помодоро можно и с карточки задачи на «Сегодня» — кнопка <b>▶</b>.</li>
                    </ul>
                </HelpItem>

                <HelpItem title="📊 Статистика и графики">
                    <p>Страница «Статистика» показывает продуктивность.</p>
                    <ul className="list-disc pl-5 space-y-1 mt-2">
                        <li>Периоды: <b>День, Неделя, Месяц, Год</b>.</li>
                        <li>Тип графика: <b>столбцы или линия</b>.</li>
                    </ul>
                </HelpItem>

                <HelpItem title="🎯 Фокус дня (не более 3 задач)">
                    <p>
                        На странице «Сегодня» нажмите на иконку <b>🎯</b> у самых важных задач. Система не даст выбрать больше трёх.
                        Фокусные задачи показываются в отдельном блоке сверху.
                    </p>
                </HelpItem>

                <HelpItem title="🔁 Повторяющиеся задачи (рутина и бытовые дела)">
                    <p>На странице «Неделя» нажмите <b>«+ Повторяющееся событие»</b>.</p>
                    <ul className="list-disc pl-5 space-y-1 mt-2">
                        <li><b>По дням недели:</b> выберите нужные дни (Пн, Ср, Пт).</li>
                        <li><b>Раз в месяц/сезон/полгода:</b> для бытовых дел (замена фильтра, шины).</li>
                        <li>Система сама создаст задачи на 2 месяца вперёд.</li>
                        <li>При удалении повторяющейся задачи можно выбрать: <b>удалить только в этот день</b> или <b>всю серию</b>.</li>
                    </ul>
                </HelpItem>

                <HelpItem title="📝 Заметки (доска и в задачах)">
                    <p className="mb-2">Два вида заметок:</p>
                    <ul className="list-disc pl-5 space-y-2">
                        <li><b>Доска заметок:</b> страница «Заметки». Стикеры можно перетаскивать, менять цвет и форматировать текст.</li>
                        <li><b>Заметки к задачам/событиям/целям:</b> при создании или редактировании (✏️) добавляется заметка.</li>
                    </ul>
                </HelpItem>

                <HelpItem title="🗂 Канбан и перетаскивание">
                    <p className="mb-2">На странице «Месяц» — три колонки: <b>В планах</b>, <b>Сделано</b>, <b>Цели</b>.</p>
                    <ul className="list-disc pl-5 space-y-1">
                        <li>Задачи можно <b>перетаскивать</b> между «В планах» и «Сделано» — статус меняется автоматически.</li>
                        <li>На странице «Неделя» задачи можно <b>перетаскивать по дням</b> — дата обновляется.</li>
                        <li>На «Месяце» сверху — прогресс-кольца по направлениям с целями.</li>
                    </ul>
                </HelpItem>

                <HelpItem title="☁️ Синхронизация, офлайн и безопасность">
                    <p className="mb-2">Приложение работает по принципу <b>Offline-First</b>:</p>
                    <ul className="list-disc pl-5 space-y-2">
                        <li><b>Локальные записи:</b> всё сохраняется в <b>IndexedDB</b> (Dexie) мгновенно, даже без сети.</li>
                        <li><b>Фоновая синхронизация:</b> при появлении интернета изменения уходят в Supabase. Используется дебаунс (<i>scheduleSync</i>), чтобы не отправлять данные на каждый клик.</li>
                        <li><b>Индикатор в сайдбаре:</b> «Синхронизация…» / «Синхронизировано» / «Ошибка синхронизации».</li>
                        <li><b>Возврат сети:</b> при событии <i>online</i> синхронизация запускается автоматически.</li>
                        <li><b>Слияние:</b> при загрузке с сервера более свежие локальные записи не перезаписываются (сравнение по <i>updatedAt</i>).</li>
                        <li><b>Безопасность:</b> все таблицы защищены <b>RLS</b> — пользователь видит и меняет только свои строки (<i>user_id = auth.uid()</i>).</li>
                    </ul>
                </HelpItem>

                <HelpItem title="📱 PWA: установка и обновления">
                    <ul className="list-disc pl-5 space-y-2">
                        <li><b>Установка:</b> компьютер (Chrome) — иконка в адресной строке; iPhone (Safari) — «Поделиться» → «На экран «Домой»»; Android (Chrome) — меню → «Установить приложение».</li>
                        <li><b>Офлайн:</b> после первого открытия приложение работает без сети (precache + SPA-fallback на <i>index.html</i>).</li>
                        <li><b>Обновления:</b> при новом деплое появляется тост «Доступна новая версия» с кнопкой «Обновить».</li>
                    </ul>
                </HelpItem>

                <HelpItem title="♿ Доступность и клавиатура">
                    <ul className="list-disc pl-5 space-y-1">
                        <li><b>Ctrl/Cmd + K</b> — командная палитра (поиск по задачам, событиям, целям, заметкам и навигация).</li>
                        <li><b>1 / 2 / 3</b> — переключение дней на «Сегодня»; <b>1 / 2</b> — «Задачи / События» на «Неделе».</li>
                        <li>Иконочные кнопки имеют <b>aria-label</b>, уведомления — <b>role="status"</b> и <b>aria-live</b>.</li>
                        <li>Фокус виден (<b>focus-visible</b>), интерфейс адаптирован под <b>safe-area</b> iOS.</li>
                    </ul>
                </HelpItem>

                <HelpItem title="❓ Частые вопросы и ошибки">
                    <ul className="list-disc pl-5 space-y-2">
                        <li><b>Пустые направления на новом устройстве:</b> проверьте, что синхронизация прошла (индикатор в сайдбаре) и что в Supabase есть строки в <i>directions</i>. Если таблица пуста — направления можно восстановить из уникальных <i>goals.direction</i>.</li>
                        <li><b>Ошибка <i>PGRST204: Could not find the 'icon' column</i>:</b> в таблице <i>directions</i> в Supabase нет колонки <i>icon</i>. Либо добавьте её (<code>alter table directions add column icon text default 'Folder'</code>), либо уберите <i>icon</i> из PUSH в <i>syncEngine</i>.</li>
                        <li><b>Ошибка 403 на <i>/auth/v1/user</i>:</b> истёк токен или Service Worker перехватил запрос. Исключите <i>/auth/v1/</i> из кэширования в <i>sw.ts</i> и очистите Site Data.</li>
                        <li><b>Старая версия на проде:</b> DevTools → Application → Service Workers → Unregister → Clear site data → жёсткая перезагрузка.</li>
                    </ul>
                </HelpItem>
            </div>
        </div>
    );
}