import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

async function renderDashboard() {
  render(<App />);

  await screen.findByRole('heading', {
    level: 1,
    name: /THOS Enterprise Platform/i,
  });
}

describe('App', () => {
  it('renders the accessible application shell and dashboard overview', async () => {
    await renderDashboard();

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /primary navigation/i })).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /skip to dashboard content/i })).toHaveAttribute(
      'href',
      '#dashboard-content',
    );
    expect(screen.getByText(/operational command center/i)).toBeInTheDocument();
  });

  it('renders platform metrics, module status, alerts, and activity from dashboard data', async () => {
    await renderDashboard();

    expect(screen.getByRole('heading', { name: /platform availability/i })).toBeInTheDocument();
    expect(screen.getByText('99.98%')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /platform modules/i })).toBeInTheDocument();
    expect(screen.getByText(/workflow orchestration/i)).toBeInTheDocument();
    expect(screen.getByText(/degraded/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /alerts/i })).toBeInTheDocument();
    expect(screen.getByText(/elevated identity gateway latency/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /recent activity/i })).toBeInTheDocument();
    expect(screen.getByText(/regional failover drill completed/i)).toBeInTheDocument();
  });
});
