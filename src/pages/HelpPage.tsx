import { useState } from 'react';

export default function HelpPage() {
    const [openSection, setOpenSection] = useState<string | null>('start');

    const sections = [
        {
            id: 'start',
            title: '🚀 С чего начать',
            content: 'Создайте годовые цели на вкладке «Год», затем разбейте их на месячные планы во вкладке «Месяц». На вкладке «Неделя» вы можете ставить задачи на каждый день и связывать их с месячными планами.'
        },
        {
            id: 'tasks',
            title: '📝 Работа с задачами',
            content: 'На вкладке «Сегодня» добавьте задачу, выберите её приоритет (красный, желтый, зеленый). Отмечайте выполненные задачи галочкой. Чтобы удалить задачу, наведите на неё мышку и нажмите на иконку корзины.'
        },
        {
            id: 'pomodoro',
            title: '🍅 Pomodoro-таймер',
            content: 'Перейдите во вкладку «Pomodoro», выберите задачу из списка и нажмите «Старт». Таймер будет идти 25 минут. Когда время выйдет, раздастся звук и засчитается помидор, а режим переключится на отдых (5 минут).'
        },
        {
            id: 'series',
            title: '🔁 Повторяющиеся задачи (Рутина)',
            content: 'На вкладке «Неделя» нажмите синюю ссылку «Добавить повторяющуюся задачу». Выберите, как часто она должна повторяться (каждый день или раз в неделю). Все задачи создадутся автоматически на 8 недель вперед. Если вам нужно пропустить один день (например, вы в отпуске), наведите на задачу и нажмите крестик — удалится только этот день. Чтобы удалить всю рутину — перейдите во вкладку «Серии».'
        },
        {
            id: 'calendar',
            title: '📅 Календарь и события',
            content: 'На вкладке «Календарь» вы можете не только видеть задачи по дням, но и создавать события (встречи, звонки). Укажите время начала, и приложение напомнит вам о событии за 15 минут (если вы разрешили уведомления в браузере).'
        },
        {
            id: 'backup',
            title: '💾 Сохранность данных (Бэкап)',
            content: 'Все данные хранятся только в вашем браузере. Чтобы не потерять их при очистке кэша, перейдите в «Настройки» и нажмите «Экспорт (Скачать)». У вас скачается файл с задачами. Если данные пропадут, вы сможете загрузить этот файл обратно через «Импорт».'
        }
    ];

    return (
        <div className="max-w-3xl">
            <h1 className="text-2xl font-semibold mb-6">Помощь и инструкция</h1>
            <p className="text-slate-500 mb-8">Здесь собраны ответы на основные вопросы по работе с приложением.</p>

            <div className="space-y-3">
                {sections.map((section) => (
                    <div key={section.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                        <button
                            onClick={() => setOpenSection(openSection === section.id ? null : section.id)}
                            className="w-full flex justify-between items-center p-5 text-left bg-white hover:bg-slate-50 transition-colors"
                        >
                            <span className="font-medium text-slate-900">{section.title}</span>
                            <span className="text-slate-400 text-xl">
                                {openSection === section.id ? '−' : '+'}
                            </span>
                        </button>

                        {openSection === section.id && (
                            <div className="p-5 pt-0 text-slate-600 border-t border-slate-100 bg-slate-50">
                                <p className="mt-4">{section.content}</p>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}