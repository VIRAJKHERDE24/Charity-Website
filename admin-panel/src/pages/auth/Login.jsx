// src/pages/auth/Login.jsx

import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setCredentials } from '../../store/slices/authSlice';
import api from '../../api/axios';
import { Heart, Mail, Lock, Eye, EyeOff } from 'lucide-react';

export default function Login() {
  const dispatch  = useDispatch();
  const navigate  = useNavigate();

  const [form, setForm]       = useState({ email: '', password: '' });
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw]   = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/login/', form);

      if (res.data.user.role !== 'admin') {
        setError('Access denied. Admin accounts only.');
        return;
      }

      dispatch(setCredentials(res.data));

      console.log("Login successful:", res.data);

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight:  '100vh',
      background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
      display:    'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding:    20,
    }}>
      <div style={{
        background:   '#fff',
        borderRadius: 20,
        padding:      '48px 40px',
        width:        '100%',
        maxWidth:     420,
        boxShadow:    '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width:        64, height: 64,
            background:   'var(--primary)',
            borderRadius: 18,
            display:      'inline-flex',
            alignItems:   'center',
            justifyContent: 'center',
            marginBottom: 16,
            boxShadow:    '0 8px 24px rgba(232,67,147,0.35)',
          }}>
            <Heart size={28} color="#fff" fill="#fff" />
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)' }}>
            CharityConnect
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
            Admin Panel — Sign in to continue
          </p>
        </div>

        {error && (
          <div style={{
            background: '#fce4ec',
            color:      '#c62828',
            padding:    '12px 16px',
            borderRadius: 8,
            fontSize:   13,
            marginBottom: 20,
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Email */}
          <div style={{ marginBottom: 16 }}>
            <label style={{
              display:     'block',
              fontSize:    12,
              fontWeight:  600,
              color:       'var(--text-secondary)',
              marginBottom: 6,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}>
              Email
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} color="var(--text-light)" style={{
                position: 'absolute', left: 14, top: '50%',
                transform: 'translateY(-50%)',
              }} />
              <input
                type="email"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="admin@charityconnect.com"
                required
                style={{
                  width:        '100%',
                  padding:      '12px 14px 12px 40px',
                  border:       '1.5px solid var(--border)',
                  borderRadius: 10,
                  fontSize:     14,
                  outline:      'none',
                  transition:   'border 0.2s',
                  boxSizing:    'border-box',
                }}
                onFocus={e => e.target.style.borderColor = 'var(--primary)'}
                onBlur={e  => e.target.style.borderColor = 'var(--border)'}
              />
            </div>
          </div>

          {/* Password */}
          <div style={{ marginBottom: 24 }}>
            <label style={{
              display:      'block',
              fontSize:     12,
              fontWeight:   600,
              color:        'var(--text-secondary)',
              marginBottom: 6,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} color="var(--text-light)" style={{
                position: 'absolute', left: 14, top: '50%',
                transform: 'translateY(-50%)',
              }} />
              <input
                type={showPw ? 'text' : 'password'}
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                required
                style={{
                  width:        '100%',
                  padding:      '12px 40px 12px 40px',
                  border:       '1.5px solid var(--border)',
                  borderRadius: 10,
                  fontSize:     14,
                  outline:      'none',
                  transition:   'border 0.2s',
                  boxSizing:    'border-box',
                }}
                onFocus={e => e.target.style.borderColor = 'var(--primary)'}
                onBlur={e  => e.target.style.borderColor = 'var(--border)'}
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                style={{
                  position:   'absolute', right: 14, top: '50%',
                  transform:  'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer',
                  color:      'var(--text-light)',
                }}
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width:        '100%',
              padding:      '13px',
              background:   loading ? 'var(--text-light)' : 'var(--primary)',
              color:        '#fff',
              border:       'none',
              borderRadius: 10,
              fontSize:     15,
              fontWeight:   700,
              cursor:       loading ? 'not-allowed' : 'pointer',
              boxShadow:    '0 4px 16px rgba(232,67,147,0.35)',
              transition:   'all 0.2s',
            }}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}