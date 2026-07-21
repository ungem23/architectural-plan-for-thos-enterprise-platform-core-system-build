import type { ActivityItem } from '../types';

interface ActivityFeedProps {
  activities: ActivityItem[];
}

export function ActivityFeed({ activities }: ActivityFeedProps) {
  return (
    <section id="activity" className="panel" aria-labelledby="activity-title">
      <div className="panel__header">
        <p className="eyebrow">Timeline</p>
        <h2 id="activity-title">Recent activity</h2>
      </div>
      <ol className="activity-list">
        {activities.map((activity) => (
          <li key={activity.id}>
            <article>
              <div className="activity-list__header">
                <h3>{activity.title}</h3>
                <time>{activity.timestamp}</time>
              </div>
              <p>{activity.description}</p>
              <p className="activity-list__actor">{activity.actor}</p>
            </article>
          </li>
        ))}
      </ol>
    </section>
  );
}
