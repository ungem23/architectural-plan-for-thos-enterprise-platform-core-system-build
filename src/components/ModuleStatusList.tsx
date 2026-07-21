import type { ModuleHealth, PlatformModuleStatus } from '../types';

interface ModuleStatusListProps {
  modules: PlatformModuleStatus[];
}

const healthLabels: Record<ModuleHealth, string> = {
  operational: 'Operational',
  degraded: 'Degraded',
  maintenance: 'Maintenance',
  offline: 'Offline',
};

export function ModuleStatusList({ modules }: ModuleStatusListProps) {
  return (
    <section id="modules" className="panel panel--wide" aria-labelledby="modules-title">
      <div className="panel__header">
        <p className="eyebrow">Status</p>
        <h2 id="modules-title">Platform modules</h2>
      </div>
      <ul className="module-list" aria-label="Current module health">
        {modules.map((module) => (
          <li key={module.id} className="module-list__item">
            <div>
              <h3>{module.name}</h3>
              <p>{module.owner}</p>
            </div>
            <dl className="module-meta">
              <div>
                <dt>Health</dt>
                <dd>
                  <span className={`status-pill status-pill--${module.health}`}>
                    {healthLabels[module.health]}
                  </span>
                </dd>
              </div>
              <div>
                <dt>Uptime</dt>
                <dd>{module.uptime}</dd>
              </div>
              <div>
                <dt>Last checked</dt>
                <dd>{module.lastChecked}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </section>
  );
}
