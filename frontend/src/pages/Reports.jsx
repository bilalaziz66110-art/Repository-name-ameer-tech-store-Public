import { useState, useEffect } from 'react';
import api from '../api/axios';
import { useSettings } from '../context/SettingsContext';
import DateFilter from '../components/DateFilter';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Package } from 'lucide-react';

const COLORS = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#7C3AED', '#EC4899', '#06B6D4', '#84CC16'];

export default function Reports() {
  const { fmt } = useSettings();
  const [filter, setFilter] = useState('this_month');
  const [startDate, setStartDate] = useState(''); const [endDate, setEndDate] = useState('');
  const [salesData, setSalesData] = useState(null);
  const [profitData, setProfitData] = useState(null);
  const [expenseData, setExpenseData] = useState(null);
  const [brandData, setBrandData] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    setLoading(true);
    try {
      const params = { filter, ...(filter === 'custom' ? { start_date: startDate, end_date: endDate } : {}) };
      const [s, p, e, b] = await Promise.all([
        api.get('/reports/sales', { params }),
        api.get('/reports/profit', { params }),
        api.get('/reports/expenses', { params }),
        api.get('/reports/brand-model', { params }),
      ]);
      setSalesData(s.data); setProfitData(p.data); setExpenseData(e.data); setBrandData(b.data.data || []);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { loadAll(); }, [filter, startDate, endDate]);

  if (loading) return <div className="loading-center"><div className="loading-spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Reports</div><div className="page-subtitle">Business analytics and summaries</div></div>
        <DateFilter value={filter} onChange={setFilter} startDate={startDate} endDate={endDate} onStartChange={setStartDate} onEndChange={setEndDate} />
      </div>

      {/* KPI Cards */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 4, textTransform: 'uppercase' }}>Revenue</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--primary)' }}>{fmt(salesData?.totals?.revenue)}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{salesData?.totals?.count} sales</div>
        </div>
        <div className="stat-card" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 4, textTransform: 'uppercase' }}>Gross Profit</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--accent-dark)' }}>{fmt(profitData?.totalProfit)}</div>
        </div>
        <div className="stat-card" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 4, textTransform: 'uppercase' }}>Expenses</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--danger)' }}>{fmt(profitData?.totalExpenses)}</div>
        </div>
        <div className="stat-card" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 4, textTransform: 'uppercase' }}>Net Profit</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: profitData?.netProfit >= 0 ? 'var(--accent-dark)' : 'var(--danger)' }}>{fmt(profitData?.netProfit)}</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <div className="card-header"><span className="card-title">Daily Revenue & Profit</span></div>
          <div className="card-body">
            {profitData?.daily?.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={profitData.daily}>
                  <defs>
                    <linearGradient id="rRev" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#2563EB" stopOpacity={0.15}/><stop offset="95%" stopColor="#2563EB" stopOpacity={0}/></linearGradient>
                    <linearGradient id="rPro" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10B981" stopOpacity={0.15}/><stop offset="95%" stopColor="#10B981" stopOpacity={0}/></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9CA3AF' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#9CA3AF' }} />
                  <Tooltip formatter={(v, n) => [fmt(v), n === 'revenue' ? 'Revenue' : 'Profit']} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  <Area type="monotone" dataKey="revenue" stroke="#2563EB" strokeWidth={2} fill="url(#rRev)" />
                  <Area type="monotone" dataKey="profit" stroke="#10B981" strokeWidth={2} fill="url(#rPro)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : <div className="empty-state" style={{ padding: 40 }}>No sales data</div>}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><span className="card-title">Expenses by Category</span></div>
          <div className="card-body">
            {expenseData?.byCategory?.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={expenseData.byCategory} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#9CA3AF' }} />
                  <YAxis type="category" dataKey="category" tick={{ fontSize: 10, fill: '#6B7280' }} width={90} />
                  <Tooltip formatter={(v) => [fmt(v), 'Amount']} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="total" fill="#EF4444" radius={[0, 4, 4, 0]}>
                    {expenseData.byCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="empty-state" style={{ padding: 40 }}>No expense data</div>}
          </div>
        </div>
      </div>

      {/* Brand-Model performance */}
      <div className="card">
        <div className="card-header"><span className="card-title">Top Selling Models</span><span className="badge badge-primary">{brandData.length} models</span></div>
        <div className="table-container" style={{ borderRadius: 0, border: 'none', borderTop: '1px solid var(--border)' }}>
          <table>
            <thead><tr><th>#</th><th>Brand</th><th>Model</th><th>Units Sold</th><th>Revenue</th><th>Profit</th></tr></thead>
            <tbody>
              {brandData.length === 0 ? (
                <tr><td colSpan={6}><div className="empty-state" style={{ padding: 32 }}>No sales data for this period</div></td></tr>
              ) : brandData.map((row, i) => (
                <tr key={i}>
                  <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{i + 1}</td>
                  <td style={{ fontWeight: 600 }}>{row.brand}</td>
                  <td>{row.model}</td>
                  <td><span className="badge badge-primary">{row.units_sold}</span></td>
                  <td style={{ fontWeight: 700 }}>{fmt(row.revenue)}</td>
                  <td style={{ color: 'var(--accent-dark)', fontWeight: 700 }}>{fmt(row.profit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
