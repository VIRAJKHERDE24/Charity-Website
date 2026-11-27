// src/pages/dashboard/Dashboard.jsx

import { useEffect, useState } from 'react';
import api from '../../api/axios';
import StatCard from '../../components/common/StatCard';
import {
  Heart, Users, FolderOpen, Handshake,
  UserCheck, DollarSign, Clock,
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, BarChart, Bar, Cell, LabelList,
} from 'recharts';

// Custom tooltip for the users chart
const UsersTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: '#1a1a2e', color: '#fff',
        padding: '10px 14px', borderRadius: 8,
        fontSize: 13, lineHeight: 1.6,
      }}>
        <div style={{ fontWeight: 700, marginBottom: 4 }}>
          {payload[0].payload.role}
        </div>
        <div style={{ color: payload[0].payload.color }}>
          {payload[0].value} users
        </div>
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const [summary,   setSummary]   = useState(null);
  const [donations, setDonations] = useState(null);
  const [users,     setUsers]     = useState([]);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/reports/summary/'),
      api.get('/reports/donations/'),
      api.get('/users/'),
    ]).then(([s, d, u]) => {
      setSummary(s.data);
      setDonations(d.data);

      // Build role breakdown from users list
      const allUsers = Array.isArray(u.data) ? u.data : u.data.results || [];
      const roleMap  = { admin: 0, donor: 0, volunteer: 0 };
      allUsers.forEach(user => {
        const r = user.role?.toLowerCase();
        if (r in roleMap) roleMap[r]++;
      });

      setUsers([
        { role: 'Admin',     count: roleMap.admin,     color: '#e84393' },
        { role: 'Donor',     count: roleMap.donor,     color: '#2980b9' },
        { role: 'Volunteer', count: roleMap.volunteer, color: '#27ae60' },
      ]);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, color: 'var(--text-light)' }}>
        Loading dashboard...
      </div>
    );
  }

  const stats = [
    {
      title:    'Total Raised',
      value:    `₹${Number(summary?.total_raised || 0).toLocaleString()}`,
      icon:     DollarSign,
      color:    '#e84393',
      subtitle: `${summary?.total_donations} donations`,
    },
    {
      title:    'Active Projects',
      value:    summary?.active_projects,
      icon:     FolderOpen,
      color:    '#2980b9',
      subtitle: `${summary?.total_projects} total`,
    },
    {
      title:    'Volunteers',
      value:    summary?.active_volunteers,
      icon:     UserCheck,
      color:    '#27ae60',
      subtitle: `${summary?.total_volunteers} registered`,
    },
    {
      title:    'Beneficiaries',
      value:    summary?.active_beneficiaries,
      icon:     Handshake,
      color:    '#f5a623',
      subtitle: `${summary?.total_beneficiaries} total`,
    },
    {
      title:    'Hours Approved',
      value:    summary?.total_hours_approved,
      icon:     Clock,
      color:    '#8e44ad',
      subtitle: 'volunteer hours',
    },
    {
      title:    'Total Users',
      value:    users.reduce((s, u) => s + u.count, 0),
      icon:     Users,
      color:    '#16a085',
      subtitle: 'registered accounts',
    },
  ];

  return (
    <div>
      {/* Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
        gap: 20,
        marginBottom: 28,
      }}>
        {stats.map(s => <StatCard key={s.title} {...s} />)}
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 28 }}>

        {/* Monthly Donations — unchanged */}
        <div style={{
          background: 'var(--card-bg)', borderRadius: 'var(--radius)',
          padding: '20px 24px', boxShadow: 'var(--shadow)', border: '1px solid var(--border)',
        }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>Monthly Donations</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={donations?.by_month || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={v => [`₹${Number(v).toLocaleString()}`, 'Total']} />
              <Line
                type="monotone"
                dataKey="total"
                stroke="var(--primary)"
                strokeWidth={2}
                dot={{ fill: 'var(--primary)', r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Users by Role — NEW */}
        <div style={{
          background: 'var(--card-bg)', borderRadius: 'var(--radius)',
          padding: '20px 24px', boxShadow: 'var(--shadow)', border: '1px solid var(--border)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>Users by Role</h3>
            <div style={{ display: 'flex', gap: 14 }}>
              {users.map(u => (
                <div key={u.role} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: u.color }} />
                  <span style={{ color: 'var(--text-secondary)' }}>{u.role}</span>
                </div>
              ))}
            </div>
          </div>

          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              data={users}
              margin={{ top: 20, right: 10, left: 0, bottom: 0 }}
              barCategoryGap="35%"
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="role"
                tick={{ fontSize: 12, fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<UsersTooltip />} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={72}>
                {users.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
                <LabelList
                  dataKey="count"
                  position="top"
                  style={{ fontSize: 13, fontWeight: 700, fill: 'var(--text-primary)' }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          {/* Role summary pills below chart */}
          <div style={{ display: 'flex', gap: 10, marginTop: 16, justifyContent: 'center' }}>
            {users.map(u => (
              <div key={u.role} style={{
                flex: 1, textAlign: 'center', padding: '10px 12px',
                background: `${u.color}12`, borderRadius: 8,
                border: `1px solid ${u.color}30`,
              }}>
                <div style={{ fontSize: 20, fontWeight: 700, color: u.color }}>{u.count}</div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>{u.role}s</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Donations Table — unchanged */}
      <div style={{
        background: 'var(--card-bg)', borderRadius: 'var(--radius)',
        padding: '20px 24px', boxShadow: 'var(--shadow)', border: '1px solid var(--border)',
      }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Recent Donations</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--border)' }}>
              {['Receipt', 'Donor', 'Project', 'Amount', 'Date'].map(h => (
                <th key={h} style={{
                  padding: '10px 12px', textAlign: 'left',
                  fontSize: 11, fontWeight: 700,
                  color: 'var(--text-secondary)',
                  textTransform: 'uppercase', letterSpacing: '0.05em',
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(summary?.recent_donations || []).map((d, i) => (
              <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '12px', fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
                  {d.receipt_number}
                </td>
                <td style={{ padding: '12px', fontSize: 13 }}>{d.donor}</td>
                <td style={{ padding: '12px', fontSize: 13, color: 'var(--text-secondary)' }}>
                  {d.project || 'General Fund'}
                </td>
                <td style={{ padding: '12px', fontSize: 13, fontWeight: 600, color: 'var(--primary)' }}>
                  ₹{Number(d.amount).toLocaleString()}
                </td>
                <td style={{ padding: '12px', fontSize: 12, color: 'var(--text-secondary)' }}>
                  {new Date(d.donated_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
            {(summary?.recent_donations || []).length === 0 && (
              <tr>
                <td colSpan={5} style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  No recent donations
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}