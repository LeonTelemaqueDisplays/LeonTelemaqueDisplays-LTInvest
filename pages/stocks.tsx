import React from 'react';
import dynamic from 'next/dynamic';

const Sidebar = dynamic(() => import('../components/Sidebar'), { ssr: false });
const Topbar = dynamic(() => import('../components/Topbar'), { ssr: false });
const SearchStocks = dynamic(() => import('../components/SearchStocks'), { ssr: false });
const GrowthChart = dynamic(() => import('../components/GrowthChart'), { ssr: false });
const ReturnsSummary = dynamic(() => import('../components/ReturnsSummary'), { ssr: false });
const StockDescription = dynamic(() => import('../components/StockDescription'), { ssr: false });

export default function StocksPage() {
  const [selected, setSelected] = React.useState<string | null>(null);
  const [selectedName, setSelectedName] = React.useState<string | null>(null);
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ padding: '2rem', flex: 1 }}>
        <Topbar title="Stocks" />
        <div className="layout-grid">
          <div className="row-full">
            <SearchStocks onSelect={(p: any) => { setSelected(p?.symbol ?? null); setSelectedName(p?.name ?? null); }} />
            {selected && (
              <div className="row-full" style={{ color: '#6b7280', marginTop: 8 }}>Selected: {selectedName ? `${selected} • ${selectedName}` : selected}</div>
            )}
            <div style={{ marginTop: 12 }}>
              <div className="card">
                <div style={{ margin: '4px 0 8px', fontWeight: 600 }}>Growth / Decay</div>
                <GrowthChart symbol={selected ?? undefined} title={selectedName ? `Growth: ${selectedName}` : (selected ? `Growth: ${selected}` : 'Portfolio Growth (Year)')} />
                <div style={{ marginTop: 8 }}>
                  <ReturnsSummary symbol={selected ?? undefined} />
                </div>
                <StockDescription symbol={selected ?? undefined} />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
