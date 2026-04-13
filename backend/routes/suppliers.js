const express = require('express');
const router = express.Router();
const { getDb } = require('../database');
const { verifyToken } = require('./auth');

// GET /api/suppliers
router.get('/', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { page = 1, limit = 200, search } = req.query;
    let conditions = [];
    let params = [];

    if (search) {
      conditions.push('(name LIKE ? OR phone LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const total = db.prepare(`SELECT COUNT(*) as count FROM suppliers ${where}`).get(...params).count;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const data = db.prepare(`
      SELECT * FROM suppliers ${where}
      ORDER BY id DESC
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(limit), offset);

    res.json({ data, total });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/suppliers
router.post('/', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { name, phone, address } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });
    const result = db.prepare('INSERT INTO suppliers (name, phone, address) VALUES (?, ?, ?)').run(name, phone || '', address || '');
    res.json({ id: result.lastInsertRowid, message: 'Supplier added' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/suppliers/:id
router.put('/:id', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { name, phone, address } = req.body;
    db.prepare('UPDATE suppliers SET name=?, phone=?, address=? WHERE id=?').run(name, phone || '', address || '', req.params.id);
    res.json({ message: 'Updated' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/suppliers/:id
router.delete('/:id', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const purchases = db.prepare('SELECT COUNT(*) as count FROM purchases WHERE supplier_id = ?').get(req.params.id);
    if (purchases.count > 0) return res.status(400).json({ error: 'Cannot delete supplier with purchases' });
    db.prepare('DELETE FROM suppliers WHERE id = ?').run(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
