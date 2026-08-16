import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { I18nProvider } from './i18n';
import { StoreProvider } from './lib/store';
import { AuthProvider } from './lib/auth';

// Self-hosted, bundled assets. Leaflet's stylesheet is load-bearing — without
// it the map does not clip its tiles and blows out the page width — and Google
// Fonts is not reliably reachable from every network our users are on, so both
// ship with the app instead of coming from a CDN.
import 'leaflet/dist/leaflet.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource-variable/manrope';

import './styles/index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <I18nProvider>
        <AuthProvider>
          <StoreProvider>
            <App />
          </StoreProvider>
        </AuthProvider>
      </I18nProvider>
    </BrowserRouter>
  </StrictMode>,
);
