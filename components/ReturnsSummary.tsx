import React from 'react';

type Summary = { label: string; value: string; color: string };

async function fetchHistory(symbol?: string) {
  const qs = symbol ? `?symbol=${encodeURIComponent(symbol)}` : '';
  const res = await fetch(`/api/history${qs}`);
  if (!res.ok) throw new Error('Failed to load history');
  return res.json();
}

export default function ReturnsSummary({ symbol }: { symbol?: string }) {
  const [items, setItems] = React.useState<Summary[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    async function run() {
      setLoading(true);
      setError(null);
      try {
        const json = await fetchHistory(symbol);
        const returns: number[] = json.returns || [];
        // returns are month-over-month percentages; compute horizons roughly
        const lens = [1, 3, 6, 12];
        const results: Summary[] = lens.map((m) => {
          const slice = returns.slice(-(m));
          const total = slice.reduce((acc, v) => acc * (1 + v / 100), 1) - 1;
          const pct = total * 100;
          const color = pct >= 0 ? '#22c55e' : '#ef4444';
          return { label: `${m}M`, value: `${pct.toFixed(2)}%`, color };
        });
        if (!cancelled) setItems(results);
      } catch (e: any) {
        if (!cancelled) setError(e.message || 'Failed to load');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => { cancelled = true; };
  }, [symbol]);

  if (loading) return <div>Loading returns…</div>;
  if (error) return <div style={{ color: 'crimson' }}>Error: {error}</div>;

  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {items.map((it) => (
        <div key={it.label} style={{
          minWidth: 70,
          padding: '8px 10px',
          borderRadius: 8,
          border: '1px solid var(--border-color)',
          background: 'rgba(255,255,255,0.03)'
        }}>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>{it.label}</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: it.color }}>{it.value}</div>
        </div>
      ))}
    </div>
  );
}
