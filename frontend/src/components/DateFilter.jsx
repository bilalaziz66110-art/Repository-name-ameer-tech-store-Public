import { useState } from 'react';
import { Calendar } from 'lucide-react';

const PRESETS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'this_week', label: 'This Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'this_year', label: 'This Year' },
  { value: 'custom', label: 'Custom Range' },
];

export default function DateFilter({ value, onChange, startDate, endDate, onStartChange, onEndChange }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <div style={{ display: 'flex', background: 'var(--bg)', borderRadius: 9, border: '1px solid var(--border)', overflow: 'hidden' }}>
        {PRESETS.map(preset => (
          <button
            key={preset.value}
            onClick={() => onChange(preset.value)}
            style={{
              padding: '6px 12px', border: 'none', cursor: 'pointer', fontSize: 12,
              fontFamily: 'inherit', fontWeight: value === preset.value ? 700 : 500,
              background: value === preset.value ? 'var(--primary)' : 'transparent',
              color: value === preset.value ? 'white' : 'var(--text-secondary)',
              transition: 'all 0.15s ease', whiteSpace: 'nowrap'
            }}
          >
            {preset.label}
          </button>
        ))}
      </div>
      {value === 'custom' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <input
            type="date" value={startDate || ''} onChange={e => onStartChange(e.target.value)}
            className="form-input" style={{ width: 140, fontSize: 12, padding: '5px 8px' }}
          />
          <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>to</span>
          <input
            type="date" value={endDate || ''} onChange={e => onEndChange(e.target.value)}
            className="form-input" style={{ width: 140, fontSize: 12, padding: '5px 8px' }}
          />
        </div>
      )}
    </div>
  );
}