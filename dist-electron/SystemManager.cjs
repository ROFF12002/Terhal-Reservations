const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const AdmZip = require('adm-zip');
const { app } = require('electron');

class SystemManager {
  constructor(dbManager) {
    this.dbManager = dbManager;
    
    this.userDataPath = app.getPath('userData');
    
    // Create clear isolated directories separating user application data from electron chromnium's cache
    this.appDataDir = path.join(this.userDataPath, 'app_data');
    this.backupsDir = path.join(this.userDataPath, 'backups');
    this.tempDir = path.join(this.userDataPath, 'temp_restore');

    // Make sure dbPath points correctly inside the isolated appData area
    // This allows us to cleanly ZIP the appDataDir ignoring Cache/ GPUCache/ Code CACHE/ etc...
    [this.appDataDir, this.backupsDir, this.tempDir].forEach(dir => {
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    });
  }

  generateFileHash(filePath) {
    const fileBuffer = fs.readFileSync(filePath);
    const hashSum = crypto.createHash('sha256');
    hashSum.update(fileBuffer);
    return hashSum.digest('hex');
  }

  // ==========================================
  // 1. Backup System (Safe DB + Config ZIP)
  // ==========================================
  async createBackup(targetZipPath = null) {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const finalZipPath = targetZipPath || path.join(this.backupsDir, `backup_${timestamp}.zip`);
      
      const zip = new AdmZip();
      const manifest = {
        appName: app.getName() || 'TerhalReservations',
        appVersion: app.getVersion() || '1.0.0',
        createdAt: new Date().toISOString(),
        files: {}
      };

      // Ensure directory exists for ZIP creation
      const zipDir = path.dirname(finalZipPath);
      if (!fs.existsSync(zipDir)) fs.mkdirSync(zipDir, { recursive: true });

      // 1. Backup SQLite Safely (Consolidating WAL / SHM during the process natively)
      const safeDbBackupPath = path.join(this.tempDir, 'database_safe.db');
      
      // We assume dbManager.db is the better-sqlite3 instance
      await this.dbManager.db.backup(safeDbBackupPath);
      
      zip.addLocalFile(safeDbBackupPath, '', 'database.db');
      manifest.files['database.db'] = this.generateFileHash(safeDbBackupPath);

      // 2. Fetch all other important JSON / LocalStorage blob files inside app_data
      // (Currently the DB holds localStorage data in this application, but this structure future-proofs attachments/JSON config)
      const items = fs.existsSync(this.appDataDir) ? fs.readdirSync(this.appDataDir) : [];
      for (const item of items) {
        // Skip live active database files and temporary artifacts
        if (item === 'database.db' || item.includes('.db') || item.includes('-wal') || item.includes('-shm')) continue;

        const itemPath = path.join(this.appDataDir, item);
        const stat = fs.statSync(itemPath);

        if (stat.isDirectory()) {
          zip.addLocalFolder(itemPath, item);
        } else {
          zip.addLocalFile(itemPath);
          manifest.files[item] = this.generateFileHash(itemPath);
        }
      }

      // Add Manifest
      zip.addFile('manifest.json', Buffer.from(JSON.stringify(manifest, null, 2), 'utf8'));

      // Write ZIP Object
      zip.writeZip(finalZipPath);

      // Cleanup Temp Safe DB
      if (fs.existsSync(safeDbBackupPath)) fs.unlinkSync(safeDbBackupPath);

      return { success: true, path: finalZipPath, manifest };
    } catch (error) {
      console.error('Backup Creation Error:', error);
      throw new Error(`تعذر إنشاء النسخة الاحتياطية. السبب: ${error.message}`);
    }
  }

  // ==========================================
  // 2. Restore System (Validation + Integrity)
  // ==========================================
  async restoreBackup(zipPath) {
    try {
      if (!fs.existsSync(zipPath)) throw new Error('لم يتم العثور على ملف النسخة الاحتياطية المحدد.');

      const zip = new AdmZip(zipPath);
      const zipEntries = zip.getEntries();
      
      const manifestEntry = zipEntries.find(e => e.entryName === 'manifest.json');
      if (!manifestEntry) throw new Error('الملف تالف: هيكل النسخة الاحتياطية غير مدعوم (لا يوجد Manifest)');

      const manifest = JSON.parse(manifestEntry.getData().toString('utf8'));

      // Clean temp restore dir
      if (fs.existsSync(this.tempDir)) fs.rmSync(this.tempDir, { recursive: true, force: true });
      fs.mkdirSync(this.tempDir, { recursive: true });
      
      // Extract everything
      zip.extractAllTo(this.tempDir, true);

      // Verify Integrity via Checksums
      for (const [filename, expectedHash] of Object.entries(manifest.files)) {
        const filePath = path.join(this.tempDir, filename);
        if (fs.existsSync(filePath)) {
            const actualHash = this.generateFileHash(filePath);
            if (actualHash !== expectedHash) {
                throw new Error(`تم التلاعب بالملف أو الملف تالف: ${filename}`);
            }
        }
      }

      // Take a panic backup just in case of the existing DB 
      // (Fail silently to not interrupt the process if their existing payload is empty/broken)
      try {
        await this.createBackup(path.join(this.backupsDir, `pre_restore_safety_${Date.now()}.zip`));
      } catch(e) { console.warn("Failed to create pre-restore panic backup", e); }

      // Disconnect Live Database to overwrite it completely
      if (this.dbManager && this.dbManager.db) {
          this.dbManager.db.close();
      }

      // Nuke active persistent app data dir to inject fresh copy
      const oldDbFile = this.dbManager.dbPath; // C:\Users\... \database.db
      // Clear all WAL/SHM active traces 
      if (fs.existsSync(oldDbFile)) fs.unlinkSync(oldDbFile);
      if (fs.existsSync(oldDbFile + '-wal')) fs.unlinkSync(oldDbFile + '-wal');
      if (fs.existsSync(oldDbFile + '-shm')) fs.unlinkSync(oldDbFile + '-shm');

      // Now copy the restored components
      const extractedDbPath = path.join(this.tempDir, 'database.db');
      if (fs.existsSync(extractedDbPath)) {
        fs.copyFileSync(extractedDbPath, oldDbFile);
      }

      // Restart DB Connection (the manager will pick up the freshly restored .db natively)
      app.relaunch();
      app.exit(0);

      return { success: true };
    } catch (error) {
      console.error('Restore Execution Error:', error);
      // Try to re-connect if failed so app doesn't stay dead completely
      if(this.dbManager && (!this.dbManager.db || !this.dbManager.db.open)) {
          try { this.dbManager.connect(); } catch(e) {}
      }
      throw new Error(`عملية الاستعادة فشلت: ${error.message}`);
    }
  }

  // ==========================================
  // 3. Absolute True Format (Factory Reset)
  // ==========================================
  async factoryReset() {
    try {
      // Last moment panic backup
      try {
        await this.createBackup(path.join(this.backupsDir, `pre_wipe_${Date.now()}.zip`));
      } catch(e) { console.warn("Failed pre-wipe backup", e); }

      // Hard shut down DB
      if (this.dbManager && this.dbManager.db) {
          this.dbManager.db.close();
      }

      // Absolute destruction of userData configuration (ignoring ONLY backups)
      const items = fs.readdirSync(this.userDataPath);
      for (const item of items) {
          if (item === 'backups') continue; // Don't delete user's hard saved backups
          
          const fullPath = path.join(this.userDataPath, item);
          try {
             fs.rmSync(fullPath, { recursive: true, force: true });
          } catch(err) {
             console.warn(`Could not force clear ${item} due to arbitrary locks:`, err);
          }
      }

      // Force UI Application Reset Sequence - App will launch as if literally freshly installed
      app.relaunch();
      app.exit(0);

    } catch (error) {
      console.error('Factory Reset Execution Error:', error);
      throw new Error(`فشل تنفيذ مسح المصنع: ${error.message}`);
    }
  }
}

module.exports = SystemManager;
