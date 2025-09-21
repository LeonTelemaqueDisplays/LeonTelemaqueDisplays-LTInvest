import React from 'react';
import dynamic from 'next/dynamic';
import type { ApexOptions } from 'apexcharts';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

type ProjectionPoint = { month: string; value: number };

const ProjectionChart: React.FC<{ symbol?: string }> = ({ symbol }) => {
  const [data, setData] = React.useState<ProjectionPoint[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const fetchData = async () => {
      try {
        const qs = symbol ? `?symbol=${encodeURIComponent(symbol)}` : '';
        const res = await fetch(`/api/projection${qs}`);
        if (!res.ok) throw new Error('Failed to load projection');
        const json = await res.json();
        setData(json.points);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [symbol]);

  if (loading) return <div>Loading projection…</div>;
  if (error) return <div style={{ color: 'crimson' }}>Error: {error}</div>;

  const categories = data.map((d) => d.month);
  const series = [{ name: 'Projected Value', data: data.map((d) => d.value) }];

  const options: ApexOptions = {
    chart: { type: 'area', toolbar: { show: false }, foreColor: '#9ca3af', background: 'transparent' },
    xaxis: { categories },
    dataLabels: { enabled: false },
    stroke: { curve: 'smooth' },
    fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0.1 } },
    title: { text: `AI-Assisted Projection${symbol ? ` • ${symbol}` : ''}` as string, align: 'left', style: { color: '#e5e7eb' } },
    grid: { borderColor: 'rgba(255,255,255,0.06)' }
  };

  return (
    <div className="card">
      <ReactApexChart options={options} series={series} type="area" height={350} />
    </div>
  );
};

export default ProjectionChart;
