// src/pages/Beneficiaries.jsx

import { useEffect, useState } from 'react';
import api from '../api/axios';
import { MapPin, Search } from 'lucide-react';

export default function Beneficiaries() {
  const [items,    setItems]    = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.get('/beneficiaries/').then(r => {
      const data = Array.isArray(r.data) ? r.data : r.data.results || [];
      setItems(data); setFiltered(data);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!search) { setFiltered(items); return; }
    const q = search.toLowerCase();
    setFiltered(items.filter(b =>
      b.full_name?.toLowerCase().includes(q) ||
      b.city?.toLowerCase().includes(q) ||
      b.country?.toLowerCase().includes(q)
    ));
  }, [search, items]);

  return (
    <div>
      <div style={{ background: 'linear-gradient(135deg, #1a1a2e, #16213e)', padding: '56px 0 48px' }}>
        <div className="container">
          <h1 style={{ fontSize: 44, fontWeight: 900, color: '#fff', marginBottom: 12 }}>Beneficiary Stories</h1>
          <p style={{ fontSize: 17, color: '#a8b2d8', maxWidth: 500 }}>
            Meet the people whose lives are being transformed by your generosity.
          </p>
        </div>
      </div>

      <section className="section">
        <div className="container">
          {/* Search */}
          <div style={{ maxWidth: 400, margin: '0 auto 48px', position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input className="input" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by name or location…" style={{ paddingLeft: 42, textAlign: 'center' }} />
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>Loading…</div>
          ) : (
            <div className="grid-4">
              {filtered.map(b => (
                <div key={b.id} className="card" onClick={() => setSelected(b)} style={{ cursor: 'pointer' }}>
                  {/* Avatar */}
                  <div style={{ height: 180, background: `linear-gradient(135deg, #e84393, #c2136e)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {b.profile_image ? (
                      <img src={b.profile_image} alt={b.full_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, fontWeight: 700, color: '#fff' }}>
                        {b.first_name?.[0]?.toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div style={{ padding: 20 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{b.full_name}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>
                      <MapPin size={12} /> {b.city || '—'}{b.country ? `, ${b.country}` : ''}
                    </div>
                    {b.story && (
                      <p style={{ fontSize: 13, color: 'var(--text-light)', lineHeight: 1.6 }}>
                        {b.story.slice(0, 100)}…
                      </p>
                    )}
                    <div style={{ marginTop: 12 }}>
                      <span className={`badge ${b.status === 'active' ? 'badge-success' : 'badge-info'}`}>{b.status}</span>
                    </div>
                  </div>
                </div>
              ))}
              {filtered.length === 0 && (
                <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
                  No beneficiaries found.
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Detail overlay */}
      {selected && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
          onClick={() => setSelected(null)}>
          <div style={{ background: '#fff', borderRadius: 20, maxWidth: 520, width: '100%', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div style={{ height: 200, background: 'linear-gradient(135deg, #e84393, #c2136e)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              
              <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, fontWeight: 700, color: '#fff' }}>
                {selected.first_name?.[0]?.toUpperCase()}
              </div>
            </div>
            <div style={{ padding: 28 }}>
              <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>{selected.full_name}</h2>
              <div style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 16 }}>
                {selected.city}{selected.country ? `, ${selected.country}` : ''}
                {selected.age ? ` · Age ${selected.age}` : ''}
              </div>
              <span className={`badge ${selected.status === 'active' ? 'badge-success' : 'badge-info'}`} style={{ marginBottom: 16, display: 'inline-block' }}>
                {selected.status}
              </span>
              {selected.project_title && (
                <div style={{ fontSize: 13, color: 'var(--primary)', fontWeight: 600, marginBottom: 16 }}>
                  Project: {selected.project_title}
                </div>
              )}
              {selected.story && (
                <p style={{ fontSize: 15, color: 'var(--text-light)', lineHeight: 1.8 }}>{selected.story}</p>
              )}
              <button onClick={() => setSelected(null)} className="btn btn-primary" style={{ marginTop: 24, width: '100%', justifyContent: 'center' }}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}