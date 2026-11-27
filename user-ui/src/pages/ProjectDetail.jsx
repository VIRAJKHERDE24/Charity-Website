// src/pages/ProjectDetail.jsx

import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../api/axios';
import { MapPin, Calendar, Heart, ArrowLeft, Users, Target, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProjectDetail() {
  const { id }                           = useParams();
  const { isAuthenticated, user }        = useSelector(s => s.auth);
  const [project,     setProject]        = useState(null);
  const [loading,     setLoading]        = useState(true);
  const [volunteerProfile, setVolProfile]= useState(null);
  const [alreadyAssigned, setAlreadyAssigned] = useState(false);
  const [applying,    setApplying]       = useState(false);

  useEffect(() => {
    api.get(`/projects/${id}/`).then(r => setProject(r.data)).finally(() => setLoading(false));

    if (isAuthenticated) {
      api.get('/volunteers/me/').then(r => {
        setVolProfile(r.data);
        // Check if already assigned to this project
        return api.get('/assignments/');
      }).then(r => {
        const data = Array.isArray(r.data) ? r.data : r.data.results || [];
        const found = data.some(a =>
          String(a.project) === String(id) &&
          ['pending', 'active'].includes(a.status)
        );
        setAlreadyAssigned(found);
      }).catch(() => {});
    }
  }, [id, isAuthenticated]);

  const handleVolunteer = async () => {
    if (!isAuthenticated) { toast.error('Please sign in first.'); return; }
    if (!volunteerProfile) { toast.error('Register as a volunteer first.'); return; }
    if (volunteerProfile.status !== 'active') {
      toast.error('Your volunteer profile is pending approval.');
      return;
    }
    setApplying(true);
    try {
      await api.post('/assignments/', {
        volunteer: volunteerProfile.id,
        project: id,
        role: 'General Volunteer',
      });
      setAlreadyAssigned(true);
      toast.success('Application submitted! Pending admin approval.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Already applied or an error occurred.');
    } finally { setApplying(false); }
  };

  if (loading) return (
    <div style={{ padding: 100, textAlign: 'center', color: 'var(--text-muted)' }}>Loading…</div>
  );
  if (!project) return (
    <div style={{ padding: 100, textAlign: 'center', color: 'var(--text-muted)' }}>Project not found.</div>
  );

  const pct = Math.min(100, Number(project.progress_percentage || 0));

  return (
    <div>
      {/* Hero */}
      <div style={{
        height: 380,
        background: project.cover_image
          ? `url(${project.cover_image}) center/cover`
          : 'linear-gradient(135deg, #e84393, #c2136e)',
        position: 'relative',
        display: 'flex',
        alignItems: 'flex-end',
      }}>
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)' }} />
        <div
  style={{
    position: 'relative',
    zIndex: 1,
    height: '100%',
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    padding: '32px 48px 40px',
  }}
>
          <div
  style={{
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 12,
    marginBottom: 'auto',
    paddingLeft: 0,
  }}
>
  <Link
    to="/projects"
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      color: 'rgba(255,255,255,0.85)',
      fontSize: 15,
      textDecoration: 'none',
    }}
  >
    <ArrowLeft size={16} />
    Back to Projects
  </Link>

 <div
  style={{
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',

    padding: '10px 22px',
    marginLeft: '16px',

    border: '2px solid #22c55e',
    borderRadius: '14px',

    background: 'rgba(34,197,94,0.10)',

    color: '#22c55e',
    fontSize: '15px',
    fontWeight: '700',
    letterSpacing: '0.5px',
    textTransform: 'uppercase',
  }}
>
  {project.status.toUpperCase()}
</div>
</div>
          <h1
  style={{
    fontSize: 40,
    fontWeight: 900,
    color: '#fff',
    lineHeight: 1.2,
  }}
>
  {project.title}
</h1>
        </div>
      </div>

      <section className="section">
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 48, alignItems: 'start' }}>

            {/* Left */}
            <div>
              <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 16, color: 'var(--secondary)' }}>About This Project</h2>
              <p style={{ lineHeight: 1.9, color: 'var(--text-light)', fontSize: 16, marginBottom: 32 }}>
                {project.description}
              </p>

              {/* Meta */}
              <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginBottom: 32 }}>
                {project.city && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <MapPin size={18} color="var(--primary)" />
                    <div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Location</div>
                      <div style={{ fontWeight: 600 }}>{project.city}, {project.country}</div>
                    </div>
                  </div>
                )}
                {project.start_date && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Calendar size={18} color="var(--primary)" />
                    <div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Started</div>
                      <div style={{ fontWeight: 600 }}>
                        {new Date(project.start_date).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                      </div>
                    </div>
                  </div>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Users size={18} color="var(--primary)" />
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Volunteers</div>
                    <div style={{ fontWeight: 600 }}>
                      {project.volunteers?.length ?? 0} assigned
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Target size={18} color="var(--primary)" />
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Goal</div>
                    <div style={{ fontWeight: 600 }}>₹{Number(project.goal_amount || 0).toLocaleString()}</div>
                  </div>
                </div>
              </div>

              {/* Updates */}
              {project.updates?.length > 0 && (
                <div>
                  <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 20, color: 'var(--secondary)' }}>Project Updates</h3>
                  {project.updates.map(u => (
                    <div key={u.id} style={{ background: '#fff', borderRadius: 12, padding: 20, marginBottom: 16, boxShadow: 'var(--shadow)' }}>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
                        {new Date(u.created_at).toLocaleDateString('en-IN', { dateStyle: 'long' })}
                      </div>
                      <h4 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8, color: 'var(--secondary)' }}>{u.title}</h4>
                      <p style={{ fontSize: 14, color: 'var(--text-light)', lineHeight: 1.7 }}>{u.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right — Donation + Volunteer card */}
            <div style={{
              background: '#fff',
              borderRadius: 20,
              padding: 28,
              boxShadow: 'var(--shadow-md)',
              position: 'sticky',
              top: 'calc(var(--nav-height) + 24px)',
            }}>
              {/* Progress */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 22, fontWeight: 800, color: 'var(--primary)' }}>
                    ₹{Number(project.raised_amount || 0).toLocaleString()}
                  </span>
                  <span style={{ fontSize: 14, color: 'var(--text-muted)', alignSelf: 'center' }}>{pct}%</span>
                </div>
                <div className="progress" style={{ height: 10 }}>
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6 }}>
                  raised of ₹{Number(project.goal_amount || 0).toLocaleString()} goal
                </div>
              </div>

              {/* Donate button */}
              <Link
                to={`/donate?project=${project.id}`}
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center', fontSize: 16, padding: '14px', marginBottom: 12 }}
              >
                <Heart size={18} fill="#fff" /> Donate to This Project
              </Link>

              {/* Volunteer button — context-aware */}
              {alreadyAssigned ? (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '12px 16px',
                  background: '#e8f5e9',
                  borderRadius: 50,
                  color: '#2e7d32',
                  fontSize: 14,
                  fontWeight: 600,
                  justifyContent: 'center',
                }}>
                  <CheckCircle size={16} color="#2e7d32" />
                  You have already volunteered for this project
                </div>
              ) : (
                <button
                  onClick={handleVolunteer}
                  disabled={applying}
                  className="btn btn-outline"
                  style={{ width: '100%', justifyContent: 'center', fontSize: 15, padding: '12px' }}
                >
                  {applying ? 'Applying…' : 'Volunteer for This Project'}
                </button>
              )}

              {/* Info */}
              <div style={{ marginTop: 24, paddingTop: 24, borderTop: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Beneficiaries</span>
                  <span style={{ fontWeight: 600 }}>{project.beneficiaries?.length ?? 0}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>End date</span>
                  <span style={{ fontWeight: 600 }}>
                    {project.end_date
                      ? new Date(project.end_date).toLocaleDateString('en-IN', { dateStyle: 'medium' })
                      : 'Ongoing'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}