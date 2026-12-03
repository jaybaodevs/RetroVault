import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AuthWindow } from './AuthWindow';
import { AuthStatus } from './AuthStatus';
import { VaultIllustration } from './VaultIllustration';
import { ThemeProvider } from '../theme/ThemeProvider';

describe('authentication visuals', () => {
  it('provides a named theme toggle and RetroVault heading', () => {
    render(<ThemeProvider><AuthWindow><h1 id="auth-title">RetroVault</h1></AuthWindow></ThemeProvider>);
    expect(screen.getByRole('heading', { name: 'RetroVault' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /switch to dark mode/i })).toBeInTheDocument();
  });
  it('shows status and hides decorative art from assistive technology', () => {
    render(<><AuthStatus status="offline" /><VaultIllustration state="offline" /></>);
    expect(screen.getByRole('status')).toHaveTextContent(/connection unavailable/i);
    expect(document.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
