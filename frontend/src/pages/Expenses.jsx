import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Receipt } from 'lucide-react';
import api from '../api/axios';
import { useSettings } from '../context/SettingsContext';
import DateFilter from '../components/DateFilter';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const EMPTY = { category: '', description: '', amount: '', expense_date: new Date().toISOString().split('T')[0] };
const DEFAULT_CATEGORIES = ['Rent', 'Electricity', 'Salaries', 'Internet', 'Transport', 'Marketing', 'Repairs', 'Other'];

export default function Expenses() {
  const { fmt } = useSettings();
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('this_month');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [chartData, setChartData] = useState([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20, filter, ...(categoryFilter ? { category: categoryFilter } : {}), ...(filter === 'custom' ? { start_date: startDate, end_date: endDate } : {}) };
      const r = await api.get('/expenses', { params });
      setData(r.data.data); setTotal(r.data.total); setTotalAmount(r.data.totalAmount);
      if (r.data.categories?.length) setCategories(prev => [...new Set([...DEFAULT_CATEGORIES, ...r.data.categories])]);
    } catch { toast.error('Failed to load'); } finally { setLoading(false); }
  };

  const loadChart = async () => {
    try {
      const r = await api.get('/reports/expenses', { params: { filter, ...(filter === 'custom' ? { start_date: startDate, end_date: endDate } : {}) } });
      setChartData(r.data.byCategory || []);
    } catch {}
  };

  useEffect(() => { loadData(); loadChart(); }, [page, filter, categoryFilter, startDate, endDate]);
  useEffect(() => { setPage(1); }, [filter, categoryFilter]);

  const openAdd = () => { setEditItem(null); setForm(EMPTY); setShowModal(true); };
  const openEdit = (item) => { setEditItem(item); setForm({ category: item.category, description: item.description || '', amount: item.amount, expense_date: item.expense_date }); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editItem) { await api.put(`/expenses/${editItem.id}`, form); toast.success('Updated'); }
      else { await api.post('/expenses', form); toast.success('Expense added'); }
      setShowModal(false); loadData(); loadChart();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try { await api.delete(`/expenses/${deleteTarget.id}`); toast.success('Deleted'); setDeleteTarget(null); loadData(); loadChart(); }
    catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    finally { setDeleting(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Expenses</div><div className="page-subtitle">Track business expenses</div></div>
        <button className="btn btn-primary" onClick={openAdd}><Plus size={15} />Add Expense</button>
      </div>

      {/* Summary + Chart */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="stat-card" style={{ padding: '20px 24px' }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>Period Total</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--danger)' }}>{fmt(totalAmount)}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{total} records</div>
        </div>
        <div className="card">
          <div className="card-header"><span className="card-title">By Category</span></div>
          <div className="card-body" style={{ padding: '8px 16px' }}>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={100}>
                <BarChart data={chartData} layout="vertical" margin={{ left: 0, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#9CA3AF' }} />
                  <YAxis type="category" dataKey="category" tick={{ fontSize: 10, fill: '#6B7280' }} width={80} />
                  <Tooltip formatter={(v) => [fmt(v), 'Amount']} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="total" fill="#EF4444" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="empty-state" style={{ padding: 20, fontSize: 13 }}>No data</div>}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 20, padding: '14px 20px' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <DateFilter value={filter} onChange={setFilter} startDate={startDate} endDate={endDate} onStartChange={setStartDate} onEndChange={setEndDate} />
          <select className="form-select" style={{ width: 160, fontSize: 13 }} value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
            <option value="">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="card-header"><span className="card-title">Expense Records</span><span className="badge badge-primary">{total} records</span></div>
        {loading ? <div className="loading-center"><div className="loading-spinner" /></div> : (
          <>
            <div className="table-container" style={{ borderRadius: 0, border: 'none', borderTop: '1px solid var(--border)' }}>
              <table>
                <thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Amount</th><th>Actions</th></tr></thead>
                <tbody>
                  {data.length === 0 ? (
                    <tr><td colSpan={5}><div className="empty-state"><Receipt size={36} /><div className="empty-state-title">No expenses yet</div></div></td></tr>
                  ) : data.map(e => (
                    <tr key={e.id}>
                      <td style={{ fontSize: 12 }}>{e.expense_date}</td>
                      <td><span className="badge badge-gray">{e.category}</span></td>
                      <td style={{ color: 'var(--text-secondary)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.description || '—'}</td>
                      <td style={{ fontWeight: 700, color: 'var(--danger)' }}>{fmt(e.amount)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(e)}><Edit2 size={13} color="var(--primary)" /></button>
                          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setDeleteTarget(e)}><Trash2 size={13} color="var(--danger)" /></button>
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
              <span className="modal-title">{editItem ? 'Edit Expense' : 'Add Expense'}</span>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select className="form-select" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} required>
                    <option value="">Select category</option>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <input className="form-input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional note" />
                </div>
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Amount *</label>
                    <input className="form-input" type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required min="0" step="any" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date</label>
                    <input className="form-input" type="date" value={form.expense_date} onChange={e => setForm(f => ({ ...f, expense_date: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editItem ? 'Save Changes' : 'Add Expense'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmModal open={!!deleteTarget} title="Delete Expense?" message={`Delete this ${deleteTarget?.category} expense of ${fmt(deleteTarget?.amount)}?`} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
    </div>
  );
}
