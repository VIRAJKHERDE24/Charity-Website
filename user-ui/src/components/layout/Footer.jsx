// src/components/layout/Footer.jsx
import { Link } from 'react-router-dom';
import { Heart, Mail, Phone, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer>
      {/* Main footer */}
      <div style={{ background: '#1d1d1d', padding: '70px 0 40px' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 40, marginBottom: 48 }}>

            {/* Brand */}
            <div>
              <img src="https://wgl-dsites.net/bighearts/wp-content/uploads/2020/09/WR.png" alt="CharityConnect" style={{ height: 44, marginBottom: 20 }}
                onError={e => { e.target.style.display = 'none'; }} />
              <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.55)', lineHeight: 1.8, marginBottom: 24 }}>
                We're curious, passionate, and committed to helping nonprofits learn and grow. Donate now!
              </p>
              {/* <div style={{ display: 'flex', gap: 10 }}>
                {[Twitter, Facebook, Instagram].map((Icon, i) => (
                  <a key={i} href="#" style={{ width: 36, height: 36, background: 'rgba(255,255,255,0.08)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.5)', transition: 'all 0.2s' }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary)'; e.currentTarget.style.color = '#fff'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = 'rgba(255,255,255,0.5)'; }}>
                    <Icon size={14} />
                  </a>
                ))}
              </div> */}
            </div>

            {/* Contacts */}
            <div>
              <h4 style={{ color: '#fff', fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 18, marginBottom: 24 }}>Contacts</h4>
              {[
                { icon: MapPin, text: 'Mumbai, Maharashtra, India' },
                { icon: Mail,   text: 'info@charityconnect.org',    href: 'mailto:info@charityconnect.org' },
                { icon: Phone,  text: '+91 98765 43210',            href: 'tel:+919876543210' },
              ].map(({ icon: Icon, text, href }) => (
                <a key={text} href={href || '#'} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 16, color: 'rgba(255,255,255,0.55)', fontSize: 14, textDecoration: 'none' }}>
                  <Icon size={16} color="var(--primary)" style={{ flexShrink: 0, marginTop: 2 }} />
                  {text}
                </a>
              ))}
            </div>

            {/* Nonprofits */}
            <div>
              <h4 style={{ color: '#fff', fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 18, marginBottom: 24 }}>Quick Links</h4>
              {[
                { to: '/about',         label: 'About Us' },
                { to: '/projects',      label: 'Our Projects' },
                { to: '/beneficiaries', label: 'Beneficiaries' },
                { to: '/volunteers',    label: 'Volunteer' },
                { to: '/contact',       label: 'Contact' },
              ].map(l => (
                <Link key={l.to} to={l.to} style={{ display: 'block', fontSize: 14, color: 'rgba(255,255,255,0.55)', marginBottom: 10, transition: 'color 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--primary)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.55)'}>
                  {l.label}
                </Link>
              ))}
            </div>

            {/* Gallery */}
            <div>
              <h4 style={{ color: '#fff', fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 18, marginBottom: 24 }}>Gallery</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                {[
                  'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/widgets_gallery_1-500x500.jpg',
                  'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/widgets_gallery_2-500x500.jpg',
                  'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/widgets_gallery_3-500x500.jpg',
                  'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/widgets_gallery_4-500x500.jpg',
                  'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/widgets_gallery_5-500x500.jpg',
                  'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/widgets_gallery_6-500x500.jpg',
                ].map((src, i) => (
                  <div key={i} style={{ borderRadius: 4, overflow: 'hidden', aspectRatio: '1' }}>
                    <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s' }}
                      onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
                      onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)' }}>© 2026 CharityConnect. All Rights Reserved.</span>
            <div style={{ display: 'flex', gap: 20 }}>
              {['Terms of Use', 'Privacy Policy'].map(t => (
                <a key={t} href="#" style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)', transition: 'color 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--primary)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.35)'}>
                  {t}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}