// src/pages/Volunteers.jsx

import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { Heart, Clock, Users, CheckCircle, MapPin } from 'lucide-react';

export default function Volunteers() {
  const { isAuthenticated, user } = useSelector(s => s.auth);
  const [profile,    setProfile]    = useState(null);
  const [projects,   setProjects]   = useState([]);
  const [assignments,setAssignments]= useState([]);
  const [loading,    setLoading]    = useState(true);
  const [saving,     setSaving]     = useState(false);
  const [form, setForm] = useState({
    bio: '', skills: '', availability: '', city: '', country: '',
  });

  useEffect(() => {
    api.get('/projects/?status=active').then(r => {
      setProjects(Array.isArray(r.data) ? r.data : r.data.results || []);
    });

    if (isAuthenticated) {
      api.get('/volunteers/me/')
        .then(r => {
          setProfile(r.data);
          setForm({
            bio: r.data.bio || '',
            skills: r.data.skills || '',
            availability: r.data.availability || '',
            city: r.data.city || '',
            country: r.data.country || '',
          });
          // Fetch this volunteer's assignments
          return api.get('/assignments/');
        })
        .then(r => {
          setAssignments(Array.isArray(r.data) ? r.data : r.data.results || []);
        })
        .catch(() => { setProfile(null); setAssignments([]); })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const isAssignedToProject = (projectId) => {
    return assignments.some(a =>
      String(a.project) === String(projectId) &&
      ['pending', 'active'].includes(a.status)
    );
  };

  const handleApplyToProject = async (projectId) => {
    if (!isAuthenticated) { toast.error('Please sign in first.'); return; }
    if (!profile) { toast.error('Register as a volunteer first.'); return; }
    if (profile.status !== 'active') {
      toast.error('Your volunteer profile is pending approval.');
      return;
    }
    try {
      await api.post('/assignments/', {
        volunteer: profile.id,
        project: projectId,
        role: 'General Volunteer',
      });
      toast.success('Application submitted! Pending admin approval.');
      // Refresh assignments
      const r = await api.get('/assignments/');
      setAssignments(Array.isArray(r.data) ? r.data : r.data.results || []);
    } catch (err) {
      const msg = err.response?.data?.non_field_errors?.[0] ||
                  err.response?.data?.error ||
                  'Already applied or error occurred.';
      toast.error(msg);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/volunteers/register/', form);
      setProfile(res.data);
      toast.success('Volunteer profile created! Pending admin approval.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed.');
    } finally { setSaving(false); }
  };

  const benefits = [
    { icon: Heart,       title: 'Make an Impact',  desc: 'Directly contribute to projects that change lives.' },
    { icon: Users,       title: 'Build Community', desc: 'Connect with like-minded people who share your values.' },
    { icon: Clock,       title: 'Flexible Hours',  desc: 'Volunteer on your schedule — evenings or weekends.' },
    { icon: CheckCircle, title: 'Grow Skills',     desc: 'Develop real-world skills through meaningful work.' },
  ];

  return (
    <div>
      {/* Hero */}
      <div style={{ background: 'linear-gradient(135deg, #1a1a2e, #16213e)', padding: '72px 0 60px' }}>
        <div className="container" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, alignItems: 'center' }}>
          <div>
            <div className="badge badge-primary" style={{ marginBottom: 20 }}>Join Our Team</div>
            <h1 style={{ fontSize: 48, fontWeight: 900, color: '#fff', lineHeight: 1.1, marginBottom: 20 }}>
              Volunteer &<br />
              <span style={{ color: 'var(--primary)' }}>Make a Difference</span>
            </h1>
            <p style={{ fontSize: 17, color: '#a8b2d8', lineHeight: 1.8, marginBottom: 32 }}>
              Your time and skills can transform lives. Join our community working on projects that matter.
            </p>
            <div style={{ display: 'flex', gap: 20 }}>
              {[
                { value: `${projects.length}+`, label: 'Active Projects' },
                { value: '200+',                label: 'Volunteers'       },
                { value: '5K+',                 label: 'Hours Given'      },
              ].map(({ value, label }) => (
                <div key={label} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 900, color: 'var(--primary)' }}>{value}</div>
                  <div style={{ fontSize: 13, color: '#a8b2d8' }}>{label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Register / Profile card */}
          <div>
            {!isAuthenticated ? (
              <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 20, padding: 32, border: '1px solid rgba(255,255,255,0.1)', textAlign: 'center' }}>
                <Heart size={48} color="var(--primary)" style={{ marginBottom: 16 }} />
                <h3 style={{ fontSize: 22, fontWeight: 700, color: '#fff', marginBottom: 12 }}>Ready to volunteer?</h3>
                <p style={{ color: '#a8b2d8', fontSize: 15, marginBottom: 24 }}>Sign in to register as a volunteer.</p>
                <Link to="/login?next=/volunteers" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginBottom: 12 }}>
                  Sign In to Register
                </Link>
                <Link to="/register" className="btn btn-outline" style={{ width: '100%', justifyContent: 'center', color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }}>
                  Create Account
                </Link>
              </div>

            ) : profile ? (
              <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 20, padding: 32, border: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
                  <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 700, color: '#fff' }}>
                    {user?.first_name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <div style={{ color: '#fff', fontWeight: 700, fontSize: 18 }}>{user?.first_name} {user?.last_name}</div>
                    <span className={`badge ${profile.status === 'active' ? 'badge-success' : 'badge-warning'}`}>
                      {profile.status}
                    </span>
                  </div>
                </div>
                {[
                  { label: 'Skills',       value: profile.skills || '—' },
                  { label: 'Availability', value: profile.availability || '—' },
                  { label: 'Total hours',  value: `${profile.total_hours ?? 0}h` },
                  { label: 'Projects',     value: assignments.length },
                ].map(f => (
                  <div key={f.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.08)', fontSize: 14 }}>
                    <span style={{ color: '#a8b2d8' }}>{f.label}</span>
                    <span style={{ color: '#fff', fontWeight: 600 }}>{f.value}</span>
                  </div>
                ))}
                {profile.status === 'pending' && (
                  <div style={{ marginTop: 20, background: 'rgba(245,166,35,0.15)', borderRadius: 10, padding: 14, fontSize: 13, color: '#f5a623' }}>
                    Profile pending admin approval. We'll notify you once approved.
                  </div>
                )}
              </div>

            ) : (
              <form onSubmit={handleRegister} style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 20, padding: 32, border: '1px solid rgba(255,255,255,0.1)' }}>
                <h3 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 20 }}>Register as Volunteer</h3>
                {[
                  { key: 'bio',          label: 'About yourself',          type: 'textarea' },
                  { key: 'skills',       label: 'Skills (comma-separated)', type: 'text' },
                  { key: 'availability', label: 'Availability',             type: 'text', placeholder: 'e.g. Weekends' },
                  { key: 'city',         label: 'City',                     type: 'text' },
                  { key: 'country',      label: 'Country',                  type: 'text' },
                ].map(f => (
                  <div key={f.key} style={{ marginBottom: 14 }}>
                    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#a8b2d8', marginBottom: 6 }}>{f.label}</label>
                    {f.type === 'textarea' ? (
                      <textarea rows={3} className="input" value={form[f.key]}
                        onChange={e => setForm({ ...form, [f.key]: e.target.value })}
                        style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', resize: 'vertical' }} />
                    ) : (
                      <input type="text" className="input" placeholder={f.placeholder} value={form[f.key]}
                        onChange={e => setForm({ ...form, [f.key]: e.target.value })}
                        style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }} />
                    )}
                  </div>
                ))}
                <button type="submit" disabled={saving} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
                  {saving ? 'Registering…' : 'Register as Volunteer'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Benefits */}
      <section className="section">
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <h2 className="section-title">Why Volunteer With Us?</h2>
          </div>
          <div className="grid-4">
            {benefits.map(({ icon: Icon, title, desc }) => (
              <div key={title} style={{ background: '#fff', borderRadius: 16, padding: 28, boxShadow: 'var(--shadow)', textAlign: 'center' }}>
                <div style={{ width: 56, height: 56, background: 'var(--primary-light)', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <Icon size={24} color="var(--primary)" />
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 10, color: 'var(--secondary)' }}>{title}</h3>
                <p style={{ fontSize: 14, color: 'var(--text-light)', lineHeight: 1.7 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Projects needing volunteers */}
      <section className="section" style={{ background: 'var(--bg)' }}>
        <div className="container">
          <h2 className="section-title" style={{ marginBottom: 40 }}>Projects Needing Volunteers</h2>
          <div className="grid-3">
            {projects.slice(0, 6).map(p => {
              const assigned = isAssignedToProject(p.id);
              return (
                <div key={p.id} style={{ background: '#fff', borderRadius: 16, padding: 24, boxShadow: 'var(--shadow)', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <h4 style={{ fontSize: 16, fontWeight: 700, color: 'var(--secondary)' }}>{p.title}</h4>
                  {p.city && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-muted)' }}>
                      <MapPin size={13} /> {p.city}{p.country ? `, ${p.country}` : ''}
                    </div>
                  )}
                  <p style={{ fontSize: 13, color: 'var(--text-light)', lineHeight: 1.6 }}>
                    {(p.short_description || p.description || '').slice(0, 100)}
                    {(p.short_description || p.description || '').length > 100 ? '…' : ''}
                  </p>
                  <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {assigned ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: '#e8f5e9', borderRadius: 10, color: '#2e7d32', fontSize: 13, fontWeight: 600 }}>
                        <CheckCircle size={15} color="#2e7d32" />
                        You've already volunteered for this project
                      </div>
                    ) : (
                      <button
                        className="btn btn-primary"
                        style={{ justifyContent: 'center', padding: '10px', fontSize: 14 }}
                        onClick={() => handleApplyToProject(p.id)}
                        disabled={!isAuthenticated || !profile || profile.status !== 'active'}
                      >
                        Volunteer for This Project
                      </button>
                    )}
                    <Link to={`/projects/${p.id}`} className="btn btn-outline" style={{ justifyContent: 'center', padding: '9px', fontSize: 14 }}>
                      View Project
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}