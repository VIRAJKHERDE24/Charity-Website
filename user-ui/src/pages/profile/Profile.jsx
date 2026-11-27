// src/pages/profile/Profile.jsx

import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { User, Heart, Clock, Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Profile() {
  const { isAuthenticated, user } = useSelector(s => s.auth);
  const [donations,      setDonations]      = useState([]);
  const [notifications,  setNotifications]  = useState([]);
  const [volunteerProfile, setVolProfile]   = useState(null);
  const [tab,            setTab]            = useState('donations');
  const [pwForm,         setPwForm]         = useState({ old_password: '', new_password: '' });
  const [saving,         setSaving]         = useState(false);
  const navigate = useNavigate();

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  useEffect(() => {
    api.get('/donations/my/').then(r => setDonations(Array.isArray(r.data) ? r.data : [])).catch(() => {});
    api.get('/notifications/').then(r => setNotifications(Array.isArray(r.data) ? r.data : [])).catch(() => {});
    if (user?.role === 'volunteer') {
      api.get('/volunteers/me/').then(r => setVolProfile(r.data)).catch(() => {});
    }
  }, []);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/authchange-password/', pwForm);
      toast.success('Password changed.');
      setPwForm({ old_password: '', new_password: '' });
    } catch (err) {
      toast.error(err.response?.data?.old_password?.[0] || 'Failed.');
    } finally { setSaving(false); }
  };

  const markRead = async (id) => {
    await api.post(`/notifications/${id}/read/`);
    setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n));
  };

  const tabs = [
    { key: 'donations',      label: 'My Donations',     icon: Heart  },
    { key: 'notifications',  label: 'Notifications',    icon: Bell   },
    ...(user?.role === 'volunteer' ? [{ key: 'volunteer', label: 'Volunteer Profile', icon: Clock }] : []),
    { key: 'settings',       label: 'Settings',         icon: User   },
  ];

  return (
    <div>
      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg, #1a1a2e, #16213e)', padding: '48px 0 40px' }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, fontWeight: 700, color: '#fff' }}>
            {user?.first_name?.[0]?.toUpperCase()}
          </div>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 800, color: '#fff' }}>{user?.full_name || `${user?.first_name} ${user?.last_name}`}</h1>
            <p style={{ color: '#a8b2d8', fontSize: 15 }}>{user?.email}</p>
            <span className={`badge ${user?.role === 'admin' ? 'badge-primary' : 'badge-info'}`} style={{ marginTop: 8, display: 'inline-block' }}>{user?.role}</span>
          </div>
        </div>
      </div>

      <section className="section">
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 32, alignItems: 'start' }}>

            {/* Sidebar */}
            <div style={{ background: '#fff', borderRadius: 16, padding: 8, boxShadow: 'var(--shadow)' }}>
              {tabs.map(({ key, label, icon: Icon }) => (
                <button key={key} onClick={() => setTab(key)} style={{
                  display: 'flex', alignItems: 'center', gap: 10, width: '100%',
                  padding: '11px 14px', borderRadius: 10, border: 'none', fontSize: 14, fontWeight: 500,
                  background: tab === key ? 'var(--primary-light)' : 'transparent',
                  color: tab === key ? 'var(--primary)' : 'var(--text)',
                  cursor: 'pointer', marginBottom: 2,
                }}>
                  <Icon size={16} /> {label}
                  {key === 'notifications' && notifications.filter(n => !n.is_read).length > 0 && (
                    <span style={{ marginLeft: 'auto', background: 'var(--primary)', color: '#fff', borderRadius: '50%', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700 }}>
                      {notifications.filter(n => !n.is_read).length}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Content */}
            <div style={{ background: '#fff', borderRadius: 16, padding: 28, boxShadow: 'var(--shadow)' }}>

              {/* Donations */}
              {tab === 'donations' && (
                <div>
                  <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 20, color: 'var(--secondary)' }}>Donation History</h3>
                  {donations.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                      <Heart size={40} style={{ marginBottom: 12, opacity: 0.3 }} />
                      <p>No donations yet.</p>
                    </div>
                  ) : (
                    <div>
                      {donations.map(d => (
                      <div key={d.id}
  onClick={() => navigate(`/donations/${d.id}/receipt`)}
  style={{
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '16px 0', borderBottom: '1px solid var(--border)',
    cursor: 'pointer', transition: 'background 0.15s', borderRadius: 6,
  }}
  onMouseEnter={e => e.currentTarget.style.background = 'var(--primary-light)'}
  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
>
  <div>
    <div style={{ fontWeight: 600, fontSize: 15 }}>
      {d.currency?.toUpperCase()} {Number(d.amount || 0).toLocaleString()}
    </div>
    <div style={{ fontSize: 13, color: 'var(--text-light)', marginTop: 2 }}>
      {d.project_title || 'General Fund'} · {new Date(d.donated_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
    </div>
    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'monospace', marginTop: 2 }}>
      {d.receipt_number}
    </div>
  </div>
  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
    <span className={`badge ${d.status === 'completed' ? 'badge-green' : d.status === 'pending' ? 'badge-yellow' : 'badge-red'}`}>
      {d.status}
    </span>
    <span style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 600 }}>View →</span>
  </div>
</div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Notifications */}
              {tab === 'notifications' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <h3 style={{ fontSize: 20, fontWeight: 700, color: 'var(--secondary)' }}>Notifications</h3>
                    {notifications.some(n => !n.is_read) && (
                      <button className="btn btn-outline" style={{ fontSize: 13, padding: '7px 16px' }}
                        onClick={async () => { await api.post('/notifications/mark-all-read/'); setNotifications(notifications.map(n => ({ ...n, is_read: true }))); }}>
                        Mark all read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                      <Bell size={40} style={{ marginBottom: 12, opacity: 0.3 }} />
                      <p>No notifications yet.</p>
                    </div>
                  ) : (
                    notifications.map(n => (
                      <div key={n.id} onClick={() => !n.is_read && markRead(n.id)} style={{
                        padding: '14px 16px', borderRadius: 10, marginBottom: 8, cursor: n.is_read ? 'default' : 'pointer',
                        background: n.is_read ? 'transparent' : 'var(--primary-light)',
                        border: `1px solid ${n.is_read ? 'var(--border)' : 'var(--primary)'}`,
                      }}>
                        <div style={{ fontWeight: 600, fontSize: 14, color: n.is_read ? 'var(--text)' : 'var(--primary)', marginBottom: 4 }}>{n.title}</div>
                        <div style={{ fontSize: 13, color: 'var(--text-light)' }}>{n.message}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
                          {new Date(n.created_at).toLocaleString('en-IN')}
                          {!n.is_read && <span style={{ marginLeft: 8, color: 'var(--primary)', fontWeight: 600 }}>· Click to mark read</span>}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Volunteer */}
              {tab === 'volunteer' && (
                <div>
                  <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 20, color: 'var(--secondary)' }}>Volunteer Profile</h3>
                  {volunteerProfile ? (
                    <div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
                        {[
                          { label: 'Status',       value: volunteerProfile.status },
                          { label: 'Total hours',  value: `${volunteerProfile.total_hours ?? 0}h` },
                          { label: 'Skills',       value: volunteerProfile.skills || '—' },
                          { label: 'Availability', value: volunteerProfile.availability || '—' },
                          { label: 'City',         value: volunteerProfile.city || '—' },
                          { label: 'Country',      value: volunteerProfile.country || '—' },
                        ].map(f => (
                          <div key={f.label} style={{ background: 'var(--bg)', borderRadius: 10, padding: 14 }}>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{f.label}</div>
                            <div style={{ fontWeight: 600, fontSize: 15 }}>{f.value}</div>
                          </div>
                        ))}
                      </div>
                      {volunteerProfile.bio && <p style={{ fontSize: 14, color: 'var(--text-light)', lineHeight: 1.8 }}>{volunteerProfile.bio}</p>}
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', padding: 48 }}>
                      <p style={{ color: 'var(--text-muted)' }}>No volunteer profile. <a href="/volunteers" style={{ color: 'var(--primary)', fontWeight: 600 }}>Register here</a>.</p>
                    </div>
                  )}
                </div>
              )}

              {/* Settings */}
              {tab === 'settings' && (
                <div>
                  <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 24, color: 'var(--secondary)' }}>Change Password</h3>
                  <form onSubmit={handleChangePassword} style={{ maxWidth: 380 }}>
                    <div style={{ marginBottom: 16 }}>
                      <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Current password</label>
                      <input type="password" required className="input" value={pwForm.old_password}
                        onChange={e => setPwForm({ ...pwForm, old_password: e.target.value })} />
                    </div>
                    <div style={{ marginBottom: 24 }}>
                      <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>New password</label>
                      <input type="password" required className="input" value={pwForm.new_password}
                        onChange={e => setPwForm({ ...pwForm, new_password: e.target.value })} />
                    </div>
                    <button type="submit" disabled={saving} className="btn btn-primary" style={{ padding: '11px 28px' }}>
                      {saving ? 'Saving…' : 'Update Password'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}