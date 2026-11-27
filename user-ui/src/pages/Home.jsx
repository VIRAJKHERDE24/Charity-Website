// src/pages/Home.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import ProjectCard from '../components/common/ProjectCard';
import { ArrowRight, Heart, Check } from 'lucide-react';

const HERO_SLIDES = [
  {
    img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/home-1_01-2.png',
    tag: 'Give a Helping Hand',
    title: 'Give a Helping Hand to Those Who Need It',
    sub: 'We are Always Open for Children',
  },
  {
    img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/home-1_01-1.png',
    tag: 'Make a Difference',
    title: 'Make Someone\'s Life by Giving of Yours',
    sub: 'We are Creating a Brighter Tomorrow',
  },
];

const ICON_BOXES = [
  { img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/icon-box_05.png', title: 'Healthy Food', desc: 'We help local nonprofits access the funding, tools, training, and support they need.' },
  { img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/icon-box_06.png', title: 'Clean Water', desc: 'We help local nonprofits access the funding, tools, training, and support they need.' },
  { img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/icon-box_07.png', title: 'Medical Help', desc: 'We help local nonprofits access the funding, tools, training, and support they need.' },
  { img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/icon-box_08.png', title: 'Education', desc: 'We help local nonprofits access the funding, tools, training, and support they need.' },
];

const TESTIMONIALS = [
  { img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/testimonials_01-80x80.jpg', name: 'Ann Peterson', role: 'Volunteer', text: "We're curious, passionate, and committed to helping nonprofits learn and grow. Some of us are stage actors and worm farmers on the side." },
  { img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/09/testimonials_02-2-80x80.jpg', name: 'Tony Olson', role: 'Donor', text: 'Dictum fusce ut placerat orci nulla. At auctor urna nun id cursus metus convallis aliquam posuere eleifend.' },
  { img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/testimonials_03-80x80.jpg', name: 'Jane Bryan', role: 'Volunteer', text: 'Ultrices vitae auctor eu augue. Risus ultric tristique nulla aliquet enim tortor egestas congue auctor.' },
];

const PARTNERS = [
  'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/partners_01.png',
  'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/partners_02.png',
  'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/partners_03.png',
  'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/partners_04.png',
  'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/partners_05.png',
  'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/partners_06.png',
];

export default function Home() {
  const [summary,  setSummary]  = useState(null);
  const [projects, setProjects] = useState([]);
  const [slide,    setSlide]    = useState(0);

  useEffect(() => {
    api.get('/reports/summary/').then(r => setSummary(r.data)).catch(() => {});
    api.get('/projects/?status=active').then(r => {
      const d = Array.isArray(r.data) ? r.data : r.data.results || [];
      setProjects(d.slice(0, 3));
    }).catch(() => {});
    const t = setInterval(() => setSlide(s => (s + 1) % HERO_SLIDES.length), 5000);
    return () => clearInterval(t);
  }, []);

  const current = HERO_SLIDES[slide];

  return (
    <div>

      {/* ── Hero Slider ───────────────────────────────── */}
      <section style={{ position: 'relative', minHeight: '92vh', overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'url(https://wgl-dsites.net/bighearts/wp-content/uploads/2020/09/donation_04-800x588.jpg) center/cover', transition: 'opacity 0.8s' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, rgba(29,29,29,0.88) 50%, rgba(29,29,29,0.4))' }} />
        <div className="container" style={{ position: 'relative', zIndex: 1, paddingTop: 60, paddingBottom: 60 }}>
          <div style={{ maxWidth: 620 }}>
            <span className="section-tag" style={{ color: 'var(--primary)', background: 'rgba(247,79,34,0.12)', padding: '5px 14px', borderRadius: 30, marginBottom: 20, display: 'inline-block' }}>
              {current.tag}
            </span>
            <h1 style={{ fontFamily: 'var(--font-head)', fontSize: 'clamp(32px, 5vw, 60px)', fontWeight: 700, color: '#fff', lineHeight: 1.15, marginBottom: 20 }}>
              {current.title}
            </h1>
            <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.75)', marginBottom: 36 }}>{current.sub}</p>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <Link to="/donate" className="btn btn-primary">Donate Now</Link>
              <Link to="/about" className="btn btn-white">Learn More</Link>
            </div>
          </div>
        </div>
        {/* Slide indicators */}
        <div style={{ position: 'absolute', bottom: 32, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 8, zIndex: 1 }}>
          {HERO_SLIDES.map((_, i) => (
            <button key={i} onClick={() => setSlide(i)} style={{ width: i === slide ? 28 : 8, height: 8, borderRadius: 4, background: i === slide ? 'var(--primary)' : 'rgba(255,255,255,0.4)', border: 'none', cursor: 'pointer', transition: 'all 0.3s' }} />
          ))}
        </div>
      </section>

      {/* ── Icon Boxes ────────────────────────────────── */}
      <section style={{ background: '#fff', padding: '60px 0' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 32 }}>
            {ICON_BOXES.map(b => (
              <div key={b.title} style={{ textAlign: 'center', padding: '20px 10px' }}>
                <img src={b.img} alt={b.title} style={{ height: 64, margin: '0 auto 16px' }} />
                <h3 style={{ fontFamily: 'var(--font-head)', fontSize: 18, fontWeight: 700, color: 'var(--text-dark)', marginBottom: 10 }}>{b.title}</h3>
                <p style={{ fontSize: 14, color: 'var(--text-light)', lineHeight: 1.7 }}>{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── About / Stats ─────────────────────────────── */}
      <section className="section" style={{ background: 'var(--bg)' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60, alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <img src="https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/home-1_01-1.png" alt="About" style={{ width: '100%', borderRadius: 12 }} />
              <div style={{ position: 'absolute', bottom: -20, right: -20, background: 'var(--primary)', color: '#fff', borderRadius: 12, padding: '20px 24px', boxShadow: '0 8px 30px rgba(247,79,34,0.4)' }}>
                <div style={{ fontFamily: 'var(--font-head)', fontSize: 36, fontWeight: 700 }}>
                  {summary?.total_donations ?? 0}+
                </div>
                <div style={{ fontSize: 13 }}>Donations Made</div>
              </div>
            </div>
            <div>
              <span className="section-tag">Safe + Easy Donations</span>
              <h2 className="section-title">Helping Today. Helping Tomorrow.</h2>
              <p style={{ color: 'var(--text-light)', marginBottom: 24, lineHeight: 1.8 }}>
                CharityConnect is a platform connecting nonprofits, donors, and volunteers across India. We help organizations access the tools, training, and support they need to be more effective and make our world a better place.
              </p>
              {[
                'Transparent fund allocation',
                'Real-time project updates',
                'Verified projects and field teams',
                'Tax-exempt donation receipts',
              ].map(item => (
                <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <div style={{ width: 22, height: 22, background: 'var(--primary)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Check size={12} color="#fff" strokeWidth={3} />
                  </div>
                  <span style={{ fontSize: 14, color: 'var(--text)' }}>{item}</span>
                </div>
              ))}
              <div style={{ display: 'flex', gap: 40, marginTop: 32, paddingTop: 32, borderTop: '1px solid var(--border)' }}>
                {[
                  { value: summary?.total_raised ? `₹${Number(summary.total_raised).toLocaleString()}` : '₹0', label: 'Raised' },
                  { value: summary?.active_volunteers ?? 0,       label: 'Volunteers' },
                  { value: summary?.total_beneficiaries ?? 0,     label: 'Beneficiaries' },
                ].map(({ value, label }) => (
                  <div key={label} style={{ textAlign: 'center' }}>
                    <div style={{ fontFamily: 'var(--font-head)', fontSize: 30, fontWeight: 700, color: 'var(--primary)' }}>{value}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Partners ──────────────────────────────────── */}
      <section style={{ background: '#fff', padding: '40px 0', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', flexWrap: 'wrap', gap: 24 }}>
            {PARTNERS.map((src, i) => (
              <img key={i} src={src} alt="Partner" style={{ height: 44, opacity: 0.6, filter: 'grayscale(100%)', transition: 'all 0.3s', cursor: 'pointer' }}
                onMouseEnter={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.filter = 'none'; }}
                onMouseLeave={e => { e.currentTarget.style.opacity = '0.6'; e.currentTarget.style.filter = 'grayscale(100%)'; }} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Campaigns / Projects ──────────────────────── */}
      <section className="section">
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 50 }}>
            <span className="section-tag">We Help Around the World</span>
            <h2 className="section-title">Introduce Our Campaigns</h2>
            <p className="section-desc" style={{ margin: '0 auto' }}>
              Browse our active projects and choose where your donation makes the most impact.
            </p>
          </div>
          {projects.length > 0 ? (
            <div className="grid-3">
              {projects.map(p => <ProjectCard key={p.id} project={p} />)}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
              <img src="https://wgl-dsites.net/bighearts/wp-content/uploads/2020/09/donation_02-800x588.jpg" alt="" style={{ width: 120, borderRadius: 8, margin: '0 auto 16px', opacity: 0.3 }} />
              No active campaigns yet.
            </div>
          )}
          <div style={{ textAlign: 'center', marginTop: 40 }}>
            <Link to="/projects" className="btn btn-dark">View All Campaigns <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>

      {/* ── Why We Need You ───────────────────────────── */}
      <section className="section" style={{ background: '#1d1d1d' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60, alignItems: 'center' }}>
            <div>
              <span className="section-tag">Become a Volunteer</span>
              <h2 className="section-title" style={{ color: '#fff' }}>Why We Need You</h2>
              {[
                { title: 'Donor satisfaction is guaranteed', desc: 'We help local nonprofits access the funding, tools, training, and support they need to become more effective.' },
                { title: 'We help nonprofits become more effective', desc: 'Our platform connects passionate volunteers with verified projects that create lasting community impact.' },
                { title: 'We\'re truly global', desc: 'Join thousands of volunteers working on projects across India and making a measurable difference every day.' },
              ].map(item => (
                <div key={item.title} style={{ display: 'flex', gap: 14, marginBottom: 24 }}>
                  <div style={{ width: 10, height: 10, background: 'var(--primary)', borderRadius: '50%', flexShrink: 0, marginTop: 7 }} />
                  <div>
                    <h4 style={{ color: '#fff', fontWeight: 700, fontSize: 15, marginBottom: 6 }}>{item.title}</h4>
                    <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: 14, lineHeight: 1.7 }}>{item.desc}</p>
                  </div>
                </div>
              ))}
              <Link to="/volunteers" className="btn btn-primary" style={{ marginTop: 8 }}>Become a Volunteer</Link>
            </div>
            <div>
              <img src="https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/our-mission_03.png" alt="Volunteer" style={{ width: '100%', borderRadius: 12 }} />
            </div>
          </div>
        </div>
      </section>

      {/* ── Testimonials ──────────────────────────────── */}
      <section className="section" style={{ background: 'var(--bg)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 50 }}>
            <span className="section-tag">Testimonials</span>
            <h2 className="section-title">What People Say About Us</h2>
          </div>
          <div className="grid-3">
            {TESTIMONIALS.map(t => (
              <div key={t.name} style={{ background: '#fff', borderRadius: 12, padding: '28px', boxShadow: 'var(--shadow)' }}>
                <p style={{ fontSize: 15, color: 'var(--text)', lineHeight: 1.8, marginBottom: 20, fontStyle: 'italic' }}>"{t.text}"</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                  <img src={t.img} alt={t.name} style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-dark)' }}>{t.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Portfolio / Gallery ───────────────────────── */}
      <section className="section" style={{ background: '#fff' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 50 }}>
            <span className="section-tag">Our Work</span>
            <h2 className="section-title">Impact in Pictures</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
            {[
              { img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/portfolio_01-1-740x740.jpg', label: 'Rescue, Love, Save' },
              { img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/portfolio_02-740x740.jpg',   label: 'Little Help' },
              { img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/portfolio_03-740x740.jpg',   label: 'Children in Africa' },
              { img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/portfolio_04-740x740.jpg',   label: 'Gift an Education' },
              { img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/portfolio_05-740x740.jpg',   label: 'Clean Water' },
            ].map(({ img, label }) => (
              <div key={label} style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', aspectRatio: '1', cursor: 'pointer' }}>
                <img src={img} alt={label} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s' }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.08)'; e.currentTarget.nextSibling.style.opacity = '1'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.nextSibling.style.opacity = '0'; }} />
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(247,79,34,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, transition: 'opacity 0.3s', color: '#fff', fontWeight: 700, fontSize: 15, fontFamily: 'var(--font-head)', textAlign: 'center', padding: 16 }}>
                  {label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ────────────────────────────────── */}
      <section style={{ background: 'var(--primary)', padding: '64px 0', textAlign: 'center' }}>
        <div className="container">
          <h2 style={{ fontFamily: 'var(--font-head)', fontSize: 'clamp(24px, 3vw, 40px)', fontWeight: 700, color: '#fff', marginBottom: 12 }}>
            Ready to Make a Difference?
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: 16, marginBottom: 32, maxWidth: 500, margin: '0 auto 32px' }}>
            Every contribution, big or small, moves us closer to the world we want to build.
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/donate" className="btn btn-white">Donate Today</Link>
            <Link to="/volunteers" className="btn btn-outline" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.6)' }}>Become a Volunteer</Link>
          </div>
        </div>
      </section>
    </div>
  );
}