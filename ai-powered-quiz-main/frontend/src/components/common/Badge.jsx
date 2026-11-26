import React from 'react';
import './Badge.css';

export default function Badge({
  children,
  variant = 'default', // default | easy | medium | hard | success | error | accent
  size = 'md',        // sm | md
  className = '',
}) {
  // Normalize difficulty if passed directly
  let effectiveVariant = variant;
  if (typeof children === 'string') {
    const lower = children.toLowerCase();
    if (['easy', 'medium', 'hard'].includes(lower)) {
      effectiveVariant = lower;
    }
  }

  return (
    <span className={`badge badge-${effectiveVariant} badge-${size} ${className}`}>
      {children}
    </span>
  );
}
