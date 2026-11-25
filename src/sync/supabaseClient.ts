import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.warn('Внимание: Ключи Supabase не найдены в .env файле!');
}

export const supabase = createClient(supabaseUrl || '', supabaseKey || '');
