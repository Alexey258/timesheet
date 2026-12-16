# ⏱ Таймшит — Личный трекер задач и времени

Полноценное Progressive Web App (PWA) для управления задачами, целями и временем с синхронизацией в облаке, Push-уведомлениями и оффлайн-режимом.

## 🚀 Основные возможности

- **Горизонты планирования:** Год (цели и направления) → Месяц (канбан и цели) → Неделя (задачи по дням) → День.
- **Направления и цели:** Разбиение на подцели, прогресс-кольца (`ProgressRing`), 12 иконок направлений, градиенты.
- **Pomodoro-таймер:** Настраиваемые интервалы, звук, мини-таймер при сворачивании, запуск с любой задачи.
- **Календарь событий:** Встречи и звонки с напоминаниями (Push-уведомления).
- **Повторяющиеся задачи (Рутина):** Автоматическая генерация задач на день/неделю/месяц/сезон/полгода.
- **Фокус дня:** Выделение до 3 главных задач на день.
- **Поиск:** По задачам и событиям на «Сегодня» и «Неделе», с очисткой одним кликом.
- **Kanban:** Перетаскивание задач между колонками «В планах» / «Сделано» на месяце, drag&drop по дням на неделе.
- **Синхронизация:** PUSH + PULL всех таблиц через Supabase, merge по `updatedAt`, дебаунс (`scheduleSync`), очередь `pendingSync`, повтор при возврате сети.
- **Безопасность:** Row Level Security (RLS) — каждый пользователь видит только свои строки.
- **PWA:** Установка на компьютер и телефон (iOS/Android), оффлайн-режим, тост «Доступна новая версия».
- **Доступность:** `aria-label`, `role="status"`, `focus-visible`, `safe-area` для iOS, нижняя навигация на мобильных.

## 🛠 Технологии

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Zustand, Framer Motion.
- **Локальная БД:** Dexie.js (IndexedDB) — offline-first.
- **Облачная БД:** Supabase (PostgreSQL + Auth + RLS + Edge Functions + Storage).
- **Push-уведомления:** Web Push API, Service Worker, Supabase Cron.
- **PWA:** `vite-plugin-pwa` (`injectManifest`), Workbox, кастомный `sw.ts` (precache + NavigationRoute + кэш статики/картинок/Supabase API).
- **Деплой:** Netlify.

## 📦 Установка и запуск

```bash
# 1. Клонируйте репозиторий
git clone <ссылка_на_ваш_репозиторий>
cd timesheet

# 2. Установите зависимости
npm install

# 3. Создайте .env и добавьте ключи Supabase
# VITE_SUPABASE_URL=ваш_url
# VITE_SUPABASE_ANON_KEY=ваш_anon_key

# 4. Запустите сервер для разработки
npm run dev
```

> В dev-режиме Service Worker не регистрируется (HMR не конфликтует). PWA-функции проверяйте на production-сборке:
> ```bash
> npm run build
> npm run preview
> ```

## 🗄️ Структура базы данных (Supabase)

| Таблица | Назначение |
|---|---|
| `tasks` | Задачи (дата, приоритет, важность, фокус, помидоры, серия, картинки) |
| `events` | События календаря |
| `goals` | Годовые цели (подцели через `parentId`, приоритет) |
| `directions` | Направления (категории целей, иконки) |
| `month_plans` | Планы на месяц (привязка к цели) |
| `recurring_series` | Правила повторяющихся задач |
| `pomodoro_sessions` | История помидоров |
| `notes` | Заметки (доска и к задачам/событиям/целям) |
| `push_subscriptions` | Подписки на Push-уведомления |

## 🔐 Безопасность

Все таблицы защищены политиками RLS:

```sql
alter table tasks enable row level security;
create policy "own rows" on tasks for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- аналогично для остальных таблиц
```

Пользователь может читать и изменять только строки, где `user_id = auth.uid()`.

> Если в `directions` нужны иконки в облаке — добавьте колонку:
> ```sql
> alter table directions add column if not exists icon text default 'Folder';
> notify pgrst, 'reload schema';
> ```

## 📱 Установка PWA

- **Компьютер (Chrome):** иконка установки в адресной строке.
- **iPhone (Safari):** «Поделиться» → «На экран «Домой»».
- **Android (Chrome):** меню → «Установить приложение».

## 🧪 Проверка PWA (production)

1. `npm run build && npm run preview`.
2. DevTools → Application → Service Workers — SW активен.
3. Application → Manifest — «Таймшит», иконки, `start_url: "/"`.
4. Network → Offline → перезагрузка — приложение открывается из кэша (SPA-fallback на `index.html`).
5. При новом деплое — тост «Доступна новая версия».

## 📄 Лицензия

MIT