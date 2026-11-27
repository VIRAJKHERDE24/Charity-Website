// src/components/layout/Topbar.jsx
import { Mail, Phone, MapPin } from 'lucide-react';

export default function Topbar() {
  return (
    <div style={{
      background: '#1d1d1d',
      height: 'var(--topbar-height)',
      display: 'flex',
      alignItems: 'center',
    }}>
      <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }} className="hide-mobile">
          <a href="mailto:info@charityconnect.org" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'rgba(255,255,255,0.65)' }}>
            <Mail size={13} /> info@charityconnect.org
          </a>
          <a href="tel:+919876543210" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'rgba(255,255,255,0.65)' }}>
            <Phone size={13} /> +91 98765 43210
          </a>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {[
            // { icon: Twitter,   href: 'https://twitter.com' },
            // { icon: Facebook,  href: 'https://facebook.com' },
            // { icon: Instagram, href: 'https://instagram.com' },
          ].map(({ icon: Icon, href }) => (
            <a key={href} href={href} target="_blank" rel="noreferrer"
              style={{ color: 'rgba(255,255,255,0.5)', transition: 'color 0.2s' }}
              onMouseEnter={e => e.currentTarget.style.color = 'var(--primary)'}
              onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.5)'}
            >
              <Icon size={14} />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}