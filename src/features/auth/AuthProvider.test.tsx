import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@supabase/supabase-js';
import { AuthProvider } from './AuthProvider';
import { useAuth } from './useAuth';
import { RetroAlertProvider } from '../retro-alert/RetroAlertProvider';

const { authMock } = vi.hoisted(() => ({
  authMock: {
    getSession: vi.fn(),
    onAuthStateChange: vi.fn(),
    signInWithPassword: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    signOut: vi.fn(),
    updateUser: vi.fn(),
  },
}));

vi.mock('../../lib/supabase', () => ({
  supabase: { auth: authMock },
  supabaseConfigured: true,
  getSupabaseClient: () => ({ auth: authMock }),
}));

let emitAuthStateChange: ((event: string, session: Session | null) => void) | undefined;

const signedInSession = {
  user: { id: 'user-1', email: 'owner@example.com' },
} as unknown as Session;

function AuthControls() {
  const auth = useAuth();
  const [error, setError] = useState('');

  return (
    <section>
      <span>{auth.loading ? 'loading' : auth.session?.user.email ?? 'signed out'}</span>
      <span>{auth.recoveryMode ? 'recovery mode' : 'normal mode'}</span>
      {auth.authMessage ? <span role="status">{auth.authMessage}</span> : null}
      <span role="alert">{error}</span>
      <span>{auth.isOnline ? 'online' : 'offline'}</span>
      <button
        type="button"
        onClick={() => void auth.signIn('owner@example.com', 'secret').catch((reason: Error) => setError(reason.message))}
      >
        Sign in
      </button>
      <button type="button" onClick={() => void auth.resetPassword('owner@example.com')}>
        Reset password
      </button>
    </section>
  );
}

describe('AuthProvider', () => {
  function renderAuth() { return render(<RetroAlertProvider><AuthProvider><AuthControls /></AuthProvider></RetroAlertProvider>); }
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.getSession.mockResolvedValue({ data: { session: signedInSession }, error: null });
    authMock.onAuthStateChange.mockImplementation((callback: (event: string, session: Session | null) => void) => {
      emitAuthStateChange = callback;
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    });
    authMock.signInWithPassword.mockResolvedValue({ error: null });
    authMock.resetPasswordForEmail.mockResolvedValue({ error: null });
  });

  it('restores the existing Supabase session', async () => {
    renderAuth();

    expect(await screen.findByText('owner@example.com')).toBeInTheDocument();
  });

  it('surfaces a connection failure while restoring a session', async () => {
    authMock.getSession.mockResolvedValue({ data: { session: null }, error: new Error('offline') });
    renderAuth();
    expect(await screen.findByRole('status')).toHaveTextContent(/could not reconnect/i);
  });

  it('explains when an existing session ends unexpectedly', async () => {
    renderAuth();
    expect(await screen.findByText('owner@example.com')).toBeInTheDocument();
    emitAuthStateChange?.('SIGNED_OUT', null);
    expect(await screen.findByRole('dialog')).toHaveTextContent(/your session ended/i);
  });

  it('does not treat token refresh as session expiration and deduplicates sign-out', async () => {
    renderAuth();
    expect(await screen.findByText('owner@example.com')).toBeInTheDocument();
    emitAuthStateChange?.('TOKEN_REFRESHED', signedInSession);
    expect(screen.queryByText(/your session ended/i)).not.toBeInTheDocument();
    emitAuthStateChange?.('SIGNED_OUT', null);
    emitAuthStateChange?.('SIGNED_OUT', null);
    expect(await screen.findByRole('dialog')).toHaveTextContent(/your session ended/i);
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
  });

  it('tracks browser online and offline events', async () => {
    renderAuth();
    expect(await screen.findByText('online')).toBeInTheDocument();
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    window.dispatchEvent(new Event('offline'));
    expect(await screen.findByText('offline')).toBeInTheDocument();
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
  });

  it('uses password sign-in and surfaces authentication errors', async () => {
    authMock.signInWithPassword.mockResolvedValue({ error: new Error('Invalid credentials') });
    renderAuth();

    fireEvent.click(await screen.findByRole('button', { name: 'Sign in' }));

    expect(authMock.signInWithPassword).toHaveBeenCalledWith({
      email: 'owner@example.com',
      password: 'secret',
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('announces sign-in only after Supabase accepts the credentials', async () => {
    renderAuth();
    fireEvent.click(await screen.findByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('heading', { name: 'Vault unlocked' })).toBeInTheDocument();
  });

  it('sends password reset to the current app URL', async () => {
    renderAuth();

    fireEvent.click(await screen.findByRole('button', { name: 'Reset password' }));

    expect(authMock.resetPasswordForEmail).toHaveBeenCalledWith(
      'owner@example.com',
      { redirectTo: window.location.href },
    );
  });
});
