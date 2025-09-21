import React from 'react';
import dynamic from 'next/dynamic';
import type { ApexOptions } from 'apexcharts';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

const PerformanceBar: React.FC<{ symbol?: string; title?: string }> = ({ symbol, title = 'Monthly Performance' }) => {
  const [categories, setCategories] = React.useState<string[]>([]);
  const [series, setSeries] = React.useState<{ name: string; data: number[] }[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const qs = symbol ? `?symbol=${encodeURIComponent(symbol)}` : '';
        const res = await fetch(`/api/history${qs}`);
        if (!res.ok) throw new Error('Failed to load history');
        const json = await res.json();
        const months: string[] = json.months;
        const returns: number[] = json.returns;
        // Align categories with returns length (one fewer than months)
        setCategories(months.slice(1).map((m: string) => m.slice(5) ? m.slice(5) : m));
        setSeries([{ name: `${json.symbol || 'Symbol'} Return %`, data: returns.map((r: number) => Number(r.toFixed(2))) }]);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [symbol]);

  const options: ApexOptions = {
    chart: { type: 'bar', foreColor: '#9ca3af', background: 'transparent' },
    plotOptions: { bar: { columnWidth: '50%', borderRadius: 4 } },
    dataLabels: { enabled: false },
    xaxis: { categories },
    yaxis: { labels: { formatter: (v) => `${v}%` } },
    colors: ['#2563eb'],
    grid: { borderColor: 'rgba(255,255,255,0.06)' },
    title: { text: `${title}${symbol ? ` • ${symbol}` : ''}` as string, align: 'left', style: { color: '#e5e7eb' } }
  };

  if (loading) return <div>Loading performance…</div>;
  if (error) return <div style={{ color: 'crimson' }}>Error: {error}</div>;

  return (
    <div className="card">
      <ReactApexChart options={options} series={series} type="bar" height={350} />
    </div>
  );
};

export default PerformanceBar;
