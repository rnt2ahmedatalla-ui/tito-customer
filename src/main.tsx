import '@/lib/safeStorage';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { installBidiFix } from '@/lib/bidiFix';
import { installErrorReporter } from '@/lib/errorReport';
import { installStaleChunkGuard } from '@/lib/staleChunk';
import '@/i18n';
import '@/lib/install';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';
import '@fontsource/cairo/400.css';
import '@fontsource/cairo/700.css';
import '@fontsource/sora/400.css';
import '@fontsource/sora/500.css';
import '@fontsource/sora/600.css';
import '@fontsource/sora/700.css';
import './index.css';
import { App } from './app/App';
import { initTheme } from '@/lib/theme';
import '@/lib/viewTransition';

initTheme();

installErrorReporter();
installStaleChunkGuard();
installBidiFix();
(window as any).__titoBooted = true;
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
