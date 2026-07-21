import { mockDashboardData } from '../data/mockPlatform';
import type { DashboardData } from '../types';

const DASHBOARD_PATH = 'dashboard';
const METRIC_TRENDS = new Set(['up', 'down', 'steady']);
const MODULE_HEALTH_STATES = new Set(['operational', 'degraded', 'maintenance', 'offline']);
const ALERT_SEVERITIES = new Set(['critical', 'warning', 'info']);

export async function getDashboardData(): Promise<DashboardData> {
  const apiUrl = import.meta.env.VITE_PLATFORM_API_URL?.trim();

  if (!apiUrl) {
    return mockDashboardData;
  }

  try {
    const baseUrl = apiUrl.endsWith('/') ? apiUrl : `${apiUrl}/`;
    const response = await fetch(new URL(DASHBOARD_PATH, baseUrl).toString(), {
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return mockDashboardData;
    }

    const data: unknown = await response.json();

    return isDashboardData(data) ? data : mockDashboardData;
  } catch {
    return mockDashboardData;
  }
}

function isDashboardData(data: unknown): data is DashboardData {
  if (!isRecord(data)) {
    return false;
  }

  return (
    isRecord(data.metadata) &&
    typeof data.metadata.platformName === 'string' &&
    typeof data.metadata.environment === 'string' &&
    isValidDateString(data.metadata.lastUpdated) &&
    typeof data.metadata.greeting === 'string' &&
    Array.isArray(data.metrics) &&
    data.metrics.every(isDashboardMetric) &&
    Array.isArray(data.modules) &&
    data.modules.every(isPlatformModuleStatus) &&
    Array.isArray(data.activities) &&
    data.activities.every(isActivityItem) &&
    Array.isArray(data.alerts) &&
    data.alerts.every(isPlatformAlert)
  );
}

function isDashboardMetric(metric: unknown): metric is DashboardData['metrics'][number] {
  return (
    isRecord(metric) &&
    typeof metric.id === 'string' &&
    typeof metric.label === 'string' &&
    typeof metric.value === 'string' &&
    typeof metric.change === 'string' &&
    typeof metric.trend === 'string' &&
    METRIC_TRENDS.has(metric.trend) &&
    typeof metric.description === 'string'
  );
}

function isPlatformModuleStatus(module: unknown): module is DashboardData['modules'][number] {
  return (
    isRecord(module) &&
    typeof module.id === 'string' &&
    typeof module.name === 'string' &&
    typeof module.health === 'string' &&
    MODULE_HEALTH_STATES.has(module.health) &&
    typeof module.uptime === 'string' &&
    typeof module.owner === 'string' &&
    typeof module.lastChecked === 'string'
  );
}

function isActivityItem(activity: unknown): activity is DashboardData['activities'][number] {
  return (
    isRecord(activity) &&
    typeof activity.id === 'string' &&
    typeof activity.title === 'string' &&
    typeof activity.description === 'string' &&
    typeof activity.timestamp === 'string' &&
    typeof activity.actor === 'string'
  );
}

function isPlatformAlert(alert: unknown): alert is DashboardData['alerts'][number] {
  return (
    isRecord(alert) &&
    typeof alert.id === 'string' &&
    typeof alert.title === 'string' &&
    typeof alert.severity === 'string' &&
    ALERT_SEVERITIES.has(alert.severity) &&
    typeof alert.message === 'string' &&
    typeof alert.actionLabel === 'string'
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidDateString(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}
