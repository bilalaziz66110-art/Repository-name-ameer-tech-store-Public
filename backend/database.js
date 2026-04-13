const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database.sqlite');

function initializeDatabase() {
  db.serialize(() => {
    console.log('✅ Database initialized');
  });
}

module.exports = { db, initializeDatabase };
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, 'ameer_tech.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initializeDatabase() {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT DEFAULT 'admin',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_name TEXT DEFAULT 'Ameer Tech Store',
      address TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      currency_symbol TEXT DEFAULT '₨',
      currency_code TEXT DEFAULT 'PKR',
      invoice_footer TEXT DEFAULT 'Thank you for your business!',
      logo_path TEXT DEFAULT '',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      balance REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      email TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS mobile_units (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      imei TEXT UNIQUE NOT NULL,
      brand TEXT NOT NULL,
      model TEXT NOT NULL,
      variant TEXT,
      color TEXT,
      ram TEXT,
      storage TEXT,
      purchase_price REAL NOT NULL,
      sale_price REAL DEFAULT 0,
      supplier_id INTEGER,
      purchase_date DATE,
      status TEXT DEFAULT 'In Stock',
      purchase_item_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
    );

    CREATE INDEX IF NOT EXISTS idx_mobile_imei ON mobile_units(imei);
    CREATE INDEX IF NOT EXISTS idx_mobile_status ON mobile_units(status);
    CREATE INDEX IF NOT EXISTS idx_mobile_brand_model ON mobile_units(brand, model);

    CREATE TABLE IF NOT EXISTS purchases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplier_id INTEGER,
      total_amount REAL DEFAULT 0,
      paid_amount REAL DEFAULT 0,
      payment_status TEXT DEFAULT 'pending',
      notes TEXT,
      purchase_date DATE DEFAULT (date('now')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
    );

    CREATE TABLE IF NOT EXISTS purchase_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      purchase_id INTEGER,
      imei TEXT NOT NULL,
      brand TEXT,
      model TEXT,
      variant TEXT,
      color TEXT,
      ram TEXT,
      storage TEXT,
      purchase_price REAL,
      FOREIGN KEY (purchase_id) REFERENCES purchases(id)
    );

    CREATE TABLE IF NOT EXISTS supplier_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplier_id INTEGER,
      amount REAL NOT NULL,
      payment_method TEXT DEFAULT 'cash',
      notes TEXT,
      payment_date DATE DEFAULT (date('now')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT UNIQUE NOT NULL,
      customer_type TEXT DEFAULT 'walk-in',
      customer_id INTEGER,
      customer_name TEXT,
      customer_phone TEXT,
      customer_address TEXT,
      delivery_charges REAL DEFAULT 0,
      courier_notes TEXT,
      total_amount REAL DEFAULT 0,
      discount REAL DEFAULT 0,
      payment_received REAL DEFAULT 0,
      payment_method TEXT DEFAULT 'cash',
      profit REAL DEFAULT 0,
      sale_date DATE DEFAULT (date('now')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER,
      mobile_unit_id INTEGER,
      imei TEXT,
      brand TEXT,
      model TEXT,
      variant TEXT,
      color TEXT,
      purchase_price REAL,
      sale_price REAL,
      discount REAL DEFAULT 0,
      profit REAL,
      FOREIGN KEY (sale_id) REFERENCES sales(id),
      FOREIGN KEY (mobile_unit_id) REFERENCES mobile_units(id)
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      description TEXT,
      amount REAL NOT NULL,
      expense_date DATE DEFAULT (date('now')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Seed default user
  const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (!existingUser) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    db.prepare(`INSERT INTO users (username, password, full_name, role) VALUES (?, ?, ?, ?)`).run(
      'admin', hashedPassword, 'Ameer Khan', 'admin'
    );
  }

  // Seed default settings
  const existingSettings = db.prepare('SELECT id FROM settings').get();
  if (!existingSettings) {
    db.prepare(`INSERT INTO settings (shop_name, address, currency_symbol, currency_code) VALUES (?, ?, ?, ?)`).run(
      'Ameer Tech Store', 'Quetta, Balochistan, Pakistan', '₨', 'PKR'
    );
  }

  console.log('✅ Database initialized');
}

module.exports = { getDb, initializeDatabase, DB_PATH };