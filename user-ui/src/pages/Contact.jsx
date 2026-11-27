// src/pages/Contact.jsx (CORRECTED — full file with proper imports)

import { useEffect, useState } from 'react';
import { Mail, Phone, MapPin, Clock } from 'lucide-react';

function initMap() {
  const L = window.L;
  if (!L) return;
  const el = document.getElementById('contact-map');
  if (!el || el._leaflet_id) return;

  const map = L.map('contact-map').setView([19.076, 72.8777], 13);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© <a href="https://openstreetmap.org">OpenStreetMap</a> contributors',
  }).addTo(map);

  const icon = L.divIcon({
    html: `<div style="width:36px;height:36px;background:#f74f22;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 4px 12px rgba(247,79,34,0.5)"></div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    className: '',
  });

  L.marker([19.076, 72.8777], { icon })
    .addTo(map)
    .bindPopup(`
      <div style="font-family:'Nunito Sans',sans-serif;font-size:13px;line-height:1.6">
        <strong style="color:#f74f22">CharityConnect HQ</strong><br/>
        Mumbai, Maharashtra, India<br/>
        <a href="mailto:info@charityconnect.org" style="color:#f74f22">info@charityconnect.org</a>
      </div>
    `)
    .openPopup();
}

export default function Contact() {
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', message: '' });
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (window.L) {
      initMap();
      return;
    }
    if (document.getElementById('leaflet-js')) {
      const check = setInterval(() => { if (window.L) { initMap(); clearInterval(check); } }, 100);
      return () => clearInterval(check);
    }
    const script = document.createElement('script');
    script.id = 'leaflet-js';
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = initMap;
    document.body.appendChild(script);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSent(true);
    setFormData({ name: '', email: '', phone: '', message: '' });
  };

  return (
    <div>
      <div className="page-header">
        <div className="container">
          <h1>Contact Us</h1>
          <p>We'd love to hear from you</p>
        </div>
      </div>

      <section className="section" style={{ background: '#fff' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: 60, alignItems: 'start' }}>
            <div>
              <span className="section-tag">Get in Touch</span>
              <h2 className="section-title">We're Here to Help</h2>
              <p style={{ color: 'var(--text-light)', marginBottom: 36, lineHeight: 1.8 }}>
                Have questions about a project, want to volunteer, or interested in partnering with us? Reach out — our team responds within 24 hours.
              </p>
              {[
                { icon: MapPin, label: 'Address', value: 'Mumbai, Maharashtra, India' },
                { icon: Mail,   label: 'Email',   value: 'info@charityconnect.org', href: 'mailto:info@charityconnect.org' },
                { icon: Phone,  label: 'Phone',   value: '+91 98765 43210', href: 'tel:+919876543210' },
                { icon: Clock,  label: 'Hours',   value: 'Mon – Fri: 9am – 6pm IST' },
              ].map(({ icon: Icon, label, value, href }) => (
                <div key={label} style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
                  <div style={{ width: 50, height: 50, background: 'var(--primary-light)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={20} color="var(--primary)" />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>{label}</div>
                    {href ? (
                      <a href={href} style={{ fontSize: 15, color: 'var(--text-dark)', fontWeight: 600 }}>{value}</a>
                    ) : (
                      <div style={{ fontSize: 15, color: 'var(--text-dark)', fontWeight: 600 }}>{value}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ background: 'var(--bg)', borderRadius: 16, padding: '36px 32px' }}>
              {sent ? (
                <div style={{ textAlign: 'center', padding: '40px 0' }}>
                  <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
                  <h3 style={{ fontFamily: 'var(--font-head)', fontSize: 22, fontWeight: 700, color: 'var(--text-dark)', marginBottom: 10 }}>Message Sent!</h3>
                  <p style={{ color: 'var(--text-light)' }}>Thank you for reaching out. We'll get back to you within 24 hours.</p>
                  <button className="btn btn-primary" style={{ marginTop: 20 }} onClick={() => setSent(false)}>Send Another</button>
                </div>
              ) : (
                <>
                  <h3 style={{ fontFamily: 'var(--font-head)', fontSize: 22, fontWeight: 700, marginBottom: 24, color: 'var(--text-dark)' }}>Send a Message</h3>
                  <form onSubmit={handleSubmit}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                      {[
                        { key: 'name',  label: 'Your Name',  type: 'text',  ph: 'Riya Sharma',          required: true },
                        { key: 'email', label: 'Email',       type: 'email', ph: 'riya@example.com',      required: true },
                      ].map(f => (
                        <div key={f.key}>
                          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{f.label} {f.required && '*'}</label>
                          <input type={f.type} required={f.required} className="input" placeholder={f.ph}
                            value={formData[f.key]} onChange={e => setFormData({ ...formData, [f.key]: e.target.value })} />
                        </div>
                      ))}
                    </div>
                    <div style={{ marginBottom: 14 }}>
                      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Phone</label>
                      <input className="input" placeholder="+91 98765 43210"
                        value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
                    </div>
                    <div style={{ marginBottom: 24 }}>
                      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Message *</label>
                      <textarea required className="input" rows={5} placeholder="How can we help you?"
                        value={formData.message} onChange={e => setFormData({ ...formData, message: e.target.value })}
                        style={{ resize: 'vertical' }} />
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                      Send Message
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* LIVE MAP */}
      <section>
        <div id="contact-map" style={{ width: '100%', height: 480, zIndex: 1 }} />
      </section>
    </div>
  );
}