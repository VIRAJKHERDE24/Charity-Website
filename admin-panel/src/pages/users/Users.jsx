// src/pages/users/Users.jsx

import { useEffect, useState } from 'react';
import api from '../../api/axios';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import toast from 'react-hot-toast';
import { Search, Eye } from 'lucide-react';

const btnBase = {
  border: '0.5px solid var(--border-strong)',
  borderRadius: 'var(--radius)',
  background: 'transparent',
  cursor: 'pointer',
  fontSize: 13,
  padding: '7px 14px',
  color: 'var(--text-primary)',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  transition: 'background 0.15s',
};

const inputStyle = {
  border: '0.5px solid var(--border)',
  borderRadius: 'var(--radius)',
  padding: '8px 12px',
  fontSize: 13,
  background: 'var(--surface-2)',
  color: 'var(--text-primary)',
  outline: 'none',
};

export default function Users() {
  const [users,    setUsers]    = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const fetchUsers = () => {
    setLoading(true);
    api.get('/users/').then(r => {
      setUsers(r.data);
      setFiltered(r.data);
    }).catch(() => toast.error('Failed to load users.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchUsers(); }, []);

  useEffect(() => {
    let result = [...users];
    if (roleFilter !== 'all') result = result.filter(u => u.role === roleFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(u =>
        u.email?.toLowerCase().includes(q) ||
        u.first_name?.toLowerCase().includes(q) ||
        u.last_name?.toLowerCase().includes(q)
      );
    }
    setFiltered(result);
  }, [search, roleFilter, users]);

  const columns = [
    {
      key: 'name',
      label: 'User',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 34, height: 34, borderRadius: '50%',
            background: 'var(--bg-accent)',
            color: 'var(--text-accent)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 500, fontSize: 13, flexShrink: 0,
          }}>
            {row.first_name?.[0]?.toUpperCase() || '?'}
          </div>
          <div>
            <div style={{ fontWeight: 500, fontSize: 13 }}>
              {row.first_name} {row.last_name}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{row.email}</div>
          </div>
        </div>
      ),
    },
    { key: 'role',  label: 'Role',   render: (row) => <Badge status={row.role} /> },
    { key: 'phone', label: 'Phone',  render: (row) => row.phone || <span style={{ color: 'var(--text-muted)' }}>—</span> },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <Badge status={row.is_active ? 'active' : 'inactive'} />,
    },
    {
      key: 'date_joined',
      label: 'Joined',
      render: (row) => new Date(row.date_joined).toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
      }),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            style={{ ...btnBase, padding: '5px 10px', fontSize: 12 }}
            onClick={() => { setSelected(row); setDetailOpen(true); }}
          >
            <Eye size={13} /> View
          </button>
        </div>
      ),
    },
  ];

  const roleCount = (role) => users.filter(u => role === 'all' ? true : u.role === role).length;

  return (
    <div>
      {/* Summary pills */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        {[
          { label: 'All users',   value: 'all',      count: roleCount('all') },
          { label: 'Admins',      value: 'admin',    count: roleCount('admin') },
          { label: 'Donors',      value: 'donor',    count: roleCount('donor') },
          { label: 'Volunteers',  value: 'volunteer',count: roleCount('volunteer') },
        ].map(pill => (
          <button
            key={pill.value}
            onClick={() => setRoleFilter(pill.value)}
            style={{
              ...btnBase,
              background: roleFilter === pill.value ? 'var(--bg-accent)' : 'var(--surface-2)',
              color:      roleFilter === pill.value ? 'var(--text-accent)' : 'var(--text-secondary)',
              borderColor: roleFilter === pill.value ? 'var(--border-accent)' : 'var(--border)',
              fontWeight: roleFilter === pill.value ? 500 : 400,
            }}
          >
            {pill.label}
            <span style={{
              background: roleFilter === pill.value ? 'var(--fill-accent)' : 'var(--surface-1)',
              color:      roleFilter === pill.value ? 'var(--on-accent)' : 'var(--text-muted)',
              borderRadius: 20,
              fontSize: 11,
              padding: '1px 7px',
              fontWeight: 500,
            }}>
              {pill.count}
            </span>
          </button>
        ))}
      </div>

      {/* Table card */}
      <div style={{
        background: 'var(--surface-2)',
        border: '0.5px solid var(--border)',
        borderRadius: 12,
      }}>
        {/* Toolbar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 20px',
          borderBottom: '0.5px solid var(--border)',
          gap: 12,
          flexWrap: 'wrap',
        }}>
          {/* Search */}
          <div style={{ position: 'relative', flex: 1, minWidth: 200, maxWidth: 340 }}>
            <Search size={14} style={{
              position: 'absolute', left: 10, top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }} />
            <input
              placeholder="Search by name or email…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ ...inputStyle, paddingLeft: 32, width: '100%', boxSizing: 'border-box' }}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 8 }}>
            <select
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              style={{ ...inputStyle, cursor: 'pointer' }}
            >
              <option value="all">All roles</option>
              <option value="admin">Admin</option>
              <option value="donor">Donor</option>
              <option value="volunteer">Volunteer</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <Table columns={columns} data={filtered} loading={loading} />

        {/* Footer count */}
        <div style={{
          padding: '12px 20px',
          borderTop: '0.5px solid var(--border)',
          fontSize: 12,
          color: 'var(--text-muted)',
        }}>
          Showing {filtered.length} of {users.length} users
        </div>
      </div>

      {/* ── Detail Modal ─────────────────────────────────── */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title="User details"
      >
        {selected && (
          <div>
            {/* Avatar + name */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24 }}>
              <div style={{
                width: 56, height: 56, borderRadius: '50%',
                background: 'var(--bg-accent)',
                color: 'var(--text-accent)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 500, fontSize: 22, flexShrink: 0,
              }}>
                {selected.first_name?.[0]?.toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight: 500, fontSize: 17 }}>
                  {selected.first_name} {selected.last_name}
                </div>
                <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>{selected.email}</div>
                <div style={{ marginTop: 6 }}>
                  <Badge status={selected.role} />
                  {' '}
                  <Badge status={selected.is_active ? 'active' : 'inactive'} />
                </div>
              </div>
            </div>

            {/* Fields */}
            {[
              { label: 'Email',   value: selected.email },
              { label: 'Phone',   value: selected.phone || '—' },
              { label: 'Role',    value: selected.role },
              { label: 'Status',  value: selected.is_active ? 'Active' : 'Inactive' },
              { label: 'Joined',  value: new Date(selected.date_joined).toLocaleDateString('en-IN', { dateStyle: 'long' }) },
            ].map(f => (
              <div key={f.label} style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 0',
                borderBottom: '0.5px solid var(--border)',
                fontSize: 14,
              }}>
                <span style={{ color: 'var(--text-muted)' }}>{f.label}</span>
                <span style={{ fontWeight: 500 }}>{f.value}</span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
