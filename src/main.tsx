import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

import type { BeforeInstallPromptEvent } from './hooks/usePWAInstall.ts';

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window.__rtmDeferredInstallPrompt = e as BeforeInstallPromptEvent;
  });

  if ('serviceWorker' in navigator) {
    const registerSw = () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    };
    if (document.readyState === 'complete') {
      registerSw();
    } else {
      window.addEventListener('load', registerSw, { once: true });
    }
  }
}

createRoot(document.getElementById('root')!).render(<App />);
