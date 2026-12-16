import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Supabase: не заданы VITE_SUPABASE_URL или VITE_SUPABASE_ANON_KEY');
}

const REQUEST_TIMEOUT_MS = 15000;

const customFetch = (url: RequestInfo | URL, options?: RequestInit) => {
    return new Promise<Response>((resolve, reject) => {
        const controller = new AbortController();
        const timeout = setTimeout(() => {
            controller.abort();
            reject(new Error(`Превышено время ожидания сети (${REQUEST_TIMEOUT_MS / 1000} секунд)`));
        }, REQUEST_TIMEOUT_MS);

        const externalSignal = options?.signal;
        const onExternalAbort = () => {
            clearTimeout(timeout);
            controller.abort();
            reject(new DOMException('Aborted', 'AbortError'));
        };

        if (externalSignal) {
            if (externalSignal.aborted) {
                clearTimeout(timeout);
                reject(new DOMException('Aborted', 'AbortError'));
                return;
            }
            externalSignal.addEventListener('abort', onExternalAbort, { once: true });
        }

        fetch(url, { ...options, signal: controller.signal })
            .then((response) => {
                clearTimeout(timeout);
                if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
                resolve(response);
            })
            .catch((err) => {
                clearTimeout(timeout);
                if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
                if (err?.name === 'AbortError' && !externalSignal?.aborted) {
                    reject(new Error(`Превышено время ожидания сети (${REQUEST_TIMEOUT_MS / 1000} секунд)`));
                } else {
                    reject(err);
                }
            });
    });
};

export const supabase = createClient(supabaseUrl || '', supabaseKey || '', {
    global: {
        fetch: customFetch
    },
    auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
    },
});