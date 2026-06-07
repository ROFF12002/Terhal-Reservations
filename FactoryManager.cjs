const { app, session, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

/**
 * FactoryManager - إدارة ضبط المصنع الشامل
 * يتعامل مع:
 * - التحقق من أول تشغيل
 * - حذف جميع البيانات بشكل كامل
 * - مسح جميع أماكن التخزين
 */
class FactoryManager {
  constructor(dbManager) {
    this.dbManager = dbManager;
    this.userDataPath = app.getPath('userData');
    this.appDataDir = path.join(this.userDataPath, 'app_data');
    
    // مجلدات البيانات المختلفة
    this.dbDir = path.join(this.appDataDir, 'database');
    this.configDir = path.join(this.appDataDir, 'config');
    this.assetsDir = path.join(this.appDataDir, 'assets');
    this.attachmentsDir = path.join(this.appDataDir, 'attachments');
    this.auditLogsDir = path.join(this.appDataDir, 'audit_logs');
    this.logsDir = path.join(this.appDataDir, 'logs');
    this.backupsDir = path.join(this.userDataPath, 'backups');
    
    // علم الإعداد الأولي
    this.setupFlagPath = path.join(this.userDataPath, '.setup_completed');
  }

  /**
   * التحقق من أول تشغيل - بناءً على عدة معايير
   * @returns {boolean}
   */
  isFirstRun() {
    // 1. تحقق من وجود flag الإعداد الأولي
    if (!fs.existsSync(this.setupFlagPath)) {
      return true;
    }

    // 2. تحقق من وجود قاعدة البيانات
    const dbPath = path.join(this.dbDir, 'database.db');
    if (!fs.existsSync(dbPath)) {
      return true;
    }

    // 3. تحقق من وجود ملف الإعدادات
    const configPath = path.join(this.configDir, 'settings.json');
    if (!fs.existsSync(configPath)) {
      return true;
    }

    // 4. تحقق من عدم وجود أي جداول مستخدم
    try {
      if (this.dbManager && this.dbManager.db) {
        const usersCount = this.dbManager.db.prepare('SELECT COUNT(*) as count FROM app_settings').get();
        if (!usersCount || usersCount.count === 0) {
          return true;
        }
      }
    } catch (e) {
      return true;
    }

    return false;
  }

  /**
   * إنشاء flag الإعداد الأولي - يُستدعى بعد الانتهاء من الإعداد الأول
   */
  markSetupComplete() {
    try {
      fs.writeFileSync(this.setupFlagPath, JSON.stringify({
        timestamp: new Date().toISOString(),
        version: app.getVersion()
      }), 'utf-8');
      console.log('Setup completion flag created');
    } catch (e) {
      console.warn('Failed to create setup flag:', e);
    }
  }

  /**
   * مسح جميع بيانات localStorage و sessionStorage و IndexedDB
   * @returns {Promise<void>}
   */
  async clearRendererStorage(preserveKeys = []) {
    try {
      console.log('Clearing renderer storage...');
      let backup = {};
      const windows = BrowserWindow.getAllWindows();
      if (preserveKeys && preserveKeys.length > 0 && windows.length > 0) {
        try {
          backup = await windows[0].webContents.executeJavaScript(`(() => {
            const res = {};
            ${JSON.stringify(preserveKeys)}.forEach(k => {
              const v = localStorage.getItem(k);
              if (v) res[k] = v;
            });
            return res;
          })()`);
        } catch(e) { console.warn(e); }
      }
      

      
      // مسح جميع أنواع التخزين
      await session.defaultSession.clearStorageData({
        storages: [
          'appcache',
          'cookies',
          'filesystem',
          'indexdb',
          'localstorage',
          'shadercache',
          'websql',
          'serviceworkers',
          'cachestorage'
        ]
      });

      // مسح إضافي لكل window (إن وجدت)
      
      for (const win of windows) {
        try {
          await win.webContents.session.clearStorageData({
            storages: [
              'indexdb',
              'localstorage',
              'cachestorage'
            ]
          });
        } catch (e) {
          console.warn('Error clearing window storage:', e);
        }
      }

      
      
      if (Object.keys(backup).length > 0 && windows.length > 0) {
        try {
          await windows[0].webContents.executeJavaScript(`(() => {
            const data = ${JSON.stringify(backup)};
            for(let k in data) localStorage.setItem(k, data[k]);
          })()`);
          await new Promise(r => setTimeout(r, 200));
        } catch(e) { console.warn(e); }
      }

      console.log('✓ Renderer storage cleared successfully');
      return { success: true };
    } catch (err) {
      console.error('✗ Failed to clear renderer storage:', err);
      return { success: false, error: err.message };
    }
  }

  /**
   * حذف جميع ملفات البيانات من userData
   * @returns {Promise<Object>}
   */
  async deleteUserDataFiles() {
    const deletionReport = {
      success: true,
      deleted: [],
      failed: [],
      errors: []
    };

    try {
      console.log('Starting deletion of user data files...');

      // قائمة المجلدات والملفات المراد حذفها
      const itemsToDelete = [
        // app_data الرئيسي وكل محتوياته
        this.appDataDir,
        // قاعدة البيانات والملفات المرتبطة بها (legacy)
        path.join(this.userDataPath, 'database.db'),
        path.join(this.userDataPath, 'database.db-wal'),
        path.join(this.userDataPath, 'database.db-shm'),
        // أي مجلدات backups (اختياري - يمكن تغييره)
        this.backupsDir,
        // أي ملفات أخرى قد تكون متبقية
        path.join(this.userDataPath, '.setup_completed'),
      ];

      for (const itemPath of itemsToDelete) {
        if (!fs.existsSync(itemPath)) {
          continue;
        }

        try {
          if (fs.statSync(itemPath).isDirectory()) {
            fs.rmSync(itemPath, { recursive: true, force: true });
          } else {
            fs.unlinkSync(itemPath);
          }
          deletionReport.deleted.push(itemPath);
          console.log(`✓ Deleted: ${itemPath}`);
        } catch (err) {
          deletionReport.failed.push(itemPath);
          deletionReport.errors.push(`Failed to delete ${itemPath}: ${err.message}`);
          console.error(`✗ Failed to delete ${itemPath}:`, err.message);
        }
      }

      // حذف أي ملفات JSON منفصلة متبقية
      try {
        const userDataFiles = fs.readdirSync(this.userDataPath);
        for (const file of userDataFiles) {
          const filePath = path.join(this.userDataPath, file);
          
          // تجاهل أشياء مهمة
          if (['Code', 'node_modules', '.env'].includes(file)) {
            continue;
          }

          // حذف أي ملفات json تطبيق قديمة
          if (file.endsWith('.json') && !file.startsWith('package')) {
            try {
              fs.unlinkSync(filePath);
              deletionReport.deleted.push(filePath);
              console.log(`✓ Deleted orphaned JSON: ${file}`);
            } catch (e) {
              console.warn(`Could not delete ${file}:`, e.message);
            }
          }
        }
      } catch (e) {
        console.warn('Error while scanning userDataPath:', e);
      }

      console.log(`✓ User data files deletion completed. Deleted: ${deletionReport.deleted.length}, Failed: ${deletionReport.failed.length}`);
      return deletionReport;
    } catch (error) {
      console.error('✗ Critical error during file deletion:', error);
      deletionReport.success = false;
      deletionReport.errors.push(`Critical error: ${error.message}`);
      return deletionReport;
    }
  }

  /**
   * Factory Reset الشامل - حذف كل البيانات وإعادة تشغيل
   * @param {Object} options - خيارات إضافية
   * @returns {Promise<Object>}
   */
  async factoryReset(options = {}) {
    const {
      shouldBackup = false,
      sendProgressCallback = null
    } = options;

    try {
      console.log('🔧 Factory Reset started...');

      // 1. أخذ نسخة احتياطية إذا طُلب ذلك
      if (shouldBackup && this.dbManager && typeof this.dbManager.createBackup === 'function') {
        try {
          if (sendProgressCallback) sendProgressCallback('أخذ نسخة احتياطية آمنة...');
          console.log('📦 Creating safety backup...');
          await this.dbManager.createBackup();
          console.log('✓ Safety backup created');
        } catch (backupErr) {
          console.warn('⚠️ Warning: Could not create backup:', backupErr.message);
          // لا نوقف العملية إذا فشلت النسخة الاحتياطية
        }
      }

      // 2. إغلاق قاعدة البيانات بشكل آمن
      if (sendProgressCallback) sendProgressCallback('إيقاف الاتصالات...');
      try {
        if (this.dbManager && this.dbManager.db) {
          this.dbManager.db.close();
          console.log('✓ Database connection closed');
        }
      } catch (dbErr) {
        console.warn('⚠️ Warning: Could not close database:', dbErr.message);
      }

      // 3. مسح التخزين من جانب Renderer
      if (sendProgressCallback) sendProgressCallback('مسح بيانات الواجهة...');
      const storageResult = await this.clearRendererStorage(options.preserveKeys || []);
      if (!storageResult.success) {
        console.warn('⚠️ Warning: Some storage could not be cleared');
      }

      // 4. حذف ملفات البيانات من القرص
      if (sendProgressCallback) sendProgressCallback('حذف ملفات البيانات...');
      const filesResult = await this.deleteUserDataFiles();
      if (!filesResult.success) {
        console.warn('⚠️ Warning: Some files could not be deleted');
      }

      // 5. تسجيل النتيجة النهائية
      const isClean = filesResult.success && storageResult.success;
      
      console.log('🔄 Factory reset completed. Restarting application...');
      
      // 6. إعادة تشغيل التطبيق
      if (sendProgressCallback) sendProgressCallback('إعادة تشغيل التطبيق...');
      
      // انتظر قليلاً قبل إعادة التشغيل
      setTimeout(() => { app.relaunch(); app.exit(0); }, 3000);

      return {
        success: isClean,
        message: isClean 
          ? 'تم ضبط المصنع بنجاح' 
          : 'تم ضبط المصنع مع بعض التحذيرات',
        filesDeleted: filesResult.deleted.length,
        deleteReport: filesResult
      };
    } catch (error) {
      console.error('❌ Factory Reset failed with critical error:', error);
      return {
        success: false,
        message: 'فشل ضبط المصنع: ' + error.message,
        error: error.message,
        stack: error.stack
      };
    }
  }

  /**
   * الحصول على معلومات عن حالة التطبيق
   * @returns {Object}
   */
  getAppStatus() {
    return {
      isFirstRun: this.isFirstRun(),
      userDataPath: this.userDataPath,
      setupFlagExists: fs.existsSync(this.setupFlagPath),
      databaseExists: fs.existsSync(path.join(this.dbDir, 'database.db')),
      configExists: fs.existsSync(path.join(this.configDir, 'settings.json')),
      appDataExists: fs.existsSync(this.appDataDir)
    };
  }
}

module.exports = FactoryManager;