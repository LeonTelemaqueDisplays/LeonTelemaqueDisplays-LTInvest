import React from 'react';
import dynamic from 'next/dynamic';
import type { ApexOptions } from 'apexcharts';

// Avoid SSR window reference by dynamically importing the chart on the client
const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

const chartOptions: ApexOptions = {
  chart: {
    type: 'line',
    height: 350,
    toolbar: { show: false },
    foreColor: '#9ca3af',
    background: 'transparent'
  },
  xaxis: {
    categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    axisBorder: { show: false },
    axisTicks: { show: false }
  },
  stroke: {
    curve: 'smooth',
    width: 3
  },
  title: {
    text: 'Portfolio Growth (Year)',
    align: 'left',
    style: { color: '#e5e7eb' }
  },
  grid: {
    borderColor: 'rgba(255,255,255,0.06)'
  }
};

const GrowthChart: React.FC<{ symbol?: string; title?: string }> = ({ symbol, title }) => {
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
        setCategories(json.months.map((m: string) => m.slice(5) ? m.slice(5) : m));
        setSeries([{ name: json.symbol || 'Value', data: json.closes }]);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [symbol]);

  const options: ApexOptions = {
    ...chartOptions,
    xaxis: { categories },
    title: {
      ...(chartOptions.title || {}),
      text: title || (chartOptions.title?.text as string)
    }
  };

  if (loading) return <div>Loading history…</div>;
  if (error) return <div style={{ color: 'crimson' }}>Error: {error}</div>;

  return ( 
    <div className="card">
      <ReactApexChart options={options} series={series} type="line" height={350} />
    </div>
  );
};

export default GrowthChart;
