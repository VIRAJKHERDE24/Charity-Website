// src/pages/donations/Donations.jsx

import { useEffect, useState } from 'react';
import api from '../../api/axios';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import toast from 'react-hot-toast';
import { Search, Eye, Plus } from 'lucide-react';

const btnBase = {
  border: '0.5px solid var(--border-strong)', borderRadius: 'var(--radius)',
  background: 'transparent', cursor: 'pointer', fontSize: 13,
  padding: '7px 14px', color: 'var(--text-primary)',
  display: 'inline-flex', alignItems: 'center', gap: 6,
};

const inputStyle = {
  border: '0.5px solid var(--border)', borderRadius: 'var(--radius)',
  padding: '8px 12px', fontSize: 13, background: 'var(--surface-2)',
  color: 'var(--text-primary)', outline: 'none',
  width: '100%', boxSizing: 'border-box',
};

export default function Donations() {
  const [donations, setDonations] = useState([]);
  const [filtered,  setFiltered]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected,  setSelected]  = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [offlineOpen, setOfflineOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [projects, setProjects] = useState([]);
  const [offlineForm, setOfflineForm] = useState({
    donor_name: '', donor_email: '', project: '', amount: '', currency: 'INR', message: '',
  });

  const fetchDonations = () => {
    setLoading(true);
    api.get('/donations/').then(r => {
      const data = Array.isArray(r.data) ? r.data : r.data.results || [];
      setDonations(data); setFiltered(data);
    }).catch(() => toast.error('Failed to load donations.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDonations();
    api.get('/projects/?status=active').then(r => setProjects(Array.isArray(r.data) ? r.data : r.data.results || []));
  }, []);

  useEffect(() => {
    let res = [...donations];
    if (statusFilter !== 'all') res = res.filter(d => d.status === statusFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      res = res.filter(d =>
        d.receipt_number?.toLowerCase().includes(q) ||
        d.donor_display_name?.toLowerCase().includes(q)
      );
    }
    setFiltered(res);
  }, [search, statusFilter, donations]);

  const handleOfflineSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/donations/offline/', offlineForm);
      toast.success('Offline donation recorded.');
      setOfflineOpen(false);
      setOfflineForm({ donor_name: '', donor_email: '', project: '', amount: '', currency: 'INR', message: '' });
      fetchDonations();
    } catch (err) {
      toast.error(JSON.stringify(err.response?.data) || 'Failed.');
    } finally { setSaving(false); }
  };

  const totalRaised = donations.filter(d => d.status === 'completed').reduce((s, d) => s + Number(d.amount || 0), 0);

  const columns = [
    {
      key: 'receipt', label: 'Receipt',
      render: (row) => <span style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-accent)' }}>{row.receipt_number}</span>,
    },
    {
      key: 'donor', label: 'Donor',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 500, fontSize: 13 }}>{row.donor_display_name}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{row.donation_type}</div>
        </div>
      ),
    },
    { key: 'project_title', label: 'Project', render: (row) => row.project_title || <span style={{ color: 'var(--text-muted)' }}>General Fund</span> },
    {
      key: 'amount', label: 'Amount',
      render: (row) => <span style={{ fontWeight: 500, color: row.status === 'completed' ? 'var(--text-success)' : 'var(--text-primary)' }}>
        {row.currency?.toUpperCase()} {Number(row.amount || 0).toLocaleString()}
      </span>,
    },
    { key: 'status', label: 'Status', render: (row) => <Badge status={row.status} /> },
    {
      key: 'donated_at', label: 'Date',
      render: (row) => new Date(row.donated_at).toLocaleDateString('en-IN', { dateStyle: 'medium' }),
    },
    {
      key: 'actions', label: '',
      render: (row) => (
        <button style={{ ...btnBase, padding: '5px 10px', fontSize: 12 }}
          onClick={() => { setSelected(row); setDetailOpen(true); }}>
          <Eye size={13} /> View
        </button>
      ),
    },
  ];

  return (
    <div>
      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 14, marginBottom: 24 }}>
        {[
          { label: 'Total raised',    value: `₹${totalRaised.toLocaleString()}` },
          { label: 'Total donations', value: donations.filter(d => d.status === 'completed').length },
          { label: 'Pending',         value: donations.filter(d => d.status === 'pending').length },
          { label: 'Failed',          value: donations.filter(d => d.status === 'failed').length },
        ].map(s => (
          <div key={s.label} style={{ background: 'var(--surface-1)', borderRadius: 'var(--radius)', padding: '1rem' }}>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: 24, fontWeight: 500 }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div style={{ background: 'var(--surface-2)', border: '0.5px solid var(--border)', borderRadius: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '0.5px solid var(--border)', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200, maxWidth: 320 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input placeholder="Search by receipt or donor…" value={search} onChange={e => setSearch(e.target.value)}
              style={{ ...inputStyle, paddingLeft: 32 }} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ ...inputStyle, width: 'auto', cursor: 'pointer' }}>
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
            <button style={{ ...btnBase, background: 'var(--fill-accent)', color: 'var(--on-accent)', border: 'none', fontWeight: 500 }}
              onClick={() => setOfflineOpen(true)}>
              <Plus size={15} /> Record offline
            </button>
          </div>
        </div>
        <Table columns={columns} data={filtered} loading={loading} />
        <div style={{ padding: '12px 20px', borderTop: '0.5px solid var(--border)', fontSize: 12, color: 'var(--text-muted)' }}>
          {filtered.length} of {donations.length} donations
        </div>
      </div>

      {/* Detail Modal */}
      <Modal open={detailOpen} onClose={() => setDetailOpen(false)} title="Donation details">
        {selected && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                { label: 'Receipt No',   value: selected.receipt_number },
                { label: 'Status',       value: <Badge status={selected.status} /> },
                { label: 'Donor',        value: selected.donor_display_name },
                { label: 'Project',      value: selected.project_title || 'General Fund' },
                { label: 'Amount',       value: `${selected.currency?.toUpperCase()} ${Number(selected.amount || 0).toLocaleString()}` },
                { label: 'Type',         value: selected.donation_type },
                { label: 'Date',         value: new Date(selected.donated_at).toLocaleDateString('en-IN', { dateStyle: 'long' }) },
                { label: 'Receipt sent', value: selected.receipt_sent ? 'Yes' : 'No' },
              ].map(f => (
                <div key={f.label} style={{ background: 'var(--surface-1)', borderRadius: 'var(--radius)', padding: '10px 14px' }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>{f.label}</div>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{f.value}</div>
                </div>
              ))}
            </div>
            {selected.message && (
              <div style={{ marginTop: 16, padding: '12px 16px', background: 'var(--surface-1)', borderRadius: 'var(--radius)', fontSize: 13, color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                "{selected.message}"
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Offline Donation Modal */}
      <Modal open={offlineOpen} onClose={() => setOfflineOpen(false)} title="Record offline donation">
        <form onSubmit={handleOfflineSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {[
              { key: 'donor_name',  label: 'Donor name *', required: true,  type: 'text',   full: false },
              { key: 'donor_email', label: 'Donor email',  required: false, type: 'email',  full: false },
            ].map(f => (
              <div key={f.key}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>{f.label}</label>
                <input type={f.type} required={f.required} value={offlineForm[f.key]}
                  onChange={e => setOfflineForm({ ...offlineForm, [f.key]: e.target.value })} style={inputStyle} />
              </div>
            ))}
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Amount (₹) *</label>
              <input type="number" required value={offlineForm.amount}
                onChange={e => setOfflineForm({ ...offlineForm, amount: e.target.value })} style={inputStyle} placeholder="1000" />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Currency</label>
              <select value={offlineForm.currency} onChange={e => setOfflineForm({ ...offlineForm, currency: e.target.value })} style={{ ...inputStyle, cursor: 'pointer' }}>
                <option value="INR">INR</option>
                {/* <option value="USD">USD</option>
                <option value="EUR">EUR</option> */}
              </select>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Project</label>
              <select value={offlineForm.project} onChange={e => setOfflineForm({ ...offlineForm, project: e.target.value })} style={{ ...inputStyle, cursor: 'pointer' }}>
                {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Message</label>
              <textarea rows={3} value={offlineForm.message}
                onChange={e => setOfflineForm({ ...offlineForm, message: e.target.value })}
                style={{ ...inputStyle, resize: 'vertical' }} placeholder="Optional note" />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24 }}>
            <button type="button" style={btnBase} onClick={() => setOfflineOpen(false)}>Cancel</button>
            <button type="submit" disabled={saving} style={{ ...btnBase, background: 'var(--fill-accent)', color: 'var(--on-accent)', border: 'none', fontWeight: 500, padding: '8px 20px' }}>
              {saving ? 'Saving…' : 'Record donation'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}