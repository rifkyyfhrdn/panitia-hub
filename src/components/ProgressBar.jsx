import React from 'react';

export function ProgressBar({ value = 0, color = 'var(--green)', size = 'md', showLabel = false }) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%' }}>
      <div className={`progress-track ${size === 'lg' ? 'lg' : ''}`} style={{ flex: 1 }}>
        <div
          className="progress-fill"
          style={{ width: `${clamped}%`, background: color }}
        />
      </div>
      {showLabel && (
        <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--forest)', minWidth: 36, textAlign: 'right' }}>
          {clamped}%
        </span>
      )}
    </div>
  );
}
