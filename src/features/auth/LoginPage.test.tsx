import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginPage } from './LoginPage';
import { ThemeProvider } from '../theme/ThemeProvider';

const { authMock } = vi.hoisted(() => ({
  authMock: {
    recoveryMode: false,
    signIn: vi.fn(),
    resetPassword: vi.fn(),
    updatePassword: vi.fn(),
    isOnline: true,
    authMessage: null as string | null,
  },
}));

vi.mock('./useAuth', () => ({
  useAuth: () => authMock,
}));

describe('LoginPage', () => {
  function renderLogin() { return render(<ThemeProvider><LoginPage /></ThemeProvider>); }
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.recoveryMode = false;
    authMock.authMessage = null;
  });

  it('signs in an existing user without offering account creation', async () => {
    renderLogin();

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'owner@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret' } });
    fireEvent.click(screen.getByRole('button', { name: /unlock vault/i }));

    expect(authMock.signIn).toHaveBeenCalledWith('owner@example.com', 'secret');
    expect(screen.queryByRole('button', { name: /sign up|create account/i })).not.toBeInTheDocument();
  });

  it('shows an account-neutral password reset confirmation', async () => {
    renderLogin();

    fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'owner@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(authMock.resetPassword).toHaveBeenCalledWith('owner@example.com');
    expect(await screen.findByText(/if that email belongs/i)).toBeInTheDocument();
  });

  it('updates a password from the recovery link', async () => {
    authMock.recoveryMode = true;
    renderLogin();

    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'new-secret-123' } });
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'new-secret-123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }));

    expect(authMock.updatePassword).toHaveBeenCalledWith('new-secret-123');
  });

  it('shows and hides the password without clearing it', () => {
    renderLogin();
    const input = screen.getByLabelText('Password') as HTMLInputElement;
    expect(screen.getByRole('button', { name: 'Show password' }).querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    fireEvent.change(input, { target: { value: 'secret-value' } });
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveValue('secret-value');
    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(input).toHaveAttribute('type', 'password');
    expect(input).toHaveValue('secret-value');
  });

  it('shows and clears the Caps Lock hint as password focus changes', () => {
    renderLogin();
    const input = screen.getByLabelText('Password');
    fireEvent.focus(input);
    const capsEvent = new KeyboardEvent('keyup', { key: 'a', bubbles: true });
    Object.defineProperty(capsEvent, 'getModifierState', { value: () => true });
    fireEvent(input, capsEvent);
    expect(screen.getByText('Caps Lock is on')).toBeInTheDocument();
    fireEvent.blur(input);
    expect(screen.queryByText('Caps Lock is on')).not.toBeInTheDocument();
  });

  it('keeps invalid credentials generic and preserves email on connection failure', async () => {
    renderLogin();
    const email = screen.getByLabelText('Email');
    const password = screen.getByLabelText('Password');
    fireEvent.change(email, { target: { value: 'owner@example.com' } });
    fireEvent.change(password, { target: { value: 'wrong' } });
    authMock.signIn.mockRejectedValueOnce(new Error('Invalid login credentials'));
    fireEvent.click(screen.getByRole('button', { name: /unlock vault/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/combination was not recognized/i);
    expect(screen.queryByText('Invalid login credentials')).not.toBeInTheDocument();
    authMock.signIn.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    fireEvent.click(screen.getByRole('button', { name: /unlock vault/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not reach your vault/i);
    expect(email).toHaveValue('owner@example.com');
  });

  it('prevents duplicate submits while the request is pending', async () => {
    let finish!: () => void;
    authMock.signIn.mockImplementationOnce(() => new Promise<void>((resolve) => { finish = resolve; }));
    renderLogin();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'owner@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret' } });
    const button = screen.getByRole('button', { name: /unlock vault/i });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(authMock.signIn).toHaveBeenCalledOnce();
    finish();
  });

  it('shows a reconnect status rather than an expired-session status after restore trouble', () => {
    authMock.authMessage = 'Could not reconnect to your private library. Check your connection and try again.';
    renderLogin();
    expect(screen.getByRole('status')).toHaveTextContent(/connection unavailable/i);
    expect(screen.queryByText(/session ended/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps native required and email-format validation', () => {
    renderLogin();
    const form = document.querySelector('form')!;
    const email = screen.getByLabelText('Email') as HTMLInputElement;
    expect(form.checkValidity()).toBe(false);
    expect(email.validity.valueMissing).toBe(true);
    fireEvent.change(email, { target: { value: 'not-an-email' } });
    expect(email.validity.typeMismatch).toBe(true);
  });

  it('submits the sign-in form through the keyboard submit path', () => {
    renderLogin();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'owner@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret' } });
    fireEvent.submit(document.querySelector('form')!);
    expect(authMock.signIn).toHaveBeenCalledWith('owner@example.com', 'secret');
  });
});
