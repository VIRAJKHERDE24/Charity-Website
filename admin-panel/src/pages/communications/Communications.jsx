// src/pages/communications/Communications.jsx

import { useEffect, useState } from 'react';
import api from '../../api/axios';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import toast from 'react-hot-toast';
import { Send, Plus, Mail, MessageSquare, Bell } from 'lucide-react';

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

export default function Communications() {
  const [tab, setTab]           = useState('bulk');
  const [bulkMessages, setBulkMessages] = useState([]);
  const [emailLogs,   setEmailLogs]   = useState([]);
  const [smsLogs,     setSmsLogs]     = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [bulkOpen,    setBulkOpen]    = useState(false);
  const [emailOpen,   setEmailOpen]   = useState(false);
  const [smsOpen,     setSmsOpen]     = useState(false);
  const [notifOpen,   setNotifOpen]   = useState(false);
  const [saving,      setSaving]      = useState(false);

  const [bulkForm, setBulkForm] = useState({ title: '', channel: 'email', target_group: 'all_donors', subject: '', message: '' });
  const [emailForm, setEmailForm] = useState({ recipient_email: '', subject: '', body_html: '' });
  const [smsForm,   setSmsForm]   = useState({ phone_number: '', message: '' });
  const [notifForm, setNotifForm] = useState({ user_id: '', title: '', message: '', notification_type: 'general', action_url: '' });
  const [users, setUsers] = useState([]);

  const fetchAll = () => {
    setLoading(true);
    Promise.all([
      api.get('/bulk-messages/'),
      api.get('/email-logs/'),
      api.get('/sms-logs/'),
    ]).then(([b, e, s]) => {
      setBulkMessages(Array.isArray(b.data) ? b.data : b.data.results || []);
      setEmailLogs(Array.isArray(e.data) ? e.data : e.data.results || []);
      setSmsLogs(Array.isArray(s.data) ? s.data : s.data.results || []);
    }).finally(() => setLoading(false));
  };
  const fetchUsers = async () => {
  try {
    const res = await api.get("/users/dropdown/");
    setUsers(res.data);
  } catch (err) {
    toast.error("Failed to load users.");
    console.error(err);
  }
};

  useEffect(() => { fetchAll(); }, []);

  const handleCreateBulk = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/bulk-messages/', bulkForm);
      toast.success('Bulk message draft created.');
      setBulkOpen(false);
      setBulkForm({ title: '', channel: 'email', target_group: 'all_donors', subject: '', message: '' });
      fetchAll();
    } catch { toast.error('Failed.'); } finally { setSaving(false); }
  };

  const handleSendBulk = async (msg) => {
    try {
      const res = await api.post(`/bulk-messages/${msg.id}/send/`);
      toast.success(res.data.message || 'Sent.');
      fetchAll();
    } catch { toast.error('Failed to send.'); }
  };

  const handleSendEmail = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/send/custom-email/', emailForm);
      toast.success('Email sent.');
      setEmailOpen(false);
      setEmailForm({ recipient_email: '', subject: '', body_html: '' });
    } catch { toast.error('Failed.'); } finally { setSaving(false); }
  };

  const handleSendSMS = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/send/custom-sms/', smsForm);
      toast.success('SMS sent.');
      setSmsOpen(false);
      setSmsForm({ phone_number: '', message: '' });
    } catch { toast.error('Failed.'); } finally { setSaving(false); }
  };

  const handleSendNotif = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/send/in-app/', notifForm);
      toast.success('Notification sent.');
      setNotifOpen(false);
      setNotifForm({ user_id: '', title: '', message: '', notification_type: 'general', action_url: '' });
    } catch { toast.error('Failed.'); } finally { setSaving(false); }
  };

  const bulkColumns = [
    { key: 'title',   label: 'Title',   render: (row) => <span style={{ fontWeight: 500 }}>{row.title}</span> },
    { key: 'channel', label: 'Channel', render: (row) => <Badge status={row.channel} /> },
    { key: 'target_group', label: 'Target', render: (row) => row.target_group?.replace(/_/g, ' ') },
    { key: 'status',  label: 'Status',  render: (row) => <Badge status={row.status} /> },
    { key: 'sent_count', label: 'Sent', render: (row) => row.status === 'sent' ? `${row.sent_count}/${row.total_recipients}` : '—' },
    {
      key: 'actions', label: '',
      render: (row) => row.status === 'draft' ? (
        <button style={{ ...btnBase, padding: '5px 12px', fontSize: 12, color: 'var(--text-accent)', borderColor: 'var(--border-accent)' }}
          onClick={() => handleSendBulk(row)}>
          <Send size={13} /> Send now
        </button>
      ) : null,
    },
  ];

  const logColumns = [
    { key: 'recipient_email', label: 'Recipient' },
    { key: 'subject',         label: 'Subject', render: (row) => <span style={{ fontSize: 12 }}>{row.subject}</span> },
    { key: 'status',          label: 'Status',  render: (row) => <Badge status={row.status} /> },
    { key: 'sent_at',         label: 'Sent at', render: (row) => row.sent_at ? new Date(row.sent_at).toLocaleString('en-IN') : '—' },
  ];

  const smsColumns = [
    { key: 'phone_number', label: 'Phone' },
    { key: 'message',      label: 'Message', render: (row) => <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{row.message?.slice(0, 60)}…</span> },
    { key: 'status',       label: 'Status',  render: (row) => <Badge status={row.status} /> },
    { key: 'sent_at',      label: 'Sent at', render: (row) => row.sent_at ? new Date(row.sent_at).toLocaleString('en-IN') : '—' },
  ];

  return (
    <div>
      {/* Quick send buttons */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 24, flexWrap: 'wrap' }}>
        <button style={{ ...btnBase, padding: '9px 18px' }} onClick={() => setBulkOpen(true)}>
          <Plus size={15} /> New bulk message
        </button>
        <button style={{ ...btnBase, padding: '9px 18px' }} onClick={() => setEmailOpen(true)}>
          <Mail size={15} /> Custom email
        </button>
        <button style={{ ...btnBase, padding: '9px 18px' }} onClick={() => setSmsOpen(true)}>
          <MessageSquare size={15} /> Custom SMS
        </button>
        <button
  style={{ ...btnBase, padding: '9px 18px' }}
  onClick={() => {
    fetchUsers();
    setNotifOpen(true);
  }}
>
  <Bell size={15} /> In-app notification
</button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 20, borderBottom: '0.5px solid var(--border)' }}>
        {[
          { key: 'bulk',  label: `Bulk messages (${bulkMessages.length})` },
          { key: 'email', label: `Email log (${emailLogs.length})` },
          { key: 'sms',   label: `SMS log (${smsLogs.length})` },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} style={{
            ...btnBase, border: 'none',
            borderBottom: tab === t.key ? '2px solid var(--fill-accent)' : '2px solid transparent',
            borderRadius: 0, padding: '10px 20px',
            color: tab === t.key ? 'var(--text-accent)' : 'var(--text-secondary)',
            fontWeight: tab === t.key ? 500 : 400,
          }}>
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ background: 'var(--surface-2)', border: '0.5px solid var(--border)', borderRadius: 12 }}>
        {tab === 'bulk'  && <Table columns={bulkColumns} data={bulkMessages} loading={loading} />}
        {tab === 'email' && <Table columns={logColumns}  data={emailLogs}    loading={loading} />}
        {tab === 'sms'   && <Table columns={smsColumns}  data={smsLogs}      loading={loading} />}
      </div>

      {/* Bulk Message Modal */}
      <Modal open={bulkOpen} onClose={() => setBulkOpen(false)} title="New bulk message" width={560}>
        <form onSubmit={handleCreateBulk}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              { key: 'title', label: 'Title *', type: 'text', required: true },
            ].map(f => (
              <div key={f.key}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>{f.label}</label>
                <input type={f.type} required={f.required} value={bulkForm[f.key]}
                  onChange={e => setBulkForm({ ...bulkForm, [f.key]: e.target.value })} style={inputStyle} />
              </div>
            ))}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Channel</label>
                <select value={bulkForm.channel} onChange={e => setBulkForm({ ...bulkForm, channel: e.target.value })} style={{ ...inputStyle, cursor: 'pointer' }}>
                  <option value="email">Email</option>
                  <option value="sms">SMS</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Target group</label>
                <select value={bulkForm.target_group} onChange={e => setBulkForm({ ...bulkForm, target_group: e.target.value })} style={{ ...inputStyle, cursor: 'pointer' }}>
                  <option value="all_users">All users</option>
                  <option value="all_donors">All donors</option>
                  <option value="all_volunteers">All volunteers</option>
                </select>
              </div>
            </div>
            {bulkForm.channel === 'email' && (
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Subject *</label>
                <input required value={bulkForm.subject} onChange={e => setBulkForm({ ...bulkForm, subject: e.target.value })} style={inputStyle} />
              </div>
            )}
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Message *</label>
              <textarea required rows={5} value={bulkForm.message} onChange={e => setBulkForm({ ...bulkForm, message: e.target.value })}
                style={{ ...inputStyle, resize: 'vertical' }} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24 }}>
            <button type="button" style={btnBase} onClick={() => setBulkOpen(false)}>Cancel</button>
            <button type="submit" disabled={saving} style={{ ...btnBase, background: 'var(--fill-accent)', color: 'var(--on-accent)', border: 'none', fontWeight: 500, padding: '8px 20px' }}>
              {saving ? 'Creating…' : 'Create draft'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Custom Email Modal */}
      <Modal open={emailOpen} onClose={() => setEmailOpen(false)} title="Send custom email">
        <form onSubmit={handleSendEmail}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Recipient email *</label>
              <input type="email" required value={emailForm.recipient_email}
                onChange={e => setEmailForm({ ...emailForm, recipient_email: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Subject *</label>
              <input required value={emailForm.subject}
                onChange={e => setEmailForm({ ...emailForm, subject: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Body (HTML or plain text) *</label>
              <textarea required rows={6} value={emailForm.body_html}
                onChange={e => setEmailForm({ ...emailForm, body_html: e.target.value })}
                style={{ ...inputStyle, resize: 'vertical', fontFamily: 'monospace', fontSize: 12 }} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24 }}>
            <button type="button" style={btnBase} onClick={() => setEmailOpen(false)}>Cancel</button>
            <button type="submit" disabled={saving} style={{ ...btnBase, background: 'var(--fill-accent)', color: 'var(--on-accent)', border: 'none', fontWeight: 500, padding: '8px 20px' }}>
              {saving ? 'Sending…' : 'Send email'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Custom SMS Modal */}
      <Modal open={smsOpen} onClose={() => setSmsOpen(false)} title="Send custom SMS">
        <form onSubmit={handleSendSMS}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Phone number *</label>
              <input required value={smsForm.phone_number}
                onChange={e => setSmsForm({ ...smsForm, phone_number: e.target.value })}
                style={inputStyle} placeholder="+911234567890" />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 5 }}>Message *</label>
              <textarea required rows={4} value={smsForm.message}
                onChange={e => setSmsForm({ ...smsForm, message: e.target.value })}
                style={{ ...inputStyle, resize: 'vertical' }} maxLength={160} />
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{smsForm.message.length}/160</div>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24 }}>
            <button type="button" style={btnBase} onClick={() => setSmsOpen(false)}>Cancel</button>
            <button type="submit" disabled={saving} style={{ ...btnBase, background: 'var(--fill-accent)', color: 'var(--on-accent)', border: 'none', fontWeight: 500, padding: '8px 20px' }}>
              {saving ? 'Sending…' : 'Send SMS'}
            </button>
          </div>
        </form>
      </Modal>

      {/* In-app Notification Modal */}
      <Modal open={notifOpen} onClose={() => setNotifOpen(false)} title="Send in-app notification">
        <form onSubmit={handleSendNotif}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
  <label
    style={{
      display: 'block',
      fontSize: 12,
      fontWeight: 500,
      color: 'var(--text-secondary)',
      marginBottom: 5
    }}
  >
    User *
  </label>

  <select
    required
    value={notifForm.user_id}
    onChange={(e) =>
      setNotifForm({
        ...notifForm,
        user_id: e.target.value,
      })
    }
    style={{
      ...inputStyle,
      cursor: "pointer",
    }}
  >
    <option value="">Select user</option>

    {users.map((user) => (
      <option key={user.id} value={user.id}>
        {user.name} ({user.role})
      </option>
    ))}
  </select>
</div>
          </div>
          <div>
  <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 5 }}>
    Type
  </label>
  <select
    value={notifForm.notification_type}
    onChange={(e) =>
      setNotifForm({
        ...notifForm,
        notification_type: e.target.value,
      })
    }
    style={{ ...inputStyle, cursor: 'pointer' }}
  >
    <option value="general">General</option>
    <option value="donation_received">Donation received</option>
    <option value="volunteer_approved">Volunteer approved</option>
    <option value="volunteer_assigned">Volunteer assigned</option>
    <option value="project_update">Project update</option>
    <option value="hours_approved">Hours approved</option>
  </select>
</div>

<div>
  <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 5 }}>
    Title *
  </label>
  <input
    required
    value={notifForm.title}
    onChange={(e) =>
      setNotifForm({
        ...notifForm,
        title: e.target.value,
      })
    }
    style={inputStyle}
  />
</div>

<div>
  <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 5 }}>
    Message *
  </label>
  <textarea
    required
    rows={4}
    value={notifForm.message}
    onChange={(e) =>
      setNotifForm({
        ...notifForm,
        message: e.target.value,
      })
    }
    style={{ ...inputStyle, resize: 'vertical' }}
  />
</div>

<div>
  <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 5 }}>
    Action URL
  </label>
  <input
    value={notifForm.action_url}
    onChange={(e) =>
      setNotifForm({
        ...notifForm,
        action_url: e.target.value,
      })
    }
    style={inputStyle}
    placeholder="/projects/1"
  />
</div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24 }}>
            <button type="button" style={btnBase} onClick={() => setNotifOpen(false)}>Cancel</button>
            <button type="submit" disabled={saving} style={{ ...btnBase, background: 'var(--fill-accent)', color: 'var(--on-accent)', border: 'none', fontWeight: 500, padding: '8px 20px' }}>
              {saving ? 'Sending…' : 'Send notification'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}