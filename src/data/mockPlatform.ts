import type { DashboardData } from '../types';

export const mockDashboardData: DashboardData = {
  metadata: {
    platformName: 'THOS Enterprise Platform',
    environment: 'Production',
    lastUpdated: '2026-07-21T14:30:00.000Z',
    greeting: 'Operational command center',
  },
  metrics: [
    {
      id: 'availability',
      label: 'Platform availability',
      value: '99.98%',
      change: '+0.03% vs last week',
      trend: 'up',
      description: 'Composite uptime across customer-facing services.',
    },
    {
      id: 'throughput',
      label: 'Requests processed',
      value: '4.8M',
      change: '+12% in 24h',
      trend: 'up',
      description: 'Successful workflow and API requests in the last day.',
    },
    {
      id: 'latency',
      label: 'P95 response time',
      value: '184ms',
      change: '-18ms vs baseline',
      trend: 'down',
      description: 'End-to-end platform latency across critical paths.',
    },
    {
      id: 'incidents',
      label: 'Open incidents',
      value: '2',
      change: '1 requires action',
      trend: 'steady',
      description: 'Active operational incidents currently tracked.',
    },
  ],
  modules: [
    {
      id: 'orchestration',
      name: 'Workflow orchestration',
      health: 'operational',
      uptime: '99.99%',
      owner: 'Platform Operations',
      lastChecked: '2 minutes ago',
    },
    {
      id: 'identity',
      name: 'Identity gateway',
      health: 'degraded',
      uptime: '99.91%',
      owner: 'Security Engineering',
      lastChecked: '5 minutes ago',
    },
    {
      id: 'analytics',
      name: 'Analytics pipeline',
      health: 'maintenance',
      uptime: '99.87%',
      owner: 'Data Platform',
      lastChecked: '12 minutes ago',
    },
  ],
  activities: [
    {
      id: 'act-1',
      title: 'Regional failover drill completed',
      description: 'Traffic replay validated recovery objectives for the eastern region.',
      timestamp: '14:12 UTC',
      actor: 'Reliability Team',
    },
    {
      id: 'act-2',
      title: 'Identity rules updated',
      description: 'New conditional access policies deployed to production tenants.',
      timestamp: '13:48 UTC',
      actor: 'Security Engineering',
    },
    {
      id: 'act-3',
      title: 'Analytics maintenance started',
      description: 'Backfill jobs paused while warehouse indexes are rebuilt.',
      timestamp: '13:05 UTC',
      actor: 'Data Platform',
    },
  ],
  alerts: [
    {
      id: 'alert-1',
      title: 'Elevated identity gateway latency',
      severity: 'warning',
      message: 'Single-sign-on response times are above the 15-minute baseline.',
      actionLabel: 'Review runbook',
    },
    {
      id: 'alert-2',
      title: 'Analytics maintenance window',
      severity: 'info',
      message: 'Scheduled warehouse index rebuild is expected to complete by 16:00 UTC.',
      actionLabel: 'View schedule',
    },
  ],
};
