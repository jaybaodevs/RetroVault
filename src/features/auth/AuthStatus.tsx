export type AuthVisualStatus = 'ready' | 'authenticating' | 'success' | 'invalid' | 'offline' | 'session-expired' | 'locked' | 'recovery';

const copy: Record<AuthVisualStatus, string> = {
  ready: 'Vault ready. Sign in to continue.',
  authenticating: 'Checking your key…',
  success: 'Access granted. Opening your library.',
  invalid: 'That email and password combination was not recognized.',
  offline: 'Connection unavailable. Check your network and try again.',
  'session-expired': 'Your session ended. Sign in again to open your library.',
  locked: 'Vault locked. Enter your credentials to continue.',
  recovery: 'Password recovery mode. Choose a new password.',
};

export function AuthStatus({ status }: { status: AuthVisualStatus }) {
  return <p className={`auth-status auth-status-${status}`} role={status === 'session-expired' ? undefined : 'status'} aria-live={status === 'session-expired' ? undefined : 'polite'}><span className="auth-status-light" aria-hidden="true" />{status === 'session-expired' ? 'Vault locked. Sign in again to continue.' : copy[status]}</p>;
}
