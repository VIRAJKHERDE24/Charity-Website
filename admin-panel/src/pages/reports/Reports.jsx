// src/pages/reports/Reports.jsx

import { useEffect, useState } from 'react';
import api from '../../api/axios';
import { Download, RefreshCw } from 'lucide-react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList,
} from 'recharts';

const btnBase = {
  border: '0.5px solid var(--border-strong)', borderRadius: 'var(--radius)',
  background: 'transparent', cursor: 'pointer', fontSize: 13,
  padding: '7px 14px', color: 'var(--text-primary)',
  display: 'inline-flex', alignItems: 'center', gap: 6,
};

const COLORS = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

// Role colors — consistent with Dashboard
const ROLE_COLORS = {
  Admin:     '#e84393',
  Donor:     '#2980b9',
  Volunteer: '#27ae60',
};

const UsersTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: '#1a1a2e', color: '#fff', padding: '10px 14px', borderRadius: 8, fontSize: 13 }}>
        <div style={{ fontWeight: 700, marginBottom: 4 }}>{payload[0].payload.role}</div>
        <div style={{ color: payload[0].payload.color }}>{payload[0].value} users</div>
      </div>
    );
  }
  return null;
};

const Card = ({ title, children }) => (
  <div style={{ background: 'var(--surface-2)', border: '0.5px solid var(--border)', borderRadius: 12, padding: '20px 24px' }}>
    <h3 style={{ fontSize: 14, fontWeight: 500, marginBottom: 20, color: 'var(--text-secondary)' }}>{title}</h3>
    {children}
  </div>
);

export default function Reports() {
  const [donations,     setDonations]     = useState(null);
  const [volunteers,    setVolunteers]    = useState(null);
  const [projects,      setProjects]      = useState(null);
  const [beneficiaries, setBeneficiaries] = useState(null);
  const [usersByRole,   setUsersByRole]   = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [start, setStart] = useState('');
  const [end,   setEnd]   = useState('');

  const inputStyle = {
    border: '0.5px solid var(--border)', borderRadius: 'var(--radius)',
    padding: '7px 10px', fontSize: 13, background: 'var(--surface-2)',
    color: 'var(--text-primary)', outline: 'none',
  };

  const fetchReports = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (start) params.set('start', start);
    if (end)   params.set('end', end);
    const q = params.toString() ? `?${params}` : '';

    Promise.all([
      api.get(`/reports/donations/${q}`),
      api.get(`/reports/volunteers/${q}`),
      api.get('/reports/projects/'),
      api.get('/reports/beneficiaries/'),
      api.get('/users/'),
    ]).then(([d, v, p, b, u]) => {
      setDonations(d.data);
      setVolunteers(v.data);
      setProjects(p.data);
      setBeneficiaries(b.data);

      // Build users by role
      const allUsers = Array.isArray(u.data) ? u.data : u.data.results || [];
      const roleMap  = { admin: 0, donor: 0, volunteer: 0 };
      allUsers.forEach(user => {
        const r = user.role?.toLowerCase();
        if (r in roleMap) roleMap[r]++;
      });
      setUsersByRole([
        { role: 'Admin',     count: roleMap.admin,     color: ROLE_COLORS.Admin },
        { role: 'Donor',     count: roleMap.donor,     color: ROLE_COLORS.Donor },
        { role: 'Volunteer', count: roleMap.volunteer, color: ROLE_COLORS.Volunteer },
      ]);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchReports(); }, []);

  const handleExport = async (type) => {
    const params = new URLSearchParams({ type });
    if (start) params.set('start', start);
    if (end)   params.set('end', end);
    try {
      const res = await api.get(`/reports/export/?${params}`, { responseType: 'blob' });
      const url  = URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href     = url;
      link.download = `${type}_report.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch { alert('Export failed.'); }
  };

  if (loading) {
    return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading reports…</div>;
  }

  const totalUsers = usersByRole.reduce((s, u) => s + u.count, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* Filters + export */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', background: 'var(--surface-2)', border: '0.5px solid var(--border)', borderRadius: 12, padding: '16px 20px' }}>
        <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>Date range</span>
        <input type="date" value={start} onChange={e => setStart(e.target.value)} style={inputStyle} />
        <span style={{ color: 'var(--text-muted)' }}>to</span>
        <input type="date" value={end}   onChange={e => setEnd(e.target.value)}   style={inputStyle} />
        <button style={{ ...btnBase, color: 'var(--text-accent)', borderColor: 'var(--border-accent)' }} onClick={fetchReports}>
          <RefreshCw size={14} /> Apply
        </button>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['donations', 'volunteers', 'projects', 'beneficiaries'].map(type => (
            <button key={type} style={btnBase} onClick={() => handleExport(type)}>
              <Download size={13} /> {type.charAt(0).toUpperCase() + type.slice(1)} CSV
            </button>
          ))}
        </div>
      </div>

      {/* Summary stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 14 }}>
        {[
          { label: 'Total raised',         value: `₹${Number(donations?.total_raised || 0).toLocaleString()}` },
          { label: 'Total donations',      value: donations?.total_donations ?? 0 },
          { label: 'Avg donation',         value: `₹${Number(donations?.average_donation || 0).toLocaleString()}` },
          { label: 'Active volunteers',    value: volunteers?.active_volunteers ?? 0 },
          { label: 'Hours approved',       value: `${volunteers?.total_hours_approved ?? 0}h` },
          { label: 'Active projects',      value: projects?.active_projects ?? 0 },
          { label: 'Total beneficiaries',  value: beneficiaries?.total_beneficiaries ?? 0 },
          { label: 'Active beneficiaries', value: beneficiaries?.active_count ?? 0 },
          { label: 'Total users',          value: totalUsers },
        ].map(s => (
          <div key={s.label} style={{ background: 'var(--surface-1)', borderRadius: 'var(--radius)', padding: '1rem' }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>{s.label}</div>
            <div style={{ fontSize: 22, fontWeight: 500 }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Charts row 1 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

        {/* Monthly donation trend — unchanged */}
        <Card title="Monthly donation trend">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={donations?.by_month || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={v => `₹${Number(v).toLocaleString()}`} />
              <Line type="monotone" dataKey="total" stroke="#4F46E5" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Users by Role — REPLACED */}
        <Card title="Users by Role">
          {/* Legend */}
          <div style={{ display: 'flex', gap: 16, marginBottom: 16, marginTop: -8 }}>
            {usersByRole.map(u => (
              <div key={u.role} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: u.color }} />
                <span style={{ color: 'var(--text-secondary)' }}>{u.role} ({u.count})</span>
              </div>
            ))}
          </div>

          <ResponsiveContainer width="100%" height={180}>
            <BarChart
              data={usersByRole}
              margin={{ top: 24, right: 10, left: 0, bottom: 0 }}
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
                {usersByRole.map((entry, i) => (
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

          {/* Pills */}
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            {usersByRole.map(u => (
              <div key={u.role} style={{
                flex: 1, textAlign: 'center', padding: '8px',
                background: `${u.color}12`, borderRadius: 8,
                border: `1px solid ${u.color}30`,
              }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: u.color }}>{u.count}</div>
                <div style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: 1 }}>{u.role}s</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                  {totalUsers > 0 ? Math.round((u.count / totalUsers) * 100) : 0}%
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Charts row 2 — unchanged */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <Card title="Beneficiaries by status">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={beneficiaries?.by_status || []}
                dataKey="count"
                nameKey="status"
                cx="50%" cy="50%"
                outerRadius={80}
                label={({ status, percent }) => `${status} ${Math.round(percent * 100)}%`}
              >
                {(beneficiaries?.by_status || []).map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Hours by project">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={(volunteers?.hours_by_project || []).slice(0, 6)} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis dataKey="project__title" type="category" tick={{ fontSize: 11 }} width={100} />
              <Tooltip formatter={v => `${v}h`} />
              <Bar dataKey="total_hours" fill="#10B981" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Tables — unchanged */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <Card title="Top donors">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '0.5px solid var(--border)' }}>
                {['Donor', 'Donations', 'Total'].map(h => (
                  <th key={h} style={{ padding: '8px 0', textAlign: 'left', fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(donations?.top_donors || []).map((d, i) => (
                <tr key={i} style={{ borderBottom: '0.5px solid var(--border)' }}>
                  <td style={{ padding: '10px 0' }}>
                    <div style={{ fontWeight: 500 }}>{d.donor__first_name} {d.donor__last_name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{d.donor__email}</div>
                  </td>
                  <td style={{ padding: '10px 0', color: 'var(--text-secondary)' }}>{d.count}</td>
                  <td style={{ padding: '10px 0', fontWeight: 500, color: 'var(--text-accent)' }}>
                    ₹{Number(d.total || 0).toLocaleString()}
                  </td>
                </tr>
              ))}
              {(donations?.top_donors || []).length === 0 && (
                <tr><td colSpan={3} style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>No data</td></tr>
              )}
            </tbody>
          </table>
        </Card>

        <Card title="Project funding progress">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {(projects?.progress_summary || []).slice(0, 5).map((p, i) => (
              <div key={i}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 500 }}>{p.title}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.progress_percentage}%</span>
                </div>
                <div style={{ background: 'var(--surface-1)', borderRadius: 4, height: 6, overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min(100, p.progress_percentage)}%`, height: '100%', background: COLORS[i % COLORS.length], borderRadius: 4 }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>₹{Number(p.raised_amount || 0).toLocaleString()} raised</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Goal: ₹{Number(p.goal_amount || 0).toLocaleString()}</span>
                </div>
              </div>
            ))}
            {(projects?.progress_summary || []).length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>No projects</div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}