import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import './index.css';

function Root() {
  const [swUpdateReady, setSwUpdateReady] = useState(false);
  const updateSwRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    updateSwRef.current = registerSW({
      immediate: true,
      onNeedRefresh() {
        setSwUpdateReady(true);
      },
      onOfflineReady() {
        // App shell precached for offline iPhone standalone usage
      },
    });
  }, []);

  return (
    <App
      swUpdateReady={swUpdateReady}
      onApplySwUpdate={() => {
        void updateSwRef.current?.();
      }}
    />
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
