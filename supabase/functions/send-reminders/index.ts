import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY')!;
const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY')!;
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT')!;

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

Deno.serve(async (req) => {
    if (req.method !== 'POST') {
        return new Response('Method not allowed', { status: 405 });
    }

    try {
        const supabase = createClient(
            Deno.env.get('SUPABASE_URL')!,
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
        );

        const now = new Date();
        const today = now.toISOString().slice(0, 10);
        const currentHour = now.getHours();
        const currentMin = now.getMinutes();
        const currentTimeInMinutes = currentHour * 60 + currentMin;

        // Получаем все события на сегодня с временем
        const { data: events, error: eventsError } = await supabase
            .from('events')
            .select('id, title, time, user_id')
            .eq('date', today)
            .is('deletedAt', null);

        if (eventsError) throw eventsError;

        if (!events || events.length === 0) {
            return new Response(JSON.stringify({ sent: 0, message: 'No events today' }), {
                headers: { 'Content-Type': 'application/json' }
            });
        }

        // Получаем все подписки
        const { data: subscriptions, error: subsError } = await supabase
            .from('push_subscriptions')
            .select('user_id, endpoint, p256dh, auth');

        if (subsError) throw subsError;

        if (!subscriptions || subscriptions.length === 0) {
            return new Response(JSON.stringify({ sent: 0, message: 'No subscriptions' }), {
                headers: { 'Content-Type': 'application/json' }
            });
        }

        // Фильтруем события, которые начинаются через 1 час или 15 минут
        const reminders: Array<{ user_id: string; title: string; time: string; minutesUntil: number }> = [];

        for (const event of events) {
            if (!event.time) continue;

            // Парсим время события (формат "HH:MM")
            const [eventHour, eventMin] = event.time.split(':').map(Number);
            const eventTimeInMinutes = eventHour * 60 + eventMin;
            const minutesUntil = eventTimeInMinutes - currentTimeInMinutes;

            // Проверяем, если событие через 60 минут (±5 минут) или 15 минут (±2 минуты)
            if ((minutesUntil >= 55 && minutesUntil <= 65) || (minutesUntil >= 13 && minutesUntil <= 17)) {
                reminders.push({
                    user_id: event.user_id,
                    title: event.title,
                    time: event.time,
                    minutesUntil
                });
            }
        }

        if (reminders.length === 0) {
            return new Response(JSON.stringify({ sent: 0, message: 'No reminders needed' }), {
                headers: { 'Content-Type': 'application/json' }
            });
        }

        // Группируем напоминания по пользователю
        const remindersByUser = new Map<string, Array<{ title: string; time: string; minutesUntil: number }>>();

        for (const reminder of reminders) {
            const list = remindersByUser.get(reminder.user_id) || [];
            list.push(reminder);
            remindersByUser.set(reminder.user_id, list);
        }

        // Отправляем уведомления
        let sent = 0;
        let failed = 0;

        for (const sub of subscriptions) {
            const userReminders = remindersByUser.get(sub.user_id) || [];
            if (userReminders.length === 0) continue;

            for (const reminder of userReminders) {
                const reminderText = reminder.minutesUntil >= 55 ? 'через 1 час' : 'через 15 минут';
                
                const payload = JSON.stringify({
                    title: '⏰ Напоминание',
                    body: `${reminder.title}\n${reminder.time} (${reminderText})`,
                    url: '/calendar'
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
        }

        return new Response(
            JSON.stringify({ sent, failed, reminders: reminders.length }),
            { headers: { 'Content-Type': 'application/json' } }
        );
    } catch (error) {
        console.error('Error:', error);
        const errorMessage = error?.message || error?.toString() || JSON.stringify(error);
        return new Response(
            JSON.stringify({ error: errorMessage }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
    }
});