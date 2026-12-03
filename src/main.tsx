import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/space-mono/latin-400.css';
import '@fontsource/space-mono/latin-700.css';
import '@fontsource/silkscreen/700.css';
import { App } from './App';
import { ThemeProvider } from './features/theme/ThemeProvider';
import { RetroAlertProvider } from './features/retro-alert/RetroAlertProvider';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider><RetroAlertProvider><App /></RetroAlertProvider></ThemeProvider>
  </React.StrictMode>,
);
