// src/pages/Donate.jsx

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { Heart, Shield, CheckCircle } from 'lucide-react';


// Load Razorpay script dynamically
function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (document.getElementById('razorpay-script')) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.id  = 'razorpay-script';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload  = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function Donate() {
  const { isAuthenticated, user } = useSelector(s => s.auth);
  const [searchParams] = useSearchParams();
  const navigate       = useNavigate();
  const preselectedProject = searchParams.get('project');

  const [projects, setProjects] = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [success,  setSuccess]  = useState(null);
  const [form, setForm] = useState({
    amount:       '',
    currency:     'INR',
    project_id:   preselectedProject || '',
    is_anonymous: false,
    message:      '',
  });

  useEffect(() => {
    api.get('/projects/?status=active').then(r => {
      setProjects(Array.isArray(r.data) ? r.data : r.data.results || []);
    });
    // Preload Razorpay script
    loadRazorpayScript();
  }, []);

  const quickAmounts = [500, 1000, 2500, 5000, 10000, 25000];
  const selectedProject = projects.find(p => String(p.id) === String(form.project_id));

  const handleDonate = async (e) => {
    e.preventDefault();

    if (!isAuthenticated) {
      navigate('/login?next=/donate');
      return;
    }
    if (!form.amount || Number(form.amount) <= 0) {
      toast.error('Enter a valid amount.');
      return;
    }

    setLoading(true);

    try {
      // Step 1 — Create Razorpay order via your backend
      const orderRes = await api.post('/donations/initiate/', {
        ...form,
        project_id: form.project_id || null,
      });

      const {
        razorpay_order_id,
        amount,
        currency,
        key_id,
        donation_id,
      } = orderRes.data;

      // Step 2 — Make sure Razorpay script is loaded
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        toast.error('Failed to load Razorpay. Check your internet connection.');
        setLoading(false);
        return;
      }

      // Step 3 — Open Razorpay checkout popup
      const options = {
        key:         key_id,
        amount:      amount,          // in paise
        currency:    currency,
        name:        'CharityConnect',
        description: selectedProject?.title || 'Charitable Donation',
        order_id:    razorpay_order_id,
        prefill: {
          name:  `${user?.first_name || ''} ${user?.last_name || ''}`.trim(),
          email: user?.email || '',
        },
        theme: { color: '#e84393' },

        handler: async function (response) {
          // Step 4 — Verify payment on your backend
          try {
            const verifyRes = await api.post('/donations/verify/', {
              donation_id:          donation_id,
              razorpay_order_id:    response.razorpay_order_id,
              razorpay_payment_id:  response.razorpay_payment_id,
              razorpay_signature:   response.razorpay_signature,
            });
            setSuccess(verifyRes.data);
            toast.success('Payment successful! Thank you for your donation.');
          } catch (err) {
            toast.error('Payment verification failed. Contact support.');
          } finally {
            setLoading(false);
          }
        },

        modal: {
          ondismiss: function () {
            setLoading(false);
            toast('Payment cancelled.', { icon: '⚠️' });
          },
        },
      };

      const rzp = new window.Razorpay(options);

      rzp.on('payment.failed', function (response) {
        toast.error(`Payment failed: ${response.error.description}`);
        setLoading(false);
      });

      rzp.open();

    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to initiate donation.');
      setLoading(false);
    }
  };

  // Success screen
  if (success) {
    return (
      <div style={{ minHeight: 'calc(100vh - var(--nav-height))', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
        <div style={{ background: '#fff', borderRadius: 24, padding: 48, maxWidth: 480, width: '100%', boxShadow: 'var(--shadow-md)', textAlign: 'center' }}>
          <div style={{ width: 80, height: 80, background: '#e8f5e9', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
            <CheckCircle size={40} color="var(--success)" />
          </div>
          <h2 style={{ fontSize: 28, fontWeight: 800, color: 'var(--secondary)', marginBottom: 12 }}>
            Thank You! 🎉
          </h2>
          <p style={{ color: 'var(--text-light)', fontSize: 16, marginBottom: 28, lineHeight: 1.7 }}>
            Your donation has been received. You're making a real difference.
          </p>
          <div style={{ background: 'var(--bg)', borderRadius: 12, padding: 20, marginBottom: 28, textAlign: 'left' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 14 }}>
              <span style={{ color: 'var(--text-muted)' }}>Receipt No.</span>
              <span style={{ fontWeight: 700, fontFamily: 'monospace' }}>{success.receipt_number}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', fontSize: 14 }}>
              <span style={{ color: 'var(--text-muted)' }}>Amount</span>
              <span style={{ fontWeight: 700, color: 'var(--primary)' }}>
                {success.donation?.currency?.toUpperCase()} {Number(success.donation?.amount || 0).toLocaleString()}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <button
              className="btn btn-outline"
              onClick={() => { setSuccess(null); setForm({ amount: '', currency: 'INR', project_id: '', is_anonymous: false, message: '' }); }}
            >
              Donate Again
            </button>
            <Link to="/profile" className="btn btn-primary">
              View My Donations
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg, #1a1a2e, #16213e)', padding: '56px 0 48px' }}>
        <div className="container">
          <h1 style={{ fontSize: 44, fontWeight: 900, color: '#fff', marginBottom: 12 }}>Make a Donation</h1>
          <p style={{ fontSize: 17, color: '#a8b2d8' }}>Your contribution creates lasting change in people's lives.</p>
        </div>
      </div>

      <section className="section">
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 48, alignItems: 'start' }}>

            {/* Form */}
            <form onSubmit={handleDonate}>
              <div style={{ background: '#fff', borderRadius: 20, padding: 32, boxShadow: 'var(--shadow)', marginBottom: 24 }}>
                <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 24, color: 'var(--secondary)' }}>Donation details</h3>

                {/* Quick amounts */}
                <div style={{ marginBottom: 24 }}>
                  <label style={{ display: 'block', fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Choose amount</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 14 }}>
                    {quickAmounts.map(a => (
                      <button key={a} type="button"
                        onClick={() => setForm({ ...form, amount: String(a) })}
                        style={{
                          padding: '12px', borderRadius: 10, fontSize: 15, fontWeight: 600, cursor: 'pointer',
                          border: String(form.amount) === String(a) ? '2px solid var(--primary)' : '1.5px solid var(--border)',
                          background: String(form.amount) === String(a) ? 'var(--primary-light)' : '#fff',
                          color: String(form.amount) === String(a) ? 'var(--primary)' : 'var(--text)',
                        }}>
                        ₹{a.toLocaleString()}
                      </button>
                    ))}
                  </div>
                  <input
                    className="input"
                    type="number"
                    placeholder="Or enter custom amount (₹)…"
                    value={form.amount}
                    onChange={e => setForm({ ...form, amount: e.target.value })}
                    min="1"
                  />
                </div>

                {/* Project */}
                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: 'block', fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Project (optional)</label>
                  <select className="input" value={form.project_id}
                    onChange={e => setForm({ ...form, project_id: e.target.value })}
                    style={{ cursor: 'pointer' }}>
                    
                    {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                  </select>
                </div>

                {/* Message */}
                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: 'block', fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Message (optional)</label>
                  <textarea className="input" rows={3}
                    placeholder="Leave a message of encouragement…"
                    value={form.message}
                    onChange={e => setForm({ ...form, message: e.target.value })}
                    style={{ resize: 'vertical' }} />
                </div>

                {/* Anonymous */}
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginBottom: 28, fontSize: 14 }}>
                  <input type="checkbox" checked={form.is_anonymous}
                    onChange={e => setForm({ ...form, is_anonymous: e.target.checked })}
                    style={{ width: 18, height: 18, cursor: 'pointer', accentColor: 'var(--primary)' }} />
                  Make this donation anonymous
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary"
                  style={{ width: '100%', justifyContent: 'center', fontSize: 16, padding: '14px' }}
                >
                  <Heart size={18} fill="#fff" />
                  {loading
                    ? 'Opening payment…'
                    : `Donate ₹${form.amount ? Number(form.amount).toLocaleString() : '—'}`}
                </button>

                {!isAuthenticated && (
                  <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)', marginTop: 12 }}>
                    <Link to="/login?next=/donate" style={{ color: 'var(--primary)', fontWeight: 600 }}>Sign in</Link>
                    {' '}to complete your donation
                  </p>
                )}
              </div>
            </form>

            {/* Right side */}
            <div>
              {selectedProject && (
                <div style={{ background: '#fff', borderRadius: 16, padding: 24, boxShadow: 'var(--shadow)', marginBottom: 20 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Donating to</div>
                  <h4 style={{ fontSize: 17, fontWeight: 700, color: 'var(--secondary)', marginBottom: 12 }}>{selectedProject.title}</h4>
                  <div className="progress">
                    <div className="progress-fill" style={{ width: `${selectedProject.progress_percentage || 0}%` }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 13, color: 'var(--text-muted)' }}>
                    <span>₹{Number(selectedProject.raised_amount || 0).toLocaleString()} raised</span>
                    <span>{selectedProject.progress_percentage ?? 0}%</span>
                  </div>
                </div>
              )}

              <div style={{ background: '#fff', borderRadius: 16, padding: 24, boxShadow: 'var(--shadow)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                  <Shield size={20} color="var(--success)" />
                  <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--secondary)' }}>Safe & Secure</span>
                </div>
                {[
                  '256-bit SSL encryption',
                  'Razorpay secured payments',
                  'Instant donation receipt',
                  'Tax-exempt certificate',
                  'Transparent fund usage',
                ].map(item => (
                  <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <CheckCircle size={15} color="var(--success)" />
                    <span style={{ fontSize: 14, color: 'var(--text-light)' }}>{item}</span>
                  </div>
                ))}

                <div style={{ marginTop: 20, padding: '14px', background: '#fff8e1', borderRadius: 10, fontSize: 12, color: '#f57c00', lineHeight: 1.6 }}>
                  <strong>Test mode:</strong> Use card 4111 1111 1111 1111, any future expiry, any CVV.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}