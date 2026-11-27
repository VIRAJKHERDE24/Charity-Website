// src/pages/projects/Projects.jsx

import { useEffect, useState, useRef } from 'react';
import api from '../../api/axios';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import toast from 'react-hot-toast';
import { Plus, Search, Eye, Pencil, Trash2, Upload, X } from 'lucide-react';

const btnBase = {
  border: '0.5px solid var(--border-strong)', borderRadius: 'var(--radius)',
  background: 'transparent', cursor: 'pointer', fontSize: 13,
  padding: '7px 14px', color: 'var(--text-primary)',
  display: 'inline-flex', alignItems: 'center', gap: 6,
  transition: 'background 0.15s',
};

const inputStyle = {
  border: '0.5px solid var(--border)', borderRadius: 'var(--radius)',
  padding: '8px 12px', fontSize: 13, background: 'var(--surface-2)',
  color: 'var(--text-primary)', outline: 'none',
  width: '100%', boxSizing: 'border-box',
};

const EMPTY_FORM = {
  title: '', short_description: '', description: '',
  goal_amount: '', start_date: '', end_date: '',
  city: '', country: '', status: 'draft',
};

export default function Projects() {
  const [projects,    setProjects]    = useState([]);
  const [filtered,    setFiltered]    = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [search,      setSearch]      = useState('');
  const [statusFilter,setStatusFilter]= useState('all');
  const [selected,    setSelected]    = useState(null);
  const [detailOpen,  setDetailOpen]  = useState(false);
  const [formOpen,    setFormOpen]    = useState(false);
  const [editMode,    setEditMode]    = useState(false);
  const [saving,      setSaving]      = useState(false);
  const [form,        setForm]        = useState(EMPTY_FORM);

  // Image state
  const [imageFile,     setImageFile]     = useState(null);
  const [imagePreview,  setImagePreview]  = useState('');
  const [existingImage, setExistingImage] = useState('');
  const fileInputRef = useRef();

  const fetchProjects = () => {
    setLoading(true);
    api.get('/projects/').then(r => {
      const data = Array.isArray(r.data) ? r.data : r.data.results || [];
      setProjects(data); setFiltered(data);
    }).catch(() => toast.error('Failed to load projects.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchProjects(); }, []);

  useEffect(() => {
    let res = [...projects];
    if (statusFilter !== 'all') res = res.filter(p => p.status === statusFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      res = res.filter(p =>
        p.title?.toLowerCase().includes(q) ||
        p.city?.toLowerCase().includes(q) ||
        p.country?.toLowerCase().includes(q)
      );
    }
    setFiltered(res);
  }, [search, statusFilter, projects]);

  const openCreate = () => {
    setEditMode(false);
    setForm(EMPTY_FORM);
    setImageFile(null);
    setImagePreview('');
    setExistingImage('');
    setFormOpen(true);
  };

  const openEdit = (project) => {
    setEditMode(true);
    setSelected(project);
    setForm({
      title:             project.title || '',
      short_description: project.short_description || '',
      description:       project.description || '',
      goal_amount:       project.goal_amount || '',
      start_date:        project.start_date || '',
      end_date:          project.end_date || '',
      city:              project.city || '',
      country:           project.country || '',
      status:            project.status || 'draft',
    });
    setImageFile(null);
    setImagePreview('');
    setExistingImage(project.cover_image || '');
    setFormOpen(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5 MB.');
      return;
    }
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file.');
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview('');
    setExistingImage('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let response;

      if (imageFile) {
        // Use FormData when image is included
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => { if (v !== '') fd.append(k, v); });
        fd.append('cover_image', imageFile);

        const config = { headers: { 'Content-Type': 'multipart/form-data' } };
        if (editMode) {
          response = await api.patch(`/projects/${selected.id}/`, fd, config);
        } else {
          response = await api.post('/projects/', fd, config);
        }
      } else {
        // Plain JSON when no image
        const payload = { ...form };
        if (!payload.end_date) delete payload.end_date;
        if (editMode) {
          response = await api.patch(`/projects/${selected.id}/`, payload);
        } else {
          response = await api.post('/projects/', payload);
        }
      }

      toast.success(editMode ? 'Project updated.' : 'Project created.');
      setFormOpen(false);
      fetchProjects();
    } catch (err) {
      const d = err.response?.data;
      toast.error(typeof d === 'object' ? JSON.stringify(d) : 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (project) => {
    if (!window.confirm(`Delete "${project.title}"?`)) return;
    try {
      await api.delete(`/projects/${project.id}/`);
      toast.success('Project deleted.');
      fetchProjects();
    } catch { toast.error('Delete failed.'); }
  };

  const coverDisplay = imagePreview || existingImage;

  const columns = [
    {
      key: 'title', label: 'Project',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Mini cover thumbnail */}
          <div style={{ width: 40, height: 32, borderRadius: 6, overflow: 'hidden', flexShrink: 0, background: 'var(--surface-1)' }}>
            {row.cover_image ? (
              <img src={row.cover_image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, var(--fill-accent), #a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>
                🎯
              </div>
            )}
          </div>
          <div>
            <div style={{ fontWeight: 500, fontSize: 13 }}>{row.title}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {row.city}{row.country ? `, ${row.country}` : ''}
            </div>
          </div>
        </div>
      ),
    },
    { key: 'status', label: 'Status', render: (row) => <Badge status={row.status} /> },
    { key: 'goal_amount', label: 'Goal', render: (row) => `₹${Number(row.goal_amount || 0).toLocaleString()}` },
    { key: 'raised_amount', label: 'Raised', render: (row) => `₹${Number(row.raised_amount || 0).toLocaleString()}` },
    {
      key: 'progress', label: 'Progress',
      render: (row) => {
        const pct = Number(row.progress_percentage || 0);
        return (
          <div style={{ width: 120 }}>
            <div style={{ height: 8, background: '#eceff3', borderRadius: 20, overflow: 'hidden', marginBottom: 4 }}>
              <div style={{ width: `${Math.min(pct, 100)}%`, height: '100%', background: '#22c55e', transition: '0.3s' }} />
            </div>
            <div style={{ fontSize: 12, color: '#64748b', textAlign: 'center' }}>{pct.toFixed(1)}%</div>
          </div>
        );
      },
    },
    {
      key: 'end_date', label: 'End date',
      render: (row) => row.end_date ? new Date(row.end_date).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : '—',
    },
    {
      key: 'actions', label: '',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button style={{ ...btnBase, padding: '5px 10px', fontSize: 12 }} onClick={() => { setSelected(row); setDetailOpen(true); }}>
            <Eye size={13} /> View
          </button>
          <button style={{ ...btnBase, padding: '5px 10px', fontSize: 12 }} onClick={() => openEdit(row)}>
            <Pencil size={13} /> Edit
          </button>
          <button style={{ ...btnBase, padding: '5px 10px', fontSize: 12, color: 'var(--text-danger)', borderColor: 'var(--border-danger)' }} onClick={() => handleDelete(row)}>
            <Trash2 size={13} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div style={{ background: 'var(--surface-2)', border: '0.5px solid var(--border)', borderRadius: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '0.5px solid var(--border)', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200, maxWidth: 320 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input placeholder="Search projects…" value={search} onChange={e => setSearch(e.target.value)} style={{ ...inputStyle, paddingLeft: 32 }} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ ...inputStyle, width: 'auto', cursor: 'pointer' }}>
              <option value="all">All statuses</option>
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="paused">Paused</option>
            </select>
            <button style={{ ...btnBase, background: 'var(--fill-accent)', color: 'var(--on-accent)', border: 'none', fontWeight: 500 }} onClick={openCreate}>
              <Plus size={15} /> New project
            </button>
          </div>
        </div>
        <Table columns={columns} data={filtered} loading={loading} />
        <div style={{ padding: '12px 20px', borderTop: '0.5px solid var(--border)', fontSize: 12, color: 'var(--text-muted)' }}>
          {filtered.length} of {projects.length} projects
        </div>
      </div>

      {/* Detail Modal */}
      <Modal open={detailOpen} onClose={() => setDetailOpen(false)} title="Project details" width={600}>
        {selected && (
          <div>
            {/* Cover image in detail */}
            {selected.cover_image && (
              <div style={{ borderRadius: 10, overflow: 'hidden', height: 180, marginBottom: 20 }}>
                <img src={selected.cover_image} alt={selected.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            )}
            <h3 style={{ fontSize: 18, fontWeight: 500, marginBottom: 4 }}>{selected.title}</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 20 }}>{selected.short_description}</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
              {[
                { label: 'Status',     value: <Badge status={selected.status} /> },
                { label: 'Goal',       value: `₹${Number(selected.goal_amount || 0).toLocaleString()}` },
                { label: 'Raised',     value: `₹${Number(selected.raised_amount || 0).toLocaleString()}` },
                { label: 'Progress',   value: `${selected.progress_percentage ?? 0}%` },
                { label: 'Start date', value: selected.start_date || '—' },
                { label: 'End date',   value: selected.end_date || '—' },
                { label: 'Location',   value: [selected.city, selected.country].filter(Boolean).join(', ') || '—' },
              ].map(f => (
                <div key={f.label} style={{ background: 'var(--surface-1)', borderRadius: 'var(--radius)', padding: '10px 14px' }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>{f.label}</div>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{f.value}</div>
                </div>
              ))}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{selected.description}</div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
              <button style={{ ...btnBase, padding: '8px 18px' }} onClick={() => { setDetailOpen(false); openEdit(selected); }}>
                <Pencil size={14} /> Edit project
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Form Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editMode ? 'Edit project' : 'New project'} width={640}>
        <form onSubmit={handleSubmit}>

          {/* ── Cover Image Upload ── */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 8 }}>
              Cover Image
            </label>

            {coverDisplay ? (
              <div style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', height: 160 }}>
                <img src={coverDisplay} alt="Cover" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                  <button type="button" onClick={() => fileInputRef.current?.click()} style={{ background: '#fff', border: 'none', borderRadius: 8, padding: '7px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Upload size={13} /> Change
                  </button>
                  <button type="button" onClick={removeImage} style={{ background: '#ef4444', color: '#fff', border: 'none', borderRadius: 8, padding: '7px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <X size={13} /> Remove
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: '2px dashed var(--border)', borderRadius: 10, height: 140,
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', gap: 8, background: 'var(--surface-1)',
                  transition: 'border-color 0.2s, background 0.2s',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--fill-accent)'; e.currentTarget.style.background = 'var(--surface-2)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--surface-1)'; }}
              >
                <Upload size={24} color="var(--text-muted)" />
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>Click to upload cover image</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>PNG, JPG, WEBP — max 5 MB</div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleImageChange}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Title *</label>
              <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} style={inputStyle} placeholder="Project title" />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Short description</label>
              <input value={form.short_description} onChange={e => setForm({ ...form, short_description: e.target.value })} style={inputStyle} placeholder="One-line summary" />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Description *</label>
              <textarea required rows={4} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} style={{ ...inputStyle, resize: 'vertical' }} placeholder="Full project description" />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Goal amount (₹) *</label>
              <input type="number" required value={form.goal_amount} onChange={e => setForm({ ...form, goal_amount: e.target.value })} style={inputStyle} placeholder="500000" />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Status</label>
              <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} style={{ ...inputStyle, cursor: 'pointer' }}>
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Start date *</label>
              <input type="date" required value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>End date</label>
              <input type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>City</label>
              <input value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} style={inputStyle} placeholder="Mumbai" />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Country</label>
              <input value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} style={inputStyle} placeholder="India" />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24 }}>
            <button type="button" style={btnBase} onClick={() => setFormOpen(false)}>Cancel</button>
            <button type="submit" disabled={saving} style={{ ...btnBase, background: 'var(--fill-accent)', color: 'var(--on-accent)', border: 'none', fontWeight: 500, padding: '8px 20px' }}>
              {saving ? 'Saving…' : editMode ? 'Save changes' : 'Create project'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}