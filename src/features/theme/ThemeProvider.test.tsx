import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeProvider, useTheme } from './ThemeProvider';

function ThemeProbe() {
  const { theme, toggleTheme } = useTheme();
  return <button onClick={toggleTheme} type="button">{theme}</button>;
}

function renderTheme() {
  return render(<ThemeProvider><ThemeProbe /></ThemeProvider>);
}

describe('ThemeProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it('defaults to light when no preference is saved', () => {
    renderTheme();

    expect(screen.getByRole('button')).toHaveTextContent('light');
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  });

  it('falls back to light when the saved preference is invalid', () => {
    localStorage.setItem('retrovault-theme', 'system');

    renderTheme();

    expect(screen.getByRole('button')).toHaveTextContent('light');
    expect(localStorage.getItem('retrovault-theme')).toBe('light');
  });

  it('restores the saved dark preference', () => {
    localStorage.setItem('retrovault-theme', 'dark');

    renderTheme();

    expect(screen.getByRole('button')).toHaveTextContent('dark');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });

  it('persists a toggled preference and updates the document theme', () => {
    renderTheme();

    fireEvent.click(screen.getByRole('button', { name: 'light' }));

    expect(screen.getByRole('button', { name: 'dark' })).toBeInTheDocument();
    expect(localStorage.getItem('retrovault-theme')).toBe('dark');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });
});
