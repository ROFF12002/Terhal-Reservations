# 📘 دليل الاستخدام العملي - نظام ضبط المصنع

## 🎯 للمستخدم النهائي

### السيناريو 1: أول تشغيل للتطبيق

#### الخطوات:

1. **افتح التطبيق للمرة الأولى**
   ```
   ستشاهد شاشة ترحيب جميلة مع زر "ابدأ الإعداد"
   ```

2. **اضغط "ابدأ الإعداد"**
   ```
   ستدخل إلى خطوة إنشاء حساب المسؤول
   ```

3. **أدخل بيانات المسؤول**
   ```
   • اسم المستخدم (Username):
     - حد أدنى 3 أحرف
     - مثال: "admin" أو "المدير"
   
   • كلمة المرور:
     - حد أدنى 6 أحرف
     - يجب أن تكون قوية
     - مثال: "Tr0pic@l2024"
   
   • تأكيد كلمة المرور:
     - يجب أن تطابق الأولى تماماً
   ```

4. **اضغط "التالي"**
   ```
   سيتم التحقق من صحة البيانات
   إذا كانت صحيحة، ستنتقل للخطوة التالية
   ```

5. **أدخل معلومات الشركة**
   ```
   • اسم الشركة / المؤسسة: (إجباري)
     - مثال: "شركة النور للترفيه"
   
   • اسم المسؤول: (اختياري)
     - مثال: "أحمد محمد"
   
   • البريد الإلكتروني: (اختياري)
     - مثال: "admin@company.com"
   ```

6. **اضغط "إكمال الإعداد"**
   ```
   سيتم حفظ البيانات
   ستشاهد شاشة النجاح مع دوّارة تحميل
   ```

7. **انتظر التحميل**
   ```
   بعد ثانيتين تقريباً
   سيتم تحميل واجهة التطبيق الرئيسية تلقائياً
   ```

---

### السيناريو 2: حذف جميع البيانات (Factory Reset)

#### ⚠️ تحذير مهم:
```
هذه العملية حتمية وغير قابلة للعكس، إلا إذا كان لديك النسخة الاحتياطية
سيتم حذف:
✓ جميع الحجوزات
✓ جميع الإيصالات
✓ جميع بيانات العملاء والموردين
✓ الشعار والإعدادات
✓ سجلات التدقيق
✓ جميع الملفات والمجلدات
```

#### الخطوات:

1. **افتح قسم "الإعدادات"**
   ```
   الواجهة الرئيسية → القائمة الجانبية → الإعدادات
   ```

2. **ابحث عن زر "حذف جميع البيانات"**
   ```
   عادة يكون في الأسفل باللون الأحمر
   ```

3. **اضغط على الزر**
   ```
   سيظهر نافذة طلب كلمة المرور
   ```

4. **أدخل كلمة مرور المسؤول**
   ```
   الكلمة التي أدخلتها في أول تشغيل
   مثال: "Tr0pic@l2024"
   ```

5. **اضغط "تأكيد الحذف"**
   ```
   ستظهر رسالة: "جاري إجراء عملية ضبط المصنع..."
   ```

6. **انتظر العملية**
   ```
   سيتم:
   ✓ أخذ نسخة احتياطية آمنة
   ✓ مسح جميع بيانات الواجهة
   ✓ حذف جميع ملفات البيانات
   → بعدها سيتم إعادة التشغيل تلقائياً
   ```

7. **ستعود شاشة الإعداد الأول**
   ```
   كأن التطبيق جديد تماماً
   يمكنك أن تبدأ من جديد بأول تشغيل
   ```

---

## 🛠️ للمطورين والفنيين

### فحص حالة التطبيق

#### في DevTools (F12):

1. **فتح Developer Tools**
   ```
   اضغط: F12 أو Ctrl+Shift+I
   ```

2. **انتقل إلى Console**
   ```
   اختر التاب: Console
   ```

3. **أدخل الأوامر التالية:**
   ```javascript
   // فحص حالة التطبيق
   window.require('electron').ipcRenderer.invoke('check-first-run')
     .then(result => console.log('App Status:', result));
   
   // النتيجة:
   // {
   //   isFirstRun: boolean,
   //   appStatus: {
   //     isFirstRun: boolean,
   //     userDataPath: "C:\\Users\\...\\AppData\\Roaming\\...",
   //     setupFlagExists: boolean,
   //     databaseExists: boolean,
   //     configExists: boolean,
   //     appDataExists: boolean
   //   }
   // }
   ```

### تشغيل Factory Reset برمجياً

```javascript
// في DevTools Console:
window.require('electron').ipcRenderer.invoke('app-factory-reset', {
  shouldBackup: true  // أخذ نسخة احتياطية
}).then(result => {
  console.log('Factory Reset Result:', result);
  // {
  //   success: boolean,
  //   message: string,
  //   filesDeleted: number,
  //   deleteReport: {...}
  // }
});
```

### فحص الملفات على النظام

#### على Windows:

```powershell
# فتح مدير الملفات إلى userData
$userDataPath = [Environment]::GetFolderPath("ApplicationData") + "\terhal-reservations"
explorer $userDataPath

# أو من PowerShell:
Get-ChildItem -Path $userDataPath -Recurse | Select-Object FullName, Length
```

#### على macOS/Linux:

```bash
# فتح مدير الملفات إلى userData
open ~/Library/Application\ Support/terhal-reservations

# أو من Terminal:
ls -la ~/Library/Application\ Support/terhal-reservations
find ~/Library/Application\ Support/terhal-reservations -type f
```

### قراءة السجلات (Logs)

#### Electron Main Process:

```
اضغط Ctrl+Shift+I والانتقل إلى:
Console → في الأسفل اختر: تصفية "Main Process"
```

#### Logs في userData:

```
المسار: userData/app_data/logs/
```

---

## 🔍 استكشاف المشاكل

### المشكلة 1: لا تظهر شاشة الإعداد الأول

#### الأسباب المحتملة:

1. **لم يتم حذف .setup_completed flag**
   ```
   الحل: احذف الملف:
   userData/.setup_completed
   ثم أعد تشغيل التطبيق
   ```

2. **البيانات القديمة لم تُحذف بالكامل**
   ```
   الحل: احذف المجلد:
   userData/app_data/
   ثم أعد تشغيل التطبيق
   ```

### المشكلة 2: Factory Reset لم ينجح

#### الخطوات التصحيح:

```javascript
// 1. افحص ما إذا كانت العملية قيد التنفيذ
// افتح DevTools وابحث عن رسائل "Factory Reset Progress"

// 2. إذا علقت العملية، أغلق التطبيق يدوياً
// ثم احذف هذه الملفات يدوياً:
// - userData/app_data/
// - userData/database.db
// - userData/database.db-wal
// - userData/database.db-shm
// - userData/.setup_completed
```

### المشكلة 3: البيانات لا تزال ظاهرة بعد الحذف

#### الحل الشامل:

```
1. أغلق التطبيق بالكامل
2. احذف المجلد: userData/
   تماماً وليس مجلد واحد
3. أعد تشغيل التطبيق
```

---

## 📊 التحقق من النسخ الاحتياطية

### موقع النسخ الاحتياطية:

```
userData/backups/
```

### أسماء الملفات:

```
backup-2024-01-15-143022.zip
backup-2024-01-16-091500.zip
...
```

### استعادة من نسخة احتياطية:

```javascript
// في DevTools:
window.require('electron').ipcRenderer.invoke('backup:restore', 
  'C:\\path\\to\\backup-2024-01-15-143022.zip'
).then(result => {
  console.log('Restoration Result:', result);
});
```

---

## 🎬 الإجراءات السريعة

### إعادة تعيين التطبيق بالكامل:

```
1. اضغط Ctrl+Shift+Delete في التطبيق
2. أو من الإعدادات → حذف جميع البيانات
3. أو احذف userData/ يدوياً ثم أعد التشغيل
```

### مسح الذاكرة المؤقتة فقط:

```javascript
// في DevTools:
window.require('electron').ipcRenderer.invoke('backup:cleanup', 10)
// يحتفظ بـ 10 نسخ احتياطية ويحذف الأقدم
```

---

## 📈 قياس الأداء

### حجم قاعدة البيانات:

```javascript
// في DevTools:
const fs = require('fs');
const path = require('path');
const dbPath = // userData/app_data/database/database.db
const stats = fs.statSync(dbPath);
console.log('Database Size:', (stats.size / 1024 / 1024).toFixed(2), 'MB');
```

### عدد الحجوزات والبيانات:

```javascript
// في DevTools:
console.log('Bookings:', localStorage.getItem('terhal_bookings')?JSON.parse(localStorage.getItem('terhal_bookings')).length:0);
console.log('Receipts:', localStorage.getItem('terhal_receipts')?JSON.parse(localStorage.getItem('terhal_receipts')).length:0);
console.log('Clients:', localStorage.getItem('terhal_clients')?JSON.parse(localStorage.getItem('terhal_clients')).length:0);
```

---

## ✨ نصائح الاستخدام الأمثل

### نصيحة 1: النسخ الاحتياطية المنتظمة
```
✓ قم باستخراج نسخة احتياطية يومية
✓ احفظها على جهاز خارجي أو سحابة
✓ حسب الخطة: اسبوعي/شهري
```

### نصيحة 2: فحص دوري
```
✓ كل شهر: افحص حجم قاعدة البيانات
✓ احذف البيانات القديمة غير المستخدمة
✓ قم بـ Factory Reset إذا دعت الحاجة
```

### نصيحة 3: الأمان
```
✓ استخدم كلمة مرور قوية للمسؤول
✓ لا تشارك بيانات دخول المسؤول
✓ احم النسخ الاحتياطية
```

### نصيحة 4: الاستعادة
```
✓ بعد Factory Reset، قد تحتاج النسخة الاحتياطية
✓ احتفظ بـ 5 نسخ على الأقل
✓ اختبر الاستعادة دورياً
```

---

## 🆘 الدعم الفني

### معلومات مهمة للمشاكل:

عند طلب دعم، أرفق:
```
1. رقم الإصدار: ؟
   معلومات التطبيق → عن البرنامج
   
2. نظام التشغيل: ؟
   الملف → عن جهازك
   
3. حجم قاعدة البيانات: عدد الحجوزات
   
4. رسالة الخطأ بالضبط:
   console logs من DevTools
   
5. خطوات إعادة الإنتاج:
   ماذا تفعل قبل المشكلة؟
```

### الاتصال:

```
البريد الإلكتروني: support@terhal.app
الواتس: +966 XX XXX XXXX
التقرير: في التطبيق → الإعدادات → أبلغ عن مشكلة
```

---

**تم آخر تحديث:** 2024
**الإصدار:** 1.0.0
