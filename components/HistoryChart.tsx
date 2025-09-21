import React from 'react';
import dynamic from 'next/dynamic';
import type { ApexOptions } from 'apexcharts';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

type Tx = { id: string; type: 'deposit' | 'withdrawal'; amount: number; note?: string; date: string };

function generateRollingMock(): { month: string; net: number }[] {
  const out: { month: string; net: number }[] = [];
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    // Pseudo-random but stable-ish: alternate positive/negative, vary magnitude
    const seed = (d.getFullYear() * 100 + d.getMonth() + 1) % 7;
    const base = (seed + i) * 25;
    const sign = (i % 3 === 0) ? -1 : 1;
    out.push({ month: ym, net: Math.round(sign * base) });
  }
  return out;
}

export default function HistoryChart({ mode = 'auto' as 'auto' | 'real' | 'mock' }) {
  const [months, setMonths] = React.useState<string[]>([]);
  const [values, setValues] = React.useState<number[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let cancelled = false;
    async function run() {
      setLoading(true);
      try {
        if (mode === 'mock') {
          const mock = generateRollingMock();
          if (!cancelled) { setMonths(mock.map((m) => m.month)); setValues(mock.map((m) => m.net)); }
          return;
        }
        if (mode === 'real') {
          const r = await fetch('/api/transactions');
          const j = await r.json();
          const txs: Tx[] = j.transactions || [];
          const byMonth = new Map<string, number>();
          for (const t of txs) {
            const month = (t.date || '').slice(0, 7);
            const sign = t.type === 'deposit' ? 1 : -1;
            byMonth.set(month, (byMonth.get(month) || 0) + sign * t.amount);
          }
          const ordered = Array.from(byMonth.entries()).sort((a, b) => (a[0] > b[0] ? 1 : -1));
          if (!cancelled) { setMonths(ordered.map(([m]) => m)); setValues(ordered.map(([, v]) => Number(v.toFixed(2)))); }
          return;
        }
        // auto mode
        const r = await fetch('/api/transactions');
        const j = await r.json();
        const txs: Tx[] = j.transactions || [];
        if (!txs.length) {
          const mock = generateRollingMock();
          if (!cancelled) { setMonths(mock.map((m) => m.month)); setValues(mock.map((m) => m.net)); }
        } else {
          const byMonth = new Map<string, number>();
          for (const t of txs) {
            const month = (t.date || '').slice(0, 7);
            const sign = t.type === 'deposit' ? 1 : -1;
            byMonth.set(month, (byMonth.get(month) || 0) + sign * t.amount);
          }
          const ordered = Array.from(byMonth.entries()).sort((a, b) => (a[0] > b[0] ? 1 : -1));
          if (!cancelled) { setMonths(ordered.map(([m]) => m)); setValues(ordered.map(([, v]) => Number(v.toFixed(2)))); }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => { cancelled = true; };
  }, [mode]);

  if (loading) return <div>Loading history…</div>;

  const options: ApexOptions = {
    chart: { type: 'bar', foreColor: '#9ca3af', background: 'transparent', toolbar: { show: false } },
    plotOptions: { bar: { columnWidth: '55%', borderRadius: 4 } },
    dataLabels: { enabled: false },
    xaxis: { categories: months },
    yaxis: { labels: { formatter: (v) => `$${v}` } },
    colors: ['#22c55e'],
    grid: { borderColor: 'rgba(255,255,255,0.06)' },
    title: { text: 'Net Cash Flow by Month', align: 'left', style: { color: '#e5e7eb' } }
  };

  return (
    <div className="card">
      <ReactApexChart type="bar" height={280} options={options} series={[{ name: 'Net', data: values }]} />
    </div>
  );
}
