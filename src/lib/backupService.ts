/**
 * BackupService - خدمة النسخ الاحتياطية الشاملة
 * توفر واجهة سهلة للتفاعل مع نظام الـ Backup/Restore
 */

interface IpcResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
}

interface BackupInfo {
  filename: string;
  path: string;
  size: number;
  sizeFormatted: string;
  duration: number;
  filesIncluded: number;
  createdAt: string;
}

interface BackupListItem {
  filename: string;
  path: string;
  size: number;
  sizeFormatted: string;
  createdAt: string;
  timestamp: number;
}

interface ValidationResult {
  isValid: boolean;
  manifest: any;
  filesChecked: number;
  issues: {
    missing: string[];
    corrupted: any[];
  };
}

/**
 * تحقق من توفر Electron IPC
 */
function getIpc() {
  if (typeof window === 'undefined') return null;
  try {
    // @ts-ignore
    if (window.require && typeof window.require === 'function') {
      // @ts-ignore
      return window.require('electron').ipcRenderer;
    }
  } catch (e) {
    console.warn('IPC not available:', e.message);
  }
  return null;
}

export const BackupService = {
  /**
   * إنشاء نسخة احتياطية جديدة
   * @param savePath المسار المخصص للحفظ (اختياري)
   */
  async create(savePath?: string): Promise<IpcResponse<BackupInfo>> {
    const ipc = getIpc();
    if (!ipc) {
      return {
        success: false,
        error: 'IPC not available (not running in Electron)',
        code: 'IPC_NOT_AVAILABLE'
      };
    }

    try {
      const response = await ipc.invoke('backup:create', { savePath });
      return response;
    } catch (error) {
      console.error('Create backup error:', error);
      return {
        success: false,
        error: (error as Error).message,
        code: 'BACKUP_CREATE_ERROR'
      };
    }
  },

  /**
   * الحصول على قائمة النسخ الاحتياطية
   * @param backupDir المسار المخصص (اختياري)
   */
  async list(backupDir?: string): Promise<IpcResponse<{ backups: BackupListItem[]; count: number }>> {
    const ipc = getIpc();
    if (!ipc) {
      return {
        success: false,
        error: 'IPC not available',
        code: 'IPC_NOT_AVAILABLE'
      };
    }

    try {
      const response = await ipc.invoke('backup:list', backupDir);
      return response;
    } catch (error) {
      console.error('List backups error:', error);
      return {
        success: false,
        error: (error as Error).message,
        code: 'BACKUP_LIST_ERROR'
      };
    }
  },

  /**
   * التحقق من سلامة نسخة احتياطية
   * @param backupPath مسار ملف النسخة
   */
  async validate(backupPath: string): Promise<IpcResponse<ValidationResult>> {
    const ipc = getIpc();
    if (!ipc) {
      return {
        success: false,
        error: 'IPC not available',
        code: 'IPC_NOT_AVAILABLE'
      };
    }

    try {
      const response = await ipc.invoke('backup:validate', backupPath);
      return response;
    } catch (error) {
      console.error('Validate backup error:', error);
      return {
        success: false,
        error: (error as Error).message,
        code: 'BACKUP_VALIDATE_ERROR'
      };
    }
  },

  /**
   * استعادة من نسخة احتياطية
   * @param backupPath مسار ملف النسخة
   * @param confirmRestart هل يتم إعادة تشغيل التطبيق تلقائياً
   */
  async restore(backupPath: string, confirmRestart = false): Promise<IpcResponse<{
    restoredAt: string;
    filesRestored: number;
    safetyBackupPath?: string;
  }>> {
    const ipc = getIpc();
    if (!ipc) {
      return {
        success: false,
        error: 'IPC not available',
        code: 'IPC_NOT_AVAILABLE'
      };
    }

    try {
      const response = await ipc.invoke('backup:restore', backupPath, confirmRestart);
      return response;
    } catch (error) {
      console.error('Restore backup error:', error);
      return {
        success: false,
        error: (error as Error).message,
        code: 'BACKUP_RESTORE_ERROR'
      };
    }
  },

  /**
   * تنظيف النسخ القديمة
   * @param keepCount عدد النسخ المراد الاحتفاظ بها
   * @param backupDir المسار المخصص (اختياري)
   */
  async cleanup(keepCount = 10, backupDir?: string): Promise<IpcResponse<{
    keptCount: number;
    message: string;
  }>> {
    const ipc = getIpc();
    if (!ipc) {
      return {
        success: false,
        error: 'IPC not available',
        code: 'IPC_NOT_AVAILABLE'
      };
    }

    try {
      const response = await ipc.invoke('backup:cleanup', keepCount, backupDir);
      return response;
    } catch (error) {
      console.error('Cleanup backups error:', error);
      return {
        success: false,
        error: (error as Error).message,
        code: 'BACKUP_CLEANUP_ERROR'
      };
    }
  },

  /**
   * حذف نسخة احتياطية معينة
   * @param backupPath مسار ملف النسخة
   */
  async delete(backupPath: string): Promise<IpcResponse<{ message: string }>> {
    const ipc = getIpc();
    if (!ipc) {
      return {
        success: false,
        error: 'IPC not available',
        code: 'IPC_NOT_AVAILABLE'
      };
    }

    try {
      const response = await ipc.invoke('backup:delete', backupPath);
      return response;
    } catch (error) {
      console.error('Delete backup error:', error);
      return {
        success: false,
        error: (error as Error).message,
        code: 'BACKUP_DELETE_ERROR'
      };
    }
  },

  /**
   * فتح حوار اختيار مجلد للحفظ
   */
  async selectBackupFolder(): Promise<string | null> {
    const ipc = getIpc();
    if (!ipc) {
      console.warn('IPC not available');
      return null;
    }

    try {
      return await ipc.invoke('select-folder');
    } catch (error) {
      console.error('Select folder error:', error);
      return null;
    }
  },

  /**
   * فتح حوار اختيار ملف نسخة احتياطية
   */
  async selectBackupFile(): Promise<string | null> {
    const ipc = getIpc();
    if (!ipc) {
      console.warn('IPC not available');
      return null;
    }

    try {
      return await ipc.invoke('select-backup-file');
    } catch (error) {
      console.error('Select backup file error:', error);
      return null;
    }
  }
};
