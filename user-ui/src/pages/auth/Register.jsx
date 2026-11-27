// src/pages/auth/Register.jsx

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setCredentials } from '../../store/slices/authSlice';
import api from '../../api/axios';
import { Heart, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Register() {
  const dispatch  = useDispatch();
  const navigate  = useNavigate();
  const [showPw,  setShowPw]  = useState(false);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [form, setForm] = useState({
    first_name: '', last_name: '', email: '',
    phone: '', role: 'donor', password: '', password_confirm: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.password_confirm) { setError('Passwords do not match.'); return; }
    setError(''); setLoading(true);
    try {
      const res = await api.post('/register/', form);
      dispatch(setCredentials(res.data));
      toast.success(`Welcome, ${res.data.user.first_name}!`);
      navigate('/');
    } catch (err) {
      const d = err.response?.data;
      setError(typeof d === 'string' ? d : JSON.stringify(d) || 'Registration failed.');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: 'calc(100vh - var(--nav-height))', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 20px', background: 'var(--bg)' }}>
      <div style={{ width: '100%', maxWidth: 480 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ width: 56, height: 56, background: 'var(--primary)', borderRadius: 14, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16, boxShadow: '0 8px 24px rgba(232,67,147,0.35)' }}>
            <Heart size={26} color="#fff" fill="#fff" />
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--secondary)' }}>Create Account</h1>
          <p style={{ color: 'var(--text-light)', marginTop: 6 }}>Join CharityConnect today</p>
        </div>

        <div style={{ background: '#fff', borderRadius: 20, padding: 36, boxShadow: 'var(--shadow-md)' }}>
          {error && (
            <div style={{ background: '#fce4ec', color: '#c62828', padding: '12px 16px', borderRadius: 10, fontSize: 14, marginBottom: 20 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>First name *</label>
                <input required className="input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} placeholder="Riya" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Last name *</label>
                <input required className="input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} placeholder="Sharma" />
              </div>
            </div>

            {[
              { key: 'email', label: 'Email *', type: 'email', placeholder: 'riya@example.com', required: true },
              { key: 'phone', label: 'Phone',   type: 'tel',   placeholder: '+91 98765 43210',  required: false },
            ].map(f => (
              <div key={f.key} style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>{f.label}</label>
                <input type={f.type} name="register_email" autoComplete="off" required={f.required} className="input" placeholder={f.placeholder}
                  value={form[f.key]} onChange={e => setForm({ ...form, [f.key]: e.target.value })} />
              </div>
            ))}

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>I want to</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[
                  { value: 'donor',     label: '❤️ Donate' },
                  { value: 'volunteer', label: '🤝 Volunteer' },
                ].map(opt => (
                  <button key={opt.value} type="button" onClick={() => setForm({ ...form, role: opt.value })} style={{
                    padding: '12px', borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: 'pointer',
                    border: form.role === opt.value ? '2px solid var(--primary)' : '1.5px solid var(--border)',
                    background: form.role === opt.value ? 'var(--primary-light)' : '#fff',
                    color: form.role === opt.value ? 'var(--primary)' : 'var(--text)',
                  }}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Password *</label>
              <div style={{ position: 'relative' }}>
                <input type={showPw ? 'text' : 'password'} name="new_password" autoComplete="new-password" required className="input" placeholder="Minimum 8 characters"
                  value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} style={{ paddingRight: 44 }} />
                <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Confirm password *</label>
              <input type="password" name="confirm_password" autoComplete="new-password" required className="input" placeholder="Repeat password"
                value={form.password_confirm} onChange={e => setForm({ ...form, password_confirm: e.target.value })} />
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', fontSize: 16, padding: '13px' }}>
              {loading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 24, fontSize: 14, color: 'var(--text-light)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}