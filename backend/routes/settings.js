const express = require('express');
const router = express.Router();
const { getDb } = require('../database');

router.get('/', (req, res) => {
  try {
    const db = getDb();
    const row = db.prepare(`
      SELECT * FROM settings ORDER BY id ASC LIMIT 1
    `).get();

    return res.json(row || {});
  } catch (err) {
    console.error('GET /settings error:', err);
    return res.status(500).json({
      error: err.message || 'Failed to load settings',
    });
  }
});

router.post('/', (req, res) => {
  try {
    const db = getDb();
    const existing = db.prepare(`
      SELECT * FROM settings ORDER BY id ASC LIMIT 1
    `).get();

    if (!existing) {
      db.prepare(`
        INSERT INTO settings
        (shop_name, address, phone, currency_symbol, currency_code, invoice_footer, logo_path)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        req.body.shop_name || 'Ameer Tech Store',
        req.body.address || '',
        req.body.phone || '',
        req.body.currency_symbol || '₨',
        req.body.currency_code || 'PKR',
        req.body.invoice_footer || 'Thank you for your business!',
        req.body.logo_path || ''
      );
    } else {
      db.prepare(`
        UPDATE settings
        SET
          shop_name = ?,
          address = ?,
          phone = ?,
          currency_symbol = ?,
          currency_code = ?,
          invoice_footer = ?,
          logo_path = ?
        WHERE id = ?
      `).run(
        req.body.shop_name ?? existing.shop_name,
        req.body.address ?? existing.address,
        req.body.phone ?? existing.phone,
        req.body.currency_symbol ?? existing.currency_symbol,
        req.body.currency_code ?? existing.currency_code,
        req.body.invoice_footer ?? existing.invoice_footer,
        req.body.logo_path ?? existing.logo_path,
        existing.id
      );
    }

    return res.json({ success: true });
  } catch (err) {
    console.error('POST /settings error:', err);
    return res.status(400).json({
      error: err.message || 'Failed to save settings',
    });
  }
});

module.exports = router;