# 🔧 نظام ضبط المصنع (Factory Reset) - التوثيق الشامل

## 📋 نظرة عامة

نظام ضبط المصنع محسّن يوفر حلاً شاملاً لحذف جميع بيانات التطبيق بشكل نهائي وآمن، مع إمكانية أخذ نسخة احتياطية قبل الحذف.

## 🎯 المشاكل التي يحلها

### المشاكل السابقة:
1. ❌ **بقاء البيانات** - اللوغو والإعدادات تبقى بعد الحذف
2. ❌ **تخزين متعدد الطبقات** - البيانات مخزنة في أماكن مختلفة
3. ❌ **فحص ناقص لأول تشغيل** - لم يتم التحقق من حالة SQLite
4. ❌ **عدم وجود نسخة احتياطية آمنة** - خطر الفقدان الدائم
5. ❌ **عدم وجود شاشة إعداد أول تشغيل** - لا يطالب بمعلومات الاستخدام الأول

### الحل الجديد:
✅ حذف شامل من جميع أماكن التخزين
✅ نسخة احتياطية آمنة قبل الحذف
✅ فحص ذكي لأول تشغيل
✅ شاشة إعداد تفاعلي أول تشغيل
✅ رسائل تقدم في الوقت الفعلي

---

## 📁 البنية الملفية

```
userData/
├── .setup_completed          # علم الإعداد الأولي
├── app_data/
│   ├── database/
│   │   └── database.db       # قاعدة البيانات الرئيسية
│   ├── config/
│   │   └── settings.json     # إعدادات التطبيق
│   ├── assets/               # الأصول (الصور، الشعارات)
│   ├── attachments/          # المرفقات والملفات
│   ├── audit_logs/           # سجلات التدقيق
│   └── logs/                 # السجلات
└── backups/                  # النسخ الاحتياطية
```

---

## 🏗️ البنية الهندسية

### 1. FactoryManager.cjs (النواة)

**المسؤوليات:**
- فحص أول تشغيل بناءً على معايير متعددة
- مسح جميع أماكن التخزين (localStorage, sessionStorage, IndexedDB)
- حذف جميع ملفات البيانات بشكل آمن
- تنسيق عملية Factory Reset الشاملة

**الدوال الرئيسية:**

```javascript
// 1. التحقق من أول تشغيل
factoryManager.isFirstRun()
// → يفحص: .setup_completed flag, database, config, SQLite tables

// 2. مسح التخزين من Renderer
await factoryManager.clearRendererStorage()
// → يمسح: localStorage, sessionStorage, IndexedDB, service workers, cache

// 3. حذف ملفات البيانات
await factoryManager.deleteUserDataFiles()
// → يحذف: app_data/, database files, JSON files, أي ملفات متبقية

// 4. Factory Reset الشامل
await factoryManager.factoryReset({ shouldBackup: true })
// → يقوم بـ: Backup → إغلاق قاعدة البيانات → مسح التخزين → حذف الملفات → إعادة التشغيل

// 5. الحصول على حالة التطبيق
factoryManager.getAppStatus()
// → يعيد: معلومات عن وجود البيانات والملفات

// 6. تحديد الإعداد الأولي كمنجز
factoryManager.markSetupComplete()
// → ينشئ: .setup_completed flag
```

### 2. App.tsx (نقطة البداية)

**المنطق:**
```typescript
AppContent:
  1. فحص isFirstRun عند التحميل
  2. إذا كان null → عرض loader
  3. إذا كان true → عرض FirstRunSetup
  4. إذا كان false → عرض التطبيق الرئيسي
```

### 3. FirstRunSetup.tsx (شاشة الإعداد)

**الخطوات:**
1. **شاشة الترحيب** - معلومات أولية
2. **إنشاء حساب المسؤول** - username + password
3. **معلومات الشركة** - الاسم والمسؤول والبريد
4. **شاشة الانتهاء** - تأكيد النجاح

**الحفظ:**
```typescript
// 1. حفظ الإعدادات في SQLite
await ipcRenderer.invoke('db-save-settings', settings);

// 2. تحديد الإعداد كمنجز
await ipcRenderer.invoke('mark-setup-complete');
```

### 4. SettingsSection.tsx (زر الحذف)

**التدفق:**
```typescript
handleDeleteAll()
  ↓
فتح PasswordPromptDialog
  ↓
التحقق من كلمة المرور
  ↓
performDeleteAll()
  ↓
await ipcRenderer.invoke('app-factory-reset', { shouldBackup: true })
  ↓
إعادة تشغيل التطبيق
  ↓
FirstRunSetup يظهر مجدداً
```

### 5. electron-main.cjs (IPC Handlers)

**الـ Handlers:**

```javascript
// Factory Reset
ipcMain.handle('app-factory-reset', async (event, options) => {
  // يتضمن shouldBackup و progressCallback
});

// فحص أول تشغيل
ipcMain.handle('check-first-run', () => {
  return factoryManager.getAppStatus();
});

// تحديد الإعداد كمنجز
ipcMain.handle('mark-setup-complete', () => {
  factoryManager.markSetupComplete();
});
```

---

## 🔄 تدفق API الكامل

### العملية 1: عند أول تشغيل

```
1. App.tsx يستدعي: ipcRenderer.invoke('check-first-run')
   ↓
2. electron-main.cjs يرد بـ: { isFirstRun: true, appStatus: {...} }
   ↓
3. App.tsx يعرض: <FirstRunSetup />
   ↓
4. المستخدم ينهي الإعداد
   ↓
5. FirstRunSetup يستدعي:
   a. ipcRenderer.invoke('db-save-settings', settings)
   b. ipcRenderer.invoke('mark-setup-complete')
   ↓
6. FactoryManager.markSetupComplete() ينشئ .setup_completed flag
   ↓
7. FirstRunSetup يستدعي onComplete()
   ↓
8. App.tsx يعرض التطبيق الرئيسي
```

### العملية 2: عند حذف جميع البيانات

```
1. المستخدم يضغط: "حذف جميع البيانات" في SettingsSection
   ↓
2. PasswordPromptDialog يطلب كلمة مرور
   ↓
3. performDeleteAll() يستدعي:
   ipcRenderer.invoke('app-factory-reset', { shouldBackup: true })
   ↓
4. electron-main.cjs يستدعي:
   factoryManager.factoryReset({ shouldBackup: true, sendProgressCallback })
   ↓
5. FactoryManager ينفذ:
   a. أخذ نسخة احتياطية (إن وُجد BackupManager)
   b. إغلاق اتصال قاعدة البيانات
   c. مسح localStorage, sessionStorage, IndexedDB, cache
   d. حذف app_data/ directory
   e. حذف جميع ملفات المكتبات
   f. حذف .setup_completed flag
   ↓
6. FactoryManager يستدعي:
   app.relaunch() و app.exit(0)
   ↓
7. التطبيق ينغلق وينعاد
   ↓
8. App.tsx يفحص: check-first-run
   ↓
9. FactoryManager.isFirstRun() يعود true (لا يوجد أي علامات)
   ↓
10. FirstRunSetup يعرض مجدداً
    ↓
11. المستخدم يعيد الإعداد من جديد
```

---

## 🔍 معايير فحص أول تشغيل

```javascript
isFirstRun():
  1. هل يوجد .setup_completed flag؟
     → لا → أول تشغيل ✓
  
  2. هل يوجد userData/app_data/database/database.db؟
     → لا → أول تشغيل ✓
  
  3. هل يوجد userData/app_data/config/settings.json؟
     → لا → أول تشغيق ✓
  
  4. هل توجد بيانات في جدول app_settings في SQLite؟
     → لا → أول تشغيل ✓
  
  إذا مرّ جميع الفحوصات → ليس أول تشغيل ✗
```

---

## 🗑️ عملية الحذف الشاملة

### أماكن التخزين المُحذوفة:

#### 1. **Renderer Storage** (متصفح)
- localStorage ✓
- sessionStorage ✓
- IndexedDB ✓
- Service Workers ✓
- Cache Storage ✓
- AppCache ✓
- FileSystem API ✓
- WebSQL ✓

#### 2. **الملفات والمجلدات**
```
حذف بالكامل:
✓ userData/app_data/
✓ userData/database.db
✓ userData/database.db-wal
✓ userData/database.db-shm
✓ userData/.setup_completed
✓ أي ملفات .json متبقية
```

#### 3. **قاعدة البيانات**
✓ إغلاق الاتصال بـ better-sqlite3
✓ حذف ملفات WAL (.db-wal) و shared memory (.db-shm)
✓ حذف ملف database.db الرئيسي

---

## 💾 نظام النسخ الاحتياطية

### قبل Factory Reset:
```javascript
if (shouldBackup) {
  await backupManager.createBackup();
  // ينشئ: userData/backups/backup-YYYY-MM-DD-HHmmss.zip
  // يحتوي على: كل البيانات قبل الحذف
}
```

### المزايا:
✅ حماية من فقدان البيانات
✅ إمكانية الاستعادة لاحقاً
✅ آمن جداً للحذف

---

## 🚀 مثال كامل للاستخدام

### من الواجهة (React):

```typescript
// 1. التحقق من أول تشغيق
const { isFirstRun, appStatus } = await ipcRenderer.invoke('check-first-run');

// 2. إذا كان أول تشغيل
if (isFirstRun) {
  <FirstRunSetup onComplete={() => {
    // عرض التطبيق الرئيسي
  }} />
}

// 3. عند حذف البيانات في الإعدادات
const result = await ipcRenderer.invoke('app-factory-reset', {
  shouldBackup: true  // أخذ نسخة احتياطية
});

if (result.success) {
  console.log('تم حذف جميع البيانات');
  // سيتم إعادة التشغيل تلقائياً
}
```

### من Electron (Node.js):

```javascript
// 1. إنشاء FactoryManager
const factoryManager = new FactoryManager(dbManager);

// 2. فحص أول تشغيل
if (factoryManager.isFirstRun()) {
  console.log('تطبيق جديد');
}

// 3. حذف عند الحاجة
await factoryManager.factoryReset({
  shouldBackup: true,
  sendProgressCallback: (msg) => console.log(msg)
});

// 4. تحديد الإعداد كمنجز (بعد الانتهاء من الإعداد)
factoryManager.markSetupComplete();
```

---

## ⚙️ الخيارات المتقدمة

### factoryReset({ options })

```javascript
{
  shouldBackup: boolean,           // أخذ نسخة احتياطية؟ (افتراضي: false)
  sendProgressCallback: function   // دالة لتحديثات التقدم (اختياري)
}
```

### مثال مع Progress Callback:

```javascript
await factoryManager.factoryReset({
  shouldBackup: true,
  sendProgressCallback: (message) => {
    console.log(message);
    // أمثلة:
    // "أخذ نسخة احتياطية آمنة..."
    // "إيقاف الاتصالات..."
    // "مسح بيانات الواجهة..."
    // "حذف ملفات البيانات..."
    // "إعادة تشغيل التطبيق..."
  }
});
```

---

## 🐛 استكشاف الأخطاء

### المشكلة: البيانات لا تزال تظهر بعد الحذف

**الحلول:**
```javascript
// 1. تأكد من أن clearRendererStorage يتم تنفيذه
// → اختبر جميع نوع التخزين (localStorage, IndexedDB, etc)

// 2. تأكد من حذف جميع الملفات
// → استخدم: factoryManager.deleteUserDataFiles()

// 3. تأكد من إغلاق قاعدة البيانات بشكل صحيح
// → تحقق من: dbManager.db.close()

// 4. تأكد من عدم وجود cache في قاعدة البيانات
// → استخدم: resetDatabase() بعد إغلاق الاتصال
```

### المشكلة: أول تشغيل لا يُعرض

**الحلول:**
```javascript
// 1. تأكد من حذف .setup_completed flag
// → افحص: userData/.setup_completed

// 2. تأكد من أن isFirstRun يعيد true
// → استخدم: getAppStatus() للتحقق

// 3. تأكد من أن App.tsx يفحص check-first-run
// → اقرأ console.log من App content
```

---

## 📊 حالة التطبيق

### الحصول على معلومات التطبيق:

```javascript
const status = factoryManager.getAppStatus();
// {
//   isFirstRun: boolean,
//   userDataPath: string,
//   setupFlagExists: boolean,
//   databaseExists: boolean,
//   configExists: boolean,
//   appDataExists: boolean
// }
```

---

## ✅ قائمة التحقق من التنفيذ

- [x] **FactoryManager.cjs** - محسّن وشامل
- [x] **App.tsx** - يفحص أول تشغيل
- [x] **FirstRunSetup.tsx** - شاشة إعداد متقدمة
- [x] **SettingsSection.tsx** - Factory Reset المحسّن
- [x] **electron-main.cjs** - Handlers محدثة
- [ ] اختبار شامل
- [ ] توثيق إضافي حسب الحاجة

---

## 🎓 ملاحظات تطويرية

### الملاحظة 1: WAL Mode

```
قاعدة البيانات تستخدم WAL mode:
- database.db        (الملف الرئيسي)
- database.db-wal    (ملف الكتابة الرئيسي)
- database.db-shm    (الذاكرة المشتركة)

جميع هذه الملفات يجب حذفها معاً!
```

### الملاحظة 2: Electron Sessions

```
session.defaultSession.clearStorageData() يمسح:
✓ localStorage
✓ sessionStorage
✓ IndexedDB
✓ Service Workers
✓ Cache Storage
✓ AppCache
✓ FileSystem API
✓ WebSQL
```

### الملاحظة 3: Backup Manager Integration

```
يمكن دمج BackupManager مع FactoryManager:
- أخذ نسخة احتياطية تلقائية قبل الحذف
- حفظ في userData/backups/
- إمكانية الاستعادة لاحقاً
```

---

## 📞 الدعم والمساعدة

عند مواجهة مشكلة:
1. افحص console logs في DevTools و electron console
2. تحقق من user data path: `app.getPath('userData')`
3. استخدم `getAppStatus()` لتشخيص الحالة
4. راجع قسم استكشاف الأخطاء أعلاه

---

**آخر تحديث:** 2024
**الإصدار:** 1.0.0
