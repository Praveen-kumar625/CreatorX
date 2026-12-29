/* Author: Praveen Kumar Jayswal */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import BrandMark from './BrandMark';

describe('BrandMark', () => {
  it('is decorative by default (paired with visible CreatorX text)', () => {
    const { container } = render(<BrandMark />);
    const mark = container.querySelector('.brand-mark');
    expect(mark).toHaveClass('brand-mark-md');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark.querySelector('svg')).toBeTruthy();
  });

  it('exposes an accessible label when it stands alone', () => {
    render(<BrandMark size="lg" label="CreatorX" />);
    expect(screen.getByRole('img', { name: 'CreatorX' })).toHaveClass('brand-mark-lg');
  });
});
