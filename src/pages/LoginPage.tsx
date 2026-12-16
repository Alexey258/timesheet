import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../sync/supabaseClient';
import { GlassCard } from '../components/GlassCard';
import { Check, X } from 'lucide-react';

const PASSWORD_REQUIREMENTS = [
    { key: 'length', label: 'Не менее 10 символов', test: (p: string) => p.length >= 10 },
    { key: 'lower', label: 'Строчная буква (a–z)', test: (p: string) => /[a-zа-я]/.test(p) },
    { key: 'upper', label: 'Заглавная буква (A–Z)', test: (p: string) => /[A-ZА-Я]/.test(p) },
    { key: 'digit', label: 'Цифра (0–9)', test: (p: string) => /\d/.test(p) },
    { key: 'symbol', label: 'Спецсимвол (!@#$%^&*)', test: (p: string) => /[^A-Za-zА-Яа-я0-9]/.test(p) },
];

function validatePassword(password: string): string | null {
    for (const req of PASSWORD_REQUIREMENTS) {
        if (!req.test(password)) return `Пароль не соответствует требованиям: ${req.label.toLowerCase()}`;
    }
    return null;
}

export default function LoginPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [isReset, setIsReset] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [showPassword, setShowPassword] = useState(false);
    const [touchedPassword, setTouchedPassword] = useState(false);

    const navigate = useNavigate();

    const passwordValid = PASSWORD_REQUIREMENTS.every(r => r.test(password));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setMessage(null);

        if (!isReset && !isLogin) {
            const pwdError = validatePassword(password);
            if (pwdError) {
                setError(pwdError);
                setTouchedPassword(true);
                return;
            }
        }

        setLoading(true);
        try {
            if (isReset) {
                const { error } = await supabase.auth.resetPasswordForEmail(email, {
                    redirectTo: `${window.location.origin}/update-password`,
                });
                if (error) throw error;
                setMessage('Письмо для сброса пароля отправлено. Проверьте почту.');
            } else if (isLogin) {
                const { error } = await supabase.auth.signInWithPassword({ email, password });
                if (error) throw error;
                navigate('/');
            } else {
                const { error } = await supabase.auth.signUp({ email, password });
                if (error) throw error;
                alert('Регистрация успешна! Теперь вы можете войти.');
                setIsLogin(true);
                setPassword('');
            }
        } catch (err: any) {
            const msg = err.message || '';
            if (msg.includes('User already registered')) setError('Этот email уже зарегистрирован.');
            else if (msg.includes('Invalid login credentials')) setError('Неверный email или пароль.');
            else if (msg.includes('Password should be at least')) setError('Пароль слишком короткий. Минимум 10 символов.');
            else if (msg.includes('Password should contain')) setError('Пароль должен содержать строчные и заглавные буквы, цифры и символы.');
            else if (msg.includes('Email not confirmed')) setError('Email не подтверждён. Проверьте почту.');
            else if (msg.includes('rate limit')) setError('Слишком много попыток. Попробуйте позже.');
            else setError(msg || 'Произошла ошибка.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4 transition-colors">
            <GlassCard className="p-8 max-w-md w-full animate-in zoom-in duration-300">
                <div className="text-center mb-8">
                    <span className="text-4xl">⏱</span>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-2">Таймшит</h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                        {isReset ? 'Сброс пароля' : isLogin ? 'Войдите, чтобы синхронизировать задачи' : 'Создайте аккаунт'}
                    </p>
                </div>

                {error && (
                    <div role="alert" className="mb-4 p-3 bg-red-50/50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm rounded-lg backdrop-blur-sm">
                        {error}
                    </div>
                )}

                {message && (
                    <div role="status" className="mb-4 p-3 bg-green-50/50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 text-sm rounded-lg backdrop-blur-sm">
                        {message}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label>
                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white placeholder-slate-400 backdrop-blur-sm"
                            placeholder="you@example.com"
                            autoComplete="email"
                        />
                    </div>

                    {!isReset && (
                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Пароль</label>
                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    onBlur={() => setTouchedPassword(true)}
                                    required
                                    aria-invalid={!isLogin && touchedPassword && !passwordValid}
                                    aria-describedby={!isLogin ? 'password-requirements' : undefined}
                                    className={`w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white placeholder-slate-400 pr-10 backdrop-blur-sm ${!isLogin && touchedPassword && !passwordValid ? 'border-red-400 dark:border-red-500' : 'border-slate-300 dark:border-slate-600'}`}
                                    placeholder={isLogin ? '••••••••' : 'Минимум 10 символов'}
                                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                >
                                    {showPassword ? '🙈' : '👁️'}
                                </button>
                            </div>

                            {!isLogin && (
                                <div id="password-requirements" className="mt-2 space-y-1">
                                    {PASSWORD_REQUIREMENTS.map(req => {
                                        const ok = req.test(password);
                                        return (
                                            <div key={req.key} className={`flex items-center gap-2 text-xs ${ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}>
                                                {ok ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                                                <span>{req.label}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading || (!isReset && !isLogin && !passwordValid)}
                        className="w-full py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors disabled:bg-indigo-400 disabled:cursor-not-allowed shadow-sm"
                    >
                        {loading ? 'Загрузка...' : isReset ? 'Отправить ссылку' : isLogin ? 'Войти' : 'Зарегистрироваться'}
                    </button>
                </form>

                <div className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400 flex flex-col gap-2">
                    {!isReset && (
                        <div>
                            {isLogin ? 'Нет аккаунта? ' : 'Уже есть аккаунт? '}
                            <button
                                type="button"
                                onClick={() => { setIsLogin(!isLogin); setError(null); setPassword(''); setTouchedPassword(false); }}
                                className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                            >
                                {isLogin ? 'Создать' : 'Войти'}
                            </button>
                        </div>
                    )}

                    {!isReset ? (
                        <button
                            type="button"
                            onClick={() => { setIsReset(true); setError(null); setMessage(null); }}
                            className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors text-xs"
                        >
                            Забыли пароль?
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => { setIsReset(false); setError(null); setMessage(null); }}
                            className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                        >
                            Вернуться ко входу
                        </button>
                    )}
                </div>

                <div className="mt-4 pt-4 border-t border-slate-200/50 dark:border-slate-700/50 text-center">
                    <Link to="/landing" className="text-xs text-slate-400 hover:text-indigo-500 transition-colors">
                        ← На главную
                    </Link>
                </div>
            </GlassCard>
        </div>
    );
}