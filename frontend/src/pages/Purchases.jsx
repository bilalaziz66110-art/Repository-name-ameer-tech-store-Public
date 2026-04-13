import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, Eye, ShoppingCart, X } from 'lucide-react';
import api from '../api/axios';
import { useSettings } from '../context/SettingsContext';
import DateFilter from '../components/DateFilter';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';

const EMPTY_ITEM = { imei: '', brand: '', model: '', variant: '', color: '', ram: '', storage: '', purchase_price: '', sale_price: '' };

export default function Purchases() {
  const { fmt } = useSettings();
  const [data, setData] = useState([]); const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1); const [filter, setFilter] = useState('this_month');
  const [startDate, setStartDate] = useState(''); const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [viewItem, setViewItem] = useState(null);
  const [suppliers, setSuppliers] = useState([]);
  const [form, setForm] = useState({ supplier_id: '', paid_amount: '', payment_status: 'pending', notes: '', purchase_date: new Date().toISOString().split('T')[0] });
  const [items, setItems] = useState([{ ...EMPTY_ITEM }]);
  const [deleteTarget, setDeleteTarget] = useState(null); const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20, filter, ...(filter === 'custom' ? { start_date: startDate, end_date: endDate } : {}) };
      const r = await api.get('/purchases', { params });
      setData(r.data.data); setTotal(r.data.total);
    } catch { toast.error('Failed to load'); } finally { setLoading(false); }
  }, [page, filter, startDate, endDate]);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => { api.get('/suppliers', { params: { limit: 200 } }).then(r => setSuppliers(r.data.data)).catch(() => {}); }, []);

  const addItem = () => setItems(prev => [...prev, { ...EMPTY_ITEM }]);
  const removeItem = (i) => setItems(prev => prev.filter((_, idx) => idx !== i));
  const updateItem = (i, field, val) => setItems(prev => prev.map((item, idx) => idx === i ? { ...item, [field]: val } : item));

  const totalAmount = items.reduce((s, i) => s + (parseFloat(i.purchase_price) || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (items.some(i => !i.imei || !i.brand || !i.model)) return toast.error('All items need IMEI, brand, model');
    try {
      await api.post('/purchases', { ...form, items });
      toast.success('Purchase recorded and stock added!');
      setShowModal(false);
      setForm({ supplier_id: '', paid_amount: '', payment_status: 'pending', notes: '', purchase_date: new Date().toISOString().split('T')[0] });
      setItems([{ ...EMPTY_ITEM }]);
      loadData();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
  };

  const handleView = async (id) => {
    try { const r = await api.get(`/purchases/${id}`); setViewItem(r.data); } catch { toast.error('Failed to load'); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try { await api.delete(`/purchases/${deleteTarget.id}`); toast.success('Deleted and stock removed'); setDeleteTarget(null); loadData(); }
    catch (err) { toast.error(err.response?.data?.error || 'Cannot delete'); }
    finally { setDeleting(false); }
  };

  const statusColors = { paid: 'badge-success', partial: 'badge-warning', pending: 'badge-danger' };

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Purchases</div><div className="page-subtitle">Stock procurement records</div></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={15} />New Purchase</button>
      </div>

      <div className="card" style={{ marginBottom: 20, padding: '14px 20px' }}>
        <DateFilter value={filter} onChange={setFilter} startDate={startDate} endDate={endDate} onStartChange={setStartDate} onEndChange={setEndDate} />
      </div>

      <div className="card">
        <div className="card-header"><span className="card-title">Purchase History</span><span className="badge badge-primary">{total} records</span></div>
        {loading ? <div className="loading-center"><div className="loading-spinner" /></div> : (
          <>
            <div className="table-container" style={{ borderRadius: 0, border: 'none', borderTop: '1px solid var(--border)' }}>
              <table>
                <thead><tr><th>Date</th><th>Supplier</th><th>Items</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {data.length === 0 ? (
                    <tr><td colSpan={8}><div className="empty-state"><ShoppingCart size={36} /><div className="empty-state-title">No purchases yet</div></div></td></tr>
                  ) : data.map(p => (
                    <tr key={p.id}>
                      <td style={{ fontSize: 12 }}>{p.purchase_date}</td>
                      <td style={{ fontWeight: 600 }}>{p.supplier_name || '—'}</td>
                      <td><span className="badge badge-primary">{p.item_count} units</span></td>
                      <td style={{ fontWeight: 700 }}>{fmt(p.total_amount)}</td>
                      <td style={{ color: 'var(--accent-dark)', fontWeight: 600 }}>{fmt(p.paid_amount)}</td>
                      <td style={{ color: 'var(--danger)', fontWeight: 600 }}>{fmt(p.total_amount - p.paid_amount)}</td>
                      <td><span className={`badge ${statusColors[p.payment_status] || 'badge-gray'}`}>{p.payment_status}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => handleView(p.id)}><Eye size={13} color="var(--primary)" /></button>
                          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setDeleteTarget(p)}><Trash2 size={13} color="var(--danger)" /></button>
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

      {/* New Purchase Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal modal-xl" onClick={e => e.stopPropagation()} style={{ maxWidth: 1000 }}>
            <div className="modal-header">
              <span className="modal-title">New Purchase — Add Stock</span>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {/* Purchase Info */}
                <div className="form-grid form-grid-3" style={{ marginBottom: 20 }}>
                  <div className="form-group">
                    <label className="form-label">Supplier</label>
                    <select className="form-select" value={form.supplier_id} onChange={e => setForm(f => ({ ...f, supplier_id: e.target.value }))}>
                      <option value="">Select supplier</option>
                      {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Purchase Date</label>
                    <input className="form-input" type="date" value={form.purchase_date} onChange={e => setForm(f => ({ ...f, purchase_date: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Status</label>
                    <select className="form-select" value={form.payment_status} onChange={e => setForm(f => ({ ...f, payment_status: e.target.value }))}>
                      <option value="pending">Pending</option>
                      <option value="partial">Partial</option>
                      <option value="paid">Paid</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Amount Paid</label>
                    <input className="form-input" type="number" value={form.paid_amount} onChange={e => setForm(f => ({ ...f, paid_amount: e.target.value }))} placeholder="0" />
                  </div>
                  <div className="form-group" style={{ gridColumn: '2 / -1' }}>
                    <label className="form-label">Notes</label>
                    <input className="form-input" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional notes" />
                  </div>
                </div>

                <div className="divider" />

                {/* Items */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>Stock Items ({items.length})</div>
                  <button type="button" className="btn btn-outline btn-sm" onClick={addItem}><Plus size={13} />Add Row</button>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: 'var(--bg)' }}>
                        {['IMEI', 'Brand', 'Model', 'Variant', 'Color', 'RAM', 'Storage', 'Purchase ₨', 'Sale ₨', ''].map(h => (
                          <th key={h} style={{ padding: '8px 8px', fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap', textAlign: 'left' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                          {['imei', 'brand', 'model', 'variant', 'color', 'ram', 'storage'].map(field => (
                            <td key={field} style={{ padding: '4px 4px' }}>
                              <input
                                className="form-input" style={{ minWidth: field === 'imei' ? 140 : 80, fontSize: 12, padding: '6px 8px', fontFamily: field === 'imei' ? 'monospace' : 'inherit' }}
                                value={item[field]} onChange={e => updateItem(i, field, e.target.value)}
                                placeholder={field.toUpperCase()}
                                required={field === 'imei' || field === 'brand' || field === 'model'}
                              />
                            </td>
                          ))}
                          <td style={{ padding: '4px 4px' }}>
                            <input className="form-input" type="number" style={{ width: 90, fontSize: 12, padding: '6px 8px' }} value={item.purchase_price} onChange={e => updateItem(i, 'purchase_price', e.target.value)} placeholder="0" required />
                          </td>
                          <td style={{ padding: '4px 4px' }}>
                            <input className="form-input" type="number" style={{ width: 90, fontSize: 12, padding: '6px 8px' }} value={item.sale_price} onChange={e => updateItem(i, 'sale_price', e.target.value)} placeholder="0" />
                          </td>
                          <td style={{ padding: '4px 8px' }}>
                            {items.length > 1 && <button type="button" onClick={() => removeItem(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)' }}><X size={16} /></button>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ marginTop: 16, textAlign: 'right', fontSize: 15, fontWeight: 700 }}>
                  Total: <span style={{ color: 'var(--primary)' }}>{fmt(totalAmount)}</span>
                  {form.paid_amount && <span style={{ marginLeft: 16, fontSize: 13, color: 'var(--danger)', fontWeight: 600 }}>Balance: {fmt(totalAmount - parseFloat(form.paid_amount))}</span>}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Record Purchase & Add Stock</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewItem && (
        <div className="modal-overlay" onClick={() => setViewItem(null)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Purchase #{viewItem.id} — {viewItem.supplier_name}</span>
              <button className="btn btn-ghost btn-icon" onClick={() => setViewItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-grid form-grid-3" style={{ marginBottom: 20 }}>
                <div><div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>DATE</div><div style={{ fontWeight: 600 }}>{viewItem.purchase_date}</div></div>
                <div><div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>TOTAL</div><div style={{ fontWeight: 700, color: 'var(--primary)' }}>{fmt(viewItem.total_amount)}</div></div>
                <div><div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>STATUS</div><span className={`badge ${statusColors[viewItem.payment_status] || 'badge-gray'}`}>{viewItem.payment_status}</span></div>
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr style={{ background: 'var(--bg)' }}>
                  {['IMEI', 'Brand', 'Model', 'Variant', 'Color', 'Purchase Price'].map(h => <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)', textTransform: 'uppercase' }}>{h}</th>)}
                </tr></thead>
                <tbody>
                  {viewItem.items?.map(item => (
                    <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '10px 12px' }}><span className="imei-text">{item.imei}</span></td>
                      <td style={{ padding: '10px 12px', fontWeight: 600 }}>{item.brand}</td>
                      <td style={{ padding: '10px 12px' }}>{item.model}</td>
                      <td style={{ padding: '10px 12px', fontSize: 12, color: 'var(--text-secondary)' }}>{item.variant}</td>
                      <td style={{ padding: '10px 12px', fontSize: 12, color: 'var(--text-secondary)' }}>{item.color}</td>
                      <td style={{ padding: '10px 12px', fontWeight: 700 }}>{fmt(item.purchase_price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal open={!!deleteTarget} title="Delete Purchase?" message="This will remove all stock units in this purchase. Only possible if none are sold." onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
    </div>
  );
}