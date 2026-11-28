import { useState } from 'react';

const HelpItem = ({ title, children }: { title: string, children: React.ReactNode }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="border border-slate-200 rounded-xl bg-white overflow-hidden mb-3 shadow-sm">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full px-6 py-4 text-left flex justify-between items-center hover:bg-slate-50 transition-colors"
            >
                <span className="font-semibold text-slate-800">{title}</span>
                <span className={`text-slate-400 transform transition-transform ${isOpen ? 'rotate-180' : ''}`}>
                    ▼
                </span>
            </button>
            {isOpen && (
                <div className="px-6 pb-4 pt-2 text-slate-600 text-sm leading-relaxed border-t border-slate-100">
                    {children}
                </div>
            )}
        </div>
    );
};

export default function HelpPage() {
    return (
        <div className="max-w-3xl mx-auto pb-20">
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Как пользоваться</h1>
            <p className="text-slate-500 mb-8">Краткое руководство по вашему личному трекеру целей и времени.</p>

            <div className="space-y-2">
                <HelpItem title="⏱ Глобальные горизонты (Год -> Месяц -> Неделя)">
                    <p className="mb-2">Ваш трекер работает сверху вниз:</p>
                    <ul className="list-disc pl-5 space-y-1">
                        <li><b>Год:</b> Здесь вы ставите глобальные цели (например, "Выучить React").</li>
                        <li><b>Месяц:</b> Разбиваете цели на более мелкие задачи на месяц.</li>
                        <li><b>Неделя:</b> Планируете, что конкретно сделаете на этой неделе.</li>
                        <li><b>Сегодня:</b> Просто берете задачи из недели и выполняете их.</li>
                    </ul>
                </HelpItem>

                <HelpItem title="🍅 Метод Помодоро и фокус">
                    <p className="mb-2">Для концентрации используйте встроенный таймер.</p>
                    <ul className="list-disc pl-5 space-y-1">
                        <li>На странице <b>«Сегодня»</b> нажмите кнопку <b>▶ В работу</b> рядом с задачей.</li>
                        <li>Вы перейдете в таймер. Работайте 25 минут (или свою норму) без отвлечений.</li>
                        <li>Когда время выйдет, прозвучит звук, а задача получит <b>+1 🍅</b>.</li>
                        <li>Если вы уйдете на другую страницу, таймер свернется в маленькую плашку в правом нижнем углу.</li>
                    </ul>
                </HelpItem>

                <HelpItem title="🎯 Фокус дня (не более 3 задач)">
                    <p>Не пытайтесь сделать всё сразу. На странице «Сегодня» нажмите на иконку <b>🎯</b> у самых важных задач. Выбранные задачи подсветятся синим и поднимутся вверх. Система не даст выбрать больше трех — это защита от переработок.</p>
                </HelpItem>

                <HelpItem title="🔁 Повторяющиеся задачи (Рутина)">
                    <p>Если вы делаете что-то каждый день (зарядка, чтение) — не создавайте задачу каждый раз вручную.</p>
                    <ol className="list-decimal pl-5 space-y-1 mt-2">
                        <li>Перейдите на страницу <b>«Неделя»</b>.</li>
                        <li>Нажмите <b>«+ Добавить повторяющуюся задачу»</b>.</li>
                        <li>Укажите название и периодичность. Система сама рассыплет эти задачи по нужным дням.</li>
                    </ol>
                </HelpItem>

                <HelpItem title="📸 Картинки и Стикеры">
                    <p className="mb-2">Вы можете прикреплять к задачам фотографии (чеки, референсы). При создании задачи нажмите <b>«🖼️ Прикрепить фото»</b>.</p>
                    <p>Чтобы добавить эмодзи, нажмите на смайлик <b>😀</b> прямо внутри поля ввода задачи и выберите нужный.</p>
                </HelpItem>

                <HelpItem title="☁️ Синхронизация">
                    <p>Все ваши данные сохраняются локально в браузере (работает даже без интернета). Но как только появляется сеть, приложение отправляет их в облако (Supabase). Вы можете зайти с другого устройства и увидеть те же задачи.</p>
                </HelpItem>
            </div>
        </div>
    );
}