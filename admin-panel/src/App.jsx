// src/App.jsx

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Toaster } from 'react-hot-toast';

import Layout          from './components/layout/Layout';
import Login           from './pages/auth/login';
import Dashboard       from './pages/dashboard/Dashboard';
import Users           from './pages/users/Users';
import Projects        from './pages/projects/Projects';
import Donations       from './pages/donations/Donations';
import Beneficiaries   from './pages/beneficiaries/Beneficiaries';
import Volunteers      from './pages/volunteers/Volunteers';
import Communications  from './pages/communications/Communications';
import Reports         from './pages/reports/Reports';

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useSelector(s => s.auth);
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard"      element={<Dashboard />} />
          <Route path="users"          element={<Users />} />
          <Route path="projects"       element={<Projects />} />
          <Route path="donations"      element={<Donations />} />
          <Route path="beneficiaries"  element={<Beneficiaries />} />
          <Route path="volunteers"     element={<Volunteers />} />
          <Route path="communications" element={<Communications />} />
          <Route path="reports"        element={<Reports />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}