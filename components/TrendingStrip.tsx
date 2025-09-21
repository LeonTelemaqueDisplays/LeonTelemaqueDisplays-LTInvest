import React from 'react';

type Item = { symbol: string; name: string; logo: string; price: number | null };

type Props = {
  onSelect?: (symbol: string) => void;
};

const TrendingStrip: React.FC<Props> = ({ onSelect }) => {
  const [items, setItems] = React.useState<Item[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/trending');
        if (!res.ok) throw new Error('Failed to load trending');
        const json = await res.json();
        setItems(json.items);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div>Loading trending…</div>;
  if (error) return <div style={{ color: 'crimson' }}>Error: {error}</div>;

  return (
    <div style={{
      background: '#fff',
      borderRadius: 8,
      padding: 8,
      boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
      overflowX: 'auto',
      whiteSpace: 'nowrap',
      display: 'flex',
      gap: 12
    }}>
      {items.map((it) => (
        <button
          key={it.symbol}
          onClick={() => onSelect?.(it.symbol)}
          className="strip"
          title={it.name}
        >
          <img src={it.logo} alt={it.name} width={20} height={20} style={{ borderRadius: 4 }} />
          <span style={{ fontWeight: 600 }}>{it.symbol}</span>
          {it.price != null && (
            <span className="subtitle">${it.price.toFixed(2)}</span>
          )}
        </button>
      ))}
    </div>
  );
};

export default TrendingStrip;
