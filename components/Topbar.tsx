import React from 'react';

const Topbar: React.FC<{ title?: string }> = ({ title = 'Dashboard' }) => {
  return (
    <header style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '12px 16px', marginBottom: 12,
      background: 'var(--panel)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12
    }}>
      <div style={{ fontWeight: 700 }}>{title}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <input placeholder="Search" style={{
          background: 'var(--panel-2)', color: 'var(--text)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8, padding: '8px 10px', width: 260
        }} />
        <div style={{ width: 32, height: 32, borderRadius: 9999, background: 'var(--panel-2)' }} />
      </div>
    </header>
  );
};

export default Topbar;
