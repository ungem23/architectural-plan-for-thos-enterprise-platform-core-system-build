import { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { Dashboard } from './components/Dashboard';
import { getDashboardData } from './services/platformApi';
import type { DashboardData } from './types';

export default function App() {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    getDashboardData()
      .then((data) => {
        if (isMounted) {
          setDashboardData(data);
        }
      })
      .catch(() => {
        if (isMounted) {
          setError('Dashboard data is temporarily unavailable.');
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <AppShell>
      {error ? <p role="alert" className="state-message state-message--error">{error}</p> : null}
      {!error && !dashboardData ? (
        <p className="state-message" aria-live="polite">Loading platform dashboard…</p>
      ) : null}
      {dashboardData ? <Dashboard data={dashboardData} /> : null}
    </AppShell>
  );
}
