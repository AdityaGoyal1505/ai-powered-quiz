import React from 'react';
import './ProgressBar.css';

export default function ProgressBar({
  value = 0,
  max = 100,
  showLabel = false,
  label,
  height = '6px',
  color = 'var(--accent)',
  className = '',
}) {
  const percentage = Math.min(100, Math.max(0, Math.round((value / max) * 100)));

  return (
    <div className={`progress-container ${className}`}>
      {showLabel && (
        <div className="progress-label-row">
          <span className="progress-label-text">{label || `${value} of ${max}`}</span>
          <span className="progress-percentage-text">{percentage}%</span>
        </div>
      )}
      <div className="progress-track" style={{ height }}>
        <div
          className="progress-fill progress-striped"
          style={{
            width: `${percentage}%`,
            backgroundColor: color,
          }}
          role="progressbar"
          aria-valuenow={value}
          aria-valuemin={0}
          aria-valuemax={max}
        />
      </div>
    </div>
  );
}
