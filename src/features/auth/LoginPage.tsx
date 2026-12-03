import { useState, type FormEvent } from 'react';
import { useAuth } from './useAuth';
import { PixelMazeArt } from '../library/PixelMazeArt';

export function LoginPage() {
  const { recoveryMode, authMessage, signIn, resetPassword, updatePassword } = useAuth();
  const [mode, setMode] = useState<'sign-in' | 'reset'>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);

    try {
      if (recoveryMode) {
        if (password.length < 8) throw new Error('Use at least 8 characters for the new password.');
        if (password !== confirmation) throw new Error('The passwords do not match.');
        await updatePassword(password);
        setPassword('');
        setConfirmation('');
        setMessage('Password updated. You can now sign in.');
      } else if (mode === 'reset') {
        await resetPassword(email);
        setMessage('If that email belongs to your vault, a reset link is on its way.');
      } else {
        await signIn(email, password);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  const title = recoveryMode
    ? 'Choose a new password'
    : mode === 'reset'
      ? 'Reset your password'
      : 'Welcome back';

  return (
    <main className="app-shell">
      <section className="welcome-card auth-card" aria-labelledby="auth-title">
        <div className="auth-brand">
          <PixelMazeArt />
          <div><p className="eyebrow">YOUR PRIVATE LIBRARY</p><h1 id="auth-title">RetroVault</h1></div>
        </div>
        <p className="welcome-copy">{title}</p>
        <form className="auth-form" onSubmit={submit}>
          {authMessage ? <p className="form-error" role="alert">{authMessage}</p> : null}
          {recoveryMode ? (
            <>
              <label>
                New password
                <input
                  name="new-password"
                  autoComplete="new-password"
                  minLength={8}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  type="password"
                  value={password}
                />
              </label>
              <label>
                Confirm new password
                <input
                  name="confirm-password"
                  autoComplete="new-password"
                  onChange={(event) => setConfirmation(event.target.value)}
                  required
                  type="password"
                  value={confirmation}
                />
              </label>
            </>
          ) : (
            <label>
              Email
              <input
                name="email"
                autoComplete="email"
                spellCheck={false}
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
            </label>
          )}
          {!recoveryMode && mode === 'sign-in' && (
            <label>
              Password
              <input
                name="password"
                autoComplete="current-password"
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </label>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          {message && <p className="form-message" role="status">{message}</p>}
          <button className="primary-button" disabled={busy} type="submit">
            {busy ? 'Please wait…' : recoveryMode ? 'Update password' : mode === 'reset' ? 'Send reset link' : 'Sign in'}
          </button>
        </form>
        {!recoveryMode && mode === 'sign-in' && (
          <button className="text-button" onClick={() => setMode('reset')} type="button">
            Forgot password?
          </button>
        )}
        {!recoveryMode && mode === 'reset' && (
          <button className="text-button" onClick={() => setMode('sign-in')} type="button">
            Back to sign in
          </button>
        )}
      </section>
    </main>
  );
}
