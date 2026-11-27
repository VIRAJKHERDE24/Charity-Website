// src/pages/volunteers/Volunteers.jsx

import { useEffect, useState } from 'react';
import api from '../../api/axios';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import toast from 'react-hot-toast';
import { Search, Eye, ShieldCheck, UserX, Clock, Users } from 'lucide-react';

const btnBase = {
  border: '0.5px solid var(--border-strong)', borderRadius: 'var(--radius)',
  background: 'transparent', cursor: 'pointer', fontSize: 13,
  padding: '7px 14px', color: 'var(--text-primary)',
  display: 'inline-flex', alignItems: 'center', gap: 6,
};

const inputStyle = {
  border: '0.5px solid var(--border)', borderRadius: 'var(--radius)',
  padding: '8px 12px', fontSize: 13, background: 'var(--surface-2)',
  color: 'var(--text-primary)', outline: 'none', width: '100%', boxSizing: 'border-box',
};

const EMPTY_ASSIGNMENT = { volunteer: '', project: '', role: '' };
const todayStr = () => new Date().toISOString().slice(0, 10);
const EMPTY_HOURS_LOG = (volunteerId) => ({
  volunteer: volunteerId, project: '', date: todayStr(), hours: '', description: '',
});

export default function Volunteers() {
  const [volunteers, setVolunteers] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [hours, setHours] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [assignment, setAssignment] = useState(EMPTY_ASSIGNMENT);
  const [loadingHours, setLoadingHours] = useState(false);
  const [loadingAssignments, setLoadingAssignments] = useState(false);
  const [tab, setTab] = useState('volunteers');

  // Hours tab status filter — mirrors the volunteers tab pattern, backed by
  // the ?status= query param the backend already supports (previously unused).
  const [hoursStatusFilter, setHoursStatusFilter] = useState('all');

  // Tracks which specific hours row is mid-request, so a fast double-click
  // on Approve/Reject can't fire two requests against the same row.
  const [actioningHoursId, setActioningHoursId] = useState(null);
  const [actioningAssignmentId, setActioningAssignmentId] = useState(null);

  const [logHoursOpen, setLogHoursOpen] = useState(false);
  const [loggingHours, setLoggingHours] = useState(false);
  const [hoursForm, setHoursForm] = useState(EMPTY_HOURS_LOG(''));

  const fetchVolunteers = () => {
    setLoading(true);
    api.get('/volunteers/')
      .then(r => {
        const data = Array.isArray(r.data) ? r.data : r.data.results || [];
        setVolunteers(data);
        setFiltered(data);
      })
      .catch(() => toast.error('Failed to load volunteers.'))
      .finally(() => setLoading(false));
  };

  const fetchHours = (statusValue = hoursStatusFilter) => {
    setLoadingHours(true);
    const params = statusValue !== 'all' ? { status: statusValue } : {};
    api.get('/hours/', { params })
      .then(r => setHours(Array.isArray(r.data) ? r.data : r.data.results || []))
      .catch(() => toast.error('Failed to load hours.'))
      .finally(() => setLoadingHours(false));
  };

  const fetchAssignments = () => {
    setLoadingAssignments(true);
    api.get('/assignments/')
      .then(r => setAssignments(Array.isArray(r.data) ? r.data : r.data.results || []))
      .catch(() => toast.error('Failed to load assignments.'))
      .finally(() => setLoadingAssignments(false));
  };

  useEffect(() => {
    fetchVolunteers();
    fetchHours('all');
    fetchAssignments();

    api.get('/projects/')
      .then(res => setProjects(Array.isArray(res.data) ? res.data : res.data.results || []))
      .catch(() => toast.error('Failed to load projects.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchHours(hoursStatusFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoursStatusFilter]);

  useEffect(() => {
    let res = [...volunteers];
    if (statusFilter !== 'all') res = res.filter(v => v.status === statusFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      res = res.filter(v => v.full_name?.toLowerCase().includes(q) || v.email?.toLowerCase().includes(q));
    }
    setFiltered(res);
  }, [search, statusFilter, volunteers]);

  const handleApprove = async (vol) => {
    try {
      await api.post(`/volunteers/${vol.id}/approve/`);
      toast.success(`${vol.full_name} approved.`);
      fetchVolunteers();
    } catch {
      toast.error('Failed.');
    }
  };

  const handleDeactivate = async (vol) => {
    try {
      await api.post(`/volunteers/${vol.id}/deactivate/`);
      toast.success(`${vol.full_name} deactivated.`);
      fetchVolunteers();
    } catch {
      toast.error('Failed.');
    }
  };

  const handleActivate = async (vol) => {
    try {
      await api.post(`/volunteers/${vol.id}/activate/`);
      toast.success(`${vol.full_name} activated.`);
      fetchVolunteers();
    } catch {
      toast.error('Activation failed.');
    }
  };

  const handleAssign = async () => {
    if (!assignment.project) {
      toast.error('Please select a project.');
      return;
    }
    if (!assignment.role.trim()) {
      toast.error('Please enter a role.');
      return;
    }

    try {
      setAssigning(true);
      await api.post('/assignments/', assignment);
      toast.success('Volunteer assigned successfully.');
      setAssignOpen(false);
      setAssignment(EMPTY_ASSIGNMENT);
      fetchVolunteers();
      fetchAssignments();
    } catch (err) {
      toast.error(
        err.response?.data?.detail ||
        JSON.stringify(err.response?.data) ||
        'Assignment failed.'
      );
    } finally {
      setAssigning(false);
    }
  };

  const handleAssignmentAction = async (a, action) => {
    if (actioningAssignmentId) return; // a request for some row is already in flight
    setActioningAssignmentId(a.id);
    try {
      await api.post(`/assignments/${a.id}/${action}/`);
      toast.success(action === 'approve' ? 'Assignment approved.' : 'Assignment withdrawn.');
      fetchAssignments();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed.');
    } finally {
      setActioningAssignmentId(null);
    }
  };

  const handleHoursAction = async (h, action) => {
    if (actioningHoursId) return; // a request for some row is already in flight

    if (action === 'reject') {
      const confirmed = window.confirm(
        `Reject ${h.hours}h logged by ${h.volunteer_name || 'this volunteer'} for ${h.project_title || 'this project'}? This cannot be undone from here.`
      );
      if (!confirmed) return;
    }

    setActioningHoursId(h.id);
    try {
      await api.post(`/hours/${h.id}/${action}/`);
      toast.success(`Hours ${action === 'approve' ? 'approved' : 'rejected'}.`);
      fetchHours();
      fetchVolunteers(); // total_hours may have changed
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed.');
    } finally {
      setActioningHoursId(null);
    }
  };

  const openAssignModal = (row) => {
    setAssignment({ volunteer: row.id, project: '', role: '' });
    setAssignOpen(true);
  };

  const closeAssignModal = () => {
    setAssignOpen(false);
    setAssignment(EMPTY_ASSIGNMENT);
  };

  const openLogHoursModal = (row) => {
    setHoursForm(EMPTY_HOURS_LOG(row.id));
    setLogHoursOpen(true);
  };

  const closeLogHoursModal = () => {
    setLogHoursOpen(false);
    setHoursForm(EMPTY_HOURS_LOG(''));
  };

  const handleLogHours = async () => {
    if (!hoursForm.project) {
      toast.error('Please select a project.');
      return;
    }
    const hoursNum = Number(hoursForm.hours);
    if (!hoursForm.hours || isNaN(hoursNum) || hoursNum <= 0) {
      toast.error('Enter a valid number of hours (greater than 0).');
      return;
    }
    if (hoursNum > 24) {
      toast.error('Cannot log more than 24 hours at once.');
      return;
    }
    if (!hoursForm.date) {
      toast.error('Please select a date.');
      return;
    }
    if (hoursForm.date > todayStr()) {
      toast.error('Cannot log hours for a future date.');
      return;
    }

    try {
      setLoggingHours(true);
      await api.post('/hours/', {
        volunteer: hoursForm.volunteer,
        project: hoursForm.project,
        date: hoursForm.date,
        hours: hoursNum,
        description: hoursForm.description,
      });
      toast.success('Hours logged. Awaiting approval.');
      closeLogHoursModal();
      fetchHours();
    } catch (err) {
      const data = err.response?.data;
      toast.error(
        (data && (data.detail || Object.values(data)[0]?.[0])) ||
        'Failed to log hours.'
      );
    } finally {
      setLoggingHours(false);
    }
  };

  const volColumns = [
    {
      key: 'name', label: 'Volunteer',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--bg-pro)', color: 'var(--text-pro)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 500, fontSize: 13, flexShrink: 0 }}>
            {row.full_name?.[0]?.toUpperCase() || '?'}
          </div>
          <div>
            <div style={{ fontWeight: 500, fontSize: 13 }}>{row.full_name}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{row.email}</div>
          </div>
        </div>
      ),
    },
    { key: 'status', label: 'Status', render: (row) => <Badge status={row.status} /> },
    { key: 'total_hours', label: 'Hours', render: (row) => `${row.total_hours ?? 0}h` },
    { key: 'skills', label: 'Skills', render: (row) => <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{row.skills || '—'}</span> },
    { key: 'city', label: 'City', render: (row) => row.city || '—' },
    {
      key: 'actions', label: '',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            style={{ ...btnBase, padding: '5px 10px', fontSize: 12 }}
            aria-label="View profile"
            onClick={() => { setSelected(row); setDetailOpen(true); }}
          >
            <Eye size={13} />
          </button>

          <button
            style={{ ...btnBase, padding: '5px 10px', fontSize: 12, color: 'var(--text-accent)' }}
            onClick={() => openAssignModal(row)}
          >
            Assign
          </button>

          <button
            style={{ ...btnBase, padding: '5px 10px', fontSize: 12, color: 'var(--text-accent)' }}
            onClick={() => openLogHoursModal(row)}
          >
            <Clock size={13} /> Log Hours
          </button>

          {row.status === 'pending' && (
            <button
              style={{ ...btnBase, padding: '5px 10px', fontSize: 12, color: 'var(--text-success)', borderColor: 'var(--border-success)' }}
              onClick={() => handleApprove(row)}
            >
              <ShieldCheck size={13} /> Approve
            </button>
          )}

          {row.status === 'active' && (
            <button
              style={{ ...btnBase, padding: '5px 10px', fontSize: 12, color: 'var(--text-danger)', borderColor: 'var(--border-danger)' }}
              onClick={() => handleDeactivate(row)}
            >
              <UserX size={13} /> Deactivate
            </button>
          )}

          {row.status === 'inactive' && (
            <button
              style={{ ...btnBase, padding: '5px 10px', fontSize: 12, color: 'var(--text-success)', borderColor: 'var(--border-success)' }}
              onClick={() => handleActivate(row)}
            >
              <ShieldCheck size={13} /> Activate
            </button>
          )}
        </div>
      ),
    },
  ];

  const hoursColumns = [
    { key: 'volunteer_name', label: 'Volunteer', render: (row) => row.volunteer_name || '—' },
    { key: 'project_title', label: 'Project', render: (row) => row.project_title || '—' },
    { key: 'date', label: 'Date', render: (row) => new Date(row.date).toLocaleDateString('en-IN', { dateStyle: 'medium' }) },
    { key: 'hours', label: 'Hours', render: (row) => `${row.hours}h` },
    { key: 'status', label: 'Status', render: (row) => <Badge status={row.status} /> },
    {
      key: 'actions', label: '',
      render: (row) => row.status === 'pending' ? (
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            style={{ ...btnBase, padding: '5px 10px', fontSize: 12, color: 'var(--text-success)', borderColor: 'var(--border-success)' }}
            disabled={actioningHoursId === row.id}
            onClick={() => handleHoursAction(row, 'approve')}
          >
            {actioningHoursId === row.id ? '...' : 'Approve'}
          </button>
          <button
            style={{ ...btnBase, padding: '5px 10px', fontSize: 12, color: 'var(--text-danger)', borderColor: 'var(--border-danger)' }}
            disabled={actioningHoursId === row.id}
            onClick={() => handleHoursAction(row, 'reject')}
          >
            {actioningHoursId === row.id ? '...' : 'Reject'}
          </button>
        </div>
      ) : null,
    },
  ];

  const assignmentColumns = [
    { key: 'volunteer_name', label: 'Volunteer', render: (row) => row.volunteer_name || '—' },
    { key: 'project_title', label: 'Project', render: (row) => row.project_title || '—' },
    { key: 'role', label: 'Role', render: (row) => row.role || '—' },
    { key: 'status', label: 'Status', render: (row) => <Badge status={row.status} /> },
    {
      key: 'joined_at', label: 'Created',
      render: (row) => row.joined_at ? new Date(row.joined_at).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : '—',
    },
    {
      key: 'actions', label: '',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6 }}>
          {row.status === 'pending' && (
            <button
              style={{ ...btnBase, padding: '5px 10px', fontSize: 12, color: 'var(--text-success)', borderColor: 'var(--border-success)' }}
              disabled={actioningAssignmentId === row.id}
              onClick={() => handleAssignmentAction(row, 'approve')}
            >
              <ShieldCheck size={13} /> {actioningAssignmentId === row.id ? '...' : 'Approve'}
            </button>
          )}
          {(row.status === 'pending' || row.status === 'active') && (
            <button
              style={{ ...btnBase, padding: '5px 10px', fontSize: 12, color: 'var(--text-danger)', borderColor: 'var(--border-danger)' }}
              disabled={actioningAssignmentId === row.id}
              onClick={() => handleAssignmentAction(row, 'withdraw')}
            >
              <UserX size={13} /> {actioningAssignmentId === row.id ? '...' : 'Withdraw'}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 20, borderBottom: '0.5px solid var(--border)' }}>
        {[
          { key: 'volunteers', label: `Volunteers (${volunteers.length})` },
          { key: 'assignments', label: `Assignments (${assignments.length})` },
          { key: 'hours', label: `Hours log (${hours.length})` },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              ...btnBase,
              border: 'none',
              borderBottom: tab === t.key ? '2px solid var(--fill-accent)' : '2px solid transparent',
              borderRadius: 0,
              padding: '10px 20px',
              color: tab === t.key ? 'var(--text-accent)' : 'var(--text-secondary)',
              fontWeight: tab === t.key ? 500 : 400,
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'volunteers' && (
        <div style={{ background: 'var(--surface-2)', border: '0.5px solid var(--border)', borderRadius: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '0.5px solid var(--border)', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 200, maxWidth: 320 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                placeholder="Search volunteers…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ ...inputStyle, paddingLeft: 32 }}
              />
            </div>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ ...inputStyle, width: 'auto', cursor: 'pointer' }}>
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <Table columns={volColumns} data={filtered} loading={loading} />
          <div style={{ padding: '12px 20px', borderTop: '0.5px solid var(--border)', fontSize: 12, color: 'var(--text-muted)' }}>
            {filtered.length} of {volunteers.length} volunteers
          </div>
        </div>
      )}

      {tab === 'assignments' && (
        <div style={{ background: 'var(--surface-2)', border: '0.5px solid var(--border)', borderRadius: 12 }}>
          <div style={{ padding: '16px 20px', borderBottom: '0.5px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={15} color="var(--text-muted)" />
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              {assignments.filter(a => a.status === 'pending').length} assignments pending approval
            </span>
          </div>
          <Table columns={assignmentColumns} data={assignments} loading={loadingAssignments} />
          {!loadingAssignments && assignments.length === 0 && (
            <div style={{ padding: '24px 20px', fontSize: 13, color: 'var(--text-muted)', textAlign: 'center' }}>
              No assignments yet. Use "Assign" on a volunteer to create one.
            </div>
          )}
        </div>
      )}

      {tab === 'hours' && (
        <div style={{ background: 'var(--surface-2)', border: '0.5px solid var(--border)', borderRadius: 12 }}>
          <div style={{ padding: '16px 20px', borderBottom: '0.5px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={15} color="var(--text-muted)" />
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                {hours.filter(h => h.status === 'pending').length} entries pending approval
              </span>
            </div>
            <select
              value={hoursStatusFilter}
              onChange={e => setHoursStatusFilter(e.target.value)}
              style={{ ...inputStyle, width: 'auto', cursor: 'pointer' }}
            >
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <Table columns={hoursColumns} data={hours} loading={loadingHours} />
        </div>
      )}

      {/* Assign modal */}
      <Modal open={assignOpen} onClose={closeAssignModal} title="Assign Volunteer">
        <div style={{ display: 'grid', gap: 18 }}>
          <div>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>Project</label>
            <select
              value={assignment.project}
              onChange={(e) => setAssignment({ ...assignment, project: e.target.value ? Number(e.target.value) : '' })}
              style={inputStyle}
            >
              <option value="">Select Project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>{project.title}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>Role</label>
            <input
              type="text"
              placeholder="Volunteer role"
              value={assignment.role}
              onChange={(e) => setAssignment({ ...assignment, role: e.target.value })}
              style={inputStyle}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button style={btnBase} onClick={closeAssignModal}>Cancel</button>
            <button
              style={{ ...btnBase, background: 'var(--fill-accent)', color: '#020202', border: 'none' }}
              disabled={assigning}
              onClick={handleAssign}
            >
              {assigning ? 'Assigning...' : 'Assign Volunteer'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Log Hours modal */}
      <Modal open={logHoursOpen} onClose={closeLogHoursModal} title="Log Volunteer Hours">
        <div style={{ display: 'grid', gap: 18 }}>
          <div>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>Project</label>
            <select
              value={hoursForm.project}
              onChange={(e) => setHoursForm({ ...hoursForm, project: e.target.value ? Number(e.target.value) : '' })}
              style={inputStyle}
            >
              <option value="">Select Project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>{project.title}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>Date</label>
              <input
                type="date"
                max={todayStr()}
                value={hoursForm.date}
                onChange={(e) => setHoursForm({ ...hoursForm, date: e.target.value })}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>Hours</label>
              <input
                type="number"
                min="0.5"
                max="24"
                step="0.5"
                placeholder="e.g. 3.5"
                value={hoursForm.hours}
                onChange={(e) => setHoursForm({ ...hoursForm, hours: e.target.value })}
                style={inputStyle}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>Description (optional)</label>
            <textarea
              rows={3}
              placeholder="What did they work on?"
              value={hoursForm.description}
              onChange={(e) => setHoursForm({ ...hoursForm, description: e.target.value })}
              style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button style={btnBase} onClick={closeLogHoursModal}>Cancel</button>
            <button
              style={{ ...btnBase, background: 'var(--fill-accent)', color: '#201f1f', border: 'none' }}
              disabled={loggingHours}
              onClick={handleLogHours}
            >
              {loggingHours ? 'Logging...' : 'Log Hours'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Detail modal */}
      <Modal open={detailOpen} onClose={() => setDetailOpen(false)} title="Volunteer profile">
        {selected && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
              <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'var(--bg-pro)', color: 'var(--text-pro)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 500, fontSize: 20 }}>
                {selected.full_name?.[0]?.toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight: 500, fontSize: 17 }}>{selected.full_name}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>{selected.email}</div>
                <div style={{ marginTop: 6 }}><Badge status={selected.status} /></div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
              {[
                { label: 'Total hours', value: `${selected.total_hours ?? 0}h` },
                { label: 'City', value: selected.city || '—' },
                { label: 'Skills', value: selected.skills || '—' },
                { label: 'Availability', value: selected.availability || '—' },
              ].map(f => (
                <div key={f.label} style={{ background: 'var(--surface-1)', borderRadius: 'var(--radius)', padding: '10px 14px' }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>{f.label}</div>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{f.value}</div>
                </div>
              ))}
            </div>

            {selected.bio && (
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{selected.bio}</p>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: 16, justifyContent: 'flex-end' }}>
              {selected.status === 'pending' && (
                <button
                  style={{ ...btnBase, color: 'var(--text-success)', borderColor: 'var(--border-success)', padding: '8px 18px' }}
                  onClick={() => { handleApprove(selected); setDetailOpen(false); }}
                >
                  <ShieldCheck size={14} /> Approve
                </button>
              )}
              {selected.status === 'active' && (
                <button
                  style={{ ...btnBase, color: 'var(--text-danger)', borderColor: 'var(--border-danger)', padding: '8px 18px' }}
                  onClick={() => { handleDeactivate(selected); setDetailOpen(false); }}
                >
                  <UserX size={14} /> Deactivate
                </button>
              )}
              {selected.status === 'inactive' && (
                <button
                  style={{ ...btnBase, color: 'var(--text-success)', borderColor: 'var(--border-success)', padding: '8px 18px' }}
                  onClick={() => { handleActivate(selected); setDetailOpen(false); }}
                >
                  <ShieldCheck size={14} /> Activate
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
