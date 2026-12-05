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

        // Текущее время в часовом поясе МСК
        const now = new Date();
        const localTime = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Moscow' }));
        const today = localTime.toISOString().slice(0, 10);
        const currentHour = localTime.getHours();
        const currentMin = localTime.getMinutes();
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

        // Фильтруем события по трём окнам напоминаний
        const reminders: Array<{
            user_id: string;
            title: string;
            time: string;
            minutesUntil: number;
            type: 'hour' | 'quarter' | 'now';
        }> = [];

        for (const event of events) {
            if (!event.time) continue;

            const [eventHour, eventMin] = event.time.split(':').map(Number);
            const eventTimeInMinutes = eventHour * 60 + eventMin;
            const minutesUntil = eventTimeInMinutes - currentTimeInMinutes;

            // Окна подобраны так, чтобы при запуске cron каждые 15 минут
            // каждое событие поймалось ровно один раз в каждом типе напоминания
            if (minutesUntil >= 55 && minutesUntil <= 69) {
                reminders.push({ user_id: event.user_id, title: event.title, time: event.time, minutesUntil, type: 'hour' });
            } else if (minutesUntil >= 13 && minutesUntil <= 27) {
                reminders.push({ user_id: event.user_id, title: event.title, time: event.time, minutesUntil, type: 'quarter' });
            } else if (minutesUntil >= -14 && minutesUntil <= 0) {
                // Событие началось 0–14 минут назад
                reminders.push({ user_id: event.user_id, title: event.title, time: event.time, minutesUntil, type: 'now' });
            }
        }

        if (reminders.length === 0) {
            return new Response(JSON.stringify({ sent: 0, message: 'No reminders needed' }), {
                headers: { 'Content-Type': 'application/json' }
            });
        }

        // Группируем напоминания по пользователю
        const remindersByUser = new Map<string, typeof reminders>();

        for (const reminder of reminders) {
            const list = remindersByUser.get(reminder.user_id) || [];
            list.push(reminder);
            remindersByUser.set(reminder.user_id, list);
        }

        let sent = 0;
        let failed = 0;

        for (const sub of subscriptions) {
            const userReminders = remindersByUser.get(sub.user_id) || [];
            if (userReminders.length === 0) continue;

            for (const reminder of userReminders) {
                // Формируем текст в зависимости от типа напоминания
                let title: string;
                let body: string;

                if (reminder.type === 'hour') {
                    title = '⏰ Напоминание';
                    body = `${reminder.title}\n${reminder.time} (через 1 час)`;
                } else if (reminder.type === 'quarter') {
                    title = '⏰ Напоминание';
                    body = `${reminder.title}\n${reminder.time} (через 15 минут)`;
                } else {
                    title = '🔔 Событие началось';
                    body = `${reminder.title}\n${reminder.time} (идёт прямо сейчас)`;
                }

                const payload = JSON.stringify({
                    title,
                    body,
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