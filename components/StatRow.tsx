import React from 'react';

type Stat = { label: string; value: string | number; delta?: string; color?: 'accent' | 'success' | 'warning' | 'danger' };

const colorMap = {
  accent: 'var(--accent)',
  success: 'var(--success)',
  warning: 'var(--warning)',
  danger: 'var(--danger)'
};

const StatCard: React.FC<Stat> = ({ label, value, delta, color = 'accent' }) => (
  <div className="card" style={{ padding: 16 }}>
    <div style={{ color: 'var(--muted)', fontSize: 12, marginBottom: 6 }}>{label}</div>
    <div style={{ fontWeight: 700, fontSize: 22 }}>{value}</div>
    {delta && (
      <div className="chip" style={{ marginTop: 8, color: '#fff', background: colorMap[color] }}>{delta}</div>
    )}
  </div>
);

const StatRow: React.FC<{ stats: Stat[] }> = ({ stats }) => {
  return (
    <div className="layout-grid" style={{ marginBottom: 8 }}>
      {stats.map((s, i) => (
        <div key={i} style={{ gridColumn: 'span 3' }}>
          <StatCard {...s} />
        </div>
      ))}
    </div>
  );
};

export default StatRow;
