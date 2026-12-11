import type { ReactNode } from 'react';

export function PageHeader({ title, subtitle, rightContent }: { title: string, subtitle?: string, rightContent?: ReactNode }) {
    return (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
                <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white transition-colors">{title}</h1>
                {subtitle && <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 mt-1">{subtitle}</p>}
            </div>
            {rightContent && (
                <div className="sm:text-right bg-white/60 dark:bg-slate-800/60 backdrop-blur-sm sm:bg-transparent sm:dark:bg-transparent p-4 sm:p-0 rounded-xl sm:rounded-none border sm:border-0 border-slate-200 dark:border-slate-700 transition-colors shadow-sm sm:shadow-none">
                    {rightContent}
                </div>
            )}
        </div>
    );
}