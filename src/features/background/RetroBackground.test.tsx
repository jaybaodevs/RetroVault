import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RetroBackground } from './RetroBackground';

describe('RetroBackground', () => {
  it('keeps its decorative motifs hidden from assistive technology', () => {
    const { container } = render(<RetroBackground />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('svg')).toBeInTheDocument();
  });
});
