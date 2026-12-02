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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(() => supabaseConfigured);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const hadSession = useRef(false);
  const intentionalSignOut = useRef(false);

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
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await getSupabaseClient().auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    setAuthMessage(null);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const { error } = await getSupabaseClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.href,
    });
    if (error) throw error;
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    const { error } = await getSupabaseClient().auth.updateUser({ password });
    if (error) throw error;
    setRecoveryMode(false);
  }, []);

  const signOut = useCallback(async () => {
    intentionalSignOut.current = true;
    const { error } = await getSupabaseClient().auth.signOut();
    if (error) intentionalSignOut.current = false;
    if (error) throw error;
  }, []);

  const value = useMemo(
    () => ({ session, loading, recoveryMode, authMessage, signIn, resetPassword, updatePassword, signOut }),
    [session, loading, recoveryMode, authMessage, signIn, resetPassword, updatePassword, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
