import { useState, useEffect, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, Eye, Printer, Search, BarChart2 } from 'lucide-react';
import api from '../api/axios';
import { useSettings } from '../context/SettingsContext';
import DateFilter from '../components/DateFilter';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';
import InvoicePrint from '../components/InvoicePrint';

const EMPTY_FORM = {
  customer_type: 'walk-in',
  customer_id: '',
  customer_name: '',
  customer_phone: '',
  customer_address: '',
  delivery_charges: '',
  courier_notes: '',
  discount: '',
  payment_received: '',
  payment_method: 'cash',
  sale_date: new Date().toISOString().split('T')[0],
};

const EMPTY_ITEM = { brand: '', model: '', variant: '', mobile_unit_id: '', imei: '', sale_price: '', discount: '', color: '' };

export default function Sales() {
  const { fmt } = useSettings();
  const [data, setData] = useState([]); const [total, setTotal] = useState(0); const [totals, setTotals] = useState({});
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('today');
  const [startDate, setStartDate] = useState(''); const [endDate, setEndDate] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [items, setItems] = useState([{ ...EMPTY_ITEM }]);
  const [customers, setCustomers] = useState([]);
  // Cascading dropdown state per item
  const [brandOptions, setBrandOptions] = useState({});
  const [modelOptions, setModelOptions] = useState({});
  const [variantOptions, setVariantOptions] = useState({});
  const [imeiOptions, setImeiOptions] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null); const [deleting, setDeleting] = useState(false);
  const [invoiceSale, setInvoiceSale] = useState(null);
  const [viewSale, setViewSale] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20, filter, search, ...(filter === 'custom' ? { start_date: startDate, end_date: endDate } : {}) };
      const r = await api.get('/sales', { params });
      setData(r.data.data); setTotal(r.data.total); setTotals(r.data.totals || {});
    } catch { toast.error('Failed to load'); } finally { setLoading(false); }
  }, [page, filter, search, startDate, endDate]);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => { setPage(1); }, [filter, search]);
  useEffect(() => {
    api.get('/customers', { params: { limit: 500 } }).then(r => setCustomers(r.data.data)).catch(() => {});
    // Load all brands once
    api.get('/inventory/brands').then(r => {
      const opts = {}; r.data.forEach(b => { opts[b] = true; });
      setBrandOptions({ _all: r.data });
    }).catch(() => {});
  }, []);

  // Cascading: load models when brand changes for an item
  const handleBrandChange = async (idx, brand) => {
    updateItem(idx, 'brand', brand);
    updateItem(idx, 'model', ''); updateItem(idx, 'variant', ''); updateItem(idx, 'mobile_unit_id', ''); updateItem(idx, 'imei', '');
    if (!brand) return;
    try {
      const r = await api.get('/inventory/models', { params: { brand } });
      setModelOptions(prev => ({ ...prev, [idx]: r.data }));
      setVariantOptions(prev => ({ ...prev, [idx]: [] }));
      setImeiOptions(prev => ({ ...prev, [idx]: [] }));
    } catch {}
  };

  const handleModelChange = async (idx, model) => {
    const brand = items[idx].brand;
    updateItem(idx, 'model', model);
    updateItem(idx, 'variant', ''); updateItem(idx, 'mobile_unit_id', ''); updateItem(idx, 'imei', '');
    if (!model) return;
    try {
      const r = await api.get('/inventory/variants', { params: { brand, model } });
      setVariantOptions(prev => ({ ...prev, [idx]: r.data }));
      setImeiOptions(prev => ({ ...prev, [idx]: [] }));
    } catch {}
  };

  const handleVariantChange = async (idx, variant) => {
    const { brand, model } = items[idx];
    updateItem(idx, 'variant', variant);
    updateItem(idx, 'mobile_unit_id', ''); updateItem(idx, 'imei', '');
    if (!variant) return;
    try {
      const r = await api.get('/inventory/available-imeis', { params: { brand, model, variant } });
      setImeiOptions(prev => ({ ...prev, [idx]: r.data }));
    } catch {}
  };

  const handleImeiChange = (idx, mobile_unit_id) => {
    const selected = (imeiOptions[idx] || []).find(u => u.id == mobile_unit_id);
    updateItem(idx, 'mobile_unit_id', mobile_unit_id);
    if (selected) {
      updateItem(idx, 'imei', selected.imei);
      updateItem(idx, 'color', selected.color || '');
      if (!items[idx].sale_price) updateItem(idx, 'sale_price', selected.sale_price || '');
    }
  };

  const updateItem = (idx, field, val) => setItems(prev => prev.map((it, i) => i === idx ? { ...it, [field]: val } : it));
  const addItem = () => setItems(prev => [...prev, { ...EMPTY_ITEM }]);
  const removeItem = (idx) => {
    setItems(prev => prev.filter((_, i) => i !== idx));
    setModelOptions(prev => { const n = { ...prev }; delete n[idx]; return n; });
    setVariantOptions(prev => { const n = { ...prev }; delete n[idx]; return n; });
    setImeiOptions(prev => { const n = { ...prev }; delete n[idx]; return n; });
  };

  const subtotal = useMemo(() => items.reduce((s, i) => s + (parseFloat(i.sale_price) || 0) - (parseFloat(i.discount) || 0), 0), [items]);
  const grandTotal = subtotal + (parseFloat(form.delivery_charges) || 0) - (parseFloat(form.discount) || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const invalid = items.find(i => !i.mobile_unit_id || !i.sale_price);
    if (invalid) return toast.error('Select IMEI and enter sale price for all items');
    try {
      const payload = {
        ...form,
        items: items.map(i => ({ mobile_unit_id: i.mobile_unit_id, imei: i.imei, brand: i.brand, model: i.model, variant: i.variant, color: i.color, sale_price: parseFloat(i.sale_price), discount: parseFloat(i.discount) || 0 }))
      };
      const res = await api.post('/sales', payload);
      toast.success(`Sale recorded! Invoice: ${res.data.invoice_number}`);
      // Load full sale for invoice
      const saleRes = await api.get(`/sales/${res.data.id}`);
      setInvoiceSale(saleRes.data);
      setShowModal(false);
      setForm(EMPTY_FORM); setItems([{ ...EMPTY_ITEM }]);
      setModelOptions({}); setVariantOptions({}); setImeiOptions({});
      loadData();
    } catch (err) { toast.error(err.response?.data?.error || 'Sale failed'); }
  };

  const handleView = async (id) => {
    try { const r = await api.get(`/sales/${id}`); setViewSale(r.data); } catch { toast.error('Failed'); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try { await api.delete(`/sales/${deleteTarget.id}`); toast.success('Sale deleted & IMEIs restored'); setDeleteTarget(null); loadData(); }
    catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    finally { setDeleting(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Sales</div><div className="page-subtitle">IMEI-based sales management</div></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={15} />New Sale</button>
      </div>

      {/* Summary Bar */}
      <div className="grid-3" style={{ marginBottom: 20 }}>
        <div className="stat-card" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>Period Revenue</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--primary)' }}>{fmt(totals.revenue)}</div>
        </div>
        <div className="stat-card" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>Period Profit</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--accent-dark)' }}>{fmt(totals.profit)}</div>
        </div>
        <div className="stat-card" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>Transactions</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)' }}>{total}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 20, padding: '14px 20px' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <DateFilter value={filter} onChange={setFilter} startDate={startDate} endDate={endDate} onStartChange={setStartDate} onEndChange={setEndDate} />
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input className="form-input" style={{ paddingLeft: 30, width: 220, fontSize: 13 }} placeholder="Invoice, customer..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="card-header"><span className="card-title">Sales Records</span><span className="badge badge-primary">{total} sales</span></div>
        {loading ? <div className="loading-center"><div className="loading-spinner" /></div> : (
          <>
            <div className="table-container" style={{ borderRadius: 0, border: 'none', borderTop: '1px solid var(--border)' }}>
              <table>
                <thead><tr><th>Invoice</th><th>Date</th><th>Customer</th><th>Type</th><th>Items</th><th>Total</th><th>Discount</th><th>Profit</th><th>Payment</th><th>Actions</th></tr></thead>
                <tbody>
                  {data.length === 0 ? (
                    <tr><td colSpan={10}><div className="empty-state"><BarChart2 size={36} /><div className="empty-state-title">No sales yet</div></div></td></tr>
                  ) : data.map(s => (
                    <tr key={s.id}>
                      <td><span className="imei-text">{s.invoice_number}</span></td>
                      <td style={{ fontSize: 12 }}>{s.sale_date}</td>
                      <td style={{ fontWeight: 500 }}>{s.customer_name || 'Walk-in'}</td>
                      <td><span className="badge badge-gray" style={{ textTransform: 'capitalize' }}>{s.customer_type}</span></td>
                      <td style={{ fontSize: 12, color: 'var(--text-secondary)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.items_summary}</td>
                      <td style={{ fontWeight: 700 }}>{fmt(s.total_amount)}</td>
                      <td style={{ color: 'var(--danger)' }}>{s.discount > 0 ? fmt(s.discount) : '—'}</td>
                      <td style={{ color: 'var(--accent-dark)', fontWeight: 600 }}>{fmt(s.profit)}</td>
                      <td><span className={`badge ${s.payment_received >= (s.total_amount - s.discount) ? 'badge-success' : 'badge-warning'}`}>{s.payment_received >= (s.total_amount - s.discount) ? 'Paid' : 'Partial'}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="btn btn-ghost btn-sm btn-icon" title="View" onClick={() => handleView(s.id)}><Eye size={13} color="var(--primary)" /></button>
                          <button className="btn btn-ghost btn-sm btn-icon" title="Invoice" onClick={async () => { const r = await api.get(`/sales/${s.id}`); setInvoiceSale(r.data); }}><Printer size={13} color="var(--accent-dark)" /></button>
                          <button className="btn btn-ghost btn-sm btn-icon" title="Delete" onClick={() => setDeleteTarget(s)}><Trash2 size={13} color="var(--danger)" /></button>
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

      {/* New Sale Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal modal-xl" onClick={e => e.stopPropagation()} style={{ maxWidth: 1000 }}>
            <div className="modal-header">
              <span className="modal-title">New Sale</span>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {/* Customer Type */}
                <div style={{ marginBottom: 20 }}>
                  <div className="form-label" style={{ marginBottom: 8 }}>Customer Type</div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {['walk-in', 'online', 'registered'].map(type => (
                      <button key={type} type="button"
                        onClick={() => setForm(f => ({ ...f, customer_type: type, customer_id: '', customer_name: '', customer_phone: '', customer_address: '' }))}
                        className={`btn ${form.customer_type === type ? 'btn-primary' : 'btn-outline'}`}
                        style={{ textTransform: 'capitalize' }}>
                        {type === 'walk-in' ? '🚶 Walk-in' : type === 'online' ? '🌐 Online' : '👤 Registered'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Customer Info */}
                {form.customer_type === 'registered' ? (
                  <div className="form-grid form-grid-2" style={{ marginBottom: 16 }}>
                    <div className="form-group">
                      <label className="form-label">Select Customer</label>
                      <select className="form-select" value={form.customer_id} onChange={e => {
                        const c = customers.find(c => c.id == e.target.value);
                        setForm(f => ({ ...f, customer_id: e.target.value, customer_name: c?.name || '', customer_phone: c?.phone || '', customer_address: c?.address || '' }));
                      }}>
                        <option value="">Choose customer...</option>
                        {customers.map(c => <option key={c.id} value={c.id}>{c.name} — {c.phone}</option>)}
                      </select>
                    </div>
                  </div>
                ) : form.customer_type === 'online' ? (
                  <div className="form-grid form-grid-2" style={{ marginBottom: 16 }}>
                    <div className="form-group"><label className="form-label">Customer Name</label><input className="form-input" value={form.customer_name} onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))} /></div>
                    <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.customer_phone} onChange={e => setForm(f => ({ ...f, customer_phone: e.target.value }))} /></div>
                    <div className="form-group"><label className="form-label">Address</label><input className="form-input" value={form.customer_address} onChange={e => setForm(f => ({ ...f, customer_address: e.target.value }))} /></div>
                    <div className="form-group"><label className="form-label">Delivery Charges</label><input className="form-input" type="number" value={form.delivery_charges} onChange={e => setForm(f => ({ ...f, delivery_charges: e.target.value }))} placeholder="0" /></div>
                    <div className="form-group" style={{ gridColumn: '1/-1' }}><label className="form-label">Courier Notes</label><input className="form-input" value={form.courier_notes} onChange={e => setForm(f => ({ ...f, courier_notes: e.target.value }))} /></div>
                  </div>
                ) : null}

                <div className="divider" />

                {/* Items — IMEI selection */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>Products</div>
                  <button type="button" className="btn btn-outline btn-sm" onClick={addItem}><Plus size={13} />Add Product</button>
                </div>

                {items.map((item, idx) => (
                  <div key={idx} style={{ background: 'var(--bg)', borderRadius: 10, padding: '14px', marginBottom: 10, border: '1px solid var(--border)', position: 'relative' }}>
                    {items.length > 1 && (
                      <button type="button" onClick={() => removeItem(idx)} style={{ position: 'absolute', top: 10, right: 10, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)' }}>✕</button>
                    )}
                    <div className="form-grid form-grid-3" style={{ gap: 10 }}>
                      {/* Brand */}
                      <div className="form-group">
                        <label className="form-label">Brand *</label>
                        <select className="form-select" value={item.brand} onChange={e => handleBrandChange(idx, e.target.value)} required>
                          <option value="">Select brand</option>
                          {(brandOptions._all || []).map(b => <option key={b} value={b}>{b}</option>)}
                        </select>
                      </div>
                      {/* Model */}
                      <div className="form-group">
                        <label className="form-label">Model *</label>
                        <select className="form-select" value={item.model} onChange={e => handleModelChange(idx, e.target.value)} required disabled={!item.brand}>
                          <option value="">Select model</option>
                          {(modelOptions[idx] || []).map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </div>
                      {/* Variant */}
                      <div className="form-group">
                        <label className="form-label">Variant *</label>
                        <select className="form-select" value={item.variant} onChange={e => handleVariantChange(idx, e.target.value)} required disabled={!item.model}>
                          <option value="">Select variant</option>
                          {(variantOptions[idx] || []).map(v => <option key={v} value={v}>{v}</option>)}
                        </select>
                      </div>
                      {/* IMEI */}
                      <div className="form-group">
                        <label className="form-label">IMEI *</label>
                        <select className="form-select" value={item.mobile_unit_id} onChange={e => handleImeiChange(idx, e.target.value)} required disabled={!item.variant} style={{ fontFamily: 'monospace', fontSize: 12 }}>
                          <option value="">Select IMEI</option>
                          {(imeiOptions[idx] || []).map(u => <option key={u.id} value={u.id}>{u.imei} {u.color ? `· ${u.color}` : ''}</option>)}
                        </select>
                      </div>
                      {/* Sale Price */}
                      <div className="form-group">
                        <label className="form-label">Sale Price *</label>
                        <input className="form-input" type="number" value={item.sale_price} onChange={e => updateItem(idx, 'sale_price', e.target.value)} required />
                      </div>
                      {/* Item Discount */}
                      <div className="form-group">
                        <label className="form-label">Item Discount</label>
                        <input className="form-input" type="number" value={item.discount} onChange={e => updateItem(idx, 'discount', e.target.value)} placeholder="0" />
                      </div>
                    </div>
                    {item.imei && (
                      <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
                        IMEI: <span className="imei-text">{item.imei}</span>
                        {item.color && <span style={{ marginLeft: 8 }}>Color: {item.color}</span>}
                      </div>
                    )}
                  </div>
                ))}

                <div className="divider" />

                {/* Payment */}
                <div className="form-grid form-grid-3" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Overall Discount</label>
                    <input className="form-input" type="number" value={form.discount} onChange={e => setForm(f => ({ ...f, discount: e.target.value }))} placeholder="0" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Received *</label>
                    <input className="form-input" type="number" value={form.payment_received} onChange={e => setForm(f => ({ ...f, payment_received: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Method</label>
                    <select className="form-select" value={form.payment_method} onChange={e => setForm(f => ({ ...f, payment_method: e.target.value }))}>
                      {['cash', 'bank transfer', 'easypaisa', 'jazzcash', 'card'].map(m => <option key={m} value={m} style={{ textTransform: 'capitalize' }}>{m}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Sale Date</label>
                    <input className="form-input" type="date" value={form.sale_date} onChange={e => setForm(f => ({ ...f, sale_date: e.target.value }))} />
                  </div>
                </div>

                {/* Total summary */}
                <div style={{ marginTop: 16, background: '#F8FAFC', borderRadius: 10, padding: '14px 18px', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Subtotal</span><span style={{ fontWeight: 600 }}>{fmt(subtotal)}</span>
                  </div>
                  {form.delivery_charges > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Delivery</span><span style={{ fontWeight: 600 }}>{fmt(form.delivery_charges)}</span>
                    </div>
                  )}
                  {form.discount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Discount</span><span style={{ fontWeight: 600, color: 'var(--danger)' }}>-{fmt(form.discount)}</span>
                    </div>
                  )}
                  <div style={{ height: 1, background: 'var(--border)', margin: '8px 0' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 800 }}>
                    <span>Grand Total</span><span style={{ color: 'var(--primary)' }}>{fmt(grandTotal)}</span>
                  </div>
                  {form.payment_received && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginTop: 6 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Balance Due</span>
                      <span style={{ fontWeight: 700, color: grandTotal - parseFloat(form.payment_received) > 0 ? 'var(--danger)' : 'var(--accent-dark)' }}>
                        {fmt(Math.max(0, grandTotal - parseFloat(form.payment_received)))}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Complete Sale</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Sale Modal */}
      {viewSale && (
        <div className="modal-overlay" onClick={() => setViewSale(null)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Sale — {viewSale.invoice_number}</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-outline btn-sm" onClick={() => { setInvoiceSale(viewSale); setViewSale(null); }}><Printer size={13} /> Print</button>
                <button className="btn btn-ghost btn-icon" onClick={() => setViewSale(null)}>✕</button>
              </div>
            </div>
            <div className="modal-body">
              <div className="form-grid form-grid-3" style={{ marginBottom: 20 }}>
                <div><div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>CUSTOMER</div><div style={{ fontWeight: 600 }}>{viewSale.customer_name || 'Walk-in'}</div></div>
                <div><div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>DATE</div><div style={{ fontWeight: 600 }}>{viewSale.sale_date}</div></div>
                <div><div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>TOTAL</div><div style={{ fontWeight: 700, color: 'var(--primary)' }}>{fmt(viewSale.total_amount - viewSale.discount)}</div></div>
                <div><div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>PROFIT</div><div style={{ fontWeight: 700, color: 'var(--accent-dark)' }}>{fmt(viewSale.profit)}</div></div>
                <div><div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>PAID</div><div style={{ fontWeight: 600 }}>{fmt(viewSale.payment_received)}</div></div>
                <div><div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>METHOD</div><div style={{ fontWeight: 600, textTransform: 'capitalize' }}>{viewSale.payment_method}</div></div>
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr style={{ background: 'var(--bg)' }}>
                  {['IMEI', 'Device', 'Variant', 'Sale Price', 'Discount', 'Profit'].map(h => <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)', textTransform: 'uppercase' }}>{h}</th>)}
                </tr></thead>
                <tbody>
                  {viewSale.items?.map((item, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '10px 12px' }}><span className="imei-text">{item.imei}</span></td>
                      <td style={{ padding: '10px 12px', fontWeight: 600 }}>{item.brand} {item.model}</td>
                      <td style={{ padding: '10px 12px', fontSize: 12, color: 'var(--text-secondary)' }}>{item.variant}</td>
                      <td style={{ padding: '10px 12px', fontWeight: 700 }}>{fmt(item.sale_price)}</td>
                      <td style={{ padding: '10px 12px', color: 'var(--danger)' }}>{item.discount > 0 ? fmt(item.discount) : '—'}</td>
                      <td style={{ padding: '10px 12px', color: 'var(--accent-dark)', fontWeight: 700 }}>{fmt(item.profit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {invoiceSale && <InvoicePrint sale={invoiceSale} onClose={() => setInvoiceSale(null)} />}
      <ConfirmModal open={!!deleteTarget} title="Delete Sale?" message="This will delete the sale and restore all IMEIs back to stock. Cannot be undone." onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
    </div>
  );
}