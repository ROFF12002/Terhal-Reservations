const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

class DBManager {
  constructor() {
    this.userDataPath = app.getPath('userData');
    this.dbPath = path.join(this.userDataPath, 'database.db');
    this.backupDir = path.join(this.userDataPath, 'backups');
    
    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, { recursive: true });
    }
    
    this.connect();
    this.initSchema();
  }

  connect() {
    this.db = new Database(this.dbPath);
    this.db.pragma('journal_mode = WAL'); // Performance & Safety
  }

  initSchema() {
    // 1. الموردين والشركات
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS sources (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. الحجوزات
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS bookings (
        id TEXT PRIMARY KEY,
        system_number TEXT UNIQUE,
        source_id TEXT,
        hotel_name TEXT,
        check_in DATE,
        check_out DATE,
        total_amount REAL DEFAULT 0,
        paid_amount REAL DEFAULT 0,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(source_id) REFERENCES sources(id)
      );
    `);

    // 3. الدفعات والسندات
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        booking_id TEXT,
        amount REAL,
        payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        notes TEXT,
        FOREIGN KEY(booking_id) REFERENCES bookings(id)
      );
    `);

    // 4. الإعدادات
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS app_settings (
        setting_key TEXT PRIMARY KEY,
        setting_value TEXT
      );
    `);
  }

  // --- دوال الإعدادات ---
  saveSettings(settingsJson) {
    const stmt = this.db.prepare(`INSERT OR REPLACE INTO app_settings (setting_key, setting_value) VALUES ('global_settings', ?)`);
    stmt.run(settingsJson);
  }

  getSettings() {
    const row = this.db.prepare(`SELECT setting_value FROM app_settings WHERE setting_key = 'global_settings'`).get();
    return row ? JSON.parse(row.setting_value) : null;
  }

  saveLocalStorage(dataJson) {
    const stmt = this.db.prepare(`INSERT OR REPLACE INTO app_settings (setting_key, setting_value) VALUES ('entire_local_storage', ?)`);
    stmt.run(dataJson);
  }

  getLocalStorage() {
    const row = this.db.prepare(`SELECT setting_value FROM app_settings WHERE setting_key = 'entire_local_storage'`).get();
    return row ? row.setting_value : null;
  }

  // --- دوال النظام (النسخ والاستعادة والتهيئة) ---

  async createBackup(customPath) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFileName = `backup-${timestamp}.db`;
    let finalBackupDir = customPath || this.backupDir;
    if (!fs.existsSync(finalBackupDir)) { fs.mkdirSync(finalBackupDir, { recursive: true }); }
    const backupFilePath = path.join(finalBackupDir, backupFileName);

    await this.db.backup(backupFilePath);
    this.limitBackups(10, finalBackupDir); // الاحتفاظ بآخر 10 نسخ فقط
    return backupFilePath;
  }

  restoreBackup(backupFilePath) {
    if (!fs.existsSync(backupFilePath)) throw new Error('ملف النسخة الاحتياطية غير موجود');
    
    // قطع الاتصال بقاعدة البيانات الحالية
    this.db.close();
    
    // استبدال الملف
    fs.copyFileSync(backupFilePath, this.dbPath);
    
    // حذف ملفات WAL المؤقتة إن وُجدت لمنع اختلاط البيانات
    if (fs.existsSync(this.dbPath + '-wal')) fs.unlinkSync(this.dbPath + '-wal');
    if (fs.existsSync(this.dbPath + '-shm')) fs.unlinkSync(this.dbPath + '-shm');
    
    // إعادة الاتصال
    this.connect();
    return true;
  }

  resetDatabase() {
    // إغلاق الاتصال وحذف الملف ثم إعادة بنائه
    this.db.close();
    if (fs.existsSync(this.dbPath)) fs.unlinkSync(this.dbPath);
    if (fs.existsSync(this.dbPath + '-wal')) fs.unlinkSync(this.dbPath + '-wal');
    if (fs.existsSync(this.dbPath + '-shm')) fs.unlinkSync(this.dbPath + '-shm');
    this.connect();
    this.initSchema();
    return true;
  }

  limitBackups(keepCount, dir = this.backupDir) {
    const files = fs.readdirSync(dir)
      .filter(f => f.endsWith('.db'))
      .map(f => ({ name: f, time: fs.statSync(path.join(dir, f)).mtime.getTime() }))
      .sort((a, b) => b.time - a.time);

    if (files.length > keepCount) {
      const filesToDelete = files.slice(keepCount);
      filesToDelete.forEach(file => fs.unlinkSync(path.join(dir, file.name)));
    }
  }
  
  // دالة الإغلاق التلقائي (Auto Backup)
  async closeAndBackup() {
    await this.createBackup();
    this.db.close();
  }
}

module.exports = new DBManager();