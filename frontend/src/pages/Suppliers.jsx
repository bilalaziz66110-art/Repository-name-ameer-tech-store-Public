import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Plus, Search, Truck, Edit2, Trash2 } from 'lucide-react';
import api from '../api/axios';
import { useSettings } from '../context/SettingsContext';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';

const EMPTY = { name: '', phone: '', address: '' };

export default function Suppliers() {
  const { fmt } = useSettings();
  const [data, setData] = useState([]); const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1); const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false); const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(EMPTY); const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try { const r = await api.get('/suppliers', { params: { page, limit: 20, search } }); setData(r.data.data); setTotal(r.data.total); }
    catch { toast.error('Failed to load'); } finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => { setPage(1); }, [search]);

  const openAdd = () => { setEditItem(null); setForm(EMPTY); setShowModal(true); };
  const openEdit = (item) => { setEditItem(item); setForm({ name: item.name, phone: item.phone || '', address: item.address || '' }); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editItem) { await api.put(`/suppliers/${editItem.id}`, form); toast.success('Updated'); }
      else { await api.post('/suppliers', form); toast.success('Supplier added'); }
      setShowModal(false); loadData();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try { await api.delete(`/suppliers/${deleteTarget.id}`); toast.success('Deleted'); setDeleteTarget(null); loadData(); }
    catch (err) { toast.error(err.response?.data?.error || 'Cannot delete'); }
    finally { setDeleting(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Suppliers</div><div className="page-subtitle">Manage your suppliers</div></div>
        <button className="btn btn-primary" onClick={openAdd}><Plus size={15} />Add Supplier</button>
      </div>
      <div className="card" style={{ marginBottom: 20, padding: '16px 20px' }}>
        <div style={{ position: 'relative', maxWidth: 340 }}>
          <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input className="form-input" style={{ paddingLeft: 32 }} placeholder="Search suppliers..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>
      <div className="card">
        <div className="card-header"><span className="card-title">All Suppliers</span><span className="badge badge-primary">{total}</span></div>
        {loading ? <div className="loading-center"><div className="loading-spinner" /></div> : (
          <>
            <div className="table-container" style={{ borderRadius: 0, border: 'none', borderTop: '1px solid var(--border)' }}>
              <table>
                <thead><tr><th>#</th><th>Name</th><th>Phone</th><th>Address</th><th>Balance Due</th><th>Actions</th></tr></thead>
                <tbody>
                  {data.length === 0 ? (
                    <tr><td colSpan={6}><div className="empty-state"><Truck size={36} /><div className="empty-state-title">No suppliers yet</div></div></td></tr>
                  ) : data.map((s, i) => (
                    <tr key={s.id}>
                      <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{(page-1)*20+i+1}</td>
                      <td style={{ fontWeight: 600 }}>{s.name}</td>
                      <td>{s.phone || '—'}</td>
                      <td style={{ fontSize: 12, color: 'var(--text-secondary)', maxWidth: 200 }}>{s.address || '—'}</td>
                      <td><span style={{ color: s.balance > 0 ? 'var(--danger)' : 'var(--accent-dark)', fontWeight: 700 }}>{fmt(s.balance)}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(s)}><Edit2 size={13} color="var(--primary)" /></button>
                          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setDeleteTarget(s)}><Trash2 size={13} color="var(--danger)" /></button>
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

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal modal-md" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editItem ? 'Edit Supplier' : 'Add Supplier'}</span>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Address</label><textarea className="form-textarea" rows={3} value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editItem ? 'Save Changes' : 'Add Supplier'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmModal open={!!deleteTarget} title="Delete Supplier?" message={`Delete "${deleteTarget?.name}"? This cannot be undone.`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
    </div>
  );
}