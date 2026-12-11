import { createRoot } from 'react-dom/client';

import App from './App';
import { ErrorBoundary } from '@/components/error-boundary';

import './index.css';
import { reloadForNewVersion } from '@/lib/stale-version';

// Vite fires this when a lazily loaded script (e.g. the event microsite) cannot be downloaded, which
// happens in tabs that were opened before a new deployment. Reload once instead of leaving a blank page.
// The error is only swallowed when a reload really starts; otherwise it is left to surface so the error
// screen can offer a "Reload page" button (and a real outage can never cause a reload loop).
window.addEventListener('vite:preloadError', (event) => {
  if (reloadForNewVersion()) event.preventDefault();
});

createRoot(document.getElementById('root')!, {
  // Keeps caught errors off reportError(), which would raise the dev overlay.
  onCaughtError: (error, errorInfo) => {
    console.error(error, errorInfo.componentStack);
  },
}).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
