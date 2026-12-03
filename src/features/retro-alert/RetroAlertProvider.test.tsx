import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RetroAlertProvider, useRetroAlert } from './RetroAlertProvider';

function Harness() {
  const alert = useRetroAlert();
  const [result, setResult] = useState('pending');
  return <><button onClick={() => { alert.notify({ id: 'same', variant: 'success', title: 'Saved', message: 'Done', autoDismissMs: 5000 }); alert.notify({ id: 'same', variant: 'success', title: 'Saved again', message: 'Duplicate', autoDismissMs: 5000 }); }}>Notify</button><button onClick={() => void alert.confirm({ id: 'confirm', variant: 'warning', title: 'Leave?', message: 'Confirm action', confirmLabel: 'Leave', cancelLabel: 'Stay' }).then((confirmed) => setResult(String(confirmed)))}>Confirm</button><span role="note">{result}</span></>;
}

describe('RetroAlertProvider', () => {
  it('announces notifications and ignores duplicate active ids', async () => {
    render(<RetroAlertProvider><Harness /></RetroAlertProvider>);
    screen.getByText('Notify').focus();
    fireEvent.click(screen.getByText('Notify'));
    expect(await screen.findByRole('status')).toHaveTextContent('Done');
    expect(screen.queryByText('Duplicate')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    expect(screen.getByText('Notify')).toHaveFocus();
  });
  it('resolves confirm true and Escape false', async () => {
    render(<RetroAlertProvider><Harness /></RetroAlertProvider>);
    fireEvent.click(screen.getByText('Confirm'));
    await screen.findByText('Stay');
    document.querySelector('dialog')!.dispatchEvent(new Event('cancel', { bubbles: false, cancelable: true }));
    await waitFor(() => expect(screen.queryByText('Confirm action')).not.toBeInTheDocument());
    expect(screen.getByRole('note')).toHaveTextContent('false');
    fireEvent.click(screen.getByText('Confirm'));
    fireEvent.click(await screen.findByText('Leave'));
    expect(screen.queryByText('Confirm action')).not.toBeInTheDocument();
    expect(await screen.findByRole('note')).toHaveTextContent('true');
  });

  it('clears notification timers when the provider unmounts', () => {
    vi.useFakeTimers();
    const { unmount } = render(<RetroAlertProvider><Harness /></RetroAlertProvider>);
    fireEvent.click(screen.getByText('Notify'));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  });
});
