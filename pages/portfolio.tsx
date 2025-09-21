import React from 'react';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import AllocationDonut from '../components/AllocationDonut';

type Holding = { symbol: string; name: string; shares: number; costBasis: number };
const DEFAULT_HOLDINGS: Holding[] = [
  { symbol: 'AAPL', name: 'Apple Inc', shares: 20, costBasis: 150 },
  { symbol: 'MSFT', name: 'Microsoft Corp', shares: 10, costBasis: 280 },
  { symbol: 'NVDA', name: 'NVIDIA Corp', shares: 5, costBasis: 400 },
  { symbol: 'SPY', name: 'SPDR S&P 500 ETF', shares: 8, costBasis: 420 }
];

function HoldingsTable({ holdings = DEFAULT_HOLDINGS }: { holdings?: Holding[] }) {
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

  const total = rows.reduce((acc, r) => acc + r.value, 0);

  return (
    <div style={{ overflowX: 'auto' }}>
      {loading ? <div>Loading holdings…</div> : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left', color: 'var(--muted)' }}>
              <th style={{ padding: '8px 6px' }}>Symbol</th>
              <th style={{ padding: '8px 6px' }}>Name</th>
              <th style={{ padding: '8px 6px' }}>Shares</th>
              <th style={{ padding: '8px 6px' }}>Price</th>
              <th style={{ padding: '8px 6px' }}>Value</th>
              <th style={{ padding: '8px 6px' }}>Cost Basis</th>
              <th style={{ padding: '8px 6px' }}>P/L</th>
              <th style={{ padding: '8px 6px' }}>%</th>
              <th style={{ padding: '8px 6px' }}>Alloc</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const alloc = total ? (r.value / total) * 100 : 0;
              const pnlColor = r.pnl >= 0 ? '#22c55e' : '#ef4444';
              return (
                <tr key={r.symbol} style={{ borderTop: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '8px 6px', fontWeight: 700 }}>{r.symbol}</td>
                  <td style={{ padding: '8px 6px' }}>{r.name}</td>
                  <td style={{ padding: '8px 6px' }}>{r.shares}</td>
                  <td style={{ padding: '8px 6px' }}>${r.price.toFixed(2)}</td>
                  <td style={{ padding: '8px 6px' }}>${r.value.toFixed(2)}</td>
                  <td style={{ padding: '8px 6px' }}>${r.costBasis.toFixed(2)}</td>
                  <td style={{ padding: '8px 6px', color: pnlColor }}>${r.pnl.toFixed(2)}</td>
                  <td style={{ padding: '8px 6px', color: pnlColor }}>{r.pnlPct.toFixed(2)}%</td>
                  <td style={{ padding: '8px 6px' }}>{alloc.toFixed(2)}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default function PortfolioPage() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ padding: '2rem', flex: 1 }}>
        <Topbar title="Portfolio" />
        <div className="layout-grid">
          <div className="row-full">
            <div className="grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
              <AllocationDonut />
              <div className="card" style={{ gridColumn: 'span 3' }}>
                <h3 style={{ marginTop: 0 }}>Holdings</h3>
                <HoldingsTable />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export async function getServerSideProps() {
  return { props: {} };
}
