import { useState, useEffect, useCallback } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from 'recharts';
import { TrendingUp, DollarSign, ShoppingBag, AlertTriangle, Package, TrendingDown } from 'lucide-react';
import api from '../api/axios';
import { useSettings } from '../context/SettingsContext';
import DateFilter from '../components/DateFilter';
import StatCard from '../components/StatCard';

export default function Dashboard() {
  const { fmt } = useSettings();
  const [filter, setFilter] = useState('today');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const params = { filter, ...(filter === 'custom' ? { start_date: startDate, end_date: endDate } : {}) };
      const res = await api.get('/dashboard/stats', { params });
      setData(res.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [filter, startDate, endDate]);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-subtitle">Business overview and analytics</div>
        </div>
        <DateFilter value={filter} onChange={setFilter} startDate={startDate} endDate={endDate} onStartChange={setStartDate} onEndChange={setEndDate} />
      </div>

      {loading ? (
        <div className="loading-center"><div className="loading-spinner" /></div>
      ) : data && (
        <>
          {/* Stat Cards */}
          <div className="grid-4" style={{ marginBottom: 24 }}>
            <StatCard icon={TrendingUp} label="Period Sales" value={fmt(data.todaySales)} sub={`${data.todaySalesCount} transactions`} color="#2563EB" bgColor="#dbeafe" />
            <StatCard icon={DollarSign} label="Monthly Sales" value={fmt(data.monthlySales)} sub="This month" color="#10B981" bgColor="#d1fae5" />
            <StatCard icon={TrendingUp} label="Period Profit" value={fmt(data.totalProfit)} sub="Gross profit" color="#7C3AED" bgColor="#ede9fe" />
            <StatCard icon={TrendingDown} label="Period Expenses" value={fmt(data.totalExpenses)} sub="Total outflow" color="#EF4444" bgColor="#fee2e2" />
            <StatCard icon={Package} label="Stock Value" value={fmt(data.stockValue)} sub={`${data.stockCount} units in stock`} color="#F59E0B" bgColor="#fef3c7" />
            <StatCard icon={AlertTriangle} label="Low Stock" value={data.lowStock?.length || 0} sub="Models with ≤3 units" color="#EF4444" bgColor="#fee2e2" />
          </div>

          {/* Charts Row */}
          <div className="grid-2" style={{ marginBottom: 24 }}>
            {/* Sales Chart */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">Revenue & Profit</span>
              </div>
              <div className="card-body">
                {data.salesChart?.length > 0 ? (
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={data.salesChart}>
                      <defs>
                        <linearGradient id="cRevenue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563EB" stopOpacity={0.15}/>
                          <stop offset="95%" stopColor="#2563EB" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="cProfit" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10B981" stopOpacity={0.15}/>
                          <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9CA3AF' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} />
                      <Tooltip formatter={(v, n) => [fmt(v), n === 'revenue' ? 'Revenue' : 'Profit']} contentStyle={{ borderRadius: 10, fontSize: 12, border: '1px solid #E5E7EB' }} />
                      <Area type="monotone" dataKey="revenue" stroke="#2563EB" strokeWidth={2} fill="url(#cRevenue)" />
                      <Area type="monotone" dataKey="profit" stroke="#10B981" strokeWidth={2} fill="url(#cProfit)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : <div className="empty-state" style={{ padding: 40 }}>No sales data for this period</div>}
              </div>
            </div>

            {/* Expense Chart */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">Expenses by Category</span>
              </div>
              <div className="card-body">
                {data.expenseByCategory?.length > 0 ? (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={data.expenseByCategory} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                      <XAxis type="number" tick={{ fontSize: 11, fill: '#9CA3AF' }} />
                      <YAxis type="category" dataKey="category" tick={{ fontSize: 11, fill: '#6B7280' }} width={90} />
                      <Tooltip formatter={(v) => [fmt(v), 'Amount']} contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                      <Bar dataKey="total" fill="#2563EB" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <div className="empty-state" style={{ padding: 40 }}>No expenses for this period</div>}
              </div>
            </div>
          </div>

          {/* Bottom Row */}
          <div className="grid-2">
            {/* Recent Sales */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">Recent Sales</span>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Invoice</th>
                      <th>Customer</th>
                      <th>Items</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentSales?.length === 0 && (
                      <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No sales yet</td></tr>
                    )}
                    {data.recentSales?.map(s => (
                      <tr key={s.id}>
                        <td><span className="imei-text">{s.invoice_number}</span></td>
                        <td style={{ maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {s.customer_name || 'Walk-in'}
                        </td>
                        <td style={{ fontSize: 12, color: 'var(--text-secondary)', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.items || '—'}</td>
                        <td style={{ fontWeight: 700, color: 'var(--accent-dark)' }}>{fmt(s.total_amount - s.discount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Supplier Dues + Low Stock */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="card">
                <div className="card-header">
                  <span className="card-title">Supplier Dues</span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table>
                    <thead><tr><th>Supplier</th><th>Balance Due</th></tr></thead>
                    <tbody>
                      {data.supplierDues?.length === 0 && (
                        <tr><td colSpan={2} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No dues</td></tr>
                      )}
                      {data.supplierDues?.map(s => (
                        <tr key={s.id}>
                          <td style={{ fontWeight: 500 }}>{s.name}</td>
                          <td><span style={{ color: 'var(--danger)', fontWeight: 700 }}>{fmt(s.balance)}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <AlertTriangle size={16} color="var(--warning)" />
                    Low Stock Alert
                  </span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table>
                    <thead><tr><th>Model</th><th>Variant</th><th>Count</th></tr></thead>
                    <tbody>
                      {data.lowStock?.length === 0 && (
                        <tr><td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>✅ Stock levels OK</td></tr>
                      )}
                      {data.lowStock?.map((s, i) => (
                        <tr key={i}>
                          <td style={{ fontWeight: 500 }}>{s.brand} {s.model}</td>
                          <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{s.variant}</td>
                          <td><span className={`badge ${s.count === 0 ? 'badge-danger' : 'badge-warning'}`}>{s.count}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}