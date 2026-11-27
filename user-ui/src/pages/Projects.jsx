// src/pages/Projects.jsx

import { useEffect, useState } from 'react';
import api from '../api/axios';
import ProjectCard from '../components/common/ProjectCard';
import { Search, SlidersHorizontal } from 'lucide-react';

export default function Projects() {
  const [projects,  setProjects]  = useState([]);
  const [filtered,  setFiltered]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [status,    setStatus]    = useState('all');
  const [country,   setCountry]   = useState('');

  useEffect(() => {
    api.get('/projects/').then(r => {
      const data = Array.isArray(r.data) ? r.data : r.data.results || [];
      setProjects(data); setFiltered(data);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let res = [...projects];
    if (status !== 'all') res = res.filter(p => p.status === status);
    if (country) res = res.filter(p => p.country?.toLowerCase().includes(country.toLowerCase()));
    if (search)  res = res.filter(p => p.title?.toLowerCase().includes(search.toLowerCase()));
    setFiltered(res);
  }, [search, status, country, projects]);

  return (
    <div>
      {/* Page header */}
      <div style={{ background: 'linear-gradient(135deg, #1a1a2e, #16213e)', padding: '56px 0 48px' }}>
        <div className="container">
          <h1 style={{ fontSize: 44, fontWeight: 900, color: '#fff', marginBottom: 12 }}>Our Projects</h1>
          <p style={{ fontSize: 17, color: '#a8b2d8', maxWidth: 500 }}>
            Browse verified projects making real change in communities worldwide.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div style={{ background: '#fff', borderBottom: '1px solid var(--border)', padding: '20px 0', position: 'sticky', top: 'var(--nav-height)', zIndex: 10 }}>
        <div className="container" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200, maxWidth: 360 }}>
            <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input className="input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search projects…" style={{ paddingLeft: 42 }} />
          </div>
          <select className="input" value={status} onChange={e => setStatus(e.target.value)} style={{ width: 'auto', cursor: 'pointer' }}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="paused">Paused</option>
          </select>
          <input className="input" value={country} onChange={e => setCountry(e.target.value)} placeholder="Filter by country…" style={{ width: 180 }} />
          <span style={{ fontSize: 14, color: 'var(--text-muted)', marginLeft: 'auto' }}>
            {filtered.length} project{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Grid */}
      <section className="section">
        <div className="container">
          {loading ? (
            <div style={{ textAlign: 'center', padding: 80, color: 'var(--text-muted)' }}>Loading projects…</div>
          ) : filtered.length > 0 ? (
            <div className="grid-3">
              {filtered.map(p => <ProjectCard key={p.id} project={p} />)}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: 80 }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
              <h3 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>No projects found</h3>
              <p style={{ color: 'var(--text-muted)' }}>Try adjusting your filters.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}