const express = require('express');
const router = express.Router();
const { getDb } = require('../database');
const { verifyToken } = require('./auth');
const { getDateFilter } = require('./dashboard');

router.get('/sales', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { filter, start_date, end_date } = req.query;
    const { start, end } = getDateFilter(filter || 'this_month', start_date, end_date);
    const data = db.prepare(`
      SELECT s.*, GROUP_CONCAT(si.brand || ' ' || si.model, ', ') as items
      FROM sales s LEFT JOIN sale_items si ON s.id = si.sale_id
      WHERE s.sale_date BETWEEN ? AND ?
      GROUP BY s.id ORDER BY s.sale_date DESC
    `).all(start, end);
    const totals = db.prepare(`
      SELECT SUM(total_amount) as revenue, SUM(discount) as discounts, SUM(profit) as profit, COUNT(*) as count
      FROM sales WHERE sale_date BETWEEN ? AND ?
    `).get(start, end);
    res.json({ data, totals, period: { start, end } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/profit', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { filter, start_date, end_date } = req.query;
    const { start, end } = getDateFilter(filter || 'this_month', start_date, end_date);
    const daily = db.prepare(`
      SELECT sale_date as date, SUM(profit) as profit, SUM(total_amount - discount) as revenue, COUNT(*) as sales
      FROM sales WHERE sale_date BETWEEN ? AND ?
      GROUP BY sale_date ORDER BY sale_date
    `).all(start, end);
    const expenses = db.prepare(`
      SELECT SUM(amount) as total FROM expenses WHERE expense_date BETWEEN ? AND ?
    `).get(start, end);
    const total_profit = db.prepare(`SELECT COALESCE(SUM(profit), 0) as total FROM sales WHERE sale_date BETWEEN ? AND ?`).get(start, end);
    res.json({ daily, totalProfit: total_profit.total, totalExpenses: expenses.total || 0, netProfit: total_profit.total - (expenses.total || 0) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/purchases', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { filter, start_date, end_date } = req.query;
    const { start, end } = getDateFilter(filter || 'this_month', start_date, end_date);
    const data = db.prepare(`
      SELECT p.*, s.name as supplier_name, COUNT(pi.id) as item_count
      FROM purchases p
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      LEFT JOIN purchase_items pi ON p.id = pi.purchase_id
      WHERE p.purchase_date BETWEEN ? AND ?
      GROUP BY p.id ORDER BY p.purchase_date DESC
    `).all(start, end);
    const totals = db.prepare(`SELECT SUM(total_amount) as total, SUM(paid_amount) as paid FROM purchases WHERE purchase_date BETWEEN ? AND ?`).get(start, end);
    res.json({ data, totals });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/expenses', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { filter, start_date, end_date } = req.query;
    const { start, end } = getDateFilter(filter || 'this_month', start_date, end_date);
    const data = db.prepare(`SELECT * FROM expenses WHERE expense_date BETWEEN ? AND ? ORDER BY expense_date DESC`).all(start, end);
    const byCategory = db.prepare(`
      SELECT category, SUM(amount) as total, COUNT(*) as count
      FROM expenses WHERE expense_date BETWEEN ? AND ?
      GROUP BY category ORDER BY total DESC
    `).all(start, end);
    const total = db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE expense_date BETWEEN ? AND ?`).get(start, end);
    res.json({ data, byCategory, total: total.total });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/imei', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { filter, start_date, end_date, status } = req.query;
    let conditions = [];
    let params = [];
    if (status) { conditions.push('mu.status = ?'); params.push(status); }
    if (filter) {
      const { start, end } = getDateFilter(filter, start_date, end_date);
      conditions.push('mu.purchase_date BETWEEN ? AND ?');
      params.push(start, end);
    }
    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const data = db.prepare(`
      SELECT mu.*, s.name as supplier_name
      FROM mobile_units mu LEFT JOIN suppliers s ON mu.supplier_id = s.id
      ${where} ORDER BY mu.created_at DESC LIMIT 500
    `).all(...params);
    res.json({ data });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/brand-model', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { filter, start_date, end_date } = req.query;
    const { start, end } = getDateFilter(filter || 'this_month', start_date, end_date);
    const data = db.prepare(`
      SELECT si.brand, si.model, COUNT(*) as units_sold,
        SUM(si.sale_price) as revenue, SUM(si.profit) as profit
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      WHERE s.sale_date BETWEEN ? AND ?
      GROUP BY si.brand, si.model ORDER BY units_sold DESC
    `).all(start, end);
    res.json({ data });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;