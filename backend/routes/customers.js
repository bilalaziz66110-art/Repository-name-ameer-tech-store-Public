const express = require('express');
const router = express.Router();
const { getDb } = require('../database');
const { verifyToken } = require('./auth');

// GET /api/customers
router.get('/', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { page = 1, limit = 20, search } = req.query;
    let conditions = [];
    let params = [];

    if (search) {
      conditions.push('(c.name LIKE ? OR c.phone LIKE ? OR c.email LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const total = db.prepare(`SELECT COUNT(*) as count FROM customers c ${where}`).get(...params).count;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const data = db.prepare(`
      SELECT c.*,
        COUNT(s.id) as sale_count,
        COALESCE(SUM(s.total_amount - s.discount), 0) as total_spent
      FROM customers c
      LEFT JOIN sales s ON s.customer_id = c.id
      ${where}
      GROUP BY c.id
      ORDER BY c.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(limit), offset);

    res.json({ data, total });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/customers
router.post('/', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { name, phone, address, email } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });
    const result = db.prepare('INSERT INTO customers (name, phone, address, email) VALUES (?, ?, ?, ?)').run(name, phone || '', address || '', email || '');
    res.json({ id: result.lastInsertRowid, message: 'Customer added' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/customers/:id
router.put('/:id', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { name, phone, address, email } = req.body;
    db.prepare('UPDATE customers SET name=?, phone=?, address=?, email=? WHERE id=?').run(name, phone || '', address || '', email || '', req.params.id);
    res.json({ message: 'Updated' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/customers/:id
router.delete('/:id', verifyToken, (req, res) => {
  try {
    const db = getDb();
    db.prepare('UPDATE sales SET customer_id = NULL WHERE customer_id = ?').run(req.params.id);
    db.prepare('DELETE FROM customers WHERE id = ?').run(req.params.id);
    res.json({ message: 'Customer deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/customers/:id/history
router.get('/:id/history', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const sales = db.prepare(`
      SELECT s.*,
        GROUP_CONCAT(si.brand || ' ' || si.model, ', ') as items
      FROM sales s
      LEFT JOIN sale_items si ON s.id = si.sale_id
      WHERE s.customer_id = ?
      GROUP BY s.id
      ORDER BY s.created_at DESC
      LIMIT 50
    `).all(req.params.id);
    res.json(sales);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
