# 🚀 خطوات الإعداد والتثبيت

## 1. التثبيت الأولي

### تثبيت المكتبات
```bash
npm install
```

يتم تثبيت المكتبة الجديدة:
- `adm-zip@^0.5.10` - لمعالجة ملفات ZIP

### التحقق من البيانات الموجودة

عند أول تشغيل، النظام يقوم بـ:

```javascript
// في BackupManager.constructor()
initializeDirectories() {
  // تهيئة الهياكل الأساسية
  [
    appDataDir,
    dbDir,
    configDir,
    assetsDir,
    attachmentsDir,
    auditLogsDir,
    backupsDir
  ].forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}
```

---

## 2. ترحيل البيانات (من الوضع القديم)

إذا كانت لديك بيانات قديمة في مكان آخر، نقلها يدويًا:

```bash
# انسخ database.db القديمة إلى:
# userData/app_data/database/database.db

# انسخ ملفات الإعدادات إلى:
# userData/app_data/config/

# انسخ الشعار إلى:
# userData/app_data/assets/logo.png
```

---

## 3. تفعيل النظام

### في SettingsSection
تم إضافة tab جديد تلقائياً:
- **"النسخ المحترفة"** - يحتوي على BackupManagementPanel الكامل

### الميزات المتاحة فوراً:
- ✅ إنشاء نسخة احتياطية
- ✅ عرض قائمة النسخ
- ✅ التحقق من السلامة
- ✅ الاستعادة الآمنة
- ✅ تنظيف النسخ القديمة
- ✅ حذف نسخ معينة

---

## 4. الاستخدام الأول

### من الواجهة:
1. اذهب إلى **الإعدادات** → **النسخ المحترفة**
2. اضغط **"إنشاء نسخة احتياطية جديدة"**
3. اختر مكان الحفظ (اختياري)
4. انتظر نهاية العملية
5. شاهد النسخة في القائمة

### البرنامجياً:
```typescript
const result = await BackupService.create();
console.log(result.data.filename);  // backup_20260401_120530.zip
```

---

## 5. معالجة الأخطاء

### في حالة عدم وجود IPC:
```typescript
// BackupService يتعامل تلقائياً إذا لم يكن Electron متاحاً
const result = await BackupService.create();
if (result.error === 'IPC_NOT_AVAILABLE') {
  console.log('Running in web environment');
}
```

### في حالة فشل العملية:
- يتم عرض رسالة خطأ واضحة
- النسخة الآمنة تبقى محفوظة
- البيانات الحالية لا تتأثر

---

## 6. الإعدادات المتقدمة

### تخصيص مسار الحفظ:
```typescript
const customPath = '/d:/my-backups/';
const result = await BackupService.create(customPath);
```

### تحديد عدد النسخ المحتفظ بها:
```typescript
// الاحتفاظ بآخر 5 نسخ فقط
await BackupService.cleanup(5);
```

### الحصول على معلومات النسخ:
```typescript
const response = await BackupService.list();
console.log(response.data.backups);
// [
//   {
//     filename: 'backup_20260401_120530.zip',
//     size: 5242880,
//     sizeFormatted: '5 MB',
//     createdAt: '2026-04-01T12:05:30Z'
//   }
// ]
```

---

## 7. الصيانة الدورية

### يومياً:
```bash
# التطبيق يراقب البيانات تلقائياً
# لا تحتاج إلى أي شيء
```

### أسبوعياً:
```javascript
// تحقق من سلامة النسخ
await BackupService.validate(backupPath);
```

### شهرياً:
```javascript
// نظف النسخ القديمة
await BackupService.cleanup(10);  // احتفظ بآخر 10
```

---

## 8. استكشاف الأخطاء

### المشكلة: "Failed to create backup"

**الحلول المحتملة:**
1. تأكد من وجود مساحة فارغة على القرص
2. تحقق من صلاحيات المجلد
3. أغلق أي تطبيقات تستخدم الملفات

### المشكلة: "Backup file corrupted"

**الحلول:**
1. حاول من نسخة احتياطية أقدم
2. تحقق من وحدة تخزين القرص الصلب
3. أعد تشغيل التطبيق وحاول مجدداً

### المشكلة: "WAL checkpoint failed"

**الحل:**
- قد تكون قاعدة البيانات مشغولة
- أغلق كل نوافذ التطبيق وأعد المحاولة

---

## 9. الملفات المعدَّلة والجديدة

### الملفات الجديدة:
- ✨ `src/lib/backupService.ts` - API للعميل
- ✨ `src/components/BackupManagementPanel.tsx` - واجهة المستخدم
- ✨ `BACKUP_GUIDE.md` - التوثيق الشاملة
- ✨ `SETUP_GUIDE.md` - هذا الملف

### الملفات المعدَّلة:
- 🔧 `BackupManager.cjs` - تحسينات شاملة
- 🔧 `electron-main.cjs` - handlers جديدة
- 🔧 `src/components/SettingsSection.tsx` - إضافة tab جديد
- 🔧 `package.json` - إضافة adm-zip

---

## 10. التحقق من النجاح

### علامات النجاح:
- ✅ علامة تبويب "النسخ المحترفة" تظهر في الإعدادات
- ✅ يمكنك إنشاء نسخة احتياطية بدون أخطاء
- ✅ النسخة تظهر في القائمة
- ✅ checksum يتم حسابها بدون مشاكل
- ✅ يمكنك استعادة من نسخة احتياطية

### اختبار كامل:

```javascript
// 1. إنشاء نسخة
const create = await BackupService.create();
console.assert(create.success, 'Failed to create');

// 2. قائمة النسخ
const list = await BackupService.list();
console.assert(list.data.count > 0, 'No backups found');

// 3. التحقق
const validate = await BackupService.validate(list.data.backups[0].path);
console.assert(validate.data.isValid, 'Backup corrupted');

// 4. الاستعادة (البيئة الاختبارية فقط)
const restore = await BackupService.restore(list.data.backups[0].path);
console.assert(restore.success, 'Failed to restore');
```

---

## 11. الأداء والموارد

### حجم النسخة الاحتياطية:
- قاعدة البيانات + الإعدادات: عادة 2-10 MB
- مع الملفات المرفقة: قد تصل إلى 100+ MB

### الوقت المستغرق:
- نسخة صغيرة (< 10 MB): < 1 ثانية
- نسخة متوسطة (10-50 MB): 1-3 ثواني
- نسخة كبيرة (> 50 MB): 3-10 ثواني

### استهلاك الذاكرة:
- عملية الـ backup لا تستهلك كثيراً
- لا تؤثر على استجابة التطبيق

---

## 12. الأمان والخصوصية

### البيانات المخزنة:
تكون بدون تشفير افتراضياً (يمكن إضافته لاحقاً)

### الأمان الحالي:
- ✅ checksum SHA-256 لمنع التلاعب
- ✅ نسخة احتياطية قبل الاستعادة
- ✅ معالجة آمنة لـ WAL

### التحسينات المتوقعة:
- 🔒 تشفير AES-256 (قريباً)
- 🔒 حماية بكلمة مرور (قريباً)
- 🔒 توقيع رقمي (قريباً)

---

## 13. التحديثات المستقبلية

### الإصدار 2.0 (المخطط):
- [ ] نسخ احتياطية مجدولة تلقائياً
- [ ] تشفير AES-256
- [ ] حماية بكلمة مرور
- [ ] رفع إلى السحابة (Dropbox, Google Drive)
- [ ] نسخ زيادية كاملة
- [ ] مزامنة ثنائية الاتجاه

---

## 14. الدعم والمساعدة

### للمشاكل:
1. تحقق من BACKUP_GUIDE.md
2. تفعيل وضع التطوير (DevTools)
3. افحص ملفات السجل في `userData/logs/`

### للميزات الجديدة:
- اقترح تحسينات جديدة
- ساهم في تطوير النظام

---

**تم الإعداد بنجاح! 🎉**  
الآن يمكنك استخدام نظام النسخ الاحتياطية الشامل بكامل ميزاته!

