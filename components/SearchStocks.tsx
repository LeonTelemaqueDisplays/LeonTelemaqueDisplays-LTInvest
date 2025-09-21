import React from 'react';
import dynamic from 'next/dynamic';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

type SearchResult = { symbol: string; name: string; region?: string; currency?: string };
export type SelectedStock = { symbol: string; name?: string };

type StockDetails = {
  overview: any | null;
  quote: Record<string, string> | null;
  daily: { dates: string[]; closes: number[] };
};

function useDebounced<T>(value: T, delay = 400) {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

export default function SearchStocks({ onSelect }: { onSelect?: (payload: SelectedStock) => void }) {
  const [q, setQ] = React.useState('');
  const dq = useDebounced(q);
  const [results, setResults] = React.useState<SearchResult[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<SearchResult | null>(null);
  const [details, setDetails] = React.useState<StockDetails | null>(null);
  const [investOpen, setInvestOpen] = React.useState(false);
  const [amount, setAmount] = React.useState('');

  React.useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!dq || dq.length < 2) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(dq)}`);
        const j = await r.json();
        if (!cancelled) {
          setResults(j.results || []);
          setError(j.error || null);
        }
      } catch (e) {
        if (!cancelled) {
          setResults([]);
          setError('Search failed');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => { cancelled = true; };
  }, [dq]);

  React.useEffect(() => {
    let cancelled = false;
    async function loadDetails(symbol: string) {
      try {
        const r = await fetch(`/api/stock?symbol=${encodeURIComponent(symbol)}`);
        const j = await r.json();
        if (!cancelled) setDetails(j);
      } catch (e) {
        if (!cancelled) setDetails(null);
      }
    }
    if (selected) loadDetails(selected.symbol);
    else setDetails(null);
    return () => { cancelled = true; };
  }, [selected]);

  const sparklineOptions = React.useMemo(() => ({
    chart: { id: 'spark', type: 'line', height: 120, sparkline: { enabled: true }, animations: { enabled: true } },
    stroke: { curve: 'smooth', width: 2 },
    colors: ['#4ade80'],
    tooltip: { theme: 'dark' },
  }), []);

  const sparklineSeries = React.useMemo(() => [{ name: 'Close', data: details?.daily?.closes || [] }], [details]);

  return (
    <div className="card" style={{ gridColumn: 'span 4' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <h3 style={{ margin: 0 }}>Search Stocks</h3>
        {onSelect && selected && (
          <button className="btn" onClick={() => onSelect({ symbol: selected.symbol, name: selected.name })}>Use on Dashboard</button>
        )}
      </div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search by name or ticker..."
        className="input"
        style={{ width: '100%', marginBottom: 12 }}
      />
  {loading ? <div>Searching…</div> : null}
  {error ? <div style={{ color: '#f87171', marginBottom: 6 }}>{error}</div> : null}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
        <div style={{ maxHeight: 260, overflowY: 'auto', borderRight: '1px solid var(--border-color)', paddingRight: 8 }}>
          {results.length === 0 && !loading ? <div style={{ opacity: 0.7 }}>No results</div> : null}
          {results.map((r) => (
            <button
              key={r.symbol}
              onClick={() => { setSelected(r); onSelect?.({ symbol: r.symbol, name: r.name }); }}
              className="btn btn-ghost"
              style={{
                display: 'flex', justifyContent: 'space-between', width: '100%', marginBottom: 6,
                background: selected?.symbol === r.symbol ? 'rgba(255,255,255,0.06)' : 'transparent'
              }}
            >
              <span>{r.symbol}</span>
              <span style={{ opacity: 0.7, marginLeft: 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</span>
            </button>
          ))}
        </div>
        <div>
          {!selected ? (
            <div style={{ opacity: 0.7 }}>Select a result to see details</div>
          ) : !details ? (
            <div>Loading details…</div>
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 600 }}>{selected.symbol} · {selected.name}</div>
                  <div style={{ opacity: 0.7, fontSize: 12 }}>{selected.region} · {selected.currency}</div>
                </div>
                <button className="btn btn-primary" onClick={() => setInvestOpen(true)}>Invest</button>
              </div>
              <div style={{ marginTop: 8 }}>
                {details.daily?.closes?.length ? (
                  <ReactApexChart type="line" height={160} options={sparklineOptions as any} series={sparklineSeries as any} />
                ) : (
                  <div style={{ opacity: 0.7 }}>No recent price data available.</div>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 8 }}>
                <Stat label="Price" value={fmtQuote(details?.quote)} />
                <Stat label="Market Cap" value={abbr(details?.overview?.MarketCapitalization)} />
                <Stat label="PE Ratio" value={num(details?.overview?.PERatio)} />
              </div>
              <div style={{ marginTop: 8, opacity: 0.85, fontSize: 13 }}>
                {details?.overview?.Description ? details.overview.Description.slice(0, 280) + (details.overview.Description.length > 280 ? '…' : '') : 'No overview available.'}
              </div>
            </div>
          )}
        </div>
      </div>

      {investOpen && selected && (
        <div className="modal">
          <div className="modal-content">
            <h4 style={{ marginTop: 0 }}>Invest in {selected.symbol}</h4>
            <input
              type="number"
              min="0"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="input"
              placeholder="Amount (USD)"
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button className="btn btn-primary" onClick={() => { alert(`Order placed: Buy $${amount} of ${selected.symbol} (mock)`); setInvestOpen(false); setAmount(''); }}>Confirm</button>
              <button className="btn" onClick={() => setInvestOpen(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
      <style jsx>{`
        .btn { padding: 6px 10px; border: 1px solid var(--border-color); border-radius: 8px; background: transparent; color: var(--text-color); cursor: pointer; }
        .btn:hover { background: rgba(255,255,255,0.06); }
        .btn-ghost { border-color: transparent; }
        .btn-primary { background: #2563eb; border-color: #2563eb; }
        .input { padding: 8px 10px; border-radius: 8px; border: 1px solid var(--border-color); background: var(--card-bg); color: var(--text-color); }
        .modal { position: fixed; inset: 0; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 50; }
        .modal-content { background: var(--card-bg); color: var(--text-color); border: 1px solid var(--border-color); border-radius: 12px; padding: 16px; width: min(420px, 92vw); box-shadow: 0 10px 30px rgba(0,0,0,0.4); }
      `}</style>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      <style jsx>{`
        .stat { padding: 8px; border: 1px solid var(--border-color); border-radius: 8px; background: rgba(255,255,255,0.03); }
        .label { font-size: 12px; opacity: 0.7; }
        .value { font-size: 16px; font-weight: 600; }
      `}</style>
    </div>
  );
}

function fmtQuote(q?: Record<string, string> | null) {
  if (!q) return '—';
  const price = q['05. price'];
  const change = Number(q['09. change'] || 0);
  const pct = Number(q['10. change percent']?.replace('%', '') || 0);
  const dir = change >= 0 ? '▲' : '▼';
  return price ? `$${Number(price).toFixed(2)} ${dir} ${Math.abs(pct).toFixed(2)}%` : '—';
}

function abbr(value?: string) {
  const n = Number(value);
  if (!isFinite(n) || n <= 0) return '—';
  if (n >= 1e12) return `${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(2)}K`;
  return String(n);
}

function num(value?: string) { return value && isFinite(Number(value)) ? Number(value).toFixed(2) : '—'; }
