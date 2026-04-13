import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Settings as SettingsIcon, Save, Lock, Store, DollarSign } from 'lucide-react';
import api from '../api/axios';
import { useSettings } from '../context/SettingsContext';

export default function Settings() {
  const { settings: ctxSettings, setSettings: setCtxSettings } = useSettings();
  const [settings, setSettings] = useState({ shop_name: '', address: '', phone: '', currency_symbol: '₨', currency_code: 'PKR', invoice_footer: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [pwLoading, setPwLoading] = useState(false);

  useEffect(() => {
    api.get('/settings').then(r => {
      if (r.data?.id) setSettings(r.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/settings', settings);
      setCtxSettings(settings);
      toast.success('Settings saved successfully!');
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to save'); }
    finally { setSaving(false); }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.confirm_password) return toast.error('New passwords do not match');
    if (pwForm.new_password.length < 6) return toast.error('Password must be at least 6 characters');
    setPwLoading(true);
    try {
      await api.put('/auth/change-password', { current_password: pwForm.current_password, new_password: pwForm.new_password });
      toast.success('Password changed successfully!');
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
    finally { setPwLoading(false); }
  };

  const f = (field, val) => setSettings(s => ({ ...s, [field]: val }));

  if (loading) return <div className="loading-center"><div className="loading-spinner" /></div>;

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <div className="page-header">
        <div><div className="page-title">Settings</div><div className="page-subtitle">Configure your shop information</div></div>
      </div>

      {/* Shop Info */}
      <form onSubmit={handleSave}>
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Store size={18} color="var(--primary)" />
              </div>
              <span className="card-title">Shop Information</span>
            </div>
          </div>
          <div className="card-body">
            <div className="form-grid form-grid-2" style={{ gap: 16 }}>
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label className="form-label">Shop Name</label>
                <input className="form-input" value={settings.shop_name || ''} onChange={e => f('shop_name', e.target.value)} placeholder="Ameer Tech Store" style={{ fontSize: 15, fontWeight: 600 }} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-input" value={settings.phone || ''} onChange={e => f('phone', e.target.value)} placeholder="+92 300 0000000" />
              </div>
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label className="form-label">Address</label>
                <textarea className="form-textarea" rows={3} value={settings.address || ''} onChange={e => f('address', e.target.value)} placeholder="Shop address, city, country" />
              </div>
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label className="form-label">Invoice Footer Message</label>
                <input className="form-input" value={settings.invoice_footer || ''} onChange={e => f('invoice_footer', e.target.value)} placeholder="Thank you for your business!" />
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>This text appears at the bottom of every invoice</div>
              </div>
            </div>
          </div>
        </div>

        {/* Currency */}
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <DollarSign size={18} color="var(--accent-dark)" />
              </div>
              <span className="card-title">Currency Settings</span>
            </div>
          </div>
          <div className="card-body">
            <div className="form-grid form-grid-2" style={{ gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Currency Symbol</label>
                <input className="form-input" value={settings.currency_symbol || ''} onChange={e => f('currency_symbol', e.target.value)} placeholder="₨" style={{ fontSize: 18, fontWeight: 700, width: 100 }} />
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>e.g. ₨, $, €, £</div>
              </div>
              <div className="form-group">
                <label className="form-label">Currency Code</label>
                <input className="form-input" value={settings.currency_code || ''} onChange={e => f('currency_code', e.target.value)} placeholder="PKR" style={{ fontFamily: 'monospace', fontWeight: 700, width: 120 }} />
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>e.g. PKR, USD, EUR</div>
              </div>
            </div>

            {/* Preview */}
            <div style={{ marginTop: 16, padding: '12px 16px', background: 'var(--bg)', borderRadius: 10, border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Preview</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--primary)' }}>
                {settings.currency_symbol}125,000 {settings.currency_code}
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
            <Save size={16} />{saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Change Password */}
      <form onSubmit={handlePasswordChange}>
        <div className="card" style={{ marginTop: 24 }}>
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--danger-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Lock size={18} color="var(--danger)" />
              </div>
              <span className="card-title">Change Password</span>
            </div>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 400 }}>
              <div className="form-group">
                <label className="form-label">Current Password</label>
                <input className="form-input" type="password" value={pwForm.current_password} onChange={e => setPwForm(f => ({ ...f, current_password: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input className="form-input" type="password" value={pwForm.new_password} onChange={e => setPwForm(f => ({ ...f, new_password: e.target.value }))} required minLength={6} />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm New Password</label>
                <input className="form-input" type="password" value={pwForm.confirm_password} onChange={e => setPwForm(f => ({ ...f, confirm_password: e.target.value }))} required />
                {pwForm.confirm_password && pwForm.new_password !== pwForm.confirm_password && (
                  <div style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>Passwords do not match</div>
                )}
              </div>
              <div>
                <button type="submit" className="btn btn-danger" disabled={pwLoading}>
                  <Lock size={14} />{pwLoading ? 'Changing...' : 'Change Password'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* System Info */}
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header"><span className="card-title">System Information</span></div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {[
              { label: 'System Name', val: 'Ameer Tech Store – Management System' },
              { label: 'Version', val: '1.0.0' },
              { label: 'Database', val: 'SQLite (better-sqlite3)' },
              { label: 'Backend', val: 'Node.js + Express' },
              { label: 'Frontend', val: 'React + Vite' },
              { label: 'Developer', val: 'Custom Built' },
            ].map(({ label, val }) => (
              <div key={label} style={{ padding: '12px', background: 'var(--bg)', borderRadius: 10 }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{val}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
