import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { router } from './app/routes';
import { ErrorBoundary } from './components/ErrorBoundary';
import { scheduleSync } from './sync/syncEngine';
import { registerSW } from 'virtual:pwa-register';
import './index.css';

function PwaUpdateToast({ onUpdate }: { onUpdate: () => void }) {
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[200] bg-slate-900 dark:bg-slate-800 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700">
      <span className="text-sm">Доступна новая версия</span>
      <button
        onClick={onUpdate}
        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 rounded-lg text-sm font-medium transition-colors"
      >
        Обновить
      </button>
    </div>
  );
}

function Root() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [updateSW, setUpdateSW] = useState<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    const handleOnline = () => scheduleSync(300);
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, []);

  useEffect(() => {
    if (!import.meta.env.PROD) return;
    const update = registerSW({
      immediate: true,
      onNeedRefresh() {
        setNeedRefresh(true);
      },
      onOfflineReady() {
        console.log('Приложение готово к работе офлайн');
      },
    });
    setUpdateSW(() => update);
  }, []);

  const handleUpdate = async () => {
    if (updateSW) {
      await updateSW(true);
    } else {
      window.location.reload();
    }
  };

  return (
    <>
      <ErrorBoundary>
        <RouterProvider router={router} />
      </ErrorBoundary>
      {needRefresh && <PwaUpdateToast onUpdate={handleUpdate} />}
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);