import React from 'react';

export function StatCard({ label, value, subtitle, icon: Icon, iconBg, iconColor }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        {Icon && (
          <div className="stat-icon" style={{ background: iconBg, color: iconColor }}>
            <Icon size={17} />
          </div>
        )}
      </div>
      <div className="stat-value">{value}</div>
      {subtitle && <div className="stat-foot">{subtitle}</div>}
    </div>
  );
}
