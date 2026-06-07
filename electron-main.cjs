const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const { join } = require('node:path');
const { autoUpdater } = require('electron-updater');

const dbManager = require(join(__dirname, './database.cjs'));
const BackupManager = require(join(__dirname, './BackupManager.cjs'));
const FactoryManager = require(join(__dirname, './FactoryManager.cjs'));
const LicenseManager = require(join(__dirname, './LicenseManager.cjs'));
const factoryManager = new FactoryManager(dbManager);
const backupManager = new BackupManager(dbManager);

// ============================================
// License Handlers
// ============================================
ipcMain.handle('license:get-device-id', async (e, meta) => {
  return await LicenseManager.getHardwareId(meta);
});

ipcMain.handle('license:verify', async (e, key) => {
  const result = await LicenseManager.verifyLicense(key);
  if (result.valid) {
    LicenseManager.saveLicense(key);
  }
  return result;
});

ipcMain.handle('license:check-status', async () => {
  return await LicenseManager.checkCurrentStatus();
});

ipcMain.handle('license:request-activation', async (e, hwid) => {
  return await LicenseManager.sendActivationRequestToTelegram(hwid);
});

// Disable hardware acceleration to avoid some UI issues in certain systems     
app.disableHardwareAcceleration();

let win = null;
let isQuitting = false;

// ============================================
// File Dialog Handlers
// ============================================
ipcMain.handle('select-folder', async () => {
  if (!win) return null;
  const result = await dialog.showOpenDialog(win, {
    properties: ['openDirectory']
  });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('select-backup-file', async () => {
  if (!win) return null;
  const result = await dialog.showOpenDialog(win, {
    properties: ['openFile'],
    filters: [{ name: 'Backup Files (ZIP)', extensions: ['zip'] }]
  });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('select-file', async () => {
  if (!win) return null;
  const result = await dialog.showOpenDialog(win, {
    properties: ['openFile'],
    filters: [{ name: 'SQLite Database', extensions: ['db', 'sqlite'] }]
  });
  return result.canceled ? null : result.filePaths[0];
});

// ============================================
// App Data Handlers
// ============================================
/**
 * تحميل بيانات الاستعادة من النسخة الاحتياطية السابقة عند بدء التطبيق
 */
ipcMain.handle('app:load-restoration-data', async (event) => {
  try {
    const fs = require('fs');
    const path = require('path');
    
    const userDataPath = app.getPath('userData');
    const dataFilePath = path.join(userDataPath, 'app_data', 'data', 'application_data.json');
    
    console.log('Checking for restoration data at:', dataFilePath);
    
    if (fs.existsSync(dataFilePath)) {
      const data = fs.readFileSync(dataFilePath, 'utf-8');
      const applicationData = JSON.parse(data);
      
      console.log('✓ Restoration data loaded successfully');
      
      // حذف الملف بعد القراءة لعدم تطبيقه مرة أخرى
      fs.unlinkSync(dataFilePath);
      
      return {
        success: true,
        applicationData
      };
    }
    
    return {
      success: false,
      applicationData: null
    };
  } catch (error) {
    console.warn('Error loading restoration data:', error);
    return {
      success: false,
      applicationData: null,
      error: error.message
    };
  }
});

// ============================================
// Backup Manager Handlers - شاملة وآمنة
// ============================================

/**
 * إنشاء نسخة احتياطية شاملة من كل بيانات التطبيق
 */
ipcMain.handle('backup:create', async (event, options = {}) => {
  try {
    let customPath = options.savePath || null;
    const localStorageData = options.localStorageData || null;
    
    // تنظيف المسار من المسافات الزائدة
    if (customPath) {
      customPath = customPath.trim();
      customPath = require('path').normalize(customPath);
      
      // التأكد من أن المسار موجود
      const fs = require('fs');
      if (!fs.existsSync(customPath)) {
        console.warn('Custom path does not exist, creating it:', customPath);
        fs.mkdirSync(customPath, { recursive: true });
      }
    }
    
    console.log('Backup creation started');
    console.log('Custom path:', customPath);
    console.log('Data keys:', localStorageData ? Object.keys(localStorageData).length : 0);
    
    // **NEW**: قبل إنشاء النسخة، احفظ البيانات في قاعدة البيانات للتأكد من عدم فقدان أي بيانات
    if (localStorageData && dbManager && dbManager.saveLocalStorage) {
      try {
        const dataString = JSON.stringify(localStorageData);
        dbManager.saveLocalStorage(dataString);
        console.log('✓ Data saved to database before backup creation');
      } catch (e) {
        console.warn('Could not save to database (non-blocking):', e.message);
      }
    }
    
    // **NEW**: احفظ الإعدادات إذا كانت موجودة
    if (localStorageData?.terhal_settings && dbManager && dbManager.saveSettings) {
      try {
        const settings = JSON.parse(localStorageData.terhal_settings);
        dbManager.saveSettings(JSON.stringify(settings));
        console.log('✓ Settings saved to database before backup creation');
      } catch (e) {
        console.warn('Could not save settings to database (non-blocking):', e.message);
      }
    }
    
    const result = await backupManager.createBackup(customPath, localStorageData);
    
    console.log('Backup created successfully at:', result.path);
    
    return {
      success: true,
      data: {
        filename: result.filename,
        path: result.path,
        size: result.size,
        sizeFormatted: backupManager.formatBytes(result.size),
        duration: result.duration,
        filesIncluded: result.manifest.metadata.fileCount,
        createdAt: result.manifest.createdAt
      }
    };
  } catch (error) {
    console.error('Backup creation error:', error);
    console.error('Error stack:', error.stack);
    return {
      success: false,
      error: error.message,
      code: 'BACKUP_CREATE_FAILED'
    };
  }
});

/**
 * الحصول على قائمة النسخ الاحتياطية المتاحة
 */
ipcMain.handle('backup:list', async (event, backupDir = null) => {
  try {
    const dir = backupDir || null;
    const backups = backupManager.listBackups(dir);
    
    return {
      success: true,
      data: {
        backups: backups.map(b => ({
          filename: b.filename,
          path: b.path,
          size: b.size,
          sizeFormatted: b.sizeFormatted,
          createdAt: b.createdAt.toISOString(),
          timestamp: b.timestamp
        })),
        count: backups.length
      }
    };
  } catch (error) {
    console.error('Error listing backups:', error);
    return {
      success: false,
      error: error.message,
      code: 'BACKUP_LIST_FAILED'
    };
  }
});

/**
 * التحقق من سلامة ملف نسخة احتياطية
 */
ipcMain.handle('backup:validate', async (event, backupPath) => {
  let tempDir = null;
  try {
    const validateDir = require('path').join(
      require('electron').app.getPath('userData'),
      'temp_validate_' + Date.now()
    );
    tempDir = validateDir;
    
    const validation = backupManager.validateBackup(backupPath, validateDir);
    
    return {
      success: validation.isValid,
      data: {
        isValid: validation.isValid,
        manifest: validation.manifest,
        filesChecked: validation.filesChecked,
        issues: {
          missing: validation.missingFiles,
          corrupted: validation.corruptedFiles
        }
      }
    };
  } catch (error) {
    console.error('Validation error:', error);
    return {
      success: false,
      error: error.message,
      code: 'BACKUP_VALIDATE_FAILED'
    };
  } finally {
    // تنظيف المجلد المؤقت
    if (tempDir && require('fs').existsSync(tempDir)) {
      require('fs').rmSync(tempDir, { recursive: true, force: true });
    }
  }
});

/**
 * استعادة من نسخة احتياطية (بشكل آمن)
 */
ipcMain.handle('backup:restore', async (event, backupPath, confirmRestart = false) => {
  try {
    if (!require('fs').existsSync(backupPath)) {
      return {
        success: false,
        error: 'Backup file not found',
        code: 'BACKUP_NOT_FOUND'
      };
    }

    // بدء الاستعادة
    const result = await backupManager.restoreBackup(backupPath);

    // إرسال تنبيه إلى الواجهة
    if (win && confirmRestart) {
      // إغلاق النافذة الحالية أولاً بدون حفظ إضافي
      isQuitting = true;
      
      // إرسال رسالة النجاح مع انتظار أطول
      win.webContents.send('restoration:completed', {
        restoredAt: result.restoredAt,
        filesRestored: result.filesRestored
      });
      
      // إغلاق النافذة الحالية
      win.close();
      
      // بعد التأكد من إغلاق النافذة، أعد تشغيل التطبيق
      setTimeout(() => {
        console.log('Restarting application after successful restoration...');
        app.relaunch();
        app.exit(0);
      }, 2000);
    }

    return {
      success: true,
      data: {
        restoredAt: result.restoredAt,
        filesRestored: result.filesRestored,
        safetyBackupPath: result.safetyBackupPath
      }
    };
  } catch (error) {
    console.error('Restoration error:', error);
    // إعادة تشغيل التطبيق حتى في حالة الفشل للعودة إلى الحالة الأصلية
    if (win && confirmRestart) {
      isQuitting = true;
      setTimeout(() => {
        app.relaunch();
        app.exit(0);
      }, 2000);
    }
    return {
      success: false,
      error: error.message,
      code: 'BACKUP_RESTORE_FAILED'
    };
  }
});

/**
 * تنظيف النسخ القديمة يدويًا
 */
ipcMain.handle('backup:cleanup', async (event, keepCount = 10, backupDir = null) => {
  try {
    const dir = backupDir || null;
    backupManager.cleanupOldBackups(keepCount, dir);
    
    const remaining = backupManager.listBackups(dir);
    return {
      success: true,
      data: {
        keptCount: remaining.length,
        message: `Kept last ${remaining.length} backups`
      }
    };
  } catch (error) {
    console.error('Cleanup error:', error);
    return {
      success: false,
      error: error.message,
      code: 'BACKUP_CLEANUP_FAILED'
    };
  }
});

/**
 * حذف نسخة احتياطية معينة
 */
ipcMain.handle('backup:delete', async (event, backupPath) => {
  try {
    const fs = require('fs');
    if (fs.existsSync(backupPath)) {
      fs.unlinkSync(backupPath);
      return {
        success: true,
        data: { message: 'Backup deleted successfully' }
      };
    }
    return {
      success: false,
      error: 'Backup file not found'
    };
  } catch (error) {
    console.error('Delete error:', error);
    return {
      success: false,
      error: error.message,
      code: 'BACKUP_DELETE_FAILED'
    };
  }
});

// ============================================
// Legacy Handlers (للتوافقية)
// ============================================

ipcMain.handle('db-create-backup', async (event, customPath) => {
  try {
    const result = await backupManager.createBackup(customPath);
    return { success: true, path: result.path };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db-restore-backup', async (event, filePath) => {
  try {
    console.log('Starting backup restoration from:', filePath);
    
    // خطوة 1: استعادة البيانات من النسخة الاحتياطية
    const restoreResult = await backupManager.restoreBackup(filePath);
    console.log('Backup restoration completed');
    
    // خطوة 2: الحصول على البيانات المستعادة
    const applicationData = restoreResult.applicationData;
    console.log('Application data retrieved:', applicationData ? 'yes' : 'no');
    
    // خطوة 3: إذا كانت هناك بيانات تطبيق، حفظها في قاعدة البيانات
    if (applicationData) {
      try {
        // حفظ جميع بيانات localStorage
        const localStorageJson = JSON.stringify(applicationData);
        if (dbManager && dbManager.saveLocalStorage) {
          dbManager.saveLocalStorage(localStorageJson);
          console.log('✓ Application data saved to database');
        }
        
        // حفظ الإعدادات بشكل منفصل إذا كانت موجودة
        if (applicationData.settings && dbManager && dbManager.saveSettings) {
          const settingsJson = JSON.stringify(applicationData.settings);
          dbManager.saveSettings(settingsJson);
          console.log('✓ Settings restored to database');
        }
      } catch (error) {
        console.warn('Could not save application data to database:', error.message);
      }
    }
    
    // خطوة 4: إعادة التشغيل بعد وقت قصير للسماح بتحميل البيانات
    setTimeout(() => {
      console.log('Restarting application after restoration...');
      app.relaunch();
      app.exit(0);
    }, 2000);
    
    return { 
      success: true, 
      applicationData,
      message: 'تم استعادة البيانات بنجاح. سيتم إعادة تشغيل التطبيق...'
    };
  } catch (error) {
    console.error('Restore backup error:', error);
    return { 
      success: false, 
      error: error.message,
      message: 'فشل في استعادة النسخة الاحتياطية: ' + error.message
    };
  }
});

ipcMain.handle('db-get-local-storage', async (event) => {
  try {
    console.log('📥 Retrieving saved data from database...');
    const storedData = dbManager.getLocalStorage();
    if (storedData) {
      // تحقق من حجم البيانات
      const sizeInMB = Buffer.byteLength(storedData, 'utf8') / (1024 * 1024);
      console.log(`  Found saved data (${sizeInMB.toFixed(2)}MB)`);
      
      if (sizeInMB > 50) {
        console.warn(`⚠️ Large localStorage detected: ${sizeInMB.toFixed(2)}MB. This may consume significant memory.`);
      }
      
      try {
        const parsedData = typeof storedData === 'string' ? JSON.parse(storedData) : storedData;
        console.log(`✓ Data parsed successfully, found ${Object.keys(parsedData).length} items`);
        return { 
          success: true, 
          data: parsedData 
        };
      } catch (parseErr) {
        console.error('❌ Error parsing stored data:', parseErr.message);
        return { success: false, data: null, error: 'Corrupted data' };
      }
    }
    console.log('ℹ️ No saved data found in database');
    return { success: false, data: null };
  } catch (error) {
    console.error('❌ Error getting local storage from database:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db-save-local-data', async (event, localData) => {
  try {
    if (localData && dbManager.saveLocalStorage) {
      // localData ya es un string de JSON de getLocalDataString(), no stringify de nuevo
      const dataString = typeof localData === 'string' ? localData : JSON.stringify(localData);
      dbManager.saveLocalStorage(dataString);
      console.log('✓ Data saved to database successfully');
    }
    return { success: true };
  } catch (error) {
    console.error('Error saving data:', error);
    return { success: false, error: error.message };
  }
});

// Non-blocking async save handler - receiver uses ipcRenderer.send() (no blocking)
ipcMain.on('db-save-compact-data', (event, compactDataJson) => {
  try {
    // Process in background without blocking the UI
    setImmediate(() => {
      if (compactDataJson && dbManager.saveLocalStorage) {
        dbManager.saveLocalStorage(compactDataJson);
        console.log('✓ Compact data saved to database asynchronously');
      }
    });
  } catch (error) {
    console.error('Error saving compact data:', error);
  }
});

ipcMain.handle('app-factory-reset', async (event, options = {}) => {
  try {
    console.log('Factory reset initiated with options:', options);
    
    // Explicitly preserve authentication keys to avoid showing setup screen again
    const authKeysToPreserve = [
      'terhal_e2ee_key', 
      'user_email', 
      'offline_auth_token', 
      'subscription_info',
      'terhal_offline_auth'
    ];
    
    const result = await factoryManager.factoryReset({
      shouldBackup: options.shouldBackup || false,
      preserveKeys: authKeysToPreserve,
      sendProgressCallback: (message) => {
        // إرسال تحديثات التقدم إلى الواجهة
        if (win) {
          win.webContents.send('factory-reset:progress', { message });
        }
        console.log('[Factory Reset Progress]', message);
      }
    });
    
    return result;
  } catch (error) {
    console.error('Factory reset error:', error);
    return {
      success: false,
      message: 'فشل ضبط المصنع',
      error: error.message
    };
  }
});

ipcMain.handle('check-first-run', () => {
  const appStatus = factoryManager.getAppStatus();
  console.log('App Status:', appStatus);
  return {
    isFirstRun: appStatus.isFirstRun,
    appStatus: appStatus
  };
});

ipcMain.handle('mark-setup-complete', () => {
  try {
    factoryManager.markSetupComplete();
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db-reset', async () => {
  try {
    if (dbManager.resetDatabase) {
      dbManager.resetDatabase();
    }
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// App Settings Handlers
ipcMain.handle('db-save-settings', async (event, settings) => {
  try {
    dbManager.saveSettings(JSON.stringify(settings));
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db-get-settings', async () => {
  try {
    const data = dbManager.getSettings();
    return { success: true, data };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Listen for the backup completion from the renderer
ipcMain.on('backup-complete', () => {
  isQuitting = true;
  app.quit();
});

// ============================================
// Auto Updater (electron-updater)
// ============================================
autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = true;

autoUpdater.on('update-available', (info) => {
  if (win) win.webContents.send('update:available', { version: info.version });
});
autoUpdater.on('update-not-available', () => {
  if (win) win.webContents.send('update:not-available');
});
autoUpdater.on('download-progress', (p) => {
  if (win) win.webContents.send('update:download-progress', {
    percent: Math.round(p.percent),
    bytesPerSecond: p.bytesPerSecond,
    transferred: p.transferred,
    total: p.total
  });
});
autoUpdater.on('update-downloaded', (info) => {
  if (win) win.webContents.send('update:downloaded', { version: info.version });
});
autoUpdater.on('error', (err) => {
  if (win) win.webContents.send('update:error', { message: err == null ? 'unknown' : (err.message || String(err)) });
});

ipcMain.handle('update:check', async () => {
  try { await autoUpdater.checkForUpdatesAndNotify(); return { success: true }; }
  catch (err) { return { success: false, error: err.message }; }
});
ipcMain.handle('update:download', async () => {
  try { autoUpdater.downloadUpdate(); return { success: true }; }
  catch (err) { return { success: false, error: err.message }; }
});
ipcMain.handle('update:install', async () => {
  try { setImmediate(() => autoUpdater.quitAndInstall(true, true)); return { success: true }; }
  catch (err) { return { success: false, error: err.message }; }
});


function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    icon: join(__dirname, 'public', 'icon-256.png'),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  win.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      // Hide instantly for perceived performance while backing up
      win.hide();
      console.log('🔄 Window closing - requesting data save...');
      // Tell renderer to backup before we quit
      win.webContents.send('app-closing');

      // Fallback: forcefully close after 60 seconds if renderer is stuck
      // (increased to 60s for slow Telegram uploads)      
      const closeTimeout = setTimeout(() => {
        console.log('⏱️ Timeout reached, forcing quit...');
        isQuitting = true;
        clearTimeout(closeTimeout);
        app.quit();
      }, 60000);
    }
  });

  // You can set application menu here if needed
  win.setMenuBarVisibility(false);

  // Test if application is in development or production
  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
    // win.webContents.openDevTools()
  } else {
    // Load the index.html from dist folder
    win.loadFile(join(__dirname, 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();

  // Auto-check for updates 5 seconds after launch (production only)
  if (!process.env.VITE_DEV_SERVER_URL) {
    setTimeout(() => {
      autoUpdater.checkForUpdatesAndNotify().catch(err => {
        console.log('Auto-update check failed:', err.message);
      });
    }, 5000);
  }
});


app.on('window-all-closed', async () => {
  if (process.platform !== 'darwin') {
    try {
      await dbManager.closeAndBackup();
    } catch (e) {
      console.error('Backup failed on close:', e);
    }
    app.quit();
    win = null;
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});