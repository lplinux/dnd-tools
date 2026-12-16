import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import { ThemeProvider } from '@/contexts/ThemeContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { ConfirmProvider } from '@/contexts/ConfirmContext';
import App from './App';

import './styles/globals.css';

/*
 * A tab opened before a rebuild still runs the old bundle, and the old bundle
 * asks for page chunks by their old hashed names — which the new build has
 * replaced. Opening any lazily-loaded page then failed with "Failed to fetch
 * dynamically imported module". Reload once to pick up the new build.
 *
 * Once: if the reload does not cure it (the server really is missing the
 * file), a second failure within a minute lets the error through rather
 * than reloading forever.
 */
const RELOAD_KEY = 'dnd:chunk-reload-at';
window.addEventListener('vite:preloadError', (event) => {
  const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
  if (Date.now() - last < 60_000) return;
  sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  event.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      {/* ThemeProvider must wrap everything so CSS vars are applied before render */}
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <ConfirmProvider>
              <App />
            </ConfirmProvider>
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
);
