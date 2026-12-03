import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { AuthStatus, type AuthVisualStatus } from './AuthStatus';
import { AuthWindow } from './AuthWindow';
import { VaultIllustration, type VaultState } from './VaultIllustration';
import { getAuthFailureKind } from './authErrors';
import { useAuth } from './useAuth';

function PasswordVisibilityIcon({ visible }: { visible: boolean }) {
  return <svg aria-hidden="true" className="password-toggle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {visible ? <><path d="M3 3l18 18" /><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 9 7 9 7a16.6 16.6 0 0 1-3.2 3.8" /><path d="M6.6 6.6C4.2 8.2 3 12 3 12s4 7 9 7a9 9 0 0 0 3-.5" /></> : <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></>}
  </svg>;
}

export function LoginPage() {
  const { recoveryMode, authMessage, isOnline = true, signIn, resetPassword, updatePassword } = useAuth();
  const [mode, setMode] = useState<'sign-in' | 'reset'>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [focusField, setFocusField] = useState<'email' | 'password' | null>(null);
  const [success, setSuccess] = useState(false);

  function updateCapsLock(event: KeyboardEvent<HTMLInputElement>) {
    setCapsLock(event.getModifierState('CapsLock'));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setMessage('');
    setSuccess(false);
    setBusy(true);
    try {
      if (recoveryMode) {
        if (password.length < 8) throw new Error('Use at least 8 characters for the new password.');
        if (password !== confirmation) throw new Error('The passwords do not match.');
        await updatePassword(password);
        setPassword('');
        setConfirmation('');
        setSuccess(true);
        setMessage('Password updated. You can now sign in.');
      } else if (mode === 'reset') {
        await resetPassword(email);
        setMessage('If that email belongs to your vault, a reset link is on its way.');
      } else {
        await signIn(email, password);
        setSuccess(true);
      }
    } catch (reason) {
      if (!recoveryMode && mode === 'sign-in') {
        const kind = getAuthFailureKind(reason, isOnline);
        setError(kind === 'credentials'
          ? 'That email and password combination was not recognized. Check your details and try again.'
          : kind === 'connection'
            ? 'Could not reach your vault. Check your connection and try again.'
            : 'The sign-in service is having trouble. Try again in a moment.');
      } else if (recoveryMode) {
        const validationMessage = reason instanceof Error && /^(Use at least|The passwords do not match)/.test(reason.message);
        setError(validationMessage ? (reason as Error).message : 'Could not update your password. Request a new recovery link and try again.');
      } else {
        setError('Could not send a reset link. Check your connection and try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  const title = recoveryMode ? 'Choose a new password' : mode === 'reset' ? 'Reset your password' : 'Welcome back';
  const authNoticeStatus: AuthVisualStatus | null = authMessage ? (/could not reconnect|connection/i.test(authMessage) ? 'offline' : 'session-expired') : null;
  const visualStatus: AuthVisualStatus = recoveryMode ? 'recovery' : busy ? 'authenticating' : success ? 'success' : error ? (!isOnline || /could not reach/i.test(error) ? 'offline' : 'invalid') : authNoticeStatus ?? (!isOnline ? 'offline' : 'ready');
  const vaultState: VaultState = recoveryMode ? 'recovery' : busy ? 'authenticating' : success ? 'success' : error ? (visualStatus === 'offline' ? 'offline' : 'invalid') : visualStatus === 'offline' ? 'offline' : focusField === 'email' ? 'email-focus' : focusField === 'password' ? 'password-focus' : authNoticeStatus ? 'locked' : 'idle';

  return <main className="app-shell auth-page">
    <AuthWindow>
      <div className="auth-brand">
        <VaultIllustration state={vaultState} />
        <div><p className="eyebrow">YOUR PRIVATE LIBRARY</p><h1 id="auth-title">RetroVault</h1></div>
      </div>
      <div className="auth-visual-row"><p className="welcome-copy">{title}</p><span className="auth-build-label">SYS 01</span></div>
      <AuthStatus status={visualStatus} />
      <form className="auth-form" onSubmit={submit}>
        {recoveryMode ? <>
          <label>New password
            <span className="password-control"><input name="new-password" autoComplete="new-password" minLength={8} onChange={(e) => setPassword(e.target.value)} onFocus={() => setFocusField('password')} onBlur={() => setFocusField(null)} onKeyDown={updateCapsLock} onKeyUp={updateCapsLock} required type={visible ? 'text' : 'password'} value={password} /><button className="password-toggle" type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible((v) => !v)}><span className="password-toggle-label">{visible ? 'HIDE' : 'SHOW'}</span><PasswordVisibilityIcon visible={visible} /></button></span>
          </label>
          <label>Confirm new password
            <span className="password-control"><input name="confirm-password" autoComplete="new-password" onChange={(e) => setConfirmation(e.target.value)} required type={visible ? 'text' : 'password'} value={confirmation} /><button className="password-toggle" type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible((v) => !v)}><span className="password-toggle-label">{visible ? 'HIDE' : 'SHOW'}</span><PasswordVisibilityIcon visible={visible} /></button></span>
          </label>
        </> : <label>Email
          <input name="email" autoComplete="email" spellCheck={false} onChange={(e) => setEmail(e.target.value)} onFocus={() => setFocusField('email')} onBlur={() => setFocusField(null)} required type="email" value={email} />
        </label>}
        {!recoveryMode && mode === 'sign-in' && <label>Password
          <span className="password-control"><input name="password" autoComplete="current-password" onChange={(e) => setPassword(e.target.value)} onFocus={() => setFocusField('password')} onBlur={() => { setFocusField(null); setCapsLock(false); }} onKeyDown={updateCapsLock} onKeyUp={updateCapsLock} required type={visible ? 'text' : 'password'} value={password} /><button className="password-toggle" type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible((v) => !v)}><span className="password-toggle-label">{visible ? 'HIDE' : 'SHOW'}</span><PasswordVisibilityIcon visible={visible} /></button></span>
          {capsLock && <span className="caps-lock-hint" role="status">Caps Lock is on</span>}
        </label>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {message && <p className="form-message" role="status">{message}</p>}
        <button className="primary-button" disabled={busy} type="submit"><span aria-hidden="true">{busy ? '▦ ' : '▸ '}</span>{busy ? 'Checking vault…' : recoveryMode ? 'Update password' : mode === 'reset' ? 'Send reset link' : 'Unlock vault'}</button>
      </form>
      {!recoveryMode && mode === 'sign-in' && <button className="text-button" onClick={() => { setError(''); setMode('reset'); }} type="button">Forgot password?</button>}
      {!recoveryMode && mode === 'reset' && <button className="text-button" onClick={() => { setError(''); setMode('sign-in'); }} type="button">Back to sign in</button>}
    </AuthWindow>
  </main>;
}
