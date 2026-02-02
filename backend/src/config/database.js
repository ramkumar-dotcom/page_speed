const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '../../data/speedboost.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize database tables
const initializeDatabase = () => {
  // Create users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      company_name TEXT,
      website_url TEXT,
      api_key TEXT UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create settings table
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      lazy_load_images INTEGER DEFAULT 1,
      lazy_load_videos INTEGER DEFAULT 1,
      defer_js INTEGER DEFAULT 0,
      script_whitelist TEXT DEFAULT '[]',
      preconnect_origins TEXT DEFAULT '[]',
      cache_duration INTEGER DEFAULT 3600,
      enabled INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Add script_whitelist column if it doesn't exist (for existing databases)
  try {
    db.exec(`ALTER TABLE settings ADD COLUMN script_whitelist TEXT DEFAULT '[]'`);
  } catch (e) {
    // Column already exists
  }

  // Create script_pings table to track script installations
  db.exec(`
    CREATE TABLE IF NOT EXISTS script_pings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      api_key TEXT NOT NULL,
      domain TEXT,
      user_agent TEXT,
      ip_address TEXT,
      page_url TEXT,
      pinged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Create index for faster lookups
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_script_pings_user_id ON script_pings(user_id)
  `);
  
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_script_pings_pinged_at ON script_pings(pinged_at)
  `);

  console.log('Database initialized successfully');
};

module.exports = { db, initializeDatabase };
