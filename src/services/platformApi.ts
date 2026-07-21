import { mockDashboardData } from '../data/mockPlatform';
import type { DashboardData } from '../types';

const DASHBOARD_PATH = '/dashboard';

export async function getDashboardData(): Promise<DashboardData> {
  const apiUrl = import.meta.env.VITE_PLATFORM_API_URL?.trim();

  if (!apiUrl) {
    return mockDashboardData;
  }

  try {
    const response = await fetch(new URL(DASHBOARD_PATH, apiUrl).toString(), {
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
    typeof data.metadata.lastUpdated === 'string' &&
    typeof data.metadata.greeting === 'string' &&
    Array.isArray(data.metrics) &&
    Array.isArray(data.modules) &&
    Array.isArray(data.activities) &&
    Array.isArray(data.alerts)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
