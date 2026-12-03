import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { getSupabaseClient, supabase, supabaseConfigured } from '../../lib/supabase';
import { AuthContext } from './authContext';
import { useRetroAlert } from '../retro-alert/RetroAlertProvider';

export function AuthProvider({ children }: { children: ReactNode }) {
  const { notify } = useRetroAlert();
  const alertSequence = useRef(0);
  const alertId = (kind: string) => `${kind}-${++alertSequence.current}`;
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(() => supabaseConfigured);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(() => typeof navigator === 'undefined' ? true : navigator.onLine);
  const hadSession = useRef(false);
  const intentionalSignOut = useRef(false);

  useEffect(() => {
    const updateOnline = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, []);

  useEffect(() => {
    if (!supabaseConfigured || !supabase) {
      return;
    }

    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        hadSession.current = true;
        setAuthMessage(null);
      } else if (event === 'SIGNED_OUT') {
        if (hadSession.current && !intentionalSignOut.current) {
          setAuthMessage('Your session ended. Sign in again to open your library.');
          notify({ id: alertId('session-expired'), variant: 'warning', title: 'Session ended', message: 'Your session ended. Sign in again to open your library.' });
        }
        hadSession.current = false;
        intentionalSignOut.current = false;
      }
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
      } else if (event === 'SIGNED_OUT') {
        setRecoveryMode(false);
      }
      setLoading(false);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (!error) {
        setSession(data.session);
        hadSession.current = Boolean(data.session);
      } else {
        setAuthMessage('Could not reconnect to your private library. Check your connection and try again.');
      }
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [notify]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await getSupabaseClient().auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    setAuthMessage(null);
    notify({ id: alertId('signed-in'), variant: 'success', title: 'Vault unlocked', message: 'Access granted. Your private library is ready.' });
  }, [notify]);

  const resetPassword = useCallback(async (email: string) => {
    const { error } = await getSupabaseClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.href,
    });
    if (error) throw error;
    notify({ id: alertId('reset-sent'), variant: 'success', title: 'Check your inbox', message: 'If that email belongs to your vault, a reset link is on its way.' });
  }, [notify]);

  const updatePassword = useCallback(async (password: string) => {
    const { error } = await getSupabaseClient().auth.updateUser({ password });
    if (error) throw error;
    setRecoveryMode(false);
    notify({ id: alertId('password-updated'), variant: 'success', title: 'Password updated', message: 'Your new password is ready. You can sign in now.' });
  }, [notify]);

  const signOut = useCallback(async () => {
    intentionalSignOut.current = true;
    const { error } = await getSupabaseClient().auth.signOut();
    if (error) intentionalSignOut.current = false;
    if (error) throw error;
    notify({ id: alertId('signed-out'), variant: 'success', title: 'Signed out', message: 'Your private library is locked.' });
  }, [notify]);

  const value = useMemo(
    () => ({ session, loading, recoveryMode, authMessage, isOnline, signIn, resetPassword, updatePassword, signOut }),
    [session, loading, recoveryMode, authMessage, isOnline, signIn, resetPassword, updatePassword, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
