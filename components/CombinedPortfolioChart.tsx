import React from 'react';
import dynamic from 'next/dynamic';
import type { ApexOptions } from 'apexcharts';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

type HistoryResp = { months: string[]; closes: number[]; symbol?: string };
type ProjectionPoint = { month: string; value: number };

export default function CombinedPortfolioChart({ symbol }: { symbol?: string }) {
  const [categories, setCategories] = React.useState<string[]>([]);
  const [series, setSeries] = React.useState<{ name: string; data: number[]; type?: 'line' | 'area' }[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true); setError(null);
      try {
        const qs = symbol ? `?symbol=${encodeURIComponent(symbol)}` : '';
        const [hRes, pRes] = await Promise.all([
          fetch(`/api/history${qs}`),
          fetch(`/api/projection${qs}`)
        ]);
        if (!hRes.ok) throw new Error('Failed to load history');
        if (!pRes.ok) throw new Error('Failed to load projection');
        const h: HistoryResp = await hRes.json();
        const p: { points: ProjectionPoint[] } = await pRes.json();
        const histCats = h.months.map((m) => m);
        const projCats = p.points.map((d) => d.month);
        // Merge categories keeping order and uniqueness
        const allCats = Array.from(new Set([...histCats, ...projCats]));
        const histMap = new Map(h.months.map((m, i) => [m, h.closes[i]]));
        const projMap = new Map(p.points.map((d) => [d.month, d.value]));
        const histSeries = allCats.map((c) => (histMap.has(c) ? (histMap.get(c) as number) : null)).filter((v) => v !== null) as number[];
        const projSeries = allCats.map((c) => (projMap.has(c) ? (projMap.get(c) as number) : null)).filter((v) => v !== null) as number[];
        if (!cancelled) {
          setCategories(allCats);
          setSeries([
            { name: 'Historical', data: histSeries, type: 'line' },
            { name: 'AI Projection', data: projSeries, type: 'area' }
          ]);
        }
      } catch (e: any) {
        if (!cancelled) setError(e.message || 'Failed to load');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [symbol]);

  if (loading) return <div>Loading combined chart…</div>;
  if (error) return <div style={{ color: 'crimson' }}>Error: {error}</div>;

  const options: ApexOptions = {
    chart: { type: 'line', toolbar: { show: false }, foreColor: '#9ca3af', background: 'transparent' },
    stroke: { curve: 'smooth', width: 3 },
    dataLabels: { enabled: false },
    xaxis: { categories },
    fill: { type: ['solid', 'gradient'] as any, gradient: { shadeIntensity: 1, opacityFrom: 0.35, opacityTo: 0.05 } },
    colors: ['#60a5fa', '#22c55e'],
    grid: { borderColor: 'rgba(255,255,255,0.06)' },
    title: { text: `Growth + AI Projection${symbol ? ` • ${symbol}` : ''}`, align: 'left', style: { color: '#e5e7eb' } }
  };

  return (
    <div className="card">
      <ReactApexChart options={options} series={series as any} type="line" height={350} />
    </div>
  );
}
