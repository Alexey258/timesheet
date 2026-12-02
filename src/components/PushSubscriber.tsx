import { useEffect, useState } from 'react';
import { supabase } from '../sync/supabaseClient';

// Вставьте сюда ваш Public Key из Шага 1
const VAPID_PUBLIC_KEY = 'BEa--JYG3eu0aOicDVfsetXE_xrH_8JmP93yqVtr1hmkiT35sFLJ-2xWP3t7gmYnNkGmcDicpoaxL0ihUFoJyr8';

export default function PushSubscriber() {
    const [isSubscribed, setIsSubscribed] = useState(false);

    useEffect(() => {
        // Проверяем, не подписаны ли уже
        navigator.serviceWorker.ready.then(async (registration) => {
            const sub = await registration.pushManager.getSubscription();
            setIsSubscribed(!!sub);
        });
    }, []);

    const subscribe = async () => {
        try {
            const registration = await navigator.serviceWorker.ready;

            const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
            });

            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const subJson = subscription.toJSON();

            await supabase.from('push_subscriptions').upsert({
                user_id: user.id,
                endpoint: subJson.endpoint,
                p256dh: subJson.keys!.p256dh,
                auth: subJson.keys!.auth
            }, { onConflict: 'endpoint' });

            setIsSubscribed(true);
        } catch (e) {
            console.error('Ошибка подписки:', e);
            alert('Не удалось подписаться на уведомления');
        }
    };

    if (isSubscribed) return null;

    return (
        <button
            onClick={subscribe}
            className="fixed bottom-24 right-6 bg-indigo-600 text-white px-4 py-2 rounded-full shadow-lg z-50 text-sm font-medium"
        >
            🔔 Включить уведомления
        </button>
    );
}

// Вспомогательная функция для конвертации ключа
function urlBase64ToUint8Array(base64String: string) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}