import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CompletionControl } from './CompletionControl';

describe('CompletionControl', () => {
  it('marks a queued link read and exposes its state', () => {
    const onToggle = vi.fn().mockResolvedValue(undefined);
    render(<CompletionControl completedAt={null} completionLabel="read" onToggle={onToggle} />);
    const button = screen.getByRole('button', { name: 'Mark as read' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button);
    expect(onToggle).toHaveBeenCalledOnce();
  });

  it('offers to reopen a completed queue item', () => {
    render(<CompletionControl completedAt="2026-12-01T00:00:00Z" completionLabel="watched" onToggle={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Mark as unwatched' })).toHaveAttribute('aria-pressed', 'true');
  });
});
