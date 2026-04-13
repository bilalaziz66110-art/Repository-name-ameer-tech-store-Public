const express = require('express');
const router = express.Router();
const { getDb } = require('../database');
const { verifyToken } = require('./auth');

// GET /api/inventory - list all mobile units in stock
router.get('/', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { search, status, page = 1, limit = 500 } = req.query;
    let conditions = [];
    let params = [];

    if (status) { conditions.push('mu.status = ?'); params.push(status); }
    else { conditions.push("mu.status = 'In Stock'"); }

    if (search) {
      conditions.push('(mu.imei LIKE ? OR mu.brand LIKE ? OR mu.model LIKE ? OR mu.variant LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    const where = 'WHERE ' + conditions.join(' AND ');
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const data = db.prepare(`
      SELECT mu.*, s.name as supplier_name
      FROM mobile_units mu
      LEFT JOIN suppliers s ON mu.supplier_id = s.id
      ${where}
      ORDER BY mu.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(limit), offset);

    const total = db.prepare(`SELECT COUNT(*) as count FROM mobile_units mu ${where}`).get(...params).count;

    res.json(Array.isArray(data) ? data : []);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/inventory/brands - distinct brands in stock
router.get('/brands', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const rows = db.prepare("SELECT DISTINCT brand FROM mobile_units WHERE status = 'In Stock' ORDER BY brand").all();
    res.json(rows.map(r => r.brand));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/inventory/models?brand=X
router.get('/models', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { brand } = req.query;
    const rows = db.prepare("SELECT DISTINCT model FROM mobile_units WHERE status = 'In Stock' AND brand = ? ORDER BY model").all(brand);
    res.json(rows.map(r => r.model));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/inventory/variants?brand=X&model=Y
router.get('/variants', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { brand, model } = req.query;
    const rows = db.prepare("SELECT DISTINCT variant FROM mobile_units WHERE status = 'In Stock' AND brand = ? AND model = ? ORDER BY variant").all(brand, model);
    res.json(rows.map(r => r.variant));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/inventory/available-imeis?brand=X&model=Y&variant=Z
router.get('/available-imeis', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { brand, model, variant } = req.query;
    const rows = db.prepare(`
      SELECT id, imei, color, sale_price
      FROM mobile_units
      WHERE status = 'In Stock' AND brand = ? AND model = ? AND variant = ?
      ORDER BY imei
    `).all(brand, model, variant);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/inventory - add mobile units directly (manual add)
router.post('/', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { mobiles } = req.body;
    if (!mobiles || !Array.isArray(mobiles) || mobiles.length === 0) {
      return res.status(400).json({ error: 'No mobile units provided' });
    }

    const addUnits = db.transaction(() => {
      for (const m of mobiles) {
        if (!m.imei || !m.brand || !m.model) throw new Error('IMEI, brand, model are required');
        const exists = db.prepare('SELECT id FROM mobile_units WHERE imei = ?').get(m.imei);
        if (exists) throw new Error(`IMEI ${m.imei} already exists`);
        db.prepare(`
          INSERT INTO mobile_units (imei, brand, model, variant, color, ram, storage, purchase_price, sale_price, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'In Stock')
        `).run(m.imei, m.brand, m.model, m.variant || '', m.color || '', m.ram || '', m.storage || '', m.purchase_price || 0, m.sale_price || 0);
      }
    });

    addUnits();
    res.json({ message: `${mobiles.length} unit(s) added successfully` });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/inventory/:id - update unit prices/details
router.put('/:id', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { purchase_price, sale_price, color, variant } = req.body;
    db.prepare('UPDATE mobile_units SET purchase_price=?, sale_price=?, color=?, variant=? WHERE id=?')
      .run(purchase_price, sale_price, color, variant, req.params.id);
    res.json({ message: 'Updated' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/inventory/:id
router.delete('/:id', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const unit = db.prepare('SELECT * FROM mobile_units WHERE id = ?').get(req.params.id);
    if (!unit) return res.status(404).json({ error: 'Unit not found' });
    if (unit.status === 'Sold') return res.status(400).json({ error: 'Cannot delete a sold unit' });
    db.prepare('DELETE FROM mobile_units WHERE id = ?').run(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
