import React from 'react';
import Link from 'next/link';

const Sidebar: React.FC = () => {
  return (
    <aside style={{
      width: 240,
      background: 'var(--panel)',
      borderRight: '1px solid rgba(255,255,255,0.06)',
      height: '100vh',
      padding: 12,
      boxSizing: 'border-box',
      position: 'sticky',
      top: 0,
      overflowY: 'auto'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 8px', marginBottom: 8 }}>
        <div style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--accent)', display: 'grid', placeItems: 'center', color: 'white', fontWeight: 700 }}>LT</div>
        <div style={{ fontWeight: 700 }}>LTInvest</div>
      </div>
      <nav style={{ display: 'grid', gap: 6, marginTop: 12 }}>
        {[
          { label: 'Overview', href: '/' },
          { label: 'Stocks', href: '/stocks' },
          { label: 'Portfolio', href: '/portfolio' },
          { label: 'History', href: '/history' },
          { label: 'Deposit', href: '/deposit' },
          { label: 'Settings', href: '/settings' },
        ].map((item) => (
          <Link key={item.label} href={item.href} style={{ textDecoration: 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', color: 'var(--text)', borderRadius: 8, cursor: 'pointer' }}>
              <span style={{ width: 6, height: 6, borderRadius: 999, background: 'var(--accent)' }} />
              <span>{item.label}</span>
            </div>
          </Link>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
