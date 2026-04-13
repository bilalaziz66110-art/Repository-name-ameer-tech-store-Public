import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, total, limit, onChange }) {
  const totalPages = Math.ceil(total / limit);
  if (totalPages <= 1) return null;
  
  const pages = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  for (let i = start; i <= end; i++) pages.push(i);

  const btnStyle = (active) => ({
    width: 34, height: 34, border: active ? 'none' : '1px solid var(--border)',
    borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: active ? 700 : 500,
    background: active ? 'var(--primary)' : 'transparent',
    color: active ? 'white' : 'var(--text)', fontFamily: 'inherit',
    display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s'
  });

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center', padding: '16px 0' }}>
      <span style={{ fontSize: 12, color: 'var(--text-muted)', marginRight: 8 }}>
        {(page-1)*limit+1}–{Math.min(page*limit, total)} of {total}
      </span>
      <button style={btnStyle(false)} onClick={() => onChange(page-1)} disabled={page <= 1}>
        <ChevronLeft size={14} />
      </button>
      {start > 1 && <span style={{ color: 'var(--text-muted)' }}>...</span>}
      {pages.map(p => (
        <button key={p} style={btnStyle(p === page)} onClick={() => onChange(p)}>{p}</button>
      ))}
      {end < totalPages && <span style={{ color: 'var(--text-muted)' }}>...</span>}
      <button style={btnStyle(false)} onClick={() => onChange(page+1)} disabled={page >= totalPages}>
        <ChevronRight size={14} />
      </button>
    </div>
  );
}