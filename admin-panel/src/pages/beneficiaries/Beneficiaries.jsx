// src/pages/beneficiaries/Beneficiaries.jsx

import { useEffect, useState, useRef } from 'react';
import api from '../../api/axios';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import toast from 'react-hot-toast';
import { Search, Eye, Plus, Pencil, Trash2, Upload, X } from 'lucide-react';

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

const EMPTY_FORM = {
  first_name: '', last_name: '', gender: '', date_of_birth: '',
  phone: '', email: '', city: '', country: '',
  story: '', status: 'active', project: '',
};

export default function Beneficiaries() {
  const [items,       setItems]       = useState([]);
  const [filtered,    setFiltered]    = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [search,      setSearch]      = useState('');
  const [statusFilter,setStatusFilter]= useState('all');
  const [selected,    setSelected]    = useState(null);
  const [detailOpen,  setDetailOpen]  = useState(false);
  const [formOpen,    setFormOpen]    = useState(false);
  const [editMode,    setEditMode]    = useState(false);
  const [saving,      setSaving]      = useState(false);
  const [projects,    setProjects]    = useState([]);
  const [form,        setForm]        = useState(EMPTY_FORM);

  // Photo state
  const [photoFile,     setPhotoFile]     = useState(null);
  const [photoPreview,  setPhotoPreview]  = useState('');
  const [existingPhoto, setExistingPhoto] = useState('');
  const fileInputRef = useRef();

  const fetchItems = () => {
    setLoading(true);
    api.get('/beneficiaries/').then(r => {
      const data = Array.isArray(r.data) ? r.data : r.data.results || [];
      setItems(data); setFiltered(data);
    }).catch(() => toast.error('Failed to load beneficiaries.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchItems();
    api.get('/projects/').then(r => setProjects(Array.isArray(r.data) ? r.data : r.data.results || []));
  }, []);

  useEffect(() => {
    let res = [...items];
    if (statusFilter !== 'all') res = res.filter(b => b.status === statusFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      res = res.filter(b =>
        b.full_name?.toLowerCase().includes(q) ||
        (`${b.first_name} ${b.last_name}`).toLowerCase().includes(q) ||
        b.city?.toLowerCase().includes(q)
      );
    }
    setFiltered(res);
  }, [search, statusFilter, items]);

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Photo must be under 5 MB.'); return; }
    if (!file.type.startsWith('image/')) { toast.error('Please select an image file.'); return; }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview('');
    setExistingPhoto('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openCreate = () => {
    setEditMode(false);
    setForm(EMPTY_FORM);
    setPhotoFile(null);
    setPhotoPreview('');
    setExistingPhoto('');
    setFormOpen(true);
  };

  const openEdit = async (b) => {
    try {
      const { data } = await api.get(`/beneficiaries/${b.id}/`);
      setEditMode(true);
      setSelected(data);
      setForm({
        first_name:    data.first_name    || '',
        last_name:     data.last_name     || '',
        gender:        data.gender        || '',
        date_of_birth: data.date_of_birth || '',
        phone:         data.contact_phone || '',
        email:         data.contact_email || '',
        city:          data.city          || '',
        country:       data.country       || '',
        story:         data.story         || '',
        status:        data.status        || 'active',
        project:       data.project       || '',
      });
      setPhotoFile(null);
      setPhotoPreview('');
      setExistingPhoto(data.profile_image || data.profile_photo || '');
      setFormOpen(true);
    } catch { toast.error('Failed to load beneficiary.'); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const fd = new FormData();
      fd.append('first_name',    form.first_name);
      fd.append('last_name',     form.last_name);
      fd.append('status',        form.status);
      if (form.gender)        fd.append('gender',        form.gender);
      if (form.date_of_birth) fd.append('date_of_birth', form.date_of_birth);
      if (form.phone)         fd.append('contact_phone', form.phone);
      if (form.email)         fd.append('contact_email', form.email);
      if (form.city)          fd.append('city',          form.city);
      if (form.country)       fd.append('country',       form.country);
      if (form.story)         fd.append('story',         form.story);
      if (form.project)       fd.append('project',       form.project);
      if (photoFile)          fd.append('profile_image', photoFile);

      const config = { headers: { 'Content-Type': 'multipart/form-data' } };

      if (editMode) {
        await api.patch(`/beneficiaries/${selected.id}/`, fd, config);
        toast.success('Beneficiary updated.');
      } else {
        await api.post('/beneficiaries/', fd, config);
        toast.success('Beneficiary created.');
      }

      setFormOpen(false);
      fetchItems();
    } catch (err) {
      toast.error(JSON.stringify(err.response?.data) || 'Failed.');
    } finally { setSaving(false); }
  };

  const handleDelete = async (b) => {
    const name = `${b.first_name} ${b.last_name}`.trim() || b.full_name;
    if (!window.confirm(`Delete ${name}?`)) return;
    try {
      await api.delete(`/beneficiaries/${b.id}/`);
      toast.success('Deleted.');
      fetchItems();
    } catch { toast.error('Delete failed.'); }
  };

  const photoDisplay = photoPreview || existingPhoto;
  const displayName  = (row) => `${row.first_name || ''} ${row.last_name || ''}`.trim() || row.full_name || '?';

  const columns = [
    {
      key: 'name', label: 'Beneficiary',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Avatar with photo if available */}
          <div style={{ width: 34, height: 34, borderRadius: '50%', overflow: 'hidden', flexShrink: 0, background: 'var(--bg-success)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {(row.profile_image || row.profile_photo) ? (
              <img src={row.profile_image || row.profile_photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span style={{ fontWeight: 500, fontSize: 13, color: 'var(--text-success)' }}>
                {row.first_name?.[0]?.toUpperCase() || '?'}
              </span>
            )}
          </div>
          <div>
            <div style={{ fontWeight: 500, fontSize: 13 }}>{displayName(row)}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{row.city}{row.country ? `, ${row.country}` : ''}</div>
          </div>
        </div>
      ),
    },
    { key: 'gender', label: 'Gender', render: (row) => row.gender || '—' },
    { key: 'age',    label: 'Age',    render: (row) => row.age ?? '—' },
    { key: 'status', label: 'Status', render: (row) => <Badge status={row.status} /> },
    { key: 'project_title', label: 'Project', render: (row) => row.project_title || <span style={{ color: 'var(--text-muted)' }}>—</span> },
    {
      key: 'actions', label: '',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button style={{ ...btnBase, padding: '5px 10px', fontSize: 12 }} onClick={async () => {
            try {
              const { data } = await api.get(`/beneficiaries/${row.id}/`);
              setSelected(data); setDetailOpen(true);
            } catch { toast.error('Failed to load details.'); }
          }}><Eye size={13} /></button>
          <button style={{ ...btnBase, padding: '5px 10px', fontSize: 12 }} onClick={() => openEdit(row)}><Pencil size={13} /></button>
          <button style={{ ...btnBase, padding: '5px 10px', fontSize: 12, color: 'var(--text-danger)', borderColor: 'var(--border-danger)' }} onClick={() => handleDelete(row)}><Trash2 size={13} /></button>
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
            <input placeholder="Search beneficiaries…" value={search} onChange={e => setSearch(e.target.value)} style={{ ...inputStyle, paddingLeft: 32 }} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ ...inputStyle, width: 'auto', cursor: 'pointer' }}>
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="graduated">Graduated</option>
            </select>
            <button style={{ ...btnBase, background: 'var(--fill-accent)', color: 'var(--on-accent)', border: 'none', fontWeight: 500 }} onClick={openCreate}>
              <Plus size={15} /> Add beneficiary
            </button>
          </div>
        </div>
        <Table columns={columns} data={filtered} loading={loading} />
        <div style={{ padding: '12px 20px', borderTop: '0.5px solid var(--border)', fontSize: 12, color: 'var(--text-muted)' }}>
          {filtered.length} of {items.length} beneficiaries
        </div>
      </div>

      {/* Detail Modal */}
      <Modal open={detailOpen} onClose={() => setDetailOpen(false)} title="Beneficiary details">
        {selected && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
              <div style={{ width: 60, height: 60, borderRadius: '50%', overflow: 'hidden', background: 'var(--bg-success)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {(selected.profile_image || selected.profile_photo) ? (
                  <img src={selected.profile_image || selected.profile_photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <span style={{ fontWeight: 500, fontSize: 24, color: 'var(--text-success)' }}>
                    {selected.first_name?.[0]?.toUpperCase()}
                  </span>
                )}
              </div>
              <div>
                <div style={{ fontWeight: 500, fontSize: 17 }}>
                  {`${selected.first_name || ''} ${selected.last_name || ''}`.trim() || selected.full_name}
                </div>
                <Badge status={selected.status} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
              {[
                { label: 'Gender',  value: selected.gender || '—' },
                { label: 'Age',     value: selected.age ?? '—' },
                { label: 'Phone',   value: selected.contact_phone || '—' },
                { label: 'Email',   value: selected.contact_email || '—' },
                { label: 'City',    value: selected.city || '—' },
                { label: 'Country', value: selected.country || '—' },
                { label: 'Project', value: selected.project_title || '—' },
              ].map(f => (
                <div key={f.label} style={{ background: 'var(--surface-1)', borderRadius: 'var(--radius)', padding: '10px 14px' }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>{f.label}</div>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{f.value}</div>
                </div>
              ))}
            </div>
            {selected.story && <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{selected.story}</p>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <button style={{ ...btnBase, padding: '8px 18px' }} onClick={() => { setDetailOpen(false); openEdit(selected); }}>
                <Pencil size={14} /> Edit
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Form Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editMode ? 'Edit beneficiary' : 'Add beneficiary'} width={640}>
        <form onSubmit={handleSubmit}>

          {/* ── Profile Photo Upload ── */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 8 }}>
              Profile Photo
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              {/* Avatar preview */}
              <div style={{ width: 80, height: 80, borderRadius: '50%', overflow: 'hidden', flexShrink: 0, background: 'var(--surface-1)', border: '2px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {photoDisplay ? (
                  <img src={photoDisplay} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <span style={{ fontSize: 28, color: 'var(--text-muted)' }}>👤</span>
                )}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => fileInputRef.current?.click()} style={{ ...btnBase, fontSize: 12, padding: '7px 14px' }}>
                    <Upload size={13} /> {photoDisplay ? 'Change Photo' : 'Upload Photo'}
                  </button>
                  {photoDisplay && (
                    <button type="button" onClick={removePhoto} style={{ ...btnBase, fontSize: 12, padding: '7px 14px', color: 'var(--text-danger)', borderColor: 'var(--border-danger)' }}>
                      <X size={13} /> Remove
                    </button>
                  )}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>PNG, JPG, WEBP — max 5 MB</div>
              </div>
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoChange} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {[
              { key: 'first_name', label: 'First name *', required: true,  type: 'text' },
              { key: 'last_name',  label: 'Last name *',  required: true,  type: 'text' },
              { key: 'phone',      label: 'Phone',        required: false, type: 'tel' },
              { key: 'email',      label: 'Email',        required: false, type: 'email' },
              { key: 'city',       label: 'City',         required: false, type: 'text' },
              { key: 'country',    label: 'Country',      required: false, type: 'text' },
            ].map(f => (
              <div key={f.key}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>{f.label}</label>
                <input type={f.type} required={f.required} value={form[f.key]}
                  onChange={e => setForm({ ...form, [f.key]: e.target.value })} style={inputStyle} />
              </div>
            ))}
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Gender</label>
              <select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })} style={{ ...inputStyle, cursor: 'pointer' }}>
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Date of birth</label>
              <input type="date" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Status</label>
              <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} style={{ ...inputStyle, cursor: 'pointer' }}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="graduated">Graduated</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Project</label>
              <select value={form.project} onChange={e => setForm({ ...form, project: e.target.value })} style={{ ...inputStyle, cursor: 'pointer' }}>
                <option value="">None</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Story</label>
              <textarea rows={4} value={form.story} onChange={e => setForm({ ...form, story: e.target.value })}
                style={{ ...inputStyle, resize: 'vertical' }} placeholder="Background and context…" />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24 }}>
            <button type="button" style={btnBase} onClick={() => setFormOpen(false)}>Cancel</button>
            <button type="submit" disabled={saving} style={{ ...btnBase, background: 'var(--fill-accent)', color: 'var(--on-accent)', border: 'none', fontWeight: 500, padding: '8px 20px' }}>
              {saving ? 'Saving…' : editMode ? 'Save changes' : 'Add beneficiary'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}