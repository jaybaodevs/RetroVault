import { AuthProvider } from './features/auth/AuthProvider';
import { useAuth } from './features/auth/useAuth';
import { LoginPage } from './features/auth/LoginPage';
import { LibraryPage } from './features/library/LibraryPage';
import { RetroBackground } from './features/background/RetroBackground';
import { supabaseConfigured } from './lib/supabase';

function AuthenticatedApp() {
  const { loading, recoveryMode, session } = useAuth();

  if (loading) {
    return <main className="app-shell"><p role="status">Checking your vault…</p></main>;
  }

  if (!session || recoveryMode) {
    return <LoginPage />;
  }

  return <LibraryPage />;
}

function AppContent() {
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
      <AuthenticatedApp />
    </AuthProvider>
  );
}

export function App() {
  return <div className="retro-app-root">
    <RetroBackground />
    <AppContent />
  </div>;
}
