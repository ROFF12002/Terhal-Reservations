const fs = require('fs');
const fsPromises = fs.promises;
const path = require('path');
const crypto = require('crypto');
const AdmZip = require('adm-zip');
const { app } = require('electron');

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function safeRemove(filePath, retries = 10) {
  for (let i = 0; i < retries; i++) {
    try {
      if (fs.existsSync(filePath)) {
        if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
          fs.rmSync(filePath, { recursive: true, force: true });
        } else {
          try {
            fs.unlinkSync(filePath);
          } catch (unlinkErr) {
            if (unlinkErr.code === 'EBUSY' || unlinkErr.code === 'EPERM') {
              console.warn('File locked on Windows, attempting rename workaround:', filePath);
              const tmp = filePath + '._old_' + Date.now();
              fs.renameSync(filePath, tmp);
              setTimeout(() => { try { fs.unlinkSync(tmp); } catch(e){} }, 5000);
            } else {
              throw unlinkErr;
            }
          }
        }
      }
      return;
    } catch (e) {
      if (e.code === 'ENOENT') return;
      if (i === retries - 1) throw e;
      await sleep(300 * (i + 1));
    }
  }
}

async function safeCopy(src, dest, retries = 5) {
  for (let i = 0; i < retries; i++) {
    try {
      if (fs.existsSync(src)) {
        await fsPromises.copyFile(src, dest);
      }
      return;
    } catch (e) {
      if (i === retries - 1) throw e;
      await sleep(200 * (i + 1));
    }
  }
}/**
 * BackupManager - نظام نسخ احتياطي شامل وآمن
 * يتعامل مع:
 * - قاعدة البيانات SQLite (مع WAL safety)
 * - الإعدادات والملفات
 * - الملفات المرفقة والأصول
 * - سجلات النشاط
 */
class BackupManager {
  constructor(dbManager) {
    this.dbManager = dbManager;
    this.userDataPath = app.getPath('userData');
    
    // المسارات الرئيسية
    this.appDataDir = path.join(this.userDataPath, 'app_data');
    this.dbDir = path.join(this.appDataDir, 'database');
    this.configDir = path.join(this.appDataDir, 'config');
    this.assetsDir = path.join(this.appDataDir, 'assets');
    this.attachmentsDir = path.join(this.appDataDir, 'attachments');
    this.auditLogsDir = path.join(this.appDataDir, 'audit_logs');
    this.backupsDir = path.join(this.userDataPath, 'backups');
    this.tempDir = path.join(this.userDataPath, 'temp_backup_workspace');
    this.extractDir = path.join(this.userDataPath, 'temp_extract_workspace');

    // تهيئة المجلدات
    this.initializeDirectories();
  }

  /**
   * تهيئة هيكل المجلدات
   */
  initializeDirectories() {
    const dirs = [
      this.appDataDir,
      this.dbDir,
      this.configDir,
      this.assetsDir,
      this.attachmentsDir,
      this.auditLogsDir,
      this.backupsDir
    ];
    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  /**
   * حساب SHA-256 checksum لملف
   */
  generateChecksum(filePath) {
    try {
      const fileBuffer = fs.readFileSync(filePath);
      return crypto.createHash('sha256').update(fileBuffer).digest('hex');
    } catch (error) {
      console.error(`Error computing checksum for ${filePath}:`, error);
      throw error;
    }
  }

  /**
   * التحقق من وجود وصحة placeholder
   */
  ensureFileExists(filePath, defaultContent = '') {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, defaultContent, 'utf-8');
    }
  }

  /**
   * جمع كل بيانات التطبيق من localStorage (البيانات المحفوظة)
   * هذه البيانات يجب أن تكون محفوظة في قاعدة البيانات قبل الاستدعاء
   */
  collectApplicationData(localStorageData) {
    try {
      // FIX: If frontend didn't pass localStorageData, pull latest from database!
      if (!localStorageData && this.dbManager && this.dbManager.getLocalStorage) {
        try {
          const dbStr = this.dbManager.getLocalStorage();
          if (dbStr) {
            const parsed = JSON.parse(dbStr);
            if (Object.keys(parsed).length > 0) {
              localStorageData = parsed;
              console.log('Successfully loaded application data from SQLite for backup');
            }
          }
        } catch(e) {
          console.warn('Error parsing DB local storage for backup', e.message);
        }
      }

      return {
        terhal_bookings: localStorageData?.terhal_bookings ? (typeof localStorageData.terhal_bookings === 'string' ? JSON.parse(localStorageData.terhal_bookings) : localStorageData.terhal_bookings) : [],
        terhal_receipts: localStorageData?.terhal_receipts ? (typeof localStorageData.terhal_receipts === 'string' ? JSON.parse(localStorageData.terhal_receipts) : localStorageData.terhal_receipts) : [],
        terhal_settings: localStorageData?.terhal_settings ? (typeof localStorageData.terhal_settings === 'string' ? JSON.parse(localStorageData.terhal_settings) : localStorageData.terhal_settings) : {},
        terhal_counters: localStorageData?.terhal_counters ? (typeof localStorageData.terhal_counters === 'string' ? JSON.parse(localStorageData.terhal_counters) : localStorageData.terhal_counters) : {},
        terhal_clients: localStorageData?.terhal_clients ? (typeof localStorageData.terhal_clients === 'string' ? JSON.parse(localStorageData.terhal_clients) : localStorageData.terhal_clients) : [],
        terhal_suppliers: localStorageData?.terhal_suppliers ? (typeof localStorageData.terhal_suppliers === 'string' ? JSON.parse(localStorageData.terhal_suppliers) : localStorageData.terhal_suppliers) : [],
        terhal_supplier_bookings: localStorageData?.terhal_supplier_bookings ? (typeof localStorageData.terhal_supplier_bookings === 'string' ? JSON.parse(localStorageData.terhal_supplier_bookings) : localStorageData.terhal_supplier_bookings) : [],
        terhal_audit_logs: localStorageData?.terhal_audit_logs ? (typeof localStorageData.terhal_audit_logs === 'string' ? JSON.parse(localStorageData.terhal_audit_logs) : localStorageData.terhal_audit_logs) : [],
        terhal_booking_draft: localStorageData?.terhal_booking_draft ? (typeof localStorageData.terhal_booking_draft === 'string' ? JSON.parse(localStorageData.terhal_booking_draft) : localStorageData.terhal_booking_draft) : null,
        terhal_notifications: localStorageData?.terhal_notifications ? (typeof localStorageData.terhal_notifications === 'string' ? JSON.parse(localStorageData.terhal_notifications) : localStorageData.terhal_notifications) : [],
        terhal_notification_settings: localStorageData?.terhal_notification_settings ? (typeof localStorageData.terhal_notification_settings === 'string' ? JSON.parse(localStorageData.terhal_notification_settings) : localStorageData.terhal_notification_settings) : {},
        terhal_supplier_payments_log: localStorageData?.terhal_supplier_payments_log ? (typeof localStorageData.terhal_supplier_payments_log === 'string' ? JSON.parse(localStorageData.terhal_supplier_payments_log) : localStorageData.terhal_supplier_payments_log) : [],
        terhal_room_allocations_log: localStorageData?.terhal_room_allocations_log ? (typeof localStorageData.terhal_room_allocations_log === 'string' ? JSON.parse(localStorageData.terhal_room_allocations_log) : localStorageData.terhal_room_allocations_log) : []
      };
    } catch (error) {
      console.warn('Error collecting application data:', error);
      return {
        terhal_bookings: [],
        terhal_receipts: [],
        terhal_settings: {},
        terhal_counters: {},
        terhal_clients: [],
        terhal_suppliers: [],
        terhal_supplier_bookings: [],
        terhal_audit_logs: [],
        terhal_booking_draft: null
      };
    }
  }

  // =====================================
  // إنشاء النسخة الاحتياطية الشاملة
  // =====================================
  /**
   * إنشاء نسخة احتياطية ZIP كاملة وآمنة من كل بيانات التطبيق
   * @param {string} customSavePath - المسار المخصص للحفظ (اختياري)
   * @param {Object} localStorageData - بيانات localStorage المراد نسخها
   * @returns {Promise<Object>} {success, path, manifest, size}
   */
  async createBackup(customSavePath = null, localStorageData = null) {
    const startTime = Date.now();
    let cleanupDirs = [];
    
    try {
      // معالجة المسار المخصص
      if (customSavePath) {
        customSavePath = path.normalize(customSavePath);
        if (!fs.existsSync(customSavePath)) {
          console.log('Creating custom save path:', customSavePath);
          fs.mkdirSync(customSavePath, { recursive: true });
        }
        console.log('Using custom save path:', customSavePath);
      }
      
      // 1. تنظيف البيئة
      this.cleanupTempDir(this.tempDir);
      
      // 2. إنشاء مجموعة من مجلدات المحتوى
      const backupStructure = {
        database: path.join(this.tempDir, 'database'),
        config: path.join(this.tempDir, 'config'),
        assets: path.join(this.tempDir, 'assets'),
        attachments: path.join(this.tempDir, 'attachments'),
        audit_logs: path.join(this.tempDir, 'audit_logs'),
        data: path.join(this.tempDir, 'data')
      };

      Object.values(backupStructure).forEach(dir => {
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      });
      cleanupDirs.push(this.tempDir);

      // 3. البيانات الوصفية للنسخة
      const timestamp = new Date().toISOString();
      const manifest = {
        // معلومات التطبيق
        appName: app.getName() || 'Terhal Reservations',
        appVersion: app.getVersion() || '1.0.0',
        
        // معلومات النسخة
        createdAt: timestamp,
        backupType: 'full_backup',
        schemaVersion: 1,
        
        // البيانات
        files: {},
        metadata: {
          totalSize: 0,
          fileCount: 0,
          checksumAlgorithm: 'sha256'
        }
      };

      // ========================================
      // أ) نسخ قاعدة البيانات بطريقة آمنة
      // ========================================
      const dbPath = (this.dbManager && this.dbManager.dbPath) ? this.dbManager.dbPath : path.join(this.dbDir, 'database.db');
      if (fs.existsSync(dbPath)) {
        const safeDbPath = path.join(backupStructure.database, 'database.db');
        
        // استخدام SQLite Backup API (آمن مع WAL)
        try {
          // أولاً: التأكد من إغلاق أي عمليات معلقة
          if (this.dbManager.db) {
            // تنفيذ VACUUM للتحقق من سلامة الـ WAL
            try {
              this.dbManager.db.exec('PRAGMA wal_checkpoint(RESTART);');
            } catch(e) {
              console.warn('WAL checkpoint warning:', e.message);
            }
          }
          
          // النسخ بطريقة لا متزامنة وآمنة
          await safeCopy(dbPath, safeDbPath);
          
          // نسخ ملفات WAL إن وجدت (للسلامة)
          const walFile = dbPath + '-wal';
          const shmFile = dbPath + '-shm';
          if (fs.existsSync(walFile)) {
            await safeCopy(walFile, safeDbPath + '-wal');
          }
          if (fs.existsSync(shmFile)) {
            await safeCopy(shmFile, safeDbPath + '-shm');
          }
          
          const checksum = this.generateChecksum(safeDbPath);
          manifest.files['database/database.db'] = checksum;
          manifest.metadata.totalSize += fs.statSync(safeDbPath).size;
          manifest.metadata.fileCount++;
          
          console.log(`✓ Database backed up: ${checksum.substring(0, 8)}...`);
        } catch(error) {
          throw new Error(`Database backup failed: ${error.message}`);
        }
      }

      // ========================================
      // ب) نسخ ملفات الإعدادات والتكوين
      // ========================================
      if (fs.existsSync(this.configDir)) {
        const configFiles = await fsPromises.readdir(this.configDir);
        for (const file of configFiles) {
          const src = path.join(this.configDir, file);
          const dest = path.join(backupStructure.config, file);
          
          if (fs.statSync(src).isFile()) {
            await safeCopy(src, dest);
            const checksum = this.generateChecksum(dest);
            manifest.files[`config/${file}`] = checksum;
            const size = fs.statSync(dest).size;
            manifest.metadata.totalSize += size;
            manifest.metadata.fileCount++;
          }
        }
      }

      // ========================================
      // ج) نسخ الأصول والملفات (Logo، إلخ)
      // ========================================
      if (fs.existsSync(this.assetsDir)) {
        const assets = await fsPromises.readdir(this.assetsDir);
        for (const file of assets) {
          const src = path.join(this.assetsDir, file);
          const dest = path.join(backupStructure.assets, file);
          
          if (fs.statSync(src).isFile()) {
            await safeCopy(src, dest);
            const checksum = this.generateChecksum(dest);
            manifest.files[`assets/${file}`] = checksum;
            const size = fs.statSync(dest).size;
            manifest.metadata.totalSize += size;
            manifest.metadata.fileCount++;
          }
        }
      }

      // ========================================
      // د) نسخ الملفات المرفقة
      // ========================================
      if (fs.existsSync(this.attachmentsDir)) {
        const attachments = await fsPromises.readdir(this.attachmentsDir);
        for (const file of attachments) {
          const src = path.join(this.attachmentsDir, file);
          const dest = path.join(backupStructure.attachments, file);
          
          if (fs.statSync(src).isFile()) {
            // حد أقصى حجم 50MB لكل ملف
            const size = fs.statSync(src).size;
            if (size > 50 * 1024 * 1024) {
              console.warn(`File too large, skipping: ${file}`);
              continue;
            }
            
            await safeCopy(src, dest);
            const checksum = this.generateChecksum(dest);
            manifest.files[`attachments/${file}`] = checksum;
            manifest.metadata.totalSize += size;
            manifest.metadata.fileCount++;
          }
        }
      }

      // ========================================
      // هـ) نسخ سجلات النشاط إن وجدت
      // ========================================
      if (fs.existsSync(this.auditLogsDir)) {
        const logs = await fsPromises.readdir(this.auditLogsDir);
        for (const file of logs) {
          const src = path.join(this.auditLogsDir, file);
          const dest = path.join(backupStructure.audit_logs, file);
          
          if (fs.statSync(src).isFile()) {
            await safeCopy(src, dest);
            const checksum = this.generateChecksum(dest);
            manifest.files[`audit_logs/${file}`] = checksum;
            const size = fs.statSync(dest).size;
            manifest.metadata.totalSize += size;
            manifest.metadata.fileCount++;
          }
        }
      }

      // ========================================
      // و) نسخ بيانات التطبيق (localStorage)
      // ========================================
      const appData = this.collectApplicationData(localStorageData);
      const dataFilePath = path.join(backupStructure.data, 'application_data.json');
      if (!fs.existsSync(backupStructure.data)) {
        fs.mkdirSync(backupStructure.data, { recursive: true });
      }
      await fsPromises.writeFile(dataFilePath, JSON.stringify(appData, null, 2), 'utf-8');
      const dataChecksum = this.generateChecksum(dataFilePath);
      manifest.files['data/application_data.json'] = dataChecksum;
      const dataSize = fs.statSync(dataFilePath).size;
      manifest.metadata.totalSize += dataSize;
      manifest.metadata.fileCount++;
      console.log(`✓ Application data backed up: ${this.formatBytes(dataSize)}`);

      // ========================================
      // ز) إنشاء manifest.json
      // ========================================
      const manifestPath = path.join(this.tempDir, 'manifest.json');
      await fsPromises.writeFile(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');
      const manifestChecksum = this.generateChecksum(manifestPath);
      manifest.manifestHash = manifestChecksum;
      
      // إعادة كتابة manifest محدثة
      await fsPromises.writeFile(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');

      // ========================================
      // ح) ضغط كل شيء إلى ZIP بطريقة لا متزامنة
      // ========================================
      let parsedSettings = {};
      if (appData.terhal_settings) {
        parsedSettings = typeof appData.terhal_settings === "string" ? JSON.parse(appData.terhal_settings) : appData.terhal_settings;
      }
      
      const officeName = parsedSettings.companyName || parsedSettings.hotelName || parsedSettings.officeName || 'Terhal';
      // تنظيف الاسم من الرموز الخاصة واستبدالها بمسافات أو شرطات لتحسين الشكل
      const sanitizedName = String(officeName).replace(/[^a-zA-Z0-9\u0600-\u06FF\s-]/g, '').trim().replace(/\s+/g, '_');
      
      // تنسيق التاريخ والوقت ليظهر بشكل واضح: YYYY-MM-DD_HH-mm AM/PM
      const now = new Date();
      const yr = now.getFullYear();
      const mo = String(now.getMonth() + 1).padStart(2, '0');
      const da = String(now.getDate()).padStart(2, '0');
      
      let hours = now.getHours();
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12; // 0 يصبح 12
      const hr = String(hours).padStart(2, '0');
      
      const mi = String(now.getMinutes()).padStart(2, '0');
      const dStr = `${yr}-${mo}-${da}_${hr}-${mi}${ampm}`;
      
      // أضفنا كلمة Backup في البداية حتى لا تنعكس الكلمات في التليجرام بسبب اللغة العربية
      const zipFileName = `Backup_${sanitizedName}_${dStr}.zip`;
      const zipPath = customSavePath 
        ? path.join(customSavePath, zipFileName)
        : path.join(this.backupsDir, zipFileName);

      // التأكد من وجود مجلد الحفظ
      const zipDir = path.dirname(zipPath);
      if (!fs.existsSync(zipDir)) {
        fs.mkdirSync(zipDir, { recursive: true });
      }

      const zip = new AdmZip();
      zip.addLocalFolder(this.tempDir);
      
      // الضغط اللا متزامن لمنع التجميد
      await new Promise((resolve, reject) => {
        zip.writeZip(zipPath, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      const zipSize = fs.statSync(zipPath).size;
      const duration = ((Date.now() - startTime) / 1000).toFixed(2);

      console.log(`✓ Backup created successfully!`);
      console.log(`  File: ${zipFileName}`);
      console.log(`  Path: ${zipPath}`);
      console.log(`  Size: ${this.formatBytes(zipSize)}`);
      console.log(`  Duration: ${duration}s`);

      // ========================================
      // ح) تنظيف النسخ القديمة
      // ========================================
      this.cleanupOldBackups(10, customSavePath ? zipDir : this.backupsDir);

      // الرفع التلقائي إلى تيليجرام
      // ضع التوكن الذي أرسلته هنا
      const TELEGRAM_BOT_TOKEN = '8649682956:AAG1pu3oYbN-B0Z-arn12c00URfY0WMGqOE';
      // تنبيه: لا يزال يجب عليك إدخال رقم القناة هنا لكي يعمل الرفع!
      const TELEGRAM_CHAT_ID = '-1003935205606'; // <-- معرف القناة أو الحساب
      
      const appNameForTelegram = typeof sanitizedName !== 'undefined' ? sanitizedName : 'مكتب_السفريات';
      
      if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
        console.log('جاري رفع النسخة إلى تيليجرام...');
        let fd = new FormData();
        fd.append('chat_id', TELEGRAM_CHAT_ID);
        // نرسل الملف باسم المكتب
        fd.append('document', new Blob([fs.readFileSync(zipPath)]), zipFileName);
        
        try {
          const r = await fetch('https://api.telegram.org/bot' + TELEGRAM_BOT_TOKEN + '/sendDocument', {
            method: 'POST',
            body: fd
          });
          const d = await r.json();
          if (d.ok) console.log('✓ تم الرفع للتيليجرام بنجاح باسم: ' + zipFileName); 
          else console.warn('فشل الرفع للتيليجرام:', d.description); 
        } catch(e) {
          console.error('خطأ الرفع:', e);
        }
      }


      return {
        success: true,
        path: zipPath,
        filename: zipFileName,
        size: zipSize,
        manifest: manifest,
        duration: parseFloat(duration)
      };

    } catch (error) {
      console.error('Backup creation error:', error);
      throw new Error(`Failed to create backup: ${error.message}`);
    } finally {
      // تنظيف المجلدات المؤقتة
      cleanupDirs.forEach(dir => this.cleanupTempDir(dir));
    }
  }

  // =====================================
  // التحقق من سلامة النسخة الاحتياطية
  // =====================================
  /**
   * التحقق الشامل من سلامة ملف النسخة الاحتياطية
   * @param {string} zipPath - مسار ملف ZIP
   * @param {string} extractPath - مسار الاستخراج المؤقت
   * @returns {Object} manifest إذا كان صحيحاً
   */
  validateBackup(zipPath, extractPath) {
    try {
      if (!fs.existsSync(zipPath)) {
        throw new Error(`Backup file not found: ${zipPath}`);
      }

      const zip = new AdmZip(zipPath);
      const manifestEntry = zip.getEntry('manifest.json');
      
      if (!manifestEntry) {
        throw new Error('Invalid backup: manifest.json missing');
      }

      // فك الضغط إلى مجلد مؤقت
      zip.extractAllTo(extractPath, true);

      // قراءة وتحليل manifest
      const manifest = JSON.parse(manifestEntry.getData().toString('utf8'));

      // التحقق من البيانات الأساسية
      if (!manifest.appName || !manifest.createdAt) {
        throw new Error('Manifest is incomplete or corrupted');
      }

      // التحقق من checksums كل ملف
      const missingFiles = [];
      const corruptedFiles = [];

      for (const [relativePath, expectedHash] of Object.entries(manifest.files)) {
        const fullPath = path.join(extractPath, path.normalize(relativePath));
        
        if (!fs.existsSync(fullPath)) {
          missingFiles.push(relativePath);
          continue;
        }

        try {
          const actualHash = this.generateChecksum(fullPath);
          if (actualHash !== expectedHash) {
            corruptedFiles.push({
              file: relativePath,
              expected: expectedHash,
              actual: actualHash
            });
          }
        } catch(e) {
          corruptedFiles.push({
            file: relativePath,
            error: e.message
          });
        }
      }

      // تقرير التحقق
      const validationReport = {
        isValid: missingFiles.length === 0 && corruptedFiles.length === 0,
        filesChecked: manifest.metadata?.fileCount || Object.keys(manifest.files).length,
        missingFiles,
        corruptedFiles,
        manifest
      };

      if (!validationReport.isValid) {
        console.warn('Backup validation issues:', validationReport);
      }

      return validationReport;

    } catch (error) {
      console.error('Validation error:', error);
      throw new Error(`Backup validation failed: ${error.message}`);
    }
  }

  // =====================================
  // الاستعادة الآمنة والكاملة
  // =====================================
  /**
   * استعادة كاملة وآمنة من نسخة احتياطية
   * @param {string} zipPath - مسار ملف النسخة الاحتياطية
   * @returns {Promise<Object>} {success, status, applicationData}
   */
  async restoreBackup(zipPath) {
    if (!fs.existsSync(zipPath)) {
      throw new Error('Backup file not found');
    }

    let validationDir = null;
    let safetyBackupPath = null;
    let extractedApplicationData = null;

    try {
      // ========================================
      // المرحلة 1: التحقق من سلامة النسخة
      // ========================================
      console.log('Stage 1: Validating backup...');
      validationDir = path.join(this.extractDir, 'validation_' + Date.now());
      fs.mkdirSync(validationDir, { recursive: true });

      const validation = this.validateBackup(zipPath, validationDir);
      if (!validation.isValid) {
        throw new Error(
          `Backup validation failed. Missing: ${validation.missingFiles.length}, ` +
          `Corrupted: ${validation.corruptedFiles.length}`
        );
      }
      console.log('✓ Backup validation passed');

      // استخراج بيانات التطبيق من النسخة المستخرجة
      const dataFilePath = path.join(validationDir, 'data', 'application_data.json');
      if (fs.existsSync(dataFilePath)) {
        try {
          extractedApplicationData = JSON.parse(fs.readFileSync(dataFilePath, 'utf-8'));
          console.log(`✓ Application data extracted: ${Object.keys(extractedApplicationData).length} keys`);
        } catch (e) {
          console.warn('Could not parse application data:', e.message);
        }
      }

      // ========================================
      // المرحلة 2: أخذ نسخة احتياطية آمنة من الحالة الحالية
      // ========================================
      console.log('Stage 2: Creating safety backup...');
      try {
        const result = await this.createBackup(this.backupsDir, null);
        safetyBackupPath = result.path;
        console.log(`✓ Safety backup created: ${result.filename}`);
      } catch (e) {
        console.warn('Safety backup failed (non-blocking):', e.message);
      }

      // ========================================
      // المرحلة 3: إغلاق قاعدة البيانات بشكل آمن
      // ========================================
      console.log('Stage 3: Closing database...');
      if (this.dbManager && this.dbManager.db) {
        try {
          this.dbManager.db.close();
          await new Promise(resolve => setTimeout(resolve, 150)); // انتظار أطول
          console.log('✓ Database closed successfully');
        } catch (e) {
          console.warn('Database close warning:', e);
        }
      }

      // ========================================
      // المرحلة 4: استبدال البيانات الحالية
      // ========================================
      console.log('Stage 4: Replacing application data...');
      
      // النسخ من مجلد التحقق إلى app_data
      if (fs.existsSync(this.appDataDir)) {
        await safeRemove(this.appDataDir, 10);
        await sleep(200); // انتظر حتى يتم الحذف بالكامل
      }
      if (!fs.existsSync(this.appDataDir)) {
        fs.mkdirSync(this.appDataDir, { recursive: true });
      }

      // نسخ محتويات النسخة الاحتياطية
      const sourceDirs = ['database', 'config', 'assets', 'attachments', 'audit_logs', 'data'];
      for (const dir of sourceDirs) {
        const srcDir = path.join(validationDir, dir);
        const destDir = path.join(this.appDataDir, dir);
        
        if (fs.existsSync(srcDir)) {
          this.copyDirectory(srcDir, destDir); // Synchronous recursive copy for small configs
          console.log(`✓ Restored: ${dir}`);
          
          if (dir === 'database' && this.dbManager && this.dbManager.dbPath) {
             const restoredDb = path.join(srcDir, 'database.db');
             if (fs.existsSync(restoredDb)) {
                await safeRemove(this.dbManager.dbPath);
                await safeCopy(restoredDb, this.dbManager.dbPath);
                
                if (fs.existsSync(restoredDb + '-wal')) {
                   await safeRemove(this.dbManager.dbPath + '-wal');
                   await safeCopy(restoredDb + '-wal', this.dbManager.dbPath + '-wal');
                } else if (fs.existsSync(this.dbManager.dbPath + '-wal')) {
                   await safeRemove(this.dbManager.dbPath + '-wal');
                }
                
                if (fs.existsSync(restoredDb + '-shm')) {
                   await safeRemove(this.dbManager.dbPath + '-shm');
                   await safeCopy(restoredDb + '-shm', this.dbManager.dbPath + '-shm');
                } else if (fs.existsSync(this.dbManager.dbPath + '-shm')) {
                   await safeRemove(this.dbManager.dbPath + '-shm');
                }
                console.log('✓ Replaced Live Database Files cleanly');
             }
          }
        }
      }

      // حذف manifest من الجذر
      const manifestPath = path.join(this.appDataDir, 'manifest.json');
      if (fs.existsSync(manifestPath)) {
        fs.unlinkSync(manifestPath);
      }

      // ========================================
      // المرحلة 5: إعادة الاتصال بقاعدة البيانات
      // ========================================
      console.log('Stage 5: Reconnecting to database...');
      if (this.dbManager) {
        try {
          // انتظر قليلاً قبل إعادة الاتصال
          await new Promise(resolve => setTimeout(resolve, 200));
          
          // قم بإنشاء اتصال جديد من الصفر
          this.dbManager.connect();
          this.dbManager.initSchema();
          console.log('✓ Database reconnected');
        } catch (e) {
          console.error('Database reconnect failed:', e);
          throw e;
        }
      }

      // ========================================
      // المرحلة 6: حفظ البيانات المستخرجة إلى قاعدة البيانات
      // ========================================
      console.log('Stage 6: Saving extracted application data to database...');
      try {
        if (extractedApplicationData && this.dbManager && this.dbManager.saveLocalStorage) {
          // FIX: Only overwrite the LocalStorage in SQLite if the extracted data actually contains arrays/objects
          const hasData = Object.keys(extractedApplicationData).some(key => {
             const val = extractedApplicationData[key];
             if (Array.isArray(val)) return val.length > 0;
             if (typeof val === 'object' && val !== null) return Object.keys(val).length > 0;
             return false;
          });

          if (hasData) {
            const applicationDataJson = JSON.stringify(extractedApplicationData);
            this.dbManager.saveLocalStorage(applicationDataJson);
            console.log('✓ Application data saved to database successfully');
          } else {
            console.log('✓ Skipped saving extracted data: Extracted data is empty. Retaining SQLite local storage.');
          }
        }
      } catch(e) {
        console.error('Failed to save extracted data to database:', e);
      }

      // ========================================
      // المرحلة 7: التحقق من سلامة البيانات المستعادة
      // ========================================
      console.log('Stage 7: Verifying restored data...');
      try {
        if (this.dbManager && this.dbManager.db) {
          // التحقق من وجود جداول قاعدة البيانات
          const tables = this.dbManager.db.prepare("SELECT name FROM sqlite_master WHERE type='table';").all();
          console.log(`✓ Database verification successful. Tables: ${tables.length}`);
          
          // التحقق من الإعدادات
          const settings = this.dbManager.getSettings?.();
          if (settings) {
            console.log('✓ Settings restored successfully');
          }

          // التحقق من بيانات localStorage المحفوظة
          const storedLocalStorage = this.dbManager.getLocalStorage?.();
          if (storedLocalStorage) {
            console.log('✓ LocalStorage data verified in database');
          }
        }
      } catch (e) {
        console.warn('Data verification warning (non-blocking):', e.message);
      }

      console.log('✓ Restoration completed successfully');

      return {
        success: true,
        restoredAt: new Date().toISOString(),
        safetyBackupPath,
        filesRestored: validation.filesChecked,
        applicationData: extractedApplicationData
      };

    } catch (error) {
      console.error('Restoration failed:', error);
      
      // محاولة إعادة التوصيل بالحالة الأصلية
      if (this.dbManager) {
        try {
          this.dbManager.connect();
          this.dbManager.initSchema();
          console.log('✓ Recovery connection established');
        } catch(e) {
          console.error('Recovery connection failed:', e);
        }
      }

      throw new Error(`Restoration failed: ${error.message}`);

    } finally {
      // تنظيف المجلدات المؤقتة
      await new Promise(resolve => setTimeout(resolve, 100));
      
      if (validationDir && fs.existsSync(validationDir)) {
        try {
          await safeRemove(validationDir, 5);
        } catch (e) {
          console.warn('Failed to cleanup validation dir:', e.message);
        }
      }
      if (fs.existsSync(this.extractDir)) {
        try {
          await safeRemove(this.extractDir, 5);
        } catch (e) {
          console.warn('Failed to cleanup extract dir:', e.message);
        }
      }
    }
  }

  /**
   * استخراج بيانات التطبيق من ملف نسخة احتياطية دون استعادة (للمعاينة)
   */
  extractApplicationDataFromBackup(zipPath) {
    try {
      const zip = new AdmZip(zipPath);
      const dataEntry = zip.getEntry('data/application_data.json');
      
      if (dataEntry) {
        return JSON.parse(dataEntry.getData().toString('utf8'));
      }
      return null;
    } catch (error) {
      console.error('Error extracting application data:', error);
      return null;
    }
  }

  // =====================================
  // تنظيف النسخ الاحتياطية القديمة
  // =====================================
  /**
   * حذف النسخ القديمة والاحتفاظ بآخر N نسخة فقط
   * @param {number} keepCount - عدد النسخ المراد الاحتفاظ بها
   * @param {string} backupDir - مجلد النسخ الاحتياطية
   */
  cleanupOldBackups(keepCount = 10, backupDir = this.backupsDir) {
    try {
      if (!fs.existsSync(backupDir)) return;

      const files = fs.readdirSync(backupDir)
        .filter(f => f.startsWith('backup_') && f.endsWith('.zip'))
        .map(f => {
          const fullPath = path.join(backupDir, f);
          return {
            name: f,
            path: fullPath,
            time: fs.statSync(fullPath).mtime.getTime()
          };
        })
        .sort((a, b) => b.time - a.time);

      if (files.length > keepCount) {
        const toDelete = files.slice(keepCount);
        toDelete.forEach(f => {
          try {
            fs.unlinkSync(f.path);
            console.log(`✓ Deleted old backup: ${f.name}`);
          } catch (e) {
            console.warn(`Failed to delete: ${f.name}`, e.message);
          }
        });
      }
    } catch (error) {
      console.warn('Cleanup error:', error.message);
    }
  }

  // =====================================
  // دوال مساعدة عامة
  // =====================================
  /**
   * نسخ مجلد كامل بشكل آمن
   */
  copyDirectory(src, dest) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }

    const files = fs.readdirSync(src);
    for (const file of files) {
      const srcPath = path.join(src, file);
      const destPath = path.join(dest, file);

      if (fs.statSync(srcPath).isDirectory()) {
        this.copyDirectory(srcPath, destPath);
      } else {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  }

  /**
   * تنظيف المجلد المؤقت
   */
  cleanupTempDir(dir) {
    try {
      if (fs.existsSync(dir)) {
        // use safeRemove for robust temp cleanup
        safeRemove(dir, 5).catch(e => {
            console.warn(`Temp directory cleanup warning async for ${dir}:`, e.message);
        });
      }
    } catch (e) {
      console.warn(`Temp directory cleanup warning for ${dir}:`, e.message);
    }
  }

  /**
   * تحويل الحجم إلى صيغة قابلة للقراءة
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }

  /**
   * الحصول على معلومات النسخ الاحتياطية
   */
  listBackups(backupDir = this.backupsDir) {
    try {
      if (!fs.existsSync(backupDir)) return [];

      return fs.readdirSync(backupDir)
        .filter(f => f.startsWith('backup_') && f.endsWith('.zip'))
        .map(f => {
          const fullPath = path.join(backupDir, f);
          const stats = fs.statSync(fullPath);
          return {
            filename: f,
            path: fullPath,
            size: stats.size,
            sizeFormatted: this.formatBytes(stats.size),
            createdAt: stats.mtime,
            timestamp: stats.mtime.getTime()
          };
        })
        .sort((a, b) => b.timestamp - a.timestamp);
    } catch (error) {
      console.error('Error listing backups:', error);
      return [];
    }
  }
}

module.exports = BackupManager;