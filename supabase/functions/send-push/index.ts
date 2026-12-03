// supabase/functions/send-push/index.ts
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY')!;
const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY')!;
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT')!;

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

Deno.serve(async (req) => {
    // Разрешаем только POST (для cron)
    if (req.method !== 'POST') {
        return new Response('Method not allowed', { status: 405 });
    }

    try {
        const supabase = createClient(
            Deno.env.get('SUPABASE_URL')!,
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
        );

        const now = new Date();
        const today = now.toISOString().slice(0, 10); // "YYYY-MM-DD"
        const currentHour = now.getHours();
        const currentMin = now.getMinutes();

        // 1. Получаем все задачи на сегодня, которые не выполнены
        const { data: tasks, error: tasksError } = await supabase
            .from('tasks')
            .select('id, title, user_id')
            .eq('date', today)
            .eq('isDone', false)
            .is('deletedAt', null);

        if (tasksError) throw tasksError;

        // 2. Получаем все события на сегодня
        const { data: events, error: eventsError } = await supabase
            .from('events')
            .select('id, title, time, user_id')
            .eq('date', today)
            .is('deletedAt', null);

        if (eventsError) throw eventsError;

        // 3. Получаем все подписки
        const { data: subscriptions, error: subsError } = await supabase
            .from('push_subscriptions')
            .select('user_id, endpoint, p256dh, auth');

        if (subsError) throw subsError;

        if (!subscriptions || subscriptions.length === 0) {
            return new Response(JSON.stringify({ sent: 0, message: 'No subscriptions' }), {
                headers: { 'Content-Type': 'application/json' }
            });
        }

        // 4. Группируем задачи и события по пользователю
        const tasksByUser = new Map<string, string[]>();
        const eventsByUser = new Map<string, string[]>();

        for (const task of tasks || []) {
            const list = tasksByUser.get(task.user_id) || [];
            list.push(task.title);
            tasksByUser.set(task.user_id, list);
        }

        for (const event of events || []) {
            const list = eventsByUser.get(event.user_id) || [];
            list.push(`${event.time || ''} ${event.title}`.trim());
            eventsByUser.set(event.user_id, list);
        }

        // 5. Отправляем уведомления
        let sent = 0;
        let failed = 0;

        for (const sub of subscriptions) {
            const userTasks = tasksByUser.get(sub.user_id) || [];
            const userEvents = eventsByUser.get(sub.user_id) || [];

            if (userTasks.length === 0 && userEvents.length === 0) continue;

            // Формируем текст
            const parts: string[] = [];
            if (userTasks.length > 0) {
                parts.push(`📋 Задачи на сегодня (${userTasks.length}):`);
                parts.push(...userTasks.slice(0, 5).map(t => `  • ${t}`));
                if (userTasks.length > 5) parts.push(`  ... и ещё ${userTasks.length - 5}`);
            }
            if (userEvents.length > 0) {
                parts.push('');
                parts.push('📅 События:');
                parts.push(...userEvents.slice(0, 3).map(e => `  • ${e}`));
            }

            const body = parts.join('\n');

            const payload = JSON.stringify({
                title: 'Таймшит — план на день',
                body,
                url: '/'
            });

            const subscription = {
                endpoint: sub.endpoint,
                keys: {
                    p256dh: sub.p256dh,
                    auth: sub.auth
                }
            };

            try {
                await webpush.sendNotification(subscription, payload);
                sent++;
            } catch (err: any) {
                // 410 Gone — подписка невалидна, удаляем
                if (err.statusCode === 410) {
                    await supabase
                        .from('push_subscriptions')
                        .delete()
                        .eq('endpoint', sub.endpoint);
                }
                failed++;
                console.error('Push failed:', err.message);
            }
        }

        return new Response(
            JSON.stringify({ sent, failed, tasks: tasks?.length, events: events?.length }),
            { headers: { 'Content-Type': 'application/json' } }
        );
} catch (error: any) {
    console.error('Error:', error);
    const errorMessage = error?.message || error?.toString() || JSON.stringify(error);
    return new Response(
        JSON.stringify({ error: errorMessage }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
}
});