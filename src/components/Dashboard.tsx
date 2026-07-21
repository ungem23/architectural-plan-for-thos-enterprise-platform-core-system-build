import { ActivityFeed } from './ActivityFeed';
import { AlertsPanel } from './AlertsPanel';
import { MetricCard } from './MetricCard';
import { ModuleStatusList } from './ModuleStatusList';
import type { DashboardData } from '../types';

interface DashboardProps {
  data: DashboardData;
}

export function Dashboard({ data }: DashboardProps) {
  const updatedAt = new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(new Date(data.metadata.lastUpdated));

  return (
    <>
      <section id="overview" className="hero" aria-labelledby="dashboard-title">
        <div>
          <p className="eyebrow">{data.metadata.environment}</p>
          <h1 id="dashboard-title">{data.metadata.platformName}</h1>
          <p className="hero__summary">{data.metadata.greeting}</p>
        </div>
        <p className="last-updated">Last updated {updatedAt} UTC</p>
      </section>

      <section className="metrics-grid" aria-label="Platform summary metrics">
        {data.metrics.map((metric) => (
          <MetricCard key={metric.id} metric={metric} />
        ))}
      </section>

      <div className="dashboard-grid">
        <ModuleStatusList modules={data.modules} />
        <AlertsPanel alerts={data.alerts} />
        <ActivityFeed activities={data.activities} />
      </div>
    </>
  );
}
