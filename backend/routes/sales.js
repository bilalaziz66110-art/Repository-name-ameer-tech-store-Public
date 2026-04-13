const express = require('express');
const router = express.Router();
const { getDb } = require('../database');
const { verifyToken } = require('./auth');
const { getDateFilter } = require('./dashboard');

// GET /api/sales
router.get('/', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const { filter, start_date, end_date, search, page = 1, limit = 20 } = req.query;
    let conditions = [];
    let params = [];

    if (filter) {
      const { start, end } = getDateFilter(filter, start_date, end_date);
      conditions.push('s.sale_date BETWEEN ? AND ?');
      params.push(start, end);
    }
    if (search) {
      conditions.push('(s.invoice_number LIKE ? OR s.customer_name LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const total = db.prepare(`SELECT COUNT(*) as count FROM sales s ${where}`).get(...params).count;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const data = db.prepare(`
      SELECT s.*,
        GROUP_CONCAT(si.brand || ' ' || si.model, ', ') as items_summary
      FROM sales s
      LEFT JOIN sale_items si ON s.id = si.sale_id
      ${where}
      GROUP BY s.id
      ORDER BY s.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(limit), offset);

    const totals = db.prepare(`
      SELECT
        COALESCE(SUM(total_amount - discount), 0) as revenue,
        COALESCE(SUM(profit), 0) as profit,
        COUNT(*) as count
      FROM sales s ${where}
    `).get(...params);

    res.json({ data, total, totals });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/sales/:id
router.get('/:id', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(req.params.id);
    if (!sale) return res.status(404).json({ error: 'Sale not found' });
    const items = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(req.params.id);
    res.json({ ...sale, items });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/sales
router.post('/', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const {
      customer_type, customer_id, customer_name, customer_phone, customer_address,
      delivery_charges, courier_notes, discount, payment_received, payment_method,
      sale_date, items
    } = req.body;

    if (!items || items.length === 0) return res.status(400).json({ error: 'No items in sale' });

    const createSale = db.transaction(() => {
      const last = db.prepare("SELECT invoice_number FROM sales ORDER BY id DESC LIMIT 1").get();
      let invoiceNum = 1;
      if (last) {
        const match = last.invoice_number.match(/(\d+)$/);
        if (match) invoiceNum = parseInt(match[1]) + 1;
      }
      const invoice_number = `INV-${String(invoiceNum).padStart(5, '0')}`;

      const total_amount = items.reduce((s, i) => s + (parseFloat(i.sale_price) || 0), 0)
        + (parseFloat(delivery_charges) || 0);
      const total_item_discount = items.reduce((s, i) => s + (parseFloat(i.discount) || 0), 0);
      const total_discount = total_item_discount + (parseFloat(discount) || 0);

      let profit = 0;
      for (const item of items) {
        const unit = db.prepare('SELECT purchase_price FROM mobile_units WHERE id = ?').get(item.mobile_unit_id);
        if (!unit) throw new Error(`Mobile unit ${item.mobile_unit_id} not found`);
        profit += (parseFloat(item.sale_price) || 0) - (parseFloat(item.discount) || 0) - unit.purchase_price;
      }

      const sale = db.prepare(`
        INSERT INTO sales (invoice_number, customer_type, customer_id, customer_name, customer_phone,
          customer_address, delivery_charges, courier_notes, total_amount, discount,
          payment_received, payment_method, profit, sale_date)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        invoice_number,
        customer_type || 'walk-in',
        customer_id || null,
        customer_name || null,
        customer_phone || null,
        customer_address || null,
        parseFloat(delivery_charges) || 0,
        courier_notes || null,
        total_amount,
        total_discount,
        parseFloat(payment_received) || 0,
        payment_method || 'cash',
        profit,
        sale_date || new Date().toISOString().split('T')[0]
      );

      const saleId = sale.lastInsertRowid;

      for (const item of items) {
        const unit = db.prepare('SELECT purchase_price FROM mobile_units WHERE id = ?').get(item.mobile_unit_id);
        const itemProfit = (parseFloat(item.sale_price) || 0) - (parseFloat(item.discount) || 0) - unit.purchase_price;
        db.prepare(`
          INSERT INTO sale_items (sale_id, mobile_unit_id, imei, brand, model, variant, color, sale_price, discount, profit)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          saleId, item.mobile_unit_id, item.imei, item.brand, item.model,
          item.variant, item.color || null,
          parseFloat(item.sale_price) || 0,
          parseFloat(item.discount) || 0,
          itemProfit
        );
        db.prepare("UPDATE mobile_units SET status = 'Sold' WHERE id = ?").run(item.mobile_unit_id);
      }

      return { id: saleId, invoice_number };
    });

    const result = createSale();
    res.json(result);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/sales/:id
router.delete('/:id', verifyToken, (req, res) => {
  try {
    const db = getDb();
    const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(req.params.id);
    if (!sale) return res.status(404).json({ error: 'Sale not found' });

    const deleteSale = db.transaction(() => {
      const items = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(req.params.id);
      for (const item of items) {
        db.prepare("UPDATE mobile_units SET status = 'In Stock' WHERE id = ?").run(item.mobile_unit_id);
      }
      db.prepare('DELETE FROM sale_items WHERE sale_id = ?').run(req.params.id);
      db.prepare('DELETE FROM sales WHERE id = ?').run(req.params.id);
    });

    deleteSale();
    res.json({ message: 'Sale deleted and IMEIs restored to stock' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
