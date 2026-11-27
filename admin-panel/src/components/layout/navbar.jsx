// src/components/layout/Navbar.jsx

import { useSelector } from 'react-redux';
import { Bell, Search } from 'lucide-react';

export default function Navbar({ title }) {
  const { user }         = useSelector(s => s.auth);
  const { unread_count } = useSelector(s => s.notifications);

  return (
    <header style={{
      height:     'var(--navbar-height)',
      background: 'var(--card-bg)',
      borderBottom: '1px solid var(--border)',
      display:    'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding:    '0 28px',
      position:   'sticky',
      top: 0,
      zIndex: 50,
    }}>
      <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>
        {title}
      </h1>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        {/* Search */}
        <div style={{
          display:    'flex',
          alignItems: 'center',
          gap:        8,
          background: 'var(--bg)',
          border:     '1px solid var(--border)',
          borderRadius: 8,
          padding:    '7px 12px',
        }}>
          <Search size={15} color="var(--text-light)" />
          <input
            placeholder="Search..."
            style={{
              border: 'none', background: 'transparent',
              outline: 'none', fontSize: 13,
              color: 'var(--text-primary)', width: 160,
            }}
          />
        </div>

        {/* Notifications */}
        <button style={{
          position:   'relative',
          background: 'var(--bg)',
          border:     '1px solid var(--border)',
          borderRadius: 8,
          padding:    '7px 10px',
          cursor:     'pointer',
          display:    'flex',
          alignItems: 'center',
        }}>
          <Bell size={17} color="var(--text-secondary)" />
          {unread_count > 0 && (
            <span style={{
              position:   'absolute',
              top: -5, right: -5,
              background: 'var(--danger)',
              color:      '#fff',
              fontSize:   10,
              fontWeight: 700,
              borderRadius: '50%',
              width: 18, height: 18,
              display:    'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              {unread_count}
            </span>
          )}
        </button>

        {/* User Avatar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width:      36, height: 36,
            borderRadius: '50%',
            background: 'var(--primary)',
            display:    'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color:      '#fff',
            fontWeight: 700,
            fontSize:   14,
          }}>
            {user?.first_name?.[0]?.toUpperCase() || 'A'}
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>
              {user?.full_name || 'Admin'}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-light)' }}>
              {user?.role}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}