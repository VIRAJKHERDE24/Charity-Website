// src/components/common/Table.jsx

export default function Table({ columns, data, loading }) {
  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-light)' }}>
        Loading...
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: 'var(--bg)', borderBottom: '2px solid var(--border)' }}>
            {columns.map((col) => (
              <th key={col.key} style={{
                padding:   '12px 16px',
                textAlign: 'left',
                fontSize:  11,
                fontWeight: 700,
                color:     'var(--text-secondary)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                whiteSpace: 'nowrap',
              }}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                style={{ padding: 40, textAlign: 'center', color: 'var(--text-light)' }}
              >
                No records found.
              </td>
            </tr>
          ) : (
            data.map((row, i) => (
              <tr key={row.id || i} style={{
                borderBottom: '1px solid var(--border)',
                transition:   'background 0.15s',
              }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                {columns.map((col) => (
                  <td key={col.key} style={{
                    padding:  '14px 16px',
                    fontSize: 13,
                    color:    'var(--text-primary)',
                  }}>
                    {col.render ? col.render(row) : row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}