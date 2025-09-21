import React from 'react';
import dynamic from 'next/dynamic';
import type { ApexOptions } from 'apexcharts';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

type Props = {
  labels?: string[];
  series?: number[];
  title?: string;
};

const AllocationDonut: React.FC<Props> = ({
  labels = ['Stocks', 'Bonds', 'Cash', 'Crypto', 'Real Estate'],
  series = [55, 25, 10, 5, 5],
  title = 'Asset Allocation'
}) => {
  const options: ApexOptions = {
    chart: { type: 'donut', foreColor: '#9ca3af', background: 'transparent' },
    labels,
    legend: { position: 'bottom' },
    dataLabels: { enabled: true },
    title: { text: title, align: 'left', style: { color: '#e5e7eb' } }
  };

  return (
    <div className="card">
      <ReactApexChart options={options} series={series} type="donut" height={350} />
    </div>
  );
};

export default AllocationDonut;
