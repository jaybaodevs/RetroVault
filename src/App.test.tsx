import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';

vi.mock('./lib/supabase', () => ({
  supabase: null,
  supabaseConfigured: false,
}));

describe('App', () => {
  it('renders one accessibility-hidden shared background', () => {
    const { container } = render(<App />);

    const backgrounds = container.querySelectorAll('.retro-background');
    expect(backgrounds).toHaveLength(1);
    expect(backgrounds[0]).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders the RetroVault heading', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /retrovault/i })).toBeInTheDocument();
  });

  it('explains how to connect Supabase when credentials are missing', () => {
    render(<App />);

    expect(screen.getByRole('alert')).toHaveTextContent(/connect RetroVault to Supabase/i);
  });
});
