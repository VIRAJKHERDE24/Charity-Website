// src/components/common/StatCard.jsx

export default function StatCard({ title, value, icon: Icon, color, subtitle }) {
  return (
    <div style={{
      background:   'var(--card-bg)',
      borderRadius: 'var(--radius)',
      padding:      '20px 24px',
      boxShadow:    'var(--shadow)',
      display:      'flex',
      alignItems:   'center',
      gap:          16,
      border:       '1px solid var(--border)',
    }}>
      <div style={{
        width:        48, height: 48,
        borderRadius: 12,
        background:   `${color}18`,
        display:      'flex',
        alignItems:   'center',
        justifyContent: 'center',
        flexShrink:   0,
      }}>
        <Icon size={22} color={color} />
      </div>
      <div>
        <div style={{
          fontSize: 26, fontWeight: 700,
          color: 'var(--text-primary)', lineHeight: 1.2,
        }}>
          {value ?? '—'}
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
          {title}
        </div>
        {subtitle && (
          <div style={{ fontSize: 11, color: 'var(--text-light)', marginTop: 2 }}>
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}