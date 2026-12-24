import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './fonts.css';
import './index.css';
import './i18n';
import {
  applyChristmasThemeToDom,
  getChristmasThemeActive,
} from './lib/seasonalTheme';

applyChristmasThemeToDom(getChristmasThemeActive());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Service worker registration is optional; fail silently if blocked.
    });
  });
}
