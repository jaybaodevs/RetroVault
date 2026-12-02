import { AuthProvider } from './features/auth/AuthProvider';
import { useAuth } from './features/auth/useAuth';
import { LoginPage } from './features/auth/LoginPage';
import { supabaseConfigured } from './lib/supabase';

function SignedInPlaceholder() {
  const { loading, recoveryMode, session, signOut } = useAuth();

  if (loading) {
    return <main className="app-shell"><p role="status">Checking your vault…</p></main>;
  }

  if (!session || recoveryMode) {
    return <LoginPage />;
  }

  return (
    <main className="app-shell">
      <section className="welcome-card" aria-labelledby="app-title">
        <p className="eyebrow">YOUR PRIVATE LIBRARY</p>
        <h1 id="app-title">RetroVault</h1>
        <p className="welcome-copy">Your private library is ready. The vault view is being prepared.</p>
        <button className="text-button" onClick={() => void signOut()} type="button">
          Sign out
        </button>
      </section>
    </main>
  );
}

export function App() {
  if (!supabaseConfigured) {
    return (
      <main className="app-shell">
        <section className="welcome-card" aria-labelledby="app-title">
          <p className="eyebrow">YOUR PRIVATE LIBRARY</p>
          <h1 id="app-title">RetroVault</h1>
          <p className="form-error" role="alert">
            Connect RetroVault to Supabase by copying your project URL and anon key into <code>.env.local</code>,
            then restart the app.
          </p>
        </section>
      </main>
    );
  }

  return (
    <AuthProvider>
      <SignedInPlaceholder />
    </AuthProvider>
  );
}
