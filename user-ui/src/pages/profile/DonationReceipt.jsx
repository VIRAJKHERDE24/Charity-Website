// src/pages/profile/DonationReceipt.jsx

import { useEffect, useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { ArrowLeft, Download, CheckCircle, Heart, Phone, Mail, MapPin, Printer } from 'lucide-react';

export default function DonationReceipt() {
  const { id }      = useParams();
  const navigate    = useNavigate();
  const printRef    = useRef();
  const [donation,  setDonation]  = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');

  useEffect(() => {
    api.get(`/donations/${id}/`).then(r => {
      setDonation(r.data);
    }).catch(() => {
      setError('Receipt not found or you do not have access to this donation.');
    }).finally(() => setLoading(false));
  }, [id]);

  const handlePrint = () => {
    const content = printRef.current.innerHTML;
    const win = window.open('', '_blank');
    win.document.write(`
      <html>
        <head>
          <title>Receipt ${donation?.receipt_number}</title>
          <link href="https://fonts.googleapis.com/css2?family=Nunito+Sans:wght@400;600;700;800&family=Quicksand:wght@600;700&display=swap" rel="stylesheet"/>
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { font-family: 'Nunito Sans', sans-serif; background: #fff; color: #1d1d1d; padding: 40px; }
            .print-content { max-width: 600px; margin: 0 auto; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="print-content">${content}</div>
          <script>window.onload = () => { window.print(); window.close(); }</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  if (loading) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-light)' }}>
          <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
          Loading receipt…
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', maxWidth: 400 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>❌</div>
          <h2 style={{ fontFamily: 'var(--font-head)', fontSize: 22, marginBottom: 10 }}>Receipt Not Found</h2>
          <p style={{ color: 'var(--text-light)', marginBottom: 24 }}>{error}</p>
          <Link to="/profile" className="btn btn-primary">Back to Profile</Link>
        </div>
      </div>
    );
  }

  if (!donation) return null;

  const isCompleted = donation.status === 'completed';
  const donorName   = donation.donor_display_name || 'Valued Donor';
  const amount      = Number(donation.amount || 0);
  const currency    = donation.currency?.toUpperCase() || 'INR';
  const donatedDate = new Date(donation.donated_at);

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh', padding: '40px 20px' }}>

      {/* Back + action buttons */}
      <div className="container" style={{ maxWidth: 720, marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <button onClick={() => navigate('/profile')}
            style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', color: 'var(--text)', cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>
            <ArrowLeft size={18} /> Back to Profile
          </button>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={handlePrint} className="btn btn-outline" style={{ padding: '9px 20px', fontSize: 13 }}>
              <Printer size={15} /> Print
            </button>
            <button onClick={handlePrint} className="btn btn-primary" style={{ padding: '9px 20px', fontSize: 13 }}>
              <Download size={15} /> Download PDF
            </button>
          </div>
        </div>
      </div>

      {/* Receipt card */}
      <div className="container" style={{ maxWidth: 720 }}>
        <div ref={printRef} style={{ background: '#fff', borderRadius: 20, overflow: 'hidden', boxShadow: 'var(--shadow-md)' }}>

          {/* Header */}
          <div style={{
            background: isCompleted
              ? 'linear-gradient(135deg, #f74f22 0%, #d93d12 100%)'
              : 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
            padding: '40px 48px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                <div style={{ width: 40, height: 40, background: 'rgba(255,255,255,0.2)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Heart size={20} color="#fff" fill="#fff" />
                </div>
                <span style={{ fontFamily: 'var(--font-head)', fontSize: 20, fontWeight: 700, color: '#fff' }}>CharityConnect</span>
              </div>
              <h1 style={{ fontFamily: 'var(--font-head)', fontSize: 28, fontWeight: 700, color: '#fff', marginBottom: 4 }}>
                Donation Receipt
              </h1>
              <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: 14 }}>
                Thank you for your generous contribution
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{
                background: isCompleted ? '#27ae60' : '#f59e0b',
                color: '#fff',
                padding: '6px 16px',
                borderRadius: 30,
                fontSize: 12,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                marginBottom: 12,
                display: 'inline-block',
              }}>
                {donation.status}
              </div>
              <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, marginBottom: 4 }}>Receipt No.</div>
              <div style={{ color: '#fff', fontFamily: 'monospace', fontSize: 15, fontWeight: 700 }}>
                {donation.receipt_number}
              </div>
            </div>
          </div>

          {/* Amount hero */}
          <div style={{ background: '#fafafa', borderBottom: '1px solid var(--border)', padding: '32px 48px', textAlign: 'center' }}>
            {isCompleted && (
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
                <CheckCircle size={36} color="#27ae60" />
              </div>
            )}
            <div style={{ fontSize: 13, color: 'var(--text-light)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>
              {isCompleted ? 'Amount Received' : 'Amount'}
            </div>
            <div style={{ fontFamily: 'var(--font-head)', fontSize: 52, fontWeight: 700, color: isCompleted ? '#27ae60' : 'var(--text-light)' }}>
              {currency} {amount.toLocaleString('en-IN')}
            </div>
            <div style={{ fontSize: 14, color: 'var(--text-light)', marginTop: 8 }}>
              {donation.donation_type === 'one_time' ? 'One-Time Donation' : donation.donation_type === 'offline' ? 'Offline Donation' : 'Recurring Donation'}
            </div>
          </div>

          {/* Details grid */}
          <div style={{ padding: '36px 48px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)', marginBottom: 32 }}>
              {[
                { label: 'Donor Name',    value: donorName },
                { label: 'Receipt Date',  value: donatedDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }) },
                { label: 'Project',       value: donation.project_title || 'General Fund' },
                { label: 'Payment Mode',  value: donation.donation_type === 'offline' ? (donation.offline_method || 'Cash/Bank Transfer') : 'Online (Razorpay)' },
                { label: 'Transaction Time', value: donatedDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) },
                { label: 'Status',        value: donation.status?.charAt(0).toUpperCase() + donation.status?.slice(1) },
              ].map((f, i) => (
                <div key={f.label} style={{
                  padding: '16px 20px',
                  background: i % 2 === 0 ? '#fff' : '#fafafa',
                  borderBottom: i < 4 ? '1px solid var(--border)' : 'none',
                  borderRight: i % 2 === 0 ? '1px solid var(--border)' : 'none',
                }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 5 }}>
                    {f.label}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-dark)' }}>{f.value}</div>
                </div>
              ))}
            </div>

            {/* Razorpay IDs if available */}
            {donation.payment?.razorpay_payment_id && (
              <div style={{ background: '#f8fafc', borderRadius: 10, padding: '16px 20px', marginBottom: 24, border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>
                  Payment Reference
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {[
                    { label: 'Order ID',   value: donation.payment?.razorpay_order_id },
                    { label: 'Payment ID', value: donation.payment?.razorpay_payment_id },
                  ].map(r => (
                    <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                      <span style={{ color: 'var(--text-light)' }}>{r.label}</span>
                      <span style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-dark)', fontWeight: 600 }}>{r.value || '—'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Message from donor */}
            {donation.message && (
              <div style={{ background: 'var(--primary-light)', borderRadius: 10, padding: '16px 20px', marginBottom: 24, borderLeft: '4px solid var(--primary)' }}>
                <div style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 700, marginBottom: 6 }}>Your Message</div>
                <p style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.7, fontStyle: 'italic' }}>"{donation.message}"</p>
              </div>
            )}

            {/* Impact note */}
            {isCompleted && (
              <div style={{ background: '#e6faf3', borderRadius: 12, padding: '20px 24px', marginBottom: 28, border: '1px solid #b2efd6' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <Heart size={20} color="#27ae60" fill="#27ae60" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: '#166534', marginBottom: 4 }}>Your Impact</div>
                    <p style={{ fontSize: 13, color: '#15803d', lineHeight: 1.7 }}>
                      Your donation of <strong>{currency} {amount.toLocaleString('en-IN')}</strong> to{' '}
                      <strong>{donation.project_title || 'the General Fund'}</strong> is helping transform lives.
                      Thank you for making a difference!
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Org footer */}
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 24, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 16, color: 'var(--text-dark)', marginBottom: 10 }}>CharityConnect</div>
                {[
                  { icon: MapPin, text: 'Mumbai, Maharashtra, India' },
                  { icon: Mail,   text: 'info@charityconnect.org' },
                  { icon: Phone,  text: '+91 98765 43210' },
                ].map(({ icon: Icon, text }) => (
                  <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, fontSize: 13, color: 'var(--text-light)' }}>
                    <Icon size={13} color="var(--primary)" /> {text}
                  </div>
                ))}
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.8 }}>
                  This is an official donation receipt.<br />
                  Please retain for your records.<br />
                  Donations are tax-exempt under applicable laws.
                </div>
                <div style={{ marginTop: 12, fontSize: 20, color: 'var(--primary)' }}>❤️</div>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom actions */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginTop: 28 }}>
          <Link to="/profile" className="btn btn-outline">View All Donations</Link>
          <Link to="/donate" className="btn btn-primary">Donate Again</Link>
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}