import type { ReactNode } from 'react';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#dashboard-content">Skip to dashboard content</a>
      <header className="site-header" role="banner">
        <div>
          <p className="eyebrow">THOS</p>
          <p className="brand">Enterprise Platform</p>
        </div>
        <nav className="primary-nav" aria-label="Primary navigation">
          <a href="#overview">Overview</a>
          <a href="#modules">Modules</a>
          <a href="#alerts">Alerts</a>
          <a href="#activity">Activity</a>
        </nav>
      </header>
      <main id="dashboard-content" className="main-content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
