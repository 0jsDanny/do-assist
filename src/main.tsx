import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ThemeProvider } from './components/theme-provider';
import { UpdateNotice } from './components/UpdateNotice';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider defaultTheme="system" storageKey="do-assist-theme">
      <UpdateNotice />
      <App />
    </ThemeProvider>
  </StrictMode>,
);
