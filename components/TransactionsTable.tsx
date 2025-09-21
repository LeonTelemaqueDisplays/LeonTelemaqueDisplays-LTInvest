import React from 'react';

type Tx = { id: string; type: 'deposit' | 'withdrawal'; amount: number; note?: string; date: string };

export default function TransactionsTable({ showList = true }: { showList?: boolean }) {
  const [txs, setTxs] = React.useState<Tx[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [type, setType] = React.useState<'deposit' | 'withdrawal'>('deposit');
  const [amount, setAmount] = React.useState('');
  const [note, setNote] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [filter, setFilter] = React.useState<'all' | 'deposit' | 'withdrawal'>('all');

  async function load() {
    setLoading(true);
    try {
      const r = await fetch('/api/transactions');
      const j = await r.json();
      setTxs(j.transactions || []);
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => { load(); }, []);

  async function addTx(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const n = Number(amount);
      if (!isFinite(n) || n <= 0) { setError('Enter a valid amount'); return; }
      const r = await fetch('/api/transactions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, amount: n, note }) });
      const j = await r.json();
      if (!r.ok) { setError(j.error || 'Failed to add'); return; }
      setAmount(''); setNote('');
      load();
    } catch (e: any) {
      setError(e?.message || 'Failed to add');
    }
  }

  const totals = React.useMemo(() => {
    let deposits = 0, withdrawals = 0;
    for (const t of txs) {
      if (t.type === 'deposit') deposits += t.amount; else withdrawals += t.amount;
    }
    const net = deposits - withdrawals;
    return { deposits, withdrawals, net };
  }, [txs]);

  const filtered = React.useMemo(() => {
    return txs.filter((t) => filter === 'all' ? true : t.type === filter).slice().reverse();
  }, [txs, filter]);

  return (
    <div>
      <form onSubmit={addTx} style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        <select value={type} onChange={(e) => setType(e.target.value as any)} className="input" style={{ minWidth: 140 }}>
          <option value="deposit">Deposit</option>
          <option value="withdrawal">Withdrawal</option>
        </select>
        <input className="input" type="number" min="0" step="0.01" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <input className="input" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn btn-primary" type="submit">Add</button>
      </form>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 8, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={() => setFilter('all')} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border-color)', background: filter==='all'?'#1f2937':'transparent', color: '#e5e7eb' }}>All</button>
          <button onClick={() => setFilter('deposit')} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border-color)', background: filter==='deposit'?'#1f2937':'transparent', color: '#e5e7eb' }}>Deposits</button>
          <button onClick={() => setFilter('withdrawal')} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border-color)', background: filter==='withdrawal'?'#1f2937':'transparent', color: '#e5e7eb' }}>Withdrawals</button>
        </div>
        <div style={{ display: 'flex', gap: 12, color: '#9ca3af' }}>
          <span>Total Deposits: <strong style={{ color: '#e5e7eb' }}>${totals.deposits.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></span>
          <span>Total Withdrawals: <strong style={{ color: '#e5e7eb' }}>${totals.withdrawals.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></span>
          <span>Net: <strong style={{ color: totals.net >= 0 ? '#22c55e' : '#ef4444' }}>${totals.net.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></span>
        </div>
      </div>
      {error && <div style={{ color: '#f87171', marginBottom: 8 }}>{error}</div>}
      {!showList ? null : loading ? <div>Loading…</div> : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left', color: 'var(--muted)' }}>
              <th style={{ padding: '8px 6px' }}>Date</th>
              <th style={{ padding: '8px 6px' }}>Type</th>
              <th style={{ padding: '8px 6px' }}>Amount</th>
              <th style={{ padding: '8px 6px' }}>Note</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((t) => (
              <tr key={t.id} style={{ borderTop: '1px solid var(--border-color)' }}>
                <td style={{ padding: '8px 6px' }}>{new Date(t.date).toLocaleString()}</td>
                <td style={{ padding: '8px 6px', textTransform: 'capitalize' }}>{t.type}</td>
                <td style={{ padding: '8px 6px' }}>${t.amount.toFixed(2)}</td>
                <td style={{ padding: '8px 6px' }}>{t.note || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
