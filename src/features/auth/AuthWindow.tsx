import type { ReactNode } from 'react';
import { useTheme } from '../theme/ThemeProvider';

export function AuthWindow({ children }: { children: ReactNode }) {
  const { theme, toggleTheme } = useTheme();
  return <section className="auth-window" aria-labelledby="auth-title">
    <header className="auth-titlebar"><span><i aria-hidden="true" /> RETROVAULT.EXE</span>
      <button className="theme-toggle" onClick={toggleTheme} type="button" aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} aria-pressed={theme === 'dark'}>
        {theme === 'light' ? 'DARK MODE' : 'LIGHT MODE'}
      </button>
    </header>
    <div className="auth-window-content">{children}</div>
    <footer className="auth-window-footer"><span>PRIVATE LIBRARY SYSTEM</span><span>SECURE SESSION</span></footer>
  </section>;
}
