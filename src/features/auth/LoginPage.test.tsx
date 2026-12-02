import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginPage } from './LoginPage';

const { authMock } = vi.hoisted(() => ({
  authMock: {
    recoveryMode: false,
    signIn: vi.fn(),
    resetPassword: vi.fn(),
    updatePassword: vi.fn(),
  },
}));

vi.mock('./useAuth', () => ({
  useAuth: () => authMock,
}));

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.recoveryMode = false;
  });

  it('signs in an existing user without offering account creation', async () => {
    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'owner@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(authMock.signIn).toHaveBeenCalledWith('owner@example.com', 'secret');
    expect(screen.queryByRole('button', { name: /sign up|create account/i })).not.toBeInTheDocument();
  });

  it('shows an account-neutral password reset confirmation', async () => {
    render(<LoginPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'owner@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(authMock.resetPassword).toHaveBeenCalledWith('owner@example.com');
    expect(await screen.findByRole('status')).toHaveTextContent(/if that email belongs/i);
  });

  it('updates a password from the recovery link', async () => {
    authMock.recoveryMode = true;
    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'new-secret-123' } });
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'new-secret-123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }));

    expect(authMock.updatePassword).toHaveBeenCalledWith('new-secret-123');
  });
});
