export function formatTaskDate(dateStr: string): string {
    if (!dateStr) return '';
    const today = new Date();
    const todayStr = today.toLocaleDateString('sv-SE');
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const tomorrowStr = tomorrow.toLocaleDateString('sv-SE');
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const yesterdayStr = yesterday.toLocaleDateString('sv-SE');

    if (dateStr === todayStr) return 'Сегодня';
    if (dateStr === tomorrowStr) return 'Завтра';
    if (dateStr === yesterdayStr) return 'Вчера';

    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}