# 📦 نظام النسخ الاحتياطية المحترف - دليل شامل

## نظرة عامة

تم تطوير نظام نسخ احتياطي شامل وآمن يجمع كل بيانات التطبيق في ملف ZIP واحد مع آليات حماية متقدمة.

---

## 🏗️ Architecture والبنية

### هيكل المجلدات

```
userData/
├── app_data/                          # بيانات التطبيق الأساسية
│   ├── database/
│   │   └── database.db               # قاعدة البيانات الرئيسية
│   │   └── database.db-wal           # نسخة من ملفات WAL (للأمان)
│   │   └── database.db-shm           # نسخة من ملفات الذاكرة المشتركة
│   ├── config/
│   │   └── *.json                    # ملفات الإعدادات والتكوين
│   ├── assets/
│   │   └── logo.png                  # الشعار ومصادر أخرى
│   ├── attachments/
│   │   └── *.files                   # الملفات المرفقة والمستندات
│   ├── audit_logs/
│   │   └── audit.json                # سجلات النشاط والتدقيق
│   └── ...
├── backups/                          # النسخ الاحتياطية المضغوطة
│   └── backup_20260401_120530.zip   # ملف النسخة (اسم مع timestamp)
└── temp_backup_workspace/            # مجلد مؤقت خلال العملية
```

---

## 📋 ملفات النظام والمهام

### 1. **BackupManager.cjs** (Main Logic)

الملف الرئيسي يحتوي على:

#### الدوال الأساسية:

```javascript
// إنشاء نسخة احتياطية
await backupManager.createBackup(customSavePath);

// التحقق من سلامة النسخة
backupManager.validateBackup(zipPath, extractPath);

// استعادة من نسخة
await backupManager.restoreBackup(zipPath);

// تنظيف النسخ القديمة
backupManager.cleanupOldBackups(keepCount, dir);

// قائمة النسخ المتاحة
backupManager.listBackups(backupDir);
```

#### الميزات:
- ✅ معالجة آمنة لـ SQLite WAL mode
- ✅ فحص SHA-256 لكل ملف
- ✅ manifest.json مع metadata شاملة
- ✅ نسخة احتياطية آمنة قبل الاستعادة
- ✅ تنظيف آلي للنسخ القديمة

---

### 2. **electron-main.cjs** (IPC Handlers)

يوفر handlers للتواصل بين:
- العميل (React UI)
- العملية الرئيسية (Node.js + Electron)

#### Handlers المتاحة:

```javascript
// إنشاء نسخة
ipcRenderer.invoke('backup:create', { savePath })

// قائمة النسخ
ipcRenderer.invoke('backup:list', backupDir)

// التحقق
ipcRenderer.invoke('backup:validate', backupPath)

// الاستعادة
ipcRenderer.invoke('backup:restore', backupPath, confirmRestart)

// التنظيف
ipcRenderer.invoke('backup:cleanup', keepCount, backupDir)

// الحذف
ipcRenderer.invoke('backup:delete', backupPath)

// فتح حوارات
ipcRenderer.invoke('select-folder')     // اختيار مجلد
ipcRenderer.invoke('select-backup-file') // اختيار ملف ZIP
```

---

### 3. **backupService.ts** (Client API)

طبقة تجريد توفر واجهة سهلة وموثقة:

```typescript
import { BackupService } from '@/lib/backupService';

// إنشاء
await BackupService.create(savePath);

// سرد
await BackupService.list(backupDir);

// التحقق
await BackupService.validate(backupPath);

// الاستعادة
await BackupService.restore(backupPath, confirmRestart);

// التنظيف
await BackupService.cleanup(keepCount, backupDir);

// الحذف
await BackupService.delete(backupPath);

// الحوارات
await BackupService.selectBackupFolder();
await BackupService.selectBackupFile();
```

---

### 4. **BackupManagementPanel.tsx** (UI Component)

مكون React شامل يوفر:

- 🔵 **قائمة النسخ** مع التفاصيل والحذف
- 🔵 **إنشاء نسخة جديدة** مع اختيار المسار
- 🔵 **التحقق من السلامة** والعرض الفوري للنتائج
- 🔵 **الاستعادة الآمنة** مع نسخة احتياطية قبل
- 🔵 **التنظيف التلقائي** للنسخ القديمة
- 🔵 **العرض المشروط** للبيانات والحالات

#### Features:
- معلومات شاملة عن كل نسخة
- واجهة تفاعلية سهلة
- رسائل توضيحية وتنبيهات
- حوارات تأكيد آمنة

---

## 🔒 آلية الحماية والأمان

### 1. **Checksums و Validation**

كل ملف يحصل على SHA-256:
```json
{
  "manifest": {
    "files": {
      "database/database.db": "a3f5e9c2b7d4f1a8c6e2b9d5f3a7c1e8",
      "config/settings.json": "b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6"
    }
  }
}
```

التحقق يتناسب:
- ✓ هيكل الملفات
- ✓ وجود الملفات المطلوبة
- ✓ سلامة كل ملف (checksum)
- ✓ عدم التلف أو التلاعب

### 2. **Transaction Safety**

عملية الاستعادة:
```
1. التحقق الصارم من سلامة النسخة
2. أخذ نسخة احتياطية من الحالة الحالية
3. إغلاق قاعدة البيانات بشكل آمن
4. استبدال الملفات
5. إعادة التوصيل والتحقق
```

### 3. **WAL Mode Handling**

معالجة خاصة لـ SQLite WAL:
```javascript
// قبل النسخ
this.dbManager.db.exec('PRAGMA wal_checkpoint(RESTART);');

// نسخ ملفات WAL
fs.copyFileSync(dbPath + '-wal', safeDbPath + '-wal');
fs.copyFileSync(dbPath + '-shm', safeDbPath + '-shm');

// عند الاستعادة: حذف ملفات WAL القديمة لتجنب الاختلاط
fs.unlinkSync(dbPath + '-wal');
fs.unlinkSync(dbPath + '-shm');
```

---

## 🚀 Flow والعمليات

### عملية الـ Backup (شاملة)

```
1. المستخدم يضغط "إنشاء نسخة احتياطية"
   ↓
2. فتح حوار اختيار المسار (اختياري)
   ↓
3. BackupManager.createBackup() تبدأ:
   
   أ) تنظيف المجلد المؤقت
   ↓
   ب) قراءة البيانات:
      - قاعدة البيانات (مع WAL checkpoint)
      - الإعدادات (JSON files)
      - الأصول (Logo)
      - الملفات المرفقة
      - سجلات النشاط
   ↓
   ج) حساب SHA-256 لكل ملف
   ↓
   د) إنشاء manifest.json مع البيانات الوصفية
   ↓
   هـ) ضغط كل شيء في ZIP
   ↓
   و) حفظ الملف بتسميتها:
      backup_YYYYMMDD_HHmmss.zip
   ↓
   ز) تنظيف النسخ القديمة (الاحتفاظ بآخر 10)
   ↓
4. عرض النجاح مع تفاصيل:
   - اسم الملف
   - الحجم
   - المدة المستغرقة
   - عدد الملفات
```

### عملية الـ Restore (آمنة جداً)

```
1. المستخدم يختار ملف النسخة
   ↓
2. تأكيد من المستخدم
   ↓
3. BackupManager.restoreBackup() تبدأ:
   
   المرحلة 1: التحقق
   - فك الضغط إلى مجلد مؤقت
   - قراءة manifest.json
   - التحقق من checksums
   - فحص الملفات المضرورية
   ↓
   المرحلة 2: النسخة الآمنة
   - أخذ نسخة احتياطية من البيانات الحالية
   - حفظها كـ safety_prerestore_TIMESTAMP.zip
   ↓
   المرحلة 3: الاستعدادات
   - إغلاق قاعدة البيانات
   - حذف مجلد app_data القديم
   ↓
   المرحلة 4: الاستعادة
   - نسخ محتويات النسخة
   - حذف manifest من الجذر
   ↓
   المرحلة 5: التنشيط
   - إعادة التوصيل بقاعدة البيانات
   - التحقق من الأداء
   - إعادة تشغيل التطبيق
   ↓
4. عرض النجاح
```

---

## 📝 بيانات manifest.json

كل نسخة احتياطية تحتوي على:

```json
{
  "appName": "Terhal Reservations",
  "appVersion": "1.0.0",
  "createdAt": "2026-04-01T12:05:30.000Z",
  "backupType": "full_backup",
  "schemaVersion": 1,
  
  "files": {
    "database/database.db": "a3f5e9c2b7d4f1a8c6e2b9d5f3a7c1e8",
    "config/settings.json": "b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6",
    "assets/logo.png": "c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0"
  },
  
  "metadata": {
    "totalSize": 5242880,
    "fileCount": 42,
    "checksumAlgorithm": "sha256"
  },
  
  "manifestHash": "d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2"
}
```

---

## 🔧 التكامل في الكود

### استخدام في SettingsSection

```tsx
import { BackupManagementPanel } from '@/components/BackupManagementPanel';

<Tabs>
  <TabsList>
    <TabsTrigger value="backup-panel">النسخ المحترفة</TabsTrigger>
  </TabsList>
  
  <TabsContent value="backup-panel">
    <BackupManagementPanel />
  </TabsContent>
</Tabs>
```

### الاستخدام البرنامجي

```typescript
const { BackupService } = require('@/lib/backupService');

// من أي مكان في الكود
const result = await BackupService.create();
if (result.success) {
  toast.success(`تم إنشاء النسخة: ${result.data.filename}`);
}
```

---

## ⚙️ إعدادات محتملة مستقبلية

### 1. النسخ الاحتياطية المجدولة
```javascript
// كل يوم في وقت محدد
scheduleBackup('daily', '02:00 AM');
```

### 2. النسخ الزيادية (Incremental)
```javascript
// نسخ الملفات التي تغيرت فقط
createIncrementalBackup(lastBackupTime);
```

### 3. التشفير
```javascript
// تشفير النسخة الاحتياطية
createEncryptedBackup(password);
```

### 4. السحابة
```javascript
// رفع النسخة إلى السحابة
uploadBackupToCloud(zipPath, 'dropbox');
```

---

## 🐛 استكشاف الأخطاء

### الخطأ: "Backup file not found"
**السبب:** الملف تم حذفه أو المسار غير صحيح
**الحل:** تحقق من وجود الملف في مجلد backups

### الخطأ: "Backup validation failed"
**السبب:** الملف تالف أو تم تعديله
**الحل:** تجاهل هذه النسخة واستعمل نسخة سابقة

### الخطأ: "WAL checkpoint failed"
**السبب:** قاعدة البيانات مشغولة
**الحل:** أغلق أي نوافذ أخرى وحاول مجدداً

### الخطأ: "Restoration failed"
**السبب:** مشكلة في الملفات
**الحل:** سيتم استرجاع النسخة الآمنة قبل الاستعادة تلقائياً

---

## 📊 أفضل الممارسات

### للمستخدمين:
1. ✅ اأخذ نسخة احتياطية يومياً
2. ✅ احتفظ بالنسخ في مكان آمن
3. ✅ تحقق من السلامة شهرياً
4. ✅ اختبر الاستعادة من وقت لآخر

### للمطورين:
1. ✅ لا تعدل ملفات النسخة يدويًا
2. ✅ استخدم BackupService بدلاً من IPC مباشرة
3. ✅ قم بالاختبارات على نسخ وهمية
4. ✅ احتفظ بسجل التغييرات

---

## 📦 المكتبات المستخدمة

```json
{
  "adm-zip": "^0.5.10",          // معالجة ZIP
  "better-sqlite3": "^12.8.0",   // قاعدة البيانات
  "electron": "^41.1.0"           // تطبيق سطح المكتب
}
```

---

## 🎯 الخطوات التالية المقترحة

1. **تحسينات الأداء:**
   - ضغط أفضل للملفات الكبيرة
   - نسخ متوازية لأكثر من ملف

2. **ميزات إضافية:**
   - جدولة النسخ التلقائية
   - التشفير والعهد
   - النسخ الزيادية

3. **المراقبة:**
   - سجل كامل للنسخ والاستعادات
   - إحصائيات الاستخدام

---

## ✅ Checklist الإطلاق

- ✅ BackupManager.cjs محسّن وآمن
- ✅ IPC Handlers في electron-main.cjs
- ✅ BackupService.ts API واضحة
- ✅ BackupManagementPanel.tsx UI كاملة
- ✅ adm-zip في package.json
- ✅ التوثيق الشاملة
- ✅ معالجة الأخطاء
- ✅ النسخة الآمنة قبل الاستعادة

---

**تم التطوير بواسطة:** نظام محترف النسخ الاحتياطية  
**التاريخ:** 1 أبريل 2026  
**الإصدار:** 1.0.0 (Final)
