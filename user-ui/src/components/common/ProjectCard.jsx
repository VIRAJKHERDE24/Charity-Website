// src/components/common/ProjectCard.jsx
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';

export default function ProjectCard({ project }) {
  const pct = Math.min(100, Number(project.progress_percentage || 0));
  const raised = Number(project.raised_amount || 0);
  const goal   = Number(project.goal_amount || 0);
  const toGo   = goal - raised;

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ position: 'relative', overflow: 'hidden', height: 220 }}>
        {project.cover_image ? (
          <img src={project.cover_image} alt={project.title} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s' }}
            onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.06)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'} />
        ) : (
          <img src="https://wgl-dsites.net/bighearts/wp-content/uploads/2020/09/donation_02-800x588.jpg"
            alt={project.title} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s' }}
            onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.06)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'} />
        )}
        <div style={{ position: 'absolute', top: 14, left: 14 }}>
          <span className="badge badge-red">{project.status}</span>
        </div>
        <div style={{ position: 'absolute', bottom: 14, right: 14, background: 'var(--primary)', color: '#fff', borderRadius: 30, padding: '4px 14px', fontSize: 13, fontWeight: 700 }}>
          {pct}%
        </div>
      </div>

      <div style={{ padding: '22px 24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
        {project.city && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
            <MapPin size={12} /> {project.city}{project.country ? `, ${project.country}` : ''}
          </div>
        )}
        <h3 style={{ fontFamily: 'var(--font-head)', fontSize: 18, fontWeight: 700, color: 'var(--text-dark)', marginBottom: 10, lineHeight: 1.3 }}>
          <Link to={`/projects/${project.id}`} style={{ color: 'inherit', transition: 'color 0.2s' }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--primary)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-dark)'}>
            {project.title}
          </Link>
        </h3>
        <p style={{ fontSize: 14, color: 'var(--text-light)', lineHeight: 1.7, marginBottom: 16, flex: 1 }}>
          {(project.short_description || project.description || '').slice(0, 100)}…
        </p>

        {/* Progress */}
        <div style={{ marginBottom: 16 }}>
          <div className="progress" style={{ marginBottom: 10 }}>
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span style={{ color: 'var(--text-muted)' }}>
              Goal: <strong style={{ color: 'var(--text-dark)' }}>₹{goal.toLocaleString()}</strong>
            </span>
            <span style={{ color: 'var(--text-muted)' }}>
              Raised: <strong style={{ color: 'var(--primary)' }}>₹{raised.toLocaleString()}</strong>
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <Link to={`/projects/${project.id}`} className="btn btn-outline btn-sm" style={{ flex: 1, justifyContent: 'center' }}>
            Learn More
          </Link>
          <Link to={`/donate?project=${project.id}`} className="btn btn-primary btn-sm" style={{ flex: 1, justifyContent: 'center' }}>
            Donate
          </Link>
        </div>
      </div>
    </div>
  );
}