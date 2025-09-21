import React from 'react';

type Tx = { id: string; type: 'deposit' | 'withdrawal'; amount: number; note?: string; date: string };

type LedgerRow = {
  id: string;
  date: string; // ISO string
  description: string;
  debit: number; // withdrawals
  credit: number; // deposits
  balance: number; // running after this tx
};

const STORAGE_KEY = 'accountOpeningBalance';

export default function AccountLedger() {
  const [txs, setTxs] = React.useState<Tx[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [openingBalance, setOpeningBalance] = React.useState<number>(0);
  const [filterRange, setFilterRange] = React.useState<'all' | '30' | '90'>('all');
  const [query, setQuery] = React.useState('');
  const [inlineType, setInlineType] = React.useState<'deposit' | 'withdrawal'>('deposit');
  const [inlineAmount, setInlineAmount] = React.useState('');
  const [inlineNote, setInlineNote] = React.useState('');
  const [inlineDate, setInlineDate] = React.useState<string>('');
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editDraft, setEditDraft] = React.useState<{ type: 'deposit' | 'withdrawal'; amount: string; note: string; date: string } | null>(null);

  React.useEffect(() => {
    // Load opening balance from localStorage
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setOpeningBalance(Number(raw) || 0);
    } catch {}
  }, []);

  const saveOpening = (n: number) => {
    setOpeningBalance(n);
    try { localStorage.setItem(STORAGE_KEY, String(n)); } catch {}
  };

  async function load() {
    setLoading(true);
    try {
      const r = await fetch('/api/transactions');
      const j = await r.json();
      setTxs(Array.isArray(j.transactions) ? j.transactions : []);
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => { load(); }, []);

  const filteredTxs = React.useMemo(() => {
    let list = txs.slice();
    if (filterRange !== 'all') {
      const days = filterRange === '30' ? 30 : 90;
      const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
      list = list.filter((t) => new Date(t.date).getTime() >= cutoff);
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((t) => (t.note || '').toLowerCase().includes(q) || (t.type).includes(q));
    }
    return list;
  }, [txs, filterRange, query]);

  const rows: LedgerRow[] = React.useMemo(() => {
    const list = filteredTxs.slice().sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const out: LedgerRow[] = [];
    let bal = openingBalance;
    for (const t of list) {
      if (t.type === 'deposit') bal += t.amount; else bal -= t.amount;
      out.push({
        id: t.id,
        date: t.date,
        description: t.note || (t.type === 'deposit' ? 'Deposit' : 'Withdrawal'),
        debit: t.type === 'withdrawal' ? t.amount : 0,
        credit: t.type === 'deposit' ? t.amount : 0,
        balance: Number(bal.toFixed(2))
      });
    }
    return out;
  }, [filteredTxs, openingBalance]);

  const currentBalance = rows.length ? rows[rows.length - 1].balance : openingBalance;

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div style={{ color: '#9ca3af', fontSize: 12 }}>Opening Balance</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ color: '#9ca3af' }}>$</span>
            <input
              className="input"
              type="number"
              step="0.01"
              value={openingBalance}
              onChange={(e) => saveOpening(Number(e.target.value || 0))}
              style={{ width: 160 }}
            />
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div style={{ color: '#9ca3af', fontSize: 12 }}>Search</div>
            <input className="input" placeholder="Search note/type" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div>
            <div style={{ color: '#9ca3af', fontSize: 12 }}>Range</div>
            <select className="input" value={filterRange} onChange={(e) => setFilterRange(e.target.value as any)}>
              <option value="all">All</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
          </div>
          <div>
            <div style={{ color: '#9ca3af', fontSize: 12, textAlign: 'right' }}>Current Balance</div>
            <div style={{ fontSize: 20, fontWeight: 600, color: currentBalance >= 0 ? '#e5e7eb' : '#ef4444' }}>
              ${currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
          <button
            onClick={() => {
              // Export current view as CSV
              const headers = ['Date','Type','Amount','Note','Balance'];
              let bal = openingBalance;
              const sorted = filteredTxs.slice().sort((a,b)=>new Date(a.date).getTime()-new Date(b.date).getTime());
              const lines = sorted.map(t => {
                if (t.type === 'deposit') bal += t.amount; else bal -= t.amount;
                return [new Date(t.date).toISOString(), t.type, t.amount.toFixed(2), (t.note||''), bal.toFixed(2)].map(v => `"${String(v).replaceAll('"','""')}"`).join(',');
              });
              const csv = [headers.join(','), ...lines].join('\n');
              const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url; a.download = 'ledger.csv'; a.click();
              URL.revokeObjectURL(url);
            }}
            className="btn"
            style={{ alignSelf: 'center' }}
          >Export CSV</button>
        </div>
      </div>
      {loading ? (
        <div>Loading…</div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', padding: '8px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>Date</th>
                <th style={{ textAlign: 'left', padding: '8px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>Description</th>
                <th style={{ textAlign: 'right', padding: '8px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>Debit</th>
                <th style={{ textAlign: 'right', padding: '8px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>Credit</th>
                <th style={{ textAlign: 'right', padding: '8px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>Balance</th>
                <th style={{ textAlign: 'right', padding: '8px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {/* Opening balance row */}
              <tr>
                <td style={{ padding: '8px', color: '#9ca3af' }}>—</td>
                <td style={{ padding: '8px', color: '#9ca3af' }}>Opening Balance</td>
                <td style={{ padding: '8px', textAlign: 'right', color: '#9ca3af' }}>—</td>
                <td style={{ padding: '8px', textAlign: 'right', color: '#9ca3af' }}>—</td>
                <td style={{ padding: '8px', textAlign: 'right', color: '#9ca3af' }}>${openingBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td style={{ padding: '8px' }}></td>
              </tr>
              {/* Inline add row */}
              <tr>
                <td style={{ padding: '8px' }}>
                  <input type="datetime-local" className="input" value={inlineDate} onChange={(e) => setInlineDate(e.target.value)} />
                </td>
                <td style={{ padding: '8px' }}>
                  <input className="input" placeholder="Note (optional)" value={inlineNote} onChange={(e) => setInlineNote(e.target.value)} />
                </td>
                <td style={{ padding: '8px', textAlign: 'right' }}>
                  {inlineType === 'withdrawal' ? (
                    <input className="input" type="number" min="0" step="0.01" placeholder="0.00" value={inlineAmount} onChange={(e) => setInlineAmount(e.target.value)} />
                  ) : <span style={{ color: '#9ca3af' }}>—</span>}
                </td>
                <td style={{ padding: '8px', textAlign: 'right' }}>
                  {inlineType === 'deposit' ? (
                    <input className="input" type="number" min="0" step="0.01" placeholder="0.00" value={inlineAmount} onChange={(e) => setInlineAmount(e.target.value)} />
                  ) : <span style={{ color: '#9ca3af' }}>—</span>}
                </td>
                <td style={{ padding: '8px', textAlign: 'right' }}>
                  <select className="input" value={inlineType} onChange={(e) => setInlineType(e.target.value as any)}>
                    <option value="deposit">Deposit</option>
                    <option value="withdrawal">Withdrawal</option>
                  </select>
                </td>
                <td style={{ padding: '8px', textAlign: 'right' }}>
                  <button className="btn btn-primary" onClick={async () => {
                    const n = Number(inlineAmount);
                    if (!isFinite(n) || n <= 0) return;
                    await fetch('/api/transactions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: inlineType, amount: n, note: inlineNote, date: inlineDate || undefined }) });
                    setInlineAmount(''); setInlineNote(''); setInlineDate('');
                    load();
                  }}>Add</button>
                </td>
              </tr>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '12px', color: '#9ca3af' }}>No transactions yet</td>
                </tr>
              ) : rows.map((r) => (
                <tr key={r.id} style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  {editingId === r.id ? (
                    <>
                      <td style={{ padding: '8px' }}>
                        <input type="datetime-local" className="input" value={editDraft?.date || ''} onChange={(e) => setEditDraft((d:any)=>({ ...(d||{}), date: e.target.value }))} />
                      </td>
                      <td style={{ padding: '8px' }}>
                        <input className="input" value={editDraft?.note || ''} onChange={(e) => setEditDraft((d:any)=>({ ...(d||{}), note: e.target.value }))} />
                      </td>
                      <td style={{ padding: '8px', textAlign: 'right' }}>
                        {editDraft?.type === 'withdrawal' ? (
                          <input className="input" type="number" min="0" step="0.01" value={editDraft?.amount || ''} onChange={(e) => setEditDraft((d:any)=>({ ...(d||{}), amount: e.target.value }))} />
                        ) : <span style={{ color: '#9ca3af' }}>—</span>}
                      </td>
                      <td style={{ padding: '8px', textAlign: 'right' }}>
                        {editDraft?.type === 'deposit' ? (
                          <input className="input" type="number" min="0" step="0.01" value={editDraft?.amount || ''} onChange={(e) => setEditDraft((d:any)=>({ ...(d||{}), amount: e.target.value }))} />
                        ) : <span style={{ color: '#9ca3af' }}>—</span>}
                      </td>
                      <td style={{ padding: '8px', textAlign: 'right' }}>
                        <select className="input" value={editDraft?.type || 'deposit'} onChange={(e) => setEditDraft((d:any)=>({ ...(d||{}), type: e.target.value as any }))}>
                          <option value="deposit">Deposit</option>
                          <option value="withdrawal">Withdrawal</option>
                        </select>
                      </td>
                      <td style={{ padding: '8px', textAlign: 'right' }}>
                        <button className="btn btn-primary" onClick={async () => {
                          if (!editingId || !editDraft) return;
                          const n = Number(editDraft.amount);
                          if (!isFinite(n) || n <= 0) return;
                          await fetch('/api/transactions', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: editingId, type: editDraft.type, amount: n, note: editDraft.note, date: editDraft.date || undefined }) });
                          setEditingId(null); setEditDraft(null); load();
                        }}>Save</button>
                        <button className="btn" style={{ marginLeft: 8 }} onClick={() => { setEditingId(null); setEditDraft(null); }}>Cancel</button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td style={{ padding: '8px' }}>{new Date(r.date).toLocaleString()}</td>
                      <td style={{ padding: '8px' }}>{r.description}</td>
                      <td style={{ padding: '8px', textAlign: 'right', color: r.debit ? '#e5e7eb' : '#9ca3af' }}>{r.debit ? `$${r.debit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'}</td>
                      <td style={{ padding: '8px', textAlign: 'right', color: r.credit ? '#e5e7eb' : '#9ca3af' }}>{r.credit ? `$${r.credit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'}</td>
                      <td style={{ padding: '8px', textAlign: 'right', fontWeight: 600, color: r.balance >= 0 ? '#e5e7eb' : '#ef4444' }}>
                        ${r.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td style={{ padding: '8px', textAlign: 'right' }}>
                        <button className="btn" onClick={() => {
                          setEditingId(r.id);
                          const tx = txs.find(t => t.id === r.id);
                          if (!tx) return;
                          const isoLocal = new Date(tx.date); // datetime-local needs local format
                          const pad = (n:number)=>String(n).padStart(2,'0');
                          const value = `${isoLocal.getFullYear()}-${pad(isoLocal.getMonth()+1)}-${pad(isoLocal.getDate())}T${pad(isoLocal.getHours())}:${pad(isoLocal.getMinutes())}`;
                          setEditDraft({ type: tx.type, amount: String(tx.amount), note: tx.note || '', date: value });
                        }}>Edit</button>
                        <button className="btn" style={{ marginLeft: 8 }} onClick={async () => {
                          if (!confirm('Delete this transaction?')) return;
                          await fetch(`/api/transactions?id=${encodeURIComponent(r.id)}`, { method: 'DELETE' });
                          load();
                        }}>Delete</button>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
