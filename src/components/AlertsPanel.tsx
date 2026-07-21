import type { AlertSeverity, PlatformAlert } from '../types';

interface AlertsPanelProps {
  alerts: PlatformAlert[];
}

const severityLabels: Record<AlertSeverity, string> = {
  critical: 'Critical',
  warning: 'Warning',
  info: 'Information',
};

export function AlertsPanel({ alerts }: AlertsPanelProps) {
  return (
    <section id="alerts" className="panel" aria-labelledby="alerts-title">
      <div className="panel__header">
        <p className="eyebrow">Attention</p>
        <h2 id="alerts-title">Alerts</h2>
      </div>
      <ul className="alerts-list" aria-label="Current platform alerts">
        {alerts.map((alert) => (
          <li key={alert.id} className={`alert alert--${alert.severity}`}>
            <article>
              <div className="alert__header">
                <h3>{alert.title}</h3>
                <span>{severityLabels[alert.severity]}</span>
              </div>
              <p>{alert.message}</p>
              <a href="#alerts" aria-label={`${alert.actionLabel}: ${alert.title}`}>
                {alert.actionLabel}
              </a>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
