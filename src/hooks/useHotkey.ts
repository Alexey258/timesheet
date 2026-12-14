import { useEffect } from 'react';

export function useHotkey(
    key: string,
    handler: () => void,
    options?: { ctrl?: boolean; meta?: boolean; shift?: boolean; enabled?: boolean }
) {
    useEffect(() => {
        if (options?.enabled === false) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;

            const ctrlMatch = options?.ctrl ? (e.ctrlKey || e.metaKey) : true;
            const metaMatch = options?.meta ? e.metaKey : true;
            const shiftMatch = options?.shift ? e.shiftKey : true;

            if (e.key.toLowerCase() === key.toLowerCase() && ctrlMatch && metaMatch && shiftMatch) {
                e.preventDefault();
                handler();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [key, handler, options]);
}