// src/components/common/Badge.jsx

const colors = {
  active:    { bg: '#e8f5e9', color: '#27ae60' },
  completed: { bg: '#e3f2fd', color: '#1976d2' },
  pending:   { bg: '#fff3e0', color: '#f57c00' },
  failed:    { bg: '#fce4ec', color: '#c62828' },
  inactive:  { bg: '#f5f5f5', color: '#757575' },
  draft:     { bg: '#f3e5f5', color: '#7b1fa2' },
  paused:    { bg: '#e0f7fa', color: '#00838f' },
  admin:     { bg: '#fce4ec', color: '#c62828' },
  donor:     { bg: '#e8f5e9', color: '#2e7d32' },
  volunteer: { bg: '#e3f2fd', color: '#1565c0' },
};

export default function Badge({ status }) {
  const s   = status?.toLowerCase() || 'pending';
  const cfg = colors[s] || { bg: '#f5f5f5', color: '#757575' };

  return (
    <span style={{
      display:      'inline-flex',
      alignItems:   'center',
      padding:      '3px 10px',
      borderRadius: 20,
      fontSize:     11,
      fontWeight:   600,
      background:   cfg.bg,
      color:        cfg.color,
      textTransform: 'capitalize',
    }}>
      {status}
    </span>
  );
}