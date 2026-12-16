import { Link } from 'react-router-dom';
import { GlassCard } from '../components/GlassCard';
import { Home, Calendar, CalendarDays, CalendarRange, Target, Timer, BarChart2, FileText, HelpCircle, Check, ArrowRight } from 'lucide-react';

const FEATURES = [
    { icon: Target, title: 'Цели на год', desc: 'Направления, цели и подцели с прогресс-кольцами.' },
    { icon: CalendarRange, title: 'Месяц', desc: 'Канбан «В планах / Сделано» и цели месяца.' },
    { icon: CalendarDays, title: 'Неделя', desc: 'Задачи по дням, drag&drop, повторяющиеся дела.' },
    { icon: Home, title: 'Сегодня', desc: 'Фокус дня (до 3 задач), заметки, фото, помодоро.' },
    { icon: Timer, title: 'Помодоро', desc: 'Таймер с интервалами, звук, мини-таймер.' },
    { icon: Calendar, title: 'События', desc: 'Встречи и звонки с напоминаниями.' },
    { icon: BarChart2, title: 'Статистика', desc: 'Графики по дням, неделям, месяцам, годам.' },
    { icon: FileText, title: 'Заметки', desc: 'Доска стикеров и заметки к задачам/целям.' },
];

const STEPS = [
    { n: '1', title: 'Создайте аккаунт', desc: 'Email + пароль (минимум 10 символов, буквы разного регистра, цифра и символ).' },
    { n: '2', title: 'Заведите направление и цели', desc: 'На странице «Год» — направления (Здоровье, Работа) и цели с подцелями.' },
    { n: '3', title: 'Планируйте и выполняйте', desc: 'Задачи на день/неделю, фокус, помодоро, события — всё синхронизируется в облаке.' },
];

const PASSWORD_RULES = [
    'Не менее 10 символов',
    'Строчная и заглавная буквы',
    'Хотя бы одна цифра',
    'Хотя бы один спецсимвол (!@#$%^&*)',
];

export default function LandingPage() {
    return (
        <div className="min-h-screen p-4 sm:p-8 transition-colors">
            <div className="max-w-5xl mx-auto">
                {/* Хедер */}
                <header className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-2">
                        <span className="text-3xl">⏱</span>
                        <span className="text-xl font-bold text-slate-900 dark:text-white">Таймшит</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Link
                            to="/login"
                            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
                        >
                            Войти
                        </Link>
                        <Link
                            to="/login"
                            className="px-4 py-2 text-sm font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors shadow-sm"
                        >
                            Создать аккаунт
                        </Link>
                    </div>
                </header>

                {/* Hero */}
                <section className="text-center mb-12">
                    <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white mb-4 leading-tight">
                        Личный трекер задач, целей и времени
                    </h1>
                    <p className="text-slate-600 dark:text-slate-400 text-base sm:text-lg max-w-2xl mx-auto mb-8">
                        Планируйте год → месяц → неделю → день, ставьте цели и разбивайте их на шаги, работайте в Pomodoro,
                        ведите события и заметки. Всё работает офлайн и синхронизируется в облаке.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                        <Link
                            to="/login"
                            className="w-full sm:w-auto px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-md flex items-center justify-center gap-2"
                        >
                            Начать <ArrowRight className="w-4 h-4" />
                        </Link>
                        <Link
                            to="/help"
                            className="w-full sm:w-auto px-6 py-3 bg-white/70 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-2"
                        >
                            <HelpCircle className="w-4 h-4" /> Как пользоваться
                        </Link>
                    </div>
                </section>

                {/* Возможности */}
                <section className="mb-12">
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-6 text-center">
                        Что внутри
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {FEATURES.map((f) => {
                            const Icon = f.icon;
                            return (
                                <GlassCard key={f.title} className="p-4">
                                    <Icon className="w-6 h-6 text-indigo-500 mb-2" />
                                    <h3 className="font-bold text-sm text-slate-800 dark:text-white mb-1">{f.title}</h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{f.desc}</p>
                                </GlassCard>
                            );
                        })}
                    </div>
                </section>

                {/* Как начать */}
                <section className="mb-12">
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-6 text-center">
                        Как начать
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {STEPS.map((s) => (
                            <GlassCard key={s.n} className="p-5">
                                <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-center mb-3">
                                    {s.n}
                                </div>
                                <h3 className="font-bold text-sm text-slate-800 dark:text-white mb-1">{s.title}</h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{s.desc}</p>
                            </GlassCard>
                        ))}
                    </div>
                </section>

                {/* Подсказка по паролю */}
                <section className="mb-12">
                    <GlassCard className="p-6">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                            🔐 Требования к паролю
                        </h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                            При регистрации пароль должен соответствовать всем пунктам:
                        </p>
                        <ul className="space-y-2">
                            {PASSWORD_RULES.map((rule) => (
                                <li key={rule} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                                    <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                                    {rule}
                                </li>
                            ))}
                        </ul>
                    </GlassCard>
                </section>

                {/* Футер */}
                <footer className="text-center text-xs text-slate-400 dark:text-slate-500 pb-8">
                    <p>Таймшит — личный трекер задач и времени. Работает офлайн (PWA) и синхронизируется через Supabase.</p>
                </footer>
            </div>
        </div>
    );
}