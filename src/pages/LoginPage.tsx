import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../sync/supabaseClient';

export default function LoginPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const navigate = useNavigate(); // <--- Добавили хук для навигации

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            if (isLogin) {
                const { error } = await supabase.auth.signInWithPassword({ email, password });
                if (error) throw error;
                navigate('/'); // <--- ПЕРЕКИДЫВАЕМ НА ГЛАВНУЮ ПОСЛЕ ВХОДА
            } else {
                const { error } = await supabase.auth.signUp({ email, password });
                if (error) throw error;

                alert('Регистрация успешна! Теперь вы можете войти.');
                setIsLogin(true);
            }
        } catch (err: any) {
            const msg = err.message || '';
            if (msg.includes('User already registered')) setError('Этот email уже зарегистрирован. Попробуйте войти.');
            else if (msg.includes('Invalid login credentials')) setError('Неверный email или пароль.');
            else if (msg.includes('Password should be at least')) setError('Пароль должен быть не менее 6 символов.');
            else setError(msg || 'Произошла ошибка.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
            <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full border border-slate-200">
                <div className="text-center mb-8">
                    <span className="text-4xl">⏱</span>
                    <h1 className="text-2xl font-bold text-slate-900 mt-2">Таймшит</h1>
                    <p className="text-slate-500 text-sm mt-1">
                        {isLogin ? 'Войдите, чтобы синхронизировать задачи' : 'Создайте аккаунт'}
                    </p>
                </div>

                {error && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                            placeholder="you@example.com"
                            autoComplete="email" // <--- ДОБАВИТЬ
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Пароль</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                            placeholder="••••••••"
                            autoComplete={isLogin ? "current-password" : "new-password"} // <--- ДОБАВИТЬ
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors disabled:bg-indigo-400"
                    >
                        {loading ? 'Загрузка...' : isLogin ? 'Войти' : 'Зарегистрироваться'}
                    </button>
                </form>

                <div className="mt-6 text-center text-sm text-slate-500">
                    {isLogin ? 'Нет аккаунта? ' : 'Уже есть аккаунт? '}
                    <button
                        type="button"
                        onClick={() => { setIsLogin(!isLogin); setError(null); }}
                        className="text-indigo-600 font-semibold hover:underline"
                    >
                        {isLogin ? 'Создать' : 'Войти'}
                    </button>
                </div>
            </div>
        </div>
    );
}