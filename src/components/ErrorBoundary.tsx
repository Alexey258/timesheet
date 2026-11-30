import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props { children: ReactNode; }
interface State { hasError: boolean; error?: Error; }

export class ErrorBoundary extends Component<Props, State> {
    public state: State = { hasError: false };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error("Uncaught error:", error, errorInfo);
    }

    public render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
                    <div className="bg-white p-8 rounded-2xl shadow-lg max-w-md w-full border border-red-200">
                        <div className="text-4xl mb-4">😵</div>
                        <h1 className="text-xl font-bold text-slate-900 mb-2">Что-то пошло не так</h1>
                        <p className="text-slate-500 mb-4 text-sm">{this.state.error?.message || "Произошла непредвиденная ошибка."}</p>
                        <button onClick={() => window.location.reload()} className="px-4 py-2 bg-slate-900 text-white rounded-lg">
                            Перезагрузить приложение
                        </button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}