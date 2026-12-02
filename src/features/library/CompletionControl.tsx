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
      <span aria-hidden="true" className="completion-check">{completed ? '✓' : ''}</span>
      {completed ? `Mark ${completionLabel} again` : `Mark ${completionLabel}`}
    </button>
  );
}
