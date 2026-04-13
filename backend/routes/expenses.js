const express = require('express');
const router = express.Router();
const { getDb } = require('../database');
const { verifyToken } = require('./auth');
const { getDateFilter } = require('./dashboard');

router.get('/', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { filter, start_date, end_date, category, page = 1, limit = 20 } = req.query;
    let conditions = [];
    let params = [];
    if (category) { conditions.push('category = ?'); params.push(category); }
    if (filter) {
      const { start, end } = getDateFilter(filter, start_date, end_date);
      conditions.push('expense_date BETWEEN ? AND ?');
      params.push(start, end);
    }
    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const total = db.prepare(`SELECT COUNT(*) as count FROM expenses ${where}`).get(...params).count;
    const summary = db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM expenses ${where}`).get(...params);
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const data = db.prepare(`SELECT * FROM expenses ${where} ORDER BY expense_date DESC LIMIT ? OFFSET ?`).all(...params, parseInt(limit), offset);
    const categories = db.prepare('SELECT DISTINCT category FROM expenses ORDER BY category').all().map(c => c.category);
    res.json({ data, total, totalAmount: summary.total, categories });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { category, description, amount, expense_date } = req.body;
    const result = db.prepare('INSERT INTO expenses (category, description, amount, expense_date) VALUES (?, ?, ?, ?)').run(category, description, amount, expense_date || new Date().toISOString().split('T')[0]);
    res.json({ id: result.lastInsertRowid, message: 'Expense added' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { category, description, amount, expense_date } = req.body;
    db.prepare('UPDATE expenses SET category=?, description=?, amount=?, expense_date=? WHERE id=?').run(category, description, amount, expense_date, req.params.id);
    res.json({ message: 'Updated' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', verifyToken, (req, res) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM expenses WHERE id = ?').run(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;