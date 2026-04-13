import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, CreditCard } from 'lucide-react';
import api from '../api/axios';
import { useSettings } from '../context/SettingsContext';
import DateFilter from '../components/DateFilter';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';

export default function SupplierPayments() {
  const { fmt } = useSettings();
  const [data, setData] = useState([]); const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('this_month');
  const [startDate, setStartDate] = useState(''); const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const [supplierFilter, setSupplierFilter] = useState('');
  const [form, setForm] = useState({ supplier_id: '', amount: '', payment_method: 'cash', notes: '', payment_date: new Date().toISOString().split('T')[0] });
  const [deleteTarget, setDeleteTarget] = useState(null); const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20, filter, ...(supplierFilter ? { supplier_id: supplierFilter } : {}), ...(filter === 'custom' ? { start_date: startDate, end_date: endDate } : {}) };
      const r = await api.get('/supplier-payments', { params });
      setData(r.data.data); setTotal(r.data.total);
    } catch { toast.error('Failed to load'); } finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, [page, filter, supplierFilter, startDate, endDate]);
  useEffect(() => { api.get('/suppliers', { params: { limit: 200 } }).then(r => setSuppliers(r.data.data)).catch(() => {}); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.supplier_id || !form.amount) return toast.error('Supplier and amount required');
    try {
      await api.post('/supplier-payments', form);
      toast.success('Payment recorded and balance updated');
      setShowModal(false);
      setForm({ supplier_id: '', amount: '', payment_method: 'cash', notes: '', payment_date: new Date().toISOString().split('T')[0] });
      loadData();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try { await api.delete(`/supplier-payments/${deleteTarget.id}`); toast.success('Deleted and balance restored'); setDeleteTarget(null); loadData(); }
    catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    finally { setDeleting(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Supplier Payments</div><div className="page-subtitle">Payments made to suppliers</div></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={15} />Record Payment</button>
      </div>

      <div className="card" style={{ marginBottom: 20, padding: '14px 20px' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <DateFilter value={filter} onChange={setFilter} startDate={startDate} endDate={endDate} onStartChange={setStartDate} onEndChange={setEndDate} />
          <select className="form-select" style={{ width: 180, fontSize: 13 }} value={supplierFilter} onChange={e => setSupplierFilter(e.target.value)}>
            <option value="">All Suppliers</option>
            {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><span className="card-title">Payment Records</span><span className="badge badge-primary">{total} payments</span></div>
        {loading ? <div className="loading-center"><div className="loading-spinner" /></div> : (
          <>
            <div className="table-container" style={{ borderRadius: 0, border: 'none', borderTop: '1px solid var(--border)' }}>
              <table>
                <thead><tr><th>Date</th><th>Supplier</th><th>Amount</th><th>Method</th><th>Notes</th><th>Actions</th></tr></thead>
                <tbody>
                  {data.length === 0 ? (
                    <tr><td colSpan={6}><div className="empty-state"><CreditCard size={36} /><div className="empty-state-title">No payments yet</div></div></td></tr>
                  ) : data.map(p => (
                    <tr key={p.id}>
                      <td style={{ fontSize: 12 }}>{p.payment_date}</td>
                      <td style={{ fontWeight: 600 }}>{p.supplier_name}</td>
                      <td style={{ fontWeight: 700, color: 'var(--accent-dark)' }}>{fmt(p.amount)}</td>
                      <td><span className="badge badge-gray" style={{ textTransform: 'capitalize' }}>{p.payment_method}</span></td>
                      <td style={{ fontSize: 12, color: 'var(--text-secondary)', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.notes || '—'}</td>
                      <td>
                        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setDeleteTarget(p)}><Trash2 size={13} color="var(--danger)" /></button>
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
              <span className="modal-title">Record Supplier Payment</span>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="form-group">
                  <label className="form-label">Supplier *</label>
                  <select className="form-select" value={form.supplier_id} onChange={e => setForm(f => ({ ...f, supplier_id: e.target.value }))} required>
                    <option value="">Select supplier...</option>
                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name} — Due: {s.balance}</option>)}
                  </select>
                </div>
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Amount *</label>
                    <input className="form-input" type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required min="1" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Method</label>
                    <select className="form-select" value={form.payment_method} onChange={e => setForm(f => ({ ...f, payment_method: e.target.value }))}>
                      {['cash', 'bank transfer', 'easypaisa', 'jazzcash', 'card'].map(m => <option key={m} value={m} style={{ textTransform: 'capitalize' }}>{m}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date</label>
                    <input className="form-input" type="date" value={form.payment_date} onChange={e => setForm(f => ({ ...f, payment_date: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <input className="form-input" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional" />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Record Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmModal open={!!deleteTarget} title="Delete Payment?" message="This will delete the payment and restore supplier balance." onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
    </div>
  );
}
