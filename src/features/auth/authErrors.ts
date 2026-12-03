export type AuthFailureKind = 'credentials' | 'connection' | 'service';

export function getAuthFailureKind(error: unknown, isOnline: boolean): AuthFailureKind {
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  const status = typeof error === 'object' && error !== null && 'status' in error ? Number(error.status) : 0;
  if (!isOnline) return 'connection';
  if (/invalid login credentials|invalid credentials|email not confirmed/.test(message) || status === 400 || status === 401) return 'credentials';
  if (error instanceof TypeError || /fetch|network|timeout|connection|offline/.test(message)) return 'connection';
  return 'service';
}
