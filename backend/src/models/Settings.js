const { db } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class Settings {
  static getDefaultSettings() {
    return {
      lazyLoadImages: true,
      lazyLoadVideos: true,
      deferJs: false,
      scriptWhitelist: [],
      preconnectOrigins: [],
      cacheDuration: 3600,
      enabled: true
    };
  }

  static create(userId) {
    const id = uuidv4();
    const defaults = this.getDefaultSettings();

    const stmt = db.prepare(`
      INSERT INTO settings (id, user_id, lazy_load_images, lazy_load_videos, defer_js, script_whitelist, preconnect_origins, cache_duration, enabled)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      userId,
      defaults.lazyLoadImages ? 1 : 0,
      defaults.lazyLoadVideos ? 1 : 0,
      defaults.deferJs ? 1 : 0,
      JSON.stringify(defaults.scriptWhitelist),
      JSON.stringify(defaults.preconnectOrigins),
      defaults.cacheDuration,
      defaults.enabled ? 1 : 0
    );

    return this.findByUserId(userId);
  }

  static findByUserId(userId) {
    const stmt = db.prepare('SELECT * FROM settings WHERE user_id = ?');
    const row = stmt.get(userId);
    
    if (!row) return null;

    return this.formatSettings(row);
  }

  static formatSettings(row) {
    return {
      id: row.id,
      userId: row.user_id,
      lazyLoadImages: !!row.lazy_load_images,
      lazyLoadVideos: !!row.lazy_load_videos,
      deferJs: !!row.defer_js,
      scriptWhitelist: JSON.parse(row.script_whitelist || '[]'),
      preconnectOrigins: JSON.parse(row.preconnect_origins || '[]'),
      cacheDuration: row.cache_duration,
      enabled: !!row.enabled,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  static update(userId, settings) {
    const stmt = db.prepare(`
      UPDATE settings 
      SET lazy_load_images = ?,
          lazy_load_videos = ?,
          defer_js = ?,
          script_whitelist = ?,
          preconnect_origins = ?,
          cache_duration = ?,
          enabled = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?
    `);

    stmt.run(
      settings.lazyLoadImages ? 1 : 0,
      settings.lazyLoadVideos ? 1 : 0,
      settings.deferJs ? 1 : 0,
      JSON.stringify(settings.scriptWhitelist || []),
      JSON.stringify(settings.preconnectOrigins || []),
      settings.cacheDuration || 3600,
      settings.enabled ? 1 : 0,
      userId
    );

    return this.findByUserId(userId);
  }

  static getByApiKey(apiKey) {
    const stmt = db.prepare(`
      SELECT s.* FROM settings s
      INNER JOIN users u ON s.user_id = u.id
      WHERE u.api_key = ?
    `);
    const row = stmt.get(apiKey);
    
    if (!row) return null;
    
    return this.formatSettings(row);
  }
}

module.exports = Settings;
