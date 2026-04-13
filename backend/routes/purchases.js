const express = require('express');
const router = express.Router();
const { getDb } = require('../database');
const { verifyToken } = require('./auth');
const { getDateFilter } = require('./dashboard');

router.get('/', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { filter, start_date, end_date, supplier_id, page = 1, limit = 20 } = req.query;
    let conditions = [];
    let params = [];

    if (supplier_id) { conditions.push('p.supplier_id = ?'); params.push(supplier_id); }
    if (filter) {
      const { start, end } = getDateFilter(filter, start_date, end_date);
      conditions.push('p.purchase_date BETWEEN ? AND ?');
      params.push(start, end);
    }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const total = db.prepare(`SELECT COUNT(*) as count FROM purchases p ${where}`).get(...params).count;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const data = db.prepare(`
      SELECT p.*, s.name as supplier_name,
        (SELECT COUNT(*) FROM purchase_items pi WHERE pi.purchase_id = p.id) as item_count
      FROM purchases p
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      ${where}
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(limit), offset);

    res.json({ data, total });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const purchase = db.prepare(`
      SELECT p.*, s.name as supplier_name 
      FROM purchases p LEFT JOIN suppliers s ON p.supplier_id = s.id 
      WHERE p.id = ?
    `).get(req.params.id);
    if (!purchase) return res.status(404).json({ error: 'Not found' });
    const items = db.prepare('SELECT * FROM purchase_items WHERE purchase_id = ?').all(req.params.id);
    res.json({ ...purchase, items });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { supplier_id, items, paid_amount, payment_status, notes, purchase_date } = req.body;

    const total_amount = items.reduce((sum, i) => sum + (parseFloat(i.purchase_price) || 0), 0);

    const createPurchase = db.transaction(() => {
      // Check for duplicate IMEIs
      for (const item of items) {
        const exists = db.prepare('SELECT id FROM mobile_units WHERE imei = ?').get(item.imei);
        if (exists) throw new Error(`IMEI ${item.imei} already exists in system`);
      }

      const purchase = db.prepare(`
        INSERT INTO purchases (supplier_id, total_amount, paid_amount, payment_status, notes, purchase_date)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(supplier_id, total_amount, paid_amount || 0, payment_status || 'pending', notes, purchase_date || new Date().toISOString().split('T')[0]);

      const purchaseId = purchase.lastInsertRowid;

      for (const item of items) {
        db.prepare(`
          INSERT INTO purchase_items (purchase_id, imei, brand, model, variant, color, ram, storage, purchase_price)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(purchaseId, item.imei, item.brand, item.model, item.variant, item.color, item.ram, item.storage, item.purchase_price);

        db.prepare(`
          INSERT INTO mobile_units (imei, brand, model, variant, color, ram, storage, purchase_price, sale_price, supplier_id, purchase_date, status, purchase_item_id)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'In Stock', ?)
        `).run(item.imei, item.brand, item.model, item.variant, item.color, item.ram, item.storage, item.purchase_price, item.sale_price || 0, supplier_id, purchase_date || new Date().toISOString().split('T')[0], purchaseId);
      }

      // Update supplier balance
      const balance_added = total_amount - (paid_amount || 0);
      if (balance_added > 0) {
        db.prepare('UPDATE suppliers SET balance = balance + ? WHERE id = ?').run(balance_added, supplier_id);
      }

      return purchaseId;
    });

    const purchaseId = createPurchase();
    res.json({ id: purchaseId, message: 'Purchase recorded and stock added' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const purchase = db.prepare('SELECT * FROM purchases WHERE id = ?').get(req.params.id);
    if (!purchase) return res.status(404).json({ error: 'Not found' });

    // Check if any items are sold
    const items = db.prepare('SELECT * FROM purchase_items WHERE purchase_id = ?').all(req.params.id);
    for (const item of items) {
      const unit = db.prepare('SELECT * FROM mobile_units WHERE imei = ?').get(item.imei);
      if (unit && unit.status === 'Sold') {
        return res.status(400).json({ error: `IMEI ${item.imei} is already sold. Cannot delete purchase.` });
      }
    }

    const deletePurchase = db.transaction(() => {
      // Remove mobile units
      for (const item of items) {
        db.prepare('DELETE FROM mobile_units WHERE imei = ?').run(item.imei);
      }
      db.prepare('DELETE FROM purchase_items WHERE purchase_id = ?').run(req.params.id);

      // Restore supplier balance
      const balance_to_restore = purchase.total_amount - purchase.paid_amount;
      if (balance_to_restore > 0) {
        db.prepare('UPDATE suppliers SET balance = MAX(0, balance - ?) WHERE id = ?').run(balance_to_restore, purchase.supplier_id);
      }

      db.prepare('DELETE FROM purchases WHERE id = ?').run(req.params.id);
    });

    deletePurchase();
    res.json({ message: 'Purchase deleted and stock restored' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;