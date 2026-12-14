export function Skeleton({ className = '' }: { className?: string }) {
    return (
        <div className={`animate-pulse bg-slate-200 dark:bg-slate-700 rounded-lg ${className}`} />
    );
}

export function SkeletonCard() {
    return (
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <div className="flex items-start gap-3">
                <Skeleton className="w-5 h-5 rounded-full flex-shrink-0" />
                <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                </div>
            </div>
        </div>
    );
}

export function SkeletonList({ count = 4 }: { count?: number }) {
    return (
        <div className="space-y-4">
            {Array.from({ length: count }).map((_, i) => (
                <SkeletonCard key={i} />
            ))}
        </div>
    );
}