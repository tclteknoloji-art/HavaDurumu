import { Car, Compass, Footprints, Shirt, Sparkles } from 'lucide-react';
import type { ActivityRecommendation } from '../types/weather';

interface SmartActivitiesCardProps {
  activities: ActivityRecommendation[];
}

function ActivityIcon({ id }: { id: ActivityRecommendation['id'] }) {
  switch (id) {
    case 'run_walk':
      return <Footprints size={16} aria-hidden="true" />;
    case 'car_wash':
      return <Car size={16} aria-hidden="true" />;
    case 'laundry':
      return <Shirt size={16} aria-hidden="true" />;
    case 'commute':
      return <Compass size={16} aria-hidden="true" />;
  }
}

export function SmartActivitiesCard({ activities }: SmartActivitiesCardProps) {
  if (!activities || activities.length === 0) return null;

  return (
    <section className="glass-card" aria-labelledby="activities-heading">
      <div className="card-header">
        <h2 id="activities-heading" className="card-kicker">
          <Sparkles size={15} aria-hidden="true" />
          Akıllı Günlük Öneriler
        </h2>
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
          Yağış · Rüzgar · AQI
        </span>
      </div>

      <div className="activity-grid">
        {activities.map((item) => (
          <div key={item.id} className="activity-tile">
            <div className="activity-top">
              <span className="activity-title">
                <ActivityIcon id={item.id} />
                <span>{item.titleTr}</span>
              </span>
              <span className={`activity-verdict tone-${item.tone}`}>{item.verdictTr}</span>
            </div>
            <p className="activity-detail">{item.detailTr}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
