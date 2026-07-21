import type { DashboardMetric } from '../types';

interface MetricCardProps {
  metric: DashboardMetric;
}

const trendLabels: Record<DashboardMetric['trend'], string> = {
  up: 'Increasing',
  down: 'Decreasing',
  steady: 'Steady',
};

export function MetricCard({ metric }: MetricCardProps) {
  return (
    <article className="metric-card" aria-labelledby={`${metric.id}-label`}>
      <div className="metric-card__header">
        <h2 id={`${metric.id}-label`}>{metric.label}</h2>
        <span className={`trend trend--${metric.trend}`} aria-label={`${trendLabels[metric.trend]} trend`}>
          {metric.trend === 'up' ? '↗' : metric.trend === 'down' ? '↘' : '→'}
        </span>
      </div>
      <p className="metric-card__value">{metric.value}</p>
      <p className="metric-card__change">{metric.change}</p>
      <p className="metric-card__description">{metric.description}</p>
    </article>
  );
}
