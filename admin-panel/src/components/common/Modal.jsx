// src/components/common/Modal.jsx

import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, children, width = 520 }) {
  if (!open) return null;

  return (
    <div style={{
      position:   'fixed',
      inset:      0,
      background: 'rgba(0,0,0,0.5)',
      display:    'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex:     1000,
      padding:    20,
    }}
      onClick={onClose}
    >
      <div style={{
        background:   'var(--card-bg)',
        borderRadius: 'var(--radius)',
        width:        '100%',
        maxWidth:     width,
        boxShadow:    'var(--shadow-md)',
        maxHeight:    '90vh',
        overflowY:    'auto',
      }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{
          display:      'flex',
          alignItems:   'center',
          justifyContent: 'space-between',
          padding:      '20px 24px',
          borderBottom: '1px solid var(--border)',
        }}>
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>{title}</h3>
          <button
            onClick={onClose}
            style={{
              background: 'none', border: 'none',
              cursor: 'pointer', padding: 4,
              color: 'var(--text-secondary)',
            }}
          >
            <X size={18} />
          </button>
        </div>
        {/* Body */}
        <div style={{ padding: '24px' }}>
          {children}
        </div>
      </div>
    </div>
  );
}