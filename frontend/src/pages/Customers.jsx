import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Plus, Search, Users, Edit2, Trash2, History } from 'lucide-react';
import api from '../api/axios';
import { useSettings } from '../context/SettingsContext';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';

const EMPTY = { name: '', phone: '', address: '', email: '' };

export default function Customers() {
  const { fmt } = useSettings();
  const [data, setData] = useState([]); const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1); const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false); const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleteTarget, setDeleteTarget] = useState(null); const [deleting, setDeleting] = useState(false);
  const [historyCustomer, setHistoryCustomer] = useState(null); const [history, setHistory] = useState([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const r = await api.get('/customers', { params: { page, limit: 20, search } });
      setData(r.data.data); setTotal(r.data.total);
    } catch { toast.error('Failed to load'); } finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, [page, search]);
  useEffect(() => { setPage(1); }, [search]);

  const openAdd = () => { setEditItem(null); setForm(EMPTY); setShowModal(true); };
  const openEdit = (c) => { setEditItem(c); setForm({ name: c.name, phone: c.phone || '', address: c.address || '', email: c.email || '' }); setShowModal(true); };

  const loadHistory = async (c) => {
    setHistoryCustomer(c);
    try { const r = await api.get(`/customers/${c.id}/history`); setHistory(r.data); }
    catch { toast.error('Failed to load history'); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editItem) { await api.put(`/customers/${editItem.id}`, form); toast.success('Updated'); }
      else { await api.post('/customers', form); toast.success('Customer added'); }
      setShowModal(false); loadData();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try { await api.delete(`/customers/${deleteTarget.id}`); toast.success('Deleted'); setDeleteTarget(null); loadData(); }
    catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    finally { setDeleting(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Customers</div><div className="page-subtitle">Manage registered customers</div></div>
        <button className="btn btn-primary" onClick={openAdd}><Plus size={15} />Add Customer</button>
      </div>

      <div className="card" style={{ marginBottom: 20, padding: '16px 20px' }}>
        <div style={{ position: 'relative', maxWidth: 340 }}>
          <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input className="form-input" style={{ paddingLeft: 32 }} placeholder="Search customers..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="card">
        <div className="card-header"><span className="card-title">All Customers</span><span className="badge badge-primary">{total}</span></div>
        {loading ? <div className="loading-center"><div className="loading-spinner" /></div> : (
          <>
            <div className="table-container" style={{ borderRadius: 0, border: 'none', borderTop: '1px solid var(--border)' }}>
              <table>
                <thead><tr><th>#</th><th>Name</th><th>Phone</th><th>Email</th><th>Sales</th><th>Total Spent</th><th>Actions</th></tr></thead>
                <tbody>
                  {data.length === 0 ? (
                    <tr><td colSpan={7}><div className="empty-state"><Users size={36} /><div className="empty-state-title">No customers yet</div></div></td></tr>
                  ) : data.map((c, i) => (
                    <tr key={c.id}>
                      <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{(page - 1) * 20 + i + 1}</td>
                      <td style={{ fontWeight: 600 }}>{c.name}</td>
                      <td>{c.phone || '—'}</td>
                      <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{c.email || '—'}</td>
                      <td><span className="badge badge-gray">{c.sale_count}</span></td>
                      <td style={{ fontWeight: 700, color: 'var(--accent-dark)' }}>{fmt(c.total_spent)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="btn btn-ghost btn-sm btn-icon" title="History" onClick={() => loadHistory(c)}><History size={13} color="var(--primary)" /></button>
                          <button className="btn btn-ghost btn-sm btn-icon" title="Edit" onClick={() => openEdit(c)}><Edit2 size={13} color="var(--primary)" /></button>
                          <button className="btn btn-ghost btn-sm btn-icon" title="Delete" onClick={() => setDeleteTarget(c)}><Trash2 size={13} color="var(--danger)" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} total={total} limit={20} onChange={setPage} />
          </>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal modal-md" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editItem ? 'Edit Customer' : 'Add Customer'}</span>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required /></div>
                <div className="form-grid form-grid-2">
                  <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+92 300 0000000" /></div>
                  <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="email@example.com" /></div>
                </div>
                <div className="form-group"><label className="form-label">Address</label><textarea className="form-textarea" rows={2} value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editItem ? 'Save Changes' : 'Add Customer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* History Modal */}
      {historyCustomer && (
        <div className="modal-overlay" onClick={() => setHistoryCustomer(null)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Purchase History — {historyCustomer.name}</span>
              <button className="btn btn-ghost btn-icon" onClick={() => setHistoryCustomer(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ padding: 0 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr style={{ background: 'var(--bg)' }}>
                  {['Invoice', 'Date', 'Items', 'Total', 'Status'].map(h => (
                    <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)', textTransform: 'uppercase' }}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {history.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)', fontSize: 13 }}>No purchases found</td></tr>
                  ) : history.map(s => (
                    <tr key={s.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '10px 14px' }}><span className="imei-text">{s.invoice_number}</span></td>
                      <td style={{ padding: '10px 14px', fontSize: 12 }}>{s.sale_date}</td>
                      <td style={{ padding: '10px 14px', fontSize: 12, color: 'var(--text-secondary)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.items || '—'}</td>
                      <td style={{ padding: '10px 14px', fontWeight: 700 }}>{fmt(s.total_amount - s.discount)}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <span className={`badge ${s.payment_received >= (s.total_amount - s.discount) ? 'badge-success' : 'badge-warning'}`}>
                          {s.payment_received >= (s.total_amount - s.discount) ? 'Paid' : 'Partial'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal open={!!deleteTarget} title="Delete Customer?" message={`Delete "${deleteTarget?.name}"? Their sales history will be kept.`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
    </div>
  );
}
