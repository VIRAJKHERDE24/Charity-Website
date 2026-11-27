// src/components/layout/Layout.jsx

import Sidebar from './Sidebar';
import Navbar  from './Navbar';
import { Outlet, useLocation } from 'react-router-dom';

const titles = {
  '/dashboard':      'Dashboard',
  '/users':          'User Management',
  '/projects':       'Projects',
  '/donations':      'Donations',
  '/beneficiaries':  'Beneficiaries',
  '/volunteers':     'Volunteers',
  '/communications': 'Communications',
  '/reports':        'Reports',
};

export default function Layout() {
  const { pathname } = useLocation();
  const title = titles[pathname] || 'CharityConnect';

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <div style={{
        marginLeft: 'var(--sidebar-width)',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
      }}>
        <Navbar title={title} />
        <main style={{ flex: 1, padding: '28px' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}