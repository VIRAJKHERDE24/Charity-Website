// src/components/layout/Navbar.jsx
import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../../store/slices/authSlice';
import { Menu, X, ChevronDown, User, LogOut, Heart } from 'lucide-react';
import api from '../../api/axios';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/projects', label: 'Projects' },
  { to: '/beneficiaries', label: 'Beneficiaries' },
  { to: '/volunteers', label: 'Volunteer' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const { user, isAuthenticated } = useSelector(s => s.auth);
  const dispatch  = useDispatch();
  const navigate  = useNavigate();
  const [open,     setOpen]     = useState(false);
  const [dropdown, setDropdown] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  const handleLogout = async () => {
    try { await api.post('/auth/logout/', { refresh: localStorage.getItem('refresh_token') }); } catch {}
    dispatch(logout());
    navigate('/');
    setDropdown(false);
  };

  return (
    <nav style={{
      position: 'sticky', top: 0, zIndex: 999,
      background: '#fff',
      boxShadow: scrolled ? '0 2px 20px rgba(0,0,0,0.1)' : '0 1px 0 rgba(0,0,0,0.06)',
      transition: 'box-shadow 0.3s',
    }}>
      <div className="container" style={{ height: 'var(--nav-height)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>

        {/* Logo */}
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <img
            src="https://wgl-dsites.net/bighearts/wp-content/uploads/2020/09/GR.png"
            alt="CharityConnect"
            style={{ height: 44, width: 'auto' }}
            onError={e => {
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'flex';
            }}
          />
          <span style={{ display: 'none', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 36, height: 36, background: 'var(--primary)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Heart size={18} color="#fff" fill="#fff" />
            </div>
            <span style={{ fontFamily: 'var(--font-head)', fontSize: 20, fontWeight: 700, color: 'var(--secondary)' }}>CharityConnect</span>
          </span>
        </Link>

        {/* Desktop links */}
        <div className="hide-mobile" style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {navLinks.map(l => (
            <NavLink key={l.to} to={l.to} end={l.to === '/'} style={({ isActive }) => ({
              padding: '8px 14px',
              fontSize: 14,
              fontWeight: 700,
              fontFamily: 'var(--font-body)',
              color: isActive ? 'var(--primary)' : 'var(--text-dark)',
              borderBottom: isActive ? '2px solid var(--primary)' : '2px solid transparent',
              transition: 'all 0.2s',
            })}>
              {l.label}
            </NavLink>
          ))}
        </div>

        {/* Right */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link to="/donate" className="btn btn-primary btn-sm hide-mobile">
            Donate Now
          </Link>

          {isAuthenticated ? (
            <div style={{ position: 'relative' }}>
              <button onClick={() => setDropdown(!dropdown)} style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: 'var(--primary-light)', border: '2px solid var(--primary)',
                borderRadius: 30, padding: '6px 14px 6px 8px',
                cursor: 'pointer', fontSize: 13, fontWeight: 700, color: 'var(--primary)',
              }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700 }}>
                  {user?.first_name?.[0]?.toUpperCase()}
                </div>
                <span className="hide-mobile">{user?.first_name}</span>
                <ChevronDown size={13} />
              </button>
              {dropdown && (
                <div style={{ position: 'absolute', right: 0, top: '110%', background: '#fff', borderRadius: 10, boxShadow: '0 8px 30px rgba(0,0,0,0.12)', minWidth: 180, overflow: 'hidden', border: '1px solid var(--border)' }}>
                  <Link to="/profile" onClick={() => setDropdown(false)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', fontSize: 14, color: 'var(--text)', fontWeight: 600 }}>
                    <User size={14} color="var(--primary)" /> My Profile
                  </Link>
                  <button onClick={handleLogout} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', fontSize: 14, color: 'var(--primary)', background: 'none', border: 'none', cursor: 'pointer', width: '100%', borderTop: '1px solid var(--border)', fontWeight: 600 }}>
                    <LogOut size={14} /> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn btn-outline btn-sm">Sign In</Link>
          )}

          {/* Mobile hamburger */}
          <button onClick={() => setOpen(!open)} className="show-mobile" style={{ background: 'none', border: 'none', display: 'none', padding: 4 }}>
            {open ? <X size={24} color="var(--text-dark)" /> : <Menu size={24} color="var(--text-dark)" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div style={{ background: '#fff', borderTop: '1px solid var(--border)', padding: '16px 24px 24px' }}>
          {navLinks.map(l => (
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)} style={{ display: 'block', padding: '10px 0', fontSize: 15, fontWeight: 700, color: 'var(--text-dark)', borderBottom: '1px solid var(--border)' }}>
              {l.label}
            </Link>
          ))}
          <Link to="/donate" onClick={() => setOpen(false)} className="btn btn-primary" style={{ marginTop: 16, justifyContent: 'center', width: '100%' }}>
            Donate Now
          </Link>
        </div>
      )}
    </nav>
  );
}