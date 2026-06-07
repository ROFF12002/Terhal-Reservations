# دليل تثبيت قاعدة البيانات - جدول النسخ الاحتياطية

## 📋 متطلبات التثبيت

- ✅ حساب Supabase نشط
- ✅ مشروع Supabase موجود
- ✅ صلاحيات Admin في Supabase
- ✅ Access إلى SQL Editor

---

## 🚀 خطوات التثبيت

### الخطوة 1: دخول Supabase Dashboard
```
1. انتقل إلى: https://supabase.com
2. سجل دخول بحسابك
3. اختر مشروعك
```

### الخطوة 2: فتح SQL Editor
```
1. من الجانب الأيسر، اختر "SQL Editor"
2. أو انقر: "+" → "New Query"
3. يفتح نافذة محرر الأوامر
```

### الخطوة 3: نسخ الكود
انسخ الكود التالي من الملف:
📄 `supabase-migrations/001_create_backup_table.sql`

### الخطوة 4: لصق الكود في SQL Editor
```
1. في النافذة البيضاء، اختر "All" (أسفل اليسار)
2. الصق الكود بالكامل
3. ستظهر قائمة الأوامر:
   - CREATE TABLE
   - CREATE INDEX (×2)
   - ALTER TABLE
   - CREATE POLICY (×3)
```

### الخطوة 5: تشغيل الأوامر
```
1. اضغط الزر الأزرق [Execute] أو (Ctrl+Enter)
2. سيظهر "Success" أسفل
3. إذا حدث خطأ، اقرأ الرسالة بعناية
```

### الخطوة 6: التحقق من النتائج
```
1. من الجانب الأيسر: "Tables"
2. ابحث عن "backup_records"
3. يجب أن تراها في القائمة
```

---

## ✅ التحقق من الجدول

### 1. التحقق من الأعمدة
```
1. انقر على "backup_records" من القائمة
2. يجب أن ترى الأعمدة:
   - id (BIGINT)
   - email (TEXT)
   - backup_name (TEXT)
   - backup_data (JSONB)
   - created_at (TIMESTAMP)
   - updated_at (TIMESTAMP)
```

### 2. التحقق من الفهارس
```
اذهب إلى: Indexes
يجب أن تجد:
- idx_backup_records_email
- idx_backup_records_created_at
```

### 3. التحقق من RLS (Row Level Security)
```
1. انقر على "backup_records"
2. اذهب إلى تبويب "RLS"
3. يجب أن تكون مفعلة (ON)
4. يجب أن ترى 3 سياسات:
   - Users can view their own backups
   - Users can create their own backups
   - Users can delete their own backups
```

---

## 🔧 استكشاف الأخطاء

### ❌ خطأ: "Table already exists"
```
السبب: الجدول موجود بالفعل
الحل: 
1. تخطي هذا الخطأ
2. الجدول موجود وجاهز للاستخدام
3. يمكنك حذف الجدول وإنشاؤه مجدداً إذا أردت:
   DROP TABLE backup_records CASCADE;
```

### ❌ خطأ: "Permission denied"
```
السبب: صلاحيات ناقصة
الحل:
1. تأكد من أنك مسؤول في المشروع
2. جرب تسجيل خروج وتسجيل دخول مجدد
3. استخدم حساب مسؤول
```

### ❌ خطأ: "Invalid JSON"
```
السبب: حروف غريبة في الكود
الحل:
1. حاول نسخ الكود من جديد
2. تأكد من عدم وجود أحرف عربية إضافية
3. استخدم محرر نصوص بسيط
```

---

## 📊 الأوامر تفصيلاً

### أمر 1: إنشاء الجدول
```sql
CREATE TABLE IF NOT EXISTS backup_records (
    id BIGSERIAL PRIMARY KEY,
    email TEXT NOT NULL,
    backup_name TEXT NOT NULL,
    backup_data JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```
**الوصف**: ينشئ جدول لحفظ النسخ الاحتياطية

### أمر 2 و 3: إنشاء الفهارس
```sql
CREATE INDEX idx_backup_records_email ON backup_records(email);
CREATE INDEX idx_backup_records_created_at ON backup_records(created_at DESC);
```
**الوصف**: تسريع البحث عن النسخ الخاصة بكل مستخدم والترتيب حسب التاريخ

### أمر 4: تفعيل RLS
```sql
ALTER TABLE backup_records ENABLE ROW LEVEL SECURITY;
```
**الوصف**: تفعيل نظام الأمان لحماية بيانات المستخدمين

### أمر 5-7: إنشاء السياسات الأمنية
```sql
CREATE POLICY "Users can view their own backups" ON backup_records
    FOR SELECT USING (email = auth.jwt() ->> 'email');

CREATE POLICY "Users can create their own backups" ON backup_records
    FOR INSERT WITH CHECK (email = auth.jwt() ->> 'email');

CREATE POLICY "Users can delete their own backups" ON backup_records
    FOR DELETE USING (email = auth.jwt() ->> 'email');
```
**الوصف**: السماح لكل مستخدم برؤية واستخدام نسخه الخاصة فقط

---

## 🔐 شرح الأمان (RLS)

### كيف يعمل؟

**قبل (بدون RLS)**:
```
أحمد يمكنه رؤية نسخ محمد وحذفها ❌
```

**بعد (مع RLS)**:
```
أحمد → يرى نسخه فقط ✅
محمد → يرى نسخه فقط ✅
علي → يرى نسخه فقط ✅

بيانات كل واحد محمية من الآخرين 🔒
```

### المعادلة الأمنية:
```
email (من الجدول) == email (من البطاقة المشفرة)

إذا تطابقوا → يُسمح الوصول ✅
إذا لم يتطابقوا → يُمنع الوصول ❌
```

---

## 🧪 اختبار الجدول

### اختبار بسيط:
```sql
-- إدراج نسخة احتياطية
INSERT INTO backup_records (email, backup_name, backup_data)
VALUES ('test@example.com', 'Test Backup', '{"data": "test"}');

-- عرض النسخ
SELECT * FROM backup_records;

-- عرض عدد النسخ
SELECT COUNT(*) FROM backup_records;

-- حذف للاختبار
DELETE FROM backup_records WHERE email = 'test@example.com';
```

---

## 📝 ملف SQL كامل للرجوع إليه

```sql
-- =============================================
-- إنشاء جدول النسخ الاحتياطية
-- =============================================

-- 1. إنشاء الجدول الأساسي
CREATE TABLE IF NOT EXISTS backup_records (
    id BIGSERIAL PRIMARY KEY,
    email TEXT NOT NULL,
    backup_name TEXT NOT NULL,
    backup_data JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. إنشاء فهرس على البريد الإلكتروني
CREATE INDEX IF NOT EXISTS idx_backup_records_email 
ON backup_records(email);

-- 3. إنشاء فهرس على التاريخ
CREATE INDEX IF NOT EXISTS idx_backup_records_created_at 
ON backup_records(created_at DESC);

-- 4. تفعيل نظام الأمان (RLS)
ALTER TABLE backup_records ENABLE ROW LEVEL SECURITY;

-- 5. سياسة العرض (المستخدم يرى نسخه فقط)
CREATE POLICY "Users can view their own backups" 
ON backup_records
    FOR SELECT 
    USING (email = auth.jwt() ->> 'email');

-- 6. سياسة الإنشاء (المستخدم ينشئ لنفسه فقط)
CREATE POLICY "Users can create their own backups" 
ON backup_records
    FOR INSERT 
    WITH CHECK (email = auth.jwt() ->> 'email');

-- 7. سياسة الحذف (المستخدم يحذف نسخه فقط)
CREATE POLICY "Users can delete their own backups" 
ON backup_records
    FOR DELETE 
    USING (email = auth.jwt() ->> 'email');

-- =============================================
-- انتهى الإعداد
-- =============================================
```

---

## ✨ تم الانتهاء!

🎉 الجدول جاهز للاستخدام!

### الخطوة التالية:
```
1. عود إلى التطبيق
2. سجل دخولك
3. انتقل إلى الإعدادات → النسخ الاحتياطية
4. اضغط: [إنشاء نسخة احتياطية الآن]
5. يجب أن تعمل بدون مشاكل!
```

---

## 📞 الدعم

إذا حدثت مشكلة:

| المشكلة | التشخيص |
|--------|----------|
| خطأ في التثبيت | تحقق من الكود للأحرف الغريبة |
| RLS لم تُفعل | جرب الأمر ALTER مرة أخرى |
| صلاحيات ناقصة | استخدم حساب Admin |
| الجدول لم يظهر | جرب تحديث الصفحة |

---

**الإصدار**: 1.0  
**التاريخ**: 2024-01-15  
**الحالة**: ✅ مكتمل وجاهز
