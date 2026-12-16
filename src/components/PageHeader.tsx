import type { ReactNode } from 'react';

export function PageHeader({
    title,
    subtitle,
    rightContent,
}: {
    title: string;
    subtitle?: string;
    rightContent?: ReactNode;
}) {
    return (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
            <div className="min-w-0">
                <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white transition-colors break-words">
                    {title}
                </h1>
                {subtitle && (
                    <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 mt-1 break-words">
                        {subtitle}
                    </p>
                )}
            </div>
            {rightContent && (
                <div className="w-full sm:w-auto max-w-full overflow-x-auto no-scrollbar sm:text-right bg-white/60 dark:bg-slate-800/60 backdrop-blur-sm sm:bg-transparent sm:dark:bg-transparent p-4 sm:p-0 rounded-xl sm:rounded-none border sm:border-0 border-slate-200 dark:border-slate-700 transition-colors shadow-sm sm:shadow-none flex-shrink-0">
                    <div className="flex sm:justify-end w-max sm:w-auto">
                        {rightContent}
                    </div>
                </div>
            )}
        </div>
    );
}