import React from 'react';

type Tx = { id: string; type: 'deposit' | 'withdrawal'; amount: number; note?: string; date: string };

function generateRollingMock(): { month: string; deposits: number; withdrawals: number; net: number }[] {
  const out: { month: string; deposits: number; withdrawals: number; net: number }[] = [];
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const seed = (d.getFullYear() * 100 + d.getMonth() + 1) % 7;
    const base = (seed + i) * 25;
    const sign = (i % 3 === 0) ? -1 : 1;
    const net = Math.round(sign * base);
    const deposits = net > 0 ? net : 0;
    const withdrawals = net < 0 ? Math.abs(net) : 0;
    out.push({ month: ym, deposits, withdrawals, net });
  }
  return out;
}

export default function HistoryTable({ mode = 'auto' as 'auto' | 'real' | 'mock' }) {
  const [rows, setRows] = React.useState<Array<{ month: string; deposits: number; withdrawals: number; net: number }>>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let cancelled = false;
    async function run() {
      setLoading(true);
      try {
        if (mode === 'mock') {
          const mock = generateRollingMock();
          if (!cancelled) setRows(mock);
          return;
        }
        const r = await fetch('/api/transactions');
        const j = await r.json();
        const txs: Tx[] = j.transactions || [];
        if (mode === 'real') {
          if (!txs.length) {
            if (!cancelled) setRows([]);
            return;
          }
          const byMonth = new Map<string, { deposits: number; withdrawals: number }>();
          for (const t of txs) {
            const month = (t.date || '').slice(0, 7);
            const cur = byMonth.get(month) || { deposits: 0, withdrawals: 0 };
            if (t.type === 'deposit') cur.deposits += t.amount; else cur.withdrawals += t.amount;
            byMonth.set(month, cur);
          }
          const ordered = Array.from(byMonth.entries()).sort((a, b) => (a[0] > b[0] ? 1 : -1));
          if (!cancelled) setRows(ordered.map(([m, v]) => ({ month: m, deposits: Number(v.deposits.toFixed(2)), withdrawals: Number(v.withdrawals.toFixed(2)), net: Number((v.deposits - v.withdrawals).toFixed(2)) })));
          return;
        }
        // auto mode
        if (!txs.length) {
          const mock = generateRollingMock();
          if (!cancelled) setRows(mock);
        } else {
          const byMonth = new Map<string, { deposits: number; withdrawals: number }>();
          for (const t of txs) {
            const month = (t.date || '').slice(0, 7);
            const cur = byMonth.get(month) || { deposits: 0, withdrawals: 0 };
            if (t.type === 'deposit') cur.deposits += t.amount; else cur.withdrawals += t.amount;
            byMonth.set(month, cur);
          }
          const ordered = Array.from(byMonth.entries()).sort((a, b) => (a[0] > b[0] ? 1 : -1));
          if (!cancelled) setRows(ordered.map(([m, v]) => ({ month: m, deposits: Number(v.deposits.toFixed(2)), withdrawals: Number(v.withdrawals.toFixed(2)), net: Number((v.deposits - v.withdrawals).toFixed(2)) })));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => { cancelled = true; };
  }, [mode]);

  if (loading) return <div>Loading history…</div>;

  return (
    <div className="card">
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', padding: '8px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>Month</th>
              <th style={{ textAlign: 'right', padding: '8px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>Deposits</th>
              <th style={{ textAlign: 'right', padding: '8px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>Withdrawals</th>
              <th style={{ textAlign: 'right', padding: '8px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>Net</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ padding: '12px', color: '#9ca3af' }}>No transactions yet</td>
              </tr>
            ) : rows.map((r) => (
              <tr key={r.month}>
                <td style={{ padding: '8px' }}>{r.month}</td>
                <td style={{ padding: '8px', textAlign: 'right' }}>${r.deposits.toLocaleString()}</td>
                <td style={{ padding: '8px', textAlign: 'right' }}>${r.withdrawals.toLocaleString()}</td>
                <td style={{ padding: '8px', textAlign: 'right', color: r.net >= 0 ? '#22c55e' : '#ef4444' }}>${r.net.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
