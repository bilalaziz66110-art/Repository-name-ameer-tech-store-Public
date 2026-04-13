const express = require('express');
const router = express.Router();
const { verifyToken } = require('./auth');
const { DB_PATH } = require('../database');
const fs = require('fs');
const path = require('path');

const BACKUP_DIR = path.join(__dirname, '..', 'backups');
if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });

router.get('/list', verifyToken, (req, res) => {
  try {
    const files = fs.readdirSync(BACKUP_DIR)
      .filter(f => f.endsWith('.db'))
      .map(f => {
        const stat = fs.statSync(path.join(BACKUP_DIR, f));
        return { name: f, size: stat.size, created_at: stat.birthtime };
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    res.json(files);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/create', verifyToken, (req, res) => {
  try {
    const now = new Date();
    const timestamp = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}_${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}${String(now.getSeconds()).padStart(2,'0')}`;
    const backupName = `backup_${timestamp}.db`;
    const backupPath = path.join(BACKUP_DIR, backupName);
    fs.copyFileSync(DB_PATH, backupPath);
    res.json({ message: 'Backup created', name: backupName, path: backupPath });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/download/:filename', verifyToken, (req, res) => {
  try {
    const filePath = path.join(BACKUP_DIR, req.params.filename);
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Backup not found' });
    res.download(filePath, req.params.filename);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/restore/:filename', verifyToken, (req, res) => {
  try {
    const filePath = path.join(BACKUP_DIR, req.params.filename);
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Backup not found' });
    
    // Create safety backup before restore
    const now = new Date();
    const ts = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}_${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}`;
    fs.copyFileSync(DB_PATH, path.join(BACKUP_DIR, `pre_restore_${ts}.db`));
    fs.copyFileSync(filePath, DB_PATH);
    
    res.json({ message: 'Database restored successfully. Please restart the server.' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:filename', verifyToken, (req, res) => {
  try {
    const filePath = path.join(BACKUP_DIR, req.params.filename);
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Not found' });
    fs.unlinkSync(filePath);
    res.json({ message: 'Backup deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;