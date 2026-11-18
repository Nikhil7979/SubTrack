import React, { useEffect, useRef } from 'react';
import { Chart, DoughnutController, BarController, ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js';

Chart.register(DoughnutController, BarController, ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const COLORS = ['#3947D9', '#12A37F', '#E39A12', '#D64550', '#8B5CF6', '#0EA5C6', '#6A6F87'];
Chart.defaults.font.family = 'Figtree, system-ui, sans-serif';

// FR-14: doughnut = monthly cost per category, bar = most expensive subscriptions
export default function Charts({ analytics, currency = 'EUR' }) {
  const pie = useRef(null);
  const bar = useRef(null);
  useEffect(() => {
    const charts = [
      new Chart(pie.current, {
        type: 'doughnut',
        data: { labels: analytics.byCategory.map((c) => c.category), datasets: [{ data: analytics.byCategory.map((c) => c.monthly), backgroundColor: COLORS, borderWidth: 2 }] },
        options: { cutout: '62%', plugins: { legend: { position: 'bottom' } } },
      }),
      new Chart(bar.current, {
        type: 'bar',
        data: { labels: analytics.topSubscriptions.map((s) => s.name), datasets: [{ label: `${currency} per month`, data: analytics.topSubscriptions.map((s) => s.monthly), backgroundColor: '#3947D9', borderRadius: 6 }] },
        options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } },
      }),
    ];
    return () => charts.forEach((c) => c.destroy());
  }, [analytics, currency]);
  return (
    <div className="two">
      <section><h3>Monthly cost by category</h3><div className="chartbox"><canvas ref={pie} /></div></section>
      <section><h3>Most expensive subscriptions</h3><div className="chartbox"><canvas ref={bar} /></div></section>
    </div>
  );
}
