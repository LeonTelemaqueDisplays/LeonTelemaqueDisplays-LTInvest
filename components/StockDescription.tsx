import React from 'react';

export default function StockDescription({ symbol, maxChars = 320 }: { symbol?: string; maxChars?: number }) {
  const [desc, setDesc] = React.useState<string>('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!symbol) { setDesc(''); return; }
      setLoading(true);
      setError(null);
      try {
        const r = await fetch(`/api/stock?symbol=${encodeURIComponent(symbol)}`);
        const j = await r.json();
        const raw = j?.overview?.Description as string | undefined;
        const clean = raw ? raw.trim() : '';
        if (!cancelled) setDesc(clean);
      } catch (e: any) {
        if (!cancelled) setError('Failed to load description');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => { cancelled = true; };
  }, [symbol]);

  if (!symbol) return null;
  if (loading) return <div style={{ opacity: 0.7 }}>Loading description…</div>;
  if (error) return <div style={{ color: '#f87171' }}>{error}</div>;

  const text = desc
    ? (desc.length > maxChars ? desc.slice(0, maxChars) + '…' : desc)
    : 'No company description available.';

  return (
    <div style={{ marginTop: 8, fontSize: 14, lineHeight: 1.5, color: 'var(--text)' }}>
      {text}
    </div>
  );
}
