const express = require('express');
const router = express.Router();
const { getDb } = require('../database');
const { verifyToken } = require('./auth');

function getDateFilter(filter, start_date, end_date) {
  const today = new Date().toISOString().split('T')[0];
  switch (filter) {
    case 'today': return { start: today, end: today };
    case 'yesterday': {
      const d = new Date(); d.setDate(d.getDate() - 1);
      const y = d.toISOString().split('T')[0];
      return { start: y, end: y };
    }
    case 'this_week': {
      const d = new Date();
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      const mon = new Date(d.setDate(diff)).toISOString().split('T')[0];
      return { start: mon, end: today };
    }
    case 'this_month': {
      const d = new Date();
      return { start: `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-01`, end: today };
    }
    case 'this_year': {
      return { start: `${new Date().getFullYear()}-01-01`, end: today };
    }
    case 'custom': return { start: start_date || today, end: end_date || today };
    default: return { start: today, end: today };
  }
}

router.get('/stats', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { filter = 'today', start_date, end_date } = req.query;
    const { start, end } = getDateFilter(filter, start_date, end_date);

    const todaySales = db.prepare(`
      SELECT COALESCE(SUM(total_amount - discount), 0) as total, COUNT(*) as count
      FROM sales WHERE sale_date BETWEEN ? AND ?
    `).get(start, end);

    const monthStart = `${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}-01`;
    const monthlySales = db.prepare(`
      SELECT COALESCE(SUM(total_amount - discount), 0) as total
      FROM sales WHERE sale_date BETWEEN ? AND date('now')
    `).get(monthStart);

    const totalProfit = db.prepare(`
      SELECT COALESCE(SUM(profit), 0) as total FROM sales WHERE sale_date BETWEEN ? AND ?
    `).get(start, end);

    const totalExpenses = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE expense_date BETWEEN ? AND ?
    `).get(start, end);

    const stockValue = db.prepare(`
      SELECT COALESCE(SUM(purchase_price), 0) as total, COUNT(*) as count
      FROM mobile_units WHERE status = 'In Stock'
    `).get();

    const lowStock = db.prepare(`
      SELECT brand, model, variant, COUNT(*) as count
      FROM mobile_units WHERE status = 'In Stock'
      GROUP BY brand, model, variant HAVING count <= 3
      ORDER BY count ASC LIMIT 10
    `).all();

    const supplierDues = db.prepare(`
      SELECT id, name, balance FROM suppliers WHERE balance > 0 ORDER BY balance DESC LIMIT 10
    `).all();

    const recentSales = db.prepare(`
      SELECT s.*, 
        GROUP_CONCAT(si.brand || ' ' || si.model) as items
      FROM sales s
      LEFT JOIN sale_items si ON s.id = si.sale_id
      GROUP BY s.id
      ORDER BY s.created_at DESC LIMIT 10
    `).all();

    const salesChart = db.prepare(`
      SELECT sale_date as date, 
        SUM(total_amount - discount) as revenue,
        SUM(profit) as profit
      FROM sales 
      WHERE sale_date BETWEEN ? AND ?
      GROUP BY sale_date ORDER BY sale_date
    `).all(start, end);

    const expenseByCategory = db.prepare(`
      SELECT category, SUM(amount) as total
      FROM expenses WHERE expense_date BETWEEN ? AND ?
      GROUP BY category ORDER BY total DESC
    `).all(start, end);

    res.json({
      todaySales: todaySales.total,
      todaySalesCount: todaySales.count,
      monthlySales: monthlySales.total,
      totalProfit: totalProfit.total,
      totalExpenses: totalExpenses.total,
      stockValue: stockValue.total,
      stockCount: stockValue.count,
      lowStock,
      supplierDues,
      recentSales,
      salesChart,
      expenseByCategory
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
module.exports.getDateFilter = getDateFilter;