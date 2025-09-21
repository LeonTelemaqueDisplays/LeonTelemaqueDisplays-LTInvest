import React from 'react';

type Holding = { symbol: string; name: string; shares: number; costBasis: number };

const DEFAULT_HOLDINGS: Holding[] = [
  { symbol: 'AAPL', name: 'Apple Inc', shares: 20, costBasis: 150 },
  { symbol: 'MSFT', name: 'Microsoft Corp', shares: 10, costBasis: 280 },
  { symbol: 'NVDA', name: 'NVIDIA Corp', shares: 5, costBasis: 400 },
  { symbol: 'SPY', name: 'SPDR S&P 500 ETF', shares: 8, costBasis: 420 }
];

function useHoldingsPerformance(holdings: Holding[]) {
  const [rows, setRows] = React.useState<Array<Holding & { price: number; value: number; pnl: number; pnlPct: number }>>([]);
  const [loading, setLoading] = React.useState(true);
  React.useEffect(() => {
    let cancelled = false;
    async function run() {
      setLoading(true);
      try {
        const enriched = await Promise.all(holdings.map(async (h) => {
          try {
            const r = await fetch(`/api/stock?symbol=${h.symbol}`);
            const j = await r.json();
            const price = Number(j?.quote?.['05. price']) || Number(j?.daily?.closes?.slice(-1)[0]) || h.costBasis;
            const value = price * h.shares;
            const pnl = (price - h.costBasis) * h.shares;
            const pnlPct = ((price - h.costBasis) / h.costBasis) * 100;
            return { ...h, price, value, pnl, pnlPct };
          } catch {
            const price = h.costBasis; const value = price * h.shares; const pnl = 0; const pnlPct = 0;
            return { ...h, price, value, pnl, pnlPct };
          }
        }));
        if (!cancelled) setRows(enriched);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => { cancelled = true; };
  }, [JSON.stringify(holdings)]);
  return { rows, loading };
}

function domainForSymbol(symbol: string, name?: string): string | null {
  const map: Record<string, string> = {
    AAPL: 'apple.com', MSFT: 'microsoft.com', NVDA: 'nvidia.com',
    GOOGL: 'google.com', GOOG: 'google.com', AMZN: 'amazon.com', META: 'meta.com',
    TSLA: 'tesla.com', SPY: 'spdrs.com', NFLX: 'netflix.com', AMD: 'amd.com'
  };
  if (map[symbol]) return map[symbol];
  if (name) {
    const n = name.toLowerCase();
    if (n.startsWith('alphabet')) return 'google.com';
    if (n.startsWith('meta')) return 'meta.com';
    if (n.startsWith('spdr')) return 'spdrs.com';
    const first = n.split(/\s+/)[0].replace(/[^a-z0-9-]/g, '');
    if (first) return `${first}.com`;
  }
  return null;
}

export default function BestPerformers({ holdings = DEFAULT_HOLDINGS, limit = 3 }: { holdings?: Holding[]; limit?: number }) {
  const { rows, loading } = useHoldingsPerformance(holdings);
  const sorted = rows.slice().sort((a, b) => b.pnlPct - a.pnlPct).slice(0, limit);

  return (
    <div className="card" style={{ padding: 16 }}>
      <h3 style={{ marginTop: 0, marginBottom: 8 }}>Top Performers</h3>
      {loading ? <div>Loading…</div> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
          {sorted.map((r) => {
            const positive = r.pnl >= 0;
            const border = positive ? '1px solid rgba(34,197,94,0.3)' : '1px solid rgba(239,68,68,0.3)';
            const glow = positive ? '0 0 0 2px rgba(34,197,94,0.15) inset' : '0 0 0 2px rgba(239,68,68,0.15) inset';
            const domain = domainForSymbol(r.symbol, r.name);
            return (
              <div key={r.symbol} style={{
                background: 'rgba(255,255,255,0.03)',
                borderRadius: 12,
                padding: 12,
                border,
                boxShadow: glow
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {domain ? (
                      <img src={`https://logo.clearbit.com/${domain}?size=64`} alt={`${r.name} logo`} width={28} height={28} style={{ borderRadius: 6 }} />
                    ) : (
                      <div style={{ width: 28, height: 28, borderRadius: 6, background: '#1f2937', display: 'grid', placeItems: 'center', color: '#e5e7eb', fontWeight: 700 }}>
                        {r.symbol.slice(0,2)}
                      </div>
                    )}
                    <div style={{ fontWeight: 700 }}>{r.symbol}</div>
                  </div>
                  <div style={{ color: positive ? '#22c55e' : '#ef4444', fontWeight: 600 }}>{r.pnlPct.toFixed(2)}%</div>
                </div>
                <div style={{ color: '#9ca3af', fontSize: 12, marginBottom: 4 }}>{r.name}</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>Shares: <strong style={{ color: '#e5e7eb' }}>{r.shares}</strong></div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>Price: <strong style={{ color: '#e5e7eb' }}>${r.price.toFixed(2)}</strong></div>
                <div style={{ fontSize: 12, color: positive ? '#22c55e' : '#ef4444' }}>PnL: <strong>${r.pnl.toFixed(2)}</strong></div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
