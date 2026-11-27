// src/components/layout/Sidebar.jsx

import { NavLink, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { logout } from '../../store/slices/authSlice';
import api from '../../api/axios';
import {
  LayoutDashboard, Users, FolderOpen, Heart,
  UserCheck, MessageSquare, BarChart3, LogOut,
  Handshake,
} from 'lucide-react';

const links = [
  { to: '/dashboard',       label: 'Dashboard',      icon: LayoutDashboard },
  { to: '/users',           label: 'Users',           icon: Users           },
  { to: '/projects',        label: 'Projects',        icon: FolderOpen      },
  { to: '/donations',       label: 'Donations',       icon: Heart           },
  { to: '/beneficiaries',   label: 'Beneficiaries',   icon: Handshake       },
  { to: '/volunteers',      label: 'Volunteers',      icon: UserCheck       },
  { to: '/communications',  label: 'Communications',  icon: MessageSquare   },
  { to: '/reports',         label: 'Reports',         icon: BarChart3       },
];

export default function Sidebar() {
  const dispatch  = useDispatch();
  const navigate  = useNavigate();

  const handleLogout = async () => {
    const refresh = localStorage.getItem('refresh_token');
    try { await api.post('/logout/', { refresh }); } catch {}
    dispatch(logout());
    navigate('/login');
  };

  return (
    <aside style={{
      width:      'var(--sidebar-width)',
      minHeight:  '100vh',
      background: 'var(--sidebar-bg)',
      display:    'flex',
      flexDirection: 'column',
      position:   'fixed',
      top: 0, left: 0,
      zIndex: 100,
    }}>
      {/* Logo */}
      <div style={{
        padding: '24px 20px',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36,
            background: 'var(--primary)',
            borderRadius: 10,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Heart size={18} color="#fff" fill="#fff" />
          </div>
          <div>
            <div style={{ color: '#fff', fontWeight: 700, fontSize: 16 }}>
              CharityConnect
            </div>
            <div style={{ color: 'var(--sidebar-text)', fontSize: 11 }}>
              Admin Panel
            </div>
          </div>
        </div>
      </div>

      {/* Nav Links */}
      <nav style={{ flex: 1, padding: '16px 12px', overflowY: 'auto' }}>
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            style={({ isActive }) => ({
              display:     'flex',
              alignItems:  'center',
              gap:         12,
              padding:     '10px 14px',
              borderRadius: 10,
              marginBottom: 4,
              textDecoration: 'none',
              color:       isActive ? '#fff' : 'var(--sidebar-text)',
              background:  isActive ? 'var(--primary)' : 'transparent',
              fontWeight:  isActive ? 600 : 400,
              fontSize:    14,
              transition:  'all 0.2s',
            })}
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div style={{ padding: '16px 12px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        <button
          onClick={handleLogout}
          style={{
            display:     'flex',
            alignItems:  'center',
            gap:         12,
            width:       '100%',
            padding:     '10px 14px',
            border:      'none',
            borderRadius: 10,
            background:  'transparent',
            color:       'var(--sidebar-text)',
            fontSize:    14,
            cursor:      'pointer',
          }}
        >
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </aside>
  );
}