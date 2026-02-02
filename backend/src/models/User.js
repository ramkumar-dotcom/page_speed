const { db } = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

class User {
  static generateApiKey() {
    return 'sb_' + uuidv4().replace(/-/g, '');
  }

  static async create({ email, password, companyName, websiteUrl }) {
    const id = uuidv4();
    const hashedPassword = await bcrypt.hash(password, 10);
    const apiKey = this.generateApiKey();

    const stmt = db.prepare(`
      INSERT INTO users (id, email, password, company_name, website_url, api_key)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    stmt.run(id, email, hashedPassword, companyName, websiteUrl, apiKey);

    return { id, email, companyName, websiteUrl, apiKey };
  }

  static findByEmail(email) {
    const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
    return stmt.get(email);
  }

  static findById(id) {
    const stmt = db.prepare('SELECT id, email, company_name, website_url, api_key, created_at FROM users WHERE id = ?');
    return stmt.get(id);
  }

  static findByApiKey(apiKey) {
    const stmt = db.prepare('SELECT * FROM users WHERE api_key = ?');
    return stmt.get(apiKey);
  }

  static regenerateApiKey(userId) {
    const newApiKey = this.generateApiKey();
    const stmt = db.prepare('UPDATE users SET api_key = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    stmt.run(newApiKey, userId);
    return newApiKey;
  }

  static async updatePassword(userId, newPassword) {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const stmt = db.prepare('UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    stmt.run(hashedPassword, userId);
  }

  static update(userId, { companyName, websiteUrl }) {
    const stmt = db.prepare(`
      UPDATE users 
      SET company_name = ?, website_url = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    stmt.run(companyName, websiteUrl, userId);
    return this.findById(userId);
  }
}

module.exports = User;
