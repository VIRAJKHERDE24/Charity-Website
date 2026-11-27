// src/pages/About.jsx
import { Link } from 'react-router-dom';
import { Check, Heart, Users, Globe } from 'lucide-react';

export default function About() {
  return (
    <div>
      <div className="page-header">
        <div className="container">
          <h1>About Us</h1>
          <p>Learn about our mission, vision and values</p>
        </div>
      </div>

      {/* Mission / Vision / Values */}
      <section className="section" style={{ background: '#fff' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 32 }}>
            {[
              { icon: Heart, title: 'Our Mission', color: '#f74f22', desc: 'To connect generous hearts with meaningful causes by building a transparent, accessible, and impactful giving platform that empowers communities across India.' },
              { icon: Globe, title: 'Our Vision',  color: '#2196f3', desc: 'A world where every person has access to the resources they need to thrive, and every donor can see the tangible impact of their generosity.' },
              { icon: Users, title: 'Our Values',  color: '#40d792', desc: 'Transparency, accountability, empathy, and impact. We hold ourselves to the highest standards so that every rupee donated reaches those who need it most.' },
            ].map(({ icon: Icon, title, color, desc }) => (
              <div key={title} style={{ textAlign: 'center', padding: '40px 30px', borderRadius: 12, border: '1px solid var(--border)' }}>
                <div style={{ width: 70, height: 70, background: `${color}18`, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                  <Icon size={30} color={color} />
                </div>
                <h3 style={{ fontFamily: 'var(--font-head)', fontSize: 22, fontWeight: 700, marginBottom: 14, color: 'var(--text-dark)' }}>{title}</h3>
                <p style={{ fontSize: 14, color: 'var(--text-light)', lineHeight: 1.8 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Story */}
      <section className="section">
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60, alignItems: 'center' }}>
            <div>
              <img src="https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/home-1_01-2.png" alt="Our Story" style={{ width: '100%', borderRadius: 12 }} />
            </div>
            <div>
              <span className="section-tag">Our Story</span>
              <h2 className="section-title">Listen, Act, Learn. Repeat.</h2>
              <p style={{ color: 'var(--text-light)', marginBottom: 20, lineHeight: 1.8 }}>
                CharityConnect was founded with a simple belief: that technology can bridge the gap between those who want to help and those who need help the most.
              </p>
              <p style={{ color: 'var(--text-light)', marginBottom: 28, lineHeight: 1.8 }}>
                We started as a small team of passionate individuals who saw the inefficiency in charitable giving. Donors didn't know where their money went. NGOs couldn't reach the right donors. Volunteers had no easy way to find meaningful work. We built CharityConnect to solve all three problems at once.
              </p>
              {['Full transparency on every donation', 'Direct connection to verified projects', 'Real-time impact tracking'].map(item => (
                <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                  <Check size={16} color="var(--primary)" strokeWidth={3} />
                  <span style={{ fontSize: 14 }}>{item}</span>
                </div>
              ))}
              <Link to="/donate" className="btn btn-primary" style={{ marginTop: 28 }}>Support Our Cause</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Team photos using BigHearts images */}
      <section className="section" style={{ background: '#fff' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 50 }}>
            <span className="section-tag">Our Team</span>
            <h2 className="section-title">Meet the People Behind CharityConnect</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 24 }}>
            {[
              { img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/testimonials_01-80x80.jpg', name: 'Ann Peterson', role: 'Founder & CEO' },
              { img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/09/testimonials_02-2-80x80.jpg', name: 'Tony Olson', role: 'Head of Operations' },
              { img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/testimonials_03-80x80.jpg', name: 'Jane Bryan', role: 'Community Manager' },
              { img: 'https://wgl-dsites.net/bighearts/wp-content/uploads/2020/08/testimonials_04-80x80.jpg', name: 'Dwayt Harder', role: 'Tech Lead' },
            ].map(m => (
              <div key={m.name} style={{ textAlign: 'center', padding: '28px 20px', background: 'var(--bg)', borderRadius: 12 }}>
                <img src={m.img} alt={m.name} style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover', margin: '0 auto 14px', border: '3px solid var(--primary)' }} />
                <h4 style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 16, color: 'var(--text-dark)', marginBottom: 4 }}>{m.name}</h4>
                <p style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{m.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}