const { db } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class ScriptPing {
  static create({ userId, apiKey, domain, userAgent, ipAddress, pageUrl }) {
    const id = uuidv4();

    const stmt = db.prepare(`
      INSERT INTO script_pings (id, user_id, api_key, domain, user_agent, ip_address, page_url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(id, userId, apiKey, domain, userAgent, ipAddress, pageUrl);

    return { id, userId, apiKey, domain, pageUrl, pingedAt: new Date().toISOString() };
  }

  static getLatestByUserId(userId) {
    const stmt = db.prepare(`
      SELECT * FROM script_pings 
      WHERE user_id = ? 
      ORDER BY pinged_at DESC 
      LIMIT 1
    `);
    return stmt.get(userId);
  }

  static getRecentByUserId(userId, minutes = 5) {
    const stmt = db.prepare(`
      SELECT * FROM script_pings 
      WHERE user_id = ? 
        AND pinged_at > datetime('now', ?)
      ORDER BY pinged_at DESC
    `);
    return stmt.all(userId, `-${minutes} minutes`);
  }

  static getStatsByUserId(userId) {
    // Get total pings
    const totalStmt = db.prepare(`
      SELECT COUNT(*) as total FROM script_pings WHERE user_id = ?
    `);
    const total = totalStmt.get(userId)?.total || 0;

    // Get pings in last 24 hours
    const last24hStmt = db.prepare(`
      SELECT COUNT(*) as count FROM script_pings 
      WHERE user_id = ? AND pinged_at > datetime('now', '-24 hours')
    `);
    const last24h = last24hStmt.get(userId)?.count || 0;

    // Get unique domains
    const domainsStmt = db.prepare(`
      SELECT DISTINCT domain FROM script_pings 
      WHERE user_id = ? AND domain IS NOT NULL
      ORDER BY domain
    `);
    const domains = domainsStmt.all(userId).map(row => row.domain);

    // Get latest ping
    const latest = this.getLatestByUserId(userId);

    return {
      totalPings: total,
      pingsLast24h: last24h,
      uniqueDomains: domains,
      lastPing: latest ? {
        domain: latest.domain,
        pageUrl: latest.page_url,
        pingedAt: latest.pinged_at
      } : null
    };
  }

  static cleanupOldPings(daysToKeep = 30) {
    const stmt = db.prepare(`
      DELETE FROM script_pings 
      WHERE pinged_at < datetime('now', ?)
    `);
    const result = stmt.run(`-${daysToKeep} days`);
    return result.changes;
  }
}

module.exports = ScriptPing;
