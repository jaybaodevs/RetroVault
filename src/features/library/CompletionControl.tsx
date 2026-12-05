type CompletionControlProps = {
  completedAt: string | null;
  onToggle(): Promise<void>;
  completionLabel: 'watched' | 'read';
};

export function CompletionControl({ completedAt, onToggle, completionLabel }: CompletionControlProps) {
  const completed = Boolean(completedAt);
  return (
    <button
      className={`completion-control${completed ? ' is-complete' : ''}`}
      aria-pressed={completed}
      onClick={() => void onToggle()}
      type="button"
    >
      <span aria-hidden="true" className={`completion-mark${completed ? ' is-complete' : ''}`}><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" /><path d="m6 10 2.6 2.6L14.5 7" /></svg></span>
      {completed ? completionLabel === 'watched' ? 'Mark as unwatched' : 'Mark as unread' : `Mark as ${completionLabel}`}
    </button>
  );
}
