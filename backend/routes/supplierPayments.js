const express = require('express');
const router = express.Router();
const { getDb } = require('../database');
const { verifyToken } = require('./auth');
const { getDateFilter } = require('./dashboard');

router.get('/', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { supplier_id, filter, start_date, end_date, page = 1, limit = 20 } = req.query;
    let conditions = [];
    let params = [];
    if (supplier_id) { conditions.push('sp.supplier_id = ?'); params.push(supplier_id); }
    if (filter) {
      const { start, end } = getDateFilter(filter, start_date, end_date);
      conditions.push('sp.payment_date BETWEEN ? AND ?');
      params.push(start, end);
    }
    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const total = db.prepare(`SELECT COUNT(*) as count FROM supplier_payments sp ${where}`).get(...params).count;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const data = db.prepare(`
      SELECT sp.*, s.name as supplier_name
      FROM supplier_payments sp
      LEFT JOIN suppliers s ON sp.supplier_id = s.id
      ${where}
      ORDER BY sp.created_at DESC LIMIT ? OFFSET ?
    `).all(...params, parseInt(limit), offset);
    res.json({ data, total });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { supplier_id, amount, payment_method, notes, payment_date } = req.body;
    const supplier = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(supplier_id);
    if (!supplier) return res.status(404).json({ error: 'Supplier not found' });

    const pay = db.transaction(() => {
      const result = db.prepare(`
        INSERT INTO supplier_payments (supplier_id, amount, payment_method, notes, payment_date)
        VALUES (?, ?, ?, ?, ?)
      `).run(supplier_id, amount, payment_method || 'cash', notes, payment_date || new Date().toISOString().split('T')[0]);

      db.prepare('UPDATE suppliers SET balance = MAX(0, balance - ?) WHERE id = ?').run(amount, supplier_id);
      return result.lastInsertRowid;
    });

    const id = pay();
    res.json({ id, message: 'Payment recorded and balance updated' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const payment = db.prepare('SELECT * FROM supplier_payments WHERE id = ?').get(req.params.id);
    if (!payment) return res.status(404).json({ error: 'Payment not found' });

    const del = db.transaction(() => {
      db.prepare('UPDATE suppliers SET balance = balance + ? WHERE id = ?').run(payment.amount, payment.supplier_id);
      db.prepare('DELETE FROM supplier_payments WHERE id = ?').run(req.params.id);
    });
    del();
    res.json({ message: 'Payment deleted and balance restored' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;