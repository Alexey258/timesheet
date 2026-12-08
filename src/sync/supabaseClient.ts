import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Кастомный fetch с таймаутом в 10 секунд
const customFetch = (url: RequestInfo | URL, options?: RequestInit) => {
    return new Promise<Response>((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error('Превышено время ожидания сети (10 секунд)'));
        }, 10000);
        
        fetch(url, options)
            .then((response) => {
                clearTimeout(timeout);
                resolve(response);
            })
            .catch((err) => {
                clearTimeout(timeout);
                reject(err);
            });
    });
};

export const supabase = createClient(supabaseUrl || '', supabaseKey || '', {
    global: {
        fetch: customFetch
    }
});