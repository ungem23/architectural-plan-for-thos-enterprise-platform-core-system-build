export type MetricTrend = 'up' | 'down' | 'steady';

export type ModuleHealth = 'operational' | 'degraded' | 'maintenance' | 'offline';

export type AlertSeverity = 'critical' | 'warning' | 'info';

export interface DashboardMetric {
  id: string;
  label: string;
  value: string;
  change: string;
  trend: MetricTrend;
  description: string;
}

export interface PlatformModuleStatus {
  id: string;
  name: string;
  health: ModuleHealth;
  uptime: string;
  owner: string;
  lastChecked: string;
}

export interface ActivityItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  actor: string;
}

export interface PlatformAlert {
  id: string;
  title: string;
  severity: AlertSeverity;
  message: string;
  actionLabel: string;
}

export interface DashboardMetadata {
  platformName: string;
  environment: string;
  lastUpdated: string;
  greeting: string;
}

export interface DashboardData {
  metadata: DashboardMetadata;
  metrics: DashboardMetric[];
  modules: PlatformModuleStatus[];
  activities: ActivityItem[];
  alerts: PlatformAlert[];
}
