// src/pages/auth/Login.jsx

import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setCredentials } from '../../store/slices/authSlice';
import api from '../../api/axios';
import { Heart, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Login() {
  const dispatch  = useDispatch();
  const navigate  = useNavigate();
  const [params]  = useSearchParams();
  const next      = params.get('next') || '/';

  const [form,    setForm]    = useState({ email: '', password: '' });
  const [showPw,  setShowPw]  = useState(false);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/login/', form);
      dispatch(setCredentials(res.data));
      toast.success(`Welcome back, ${res.data.user.first_name}!`);
      navigate(next);
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid credentials.');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: 'calc(100vh - var(--nav-height))', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 20px', background: 'var(--bg)' }}>
      <div style={{ width: '100%', maxWidth: 420 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{ width: 56, height: 56, background: 'var(--primary)', borderRadius: 14, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16, boxShadow: '0 8px 24px rgba(232,67,147,0.35)' }}>
            <Heart size={26} color="#fff" fill="#fff" />
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--secondary)' }}>Welcome Back</h1>
          <p style={{ color: 'var(--text-light)', marginTop: 6 }}>Sign in to your account</p>
        </div>

        <div style={{ background: '#fff', borderRadius: 20, padding: 36, boxShadow: 'var(--shadow-md)' }}>
          {error && (
            <div style={{ background: '#fce4ec', color: '#c62828', padding: '12px 16px', borderRadius: 10, fontSize: 14, marginBottom: 20 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off">
            <div style={{ marginBottom: 18 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: 'var(--text)' }}>Email</label>
              <input type="email" name="login_email" autoComplete="username" required className="input" 
              value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@example.com"/>
            </div>
            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: 'var(--text)' }}>Password</label>
              <div style={{ position: 'relative' }}>
                <input
  type={showPw ? 'text' : 'password'}
  name="login_password"
  autoComplete="current-password"
  required
  className="input"
  value={form.password}
  onChange={(e) => setForm({ ...form, password: e.target.value })}
  placeholder="••••••••"
  style={{ paddingRight: 44 }}
/>
                <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', fontSize: 16, padding: '13px' }}>
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 24, fontSize: 14, color: 'var(--text-light)' }}>
            Don't have an account?{' '}
            <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>Create one</Link>
          </p>
        </div>
      </div>
    </div>
  );
}