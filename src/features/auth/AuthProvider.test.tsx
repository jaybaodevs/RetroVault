import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@supabase/supabase-js';
import { AuthProvider } from './AuthProvider';
import { useAuth } from './useAuth';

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
    render(
      <AuthProvider>
        <AuthControls />
      </AuthProvider>,
    );

    expect(await screen.findByText('owner@example.com')).toBeInTheDocument();
  });

  it('surfaces a connection failure while restoring a session', async () => {
    authMock.getSession.mockResolvedValue({ data: { session: null }, error: new Error('offline') });
    render(<AuthProvider><AuthControls /></AuthProvider>);
    expect(await screen.findByRole('status')).toHaveTextContent(/could not reconnect/i);
  });

  it('explains when an existing session ends unexpectedly', async () => {
    render(<AuthProvider><AuthControls /></AuthProvider>);
    expect(await screen.findByText('owner@example.com')).toBeInTheDocument();
    emitAuthStateChange?.('SIGNED_OUT', null);
    expect(await screen.findByRole('status')).toHaveTextContent(/your session ended/i);
  });

  it('uses password sign-in and surfaces authentication errors', async () => {
    authMock.signInWithPassword.mockResolvedValue({ error: new Error('Invalid credentials') });
    render(
      <AuthProvider>
        <AuthControls />
      </AuthProvider>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Sign in' }));

    expect(authMock.signInWithPassword).toHaveBeenCalledWith({
      email: 'owner@example.com',
      password: 'secret',
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
  });

  it('sends password reset to the current app URL', async () => {
    render(
      <AuthProvider>
        <AuthControls />
      </AuthProvider>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Reset password' }));

    expect(authMock.resetPasswordForEmail).toHaveBeenCalledWith(
      'owner@example.com',
      { redirectTo: window.location.href },
    );
  });
});
