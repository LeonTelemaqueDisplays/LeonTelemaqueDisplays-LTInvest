import React from 'react';
import dynamic from 'next/dynamic';

const CombinedPortfolioChart = dynamic(() => import('../components/CombinedPortfolioChart'), { ssr: false });
const BestPerformers = dynamic(() => import('../components/BestPerformers'), { ssr: false });
const PerformanceBar = dynamic(() => import('../components/PerformanceBar'), { ssr: false });
const TrendingStrip = dynamic(() => import('../components/TrendingStrip'), { ssr: false });
const Sidebar = dynamic(() => import('../components/Sidebar'), { ssr: false });
const Topbar = dynamic(() => import('../components/Topbar'), { ssr: false });
const StatRow = dynamic(() => import('../components/StatRow'), { ssr: false });

export default function Home() {
  const [selected, setSelected] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState<{ hasAlpha: boolean; hasOpenAI: boolean } | null>(null);

  React.useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ padding: '2rem', flex: 1 }}>
        <Topbar title="Dashboard" />
        <StatRow stats={[
          { label: 'Portfolio Value', value: '$27,200', delta: '+$1000 / day', color: 'success' },
          { label: 'YTD Return', value: '12.4%', delta: '+0.6% WoW', color: 'accent' },
          { label: 'Top Position', value: 'AAPL 22%', delta: 'drift +2%', color: 'warning' },
          { label: 'Cash', value: '$5,000', delta: 'ready to deploy', color: 'accent' }
        ]} />

        <div className="layout-grid">
        {/* Status badges and trending strip (full width) */}
        <div className="row-full">
          {status && (
            <div style={{ display: 'flex', gap: 12, color: '#6b7280', marginBottom: 8 }}>
              <span>Alpha Vantage: {status.hasAlpha ? 'OK' : 'Not set'}</span>
              <span>OpenAI: {status.hasOpenAI ? 'OK' : 'Not set'}</span>
            </div>
          )}
          <TrendingStrip onSelect={(s) => setSelected(s)} />
        </div>

        {/* Top row: Growth (large) + Donut (side) */}
        <div className="growth">
          <CombinedPortfolioChart symbol={selected ?? undefined} />
        </div>
        <div className="donut">
          <BestPerformers />
        </div>

        {/* Middle row left empty or for future content; assistant now floats globally */}

        {/* Bottom row: Performance (full width) */}
        <div className="performance">
          <PerformanceBar symbol={selected ?? undefined} />
        </div>

        {selected && (
          <div className="row-full" style={{ color: '#6b7280' }}>
            Selected: {selected}
          </div>
        )}
        </div>
      </main>
    </div>
  );
}
