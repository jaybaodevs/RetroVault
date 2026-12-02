export function App() {
  return (
    <main className="app-shell">
      <section className="welcome-card" aria-labelledby="app-title">
        <p className="eyebrow">YOUR PRIVATE LIBRARY</p>
        <h1 id="app-title">RetroVault</h1>
        <p className="welcome-copy">
          A calm place to keep the links, reads, watches, repositories, and skills you want to find again.
        </p>
        <button className="primary-button" type="button">
          Open your vault
        </button>
      </section>
    </main>
  );
}
