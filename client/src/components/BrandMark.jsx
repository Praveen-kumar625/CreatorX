/* Author: Praveen Kumar Jayswal */
import React from 'react';
import { Target } from 'lucide-react';

/**
 * CreatorX brand mark — Lucide Target in a gradient tile.
 * Design-system component (Figma `BrandMark`, sizes sm/md/lg).
 * Decorative by default: pair it with visible "CreatorX" text, or pass
 * `label` when it stands alone.
 */
const ICON_SIZE = { sm: 16, md: 20, lg: 24 };

export default function BrandMark({ size = 'md', label }) {
  return (
    <span
      className={`brand-mark brand-mark-${size}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
    >
      <Target size={ICON_SIZE[size] || ICON_SIZE.md} strokeWidth={2.25} />
    </span>
  );
}
