-- إنشاء جدول النسخ الاحتياطية
CREATE TABLE IF NOT EXISTS backup_records (
    id BIGSERIAL PRIMARY KEY,
    email TEXT NOT NULL,
    backup_name TEXT NOT NULL,
    backup_data JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- إضافة فهرس على البريد الإلكتروني للبحث السريع
CREATE INDEX IF NOT EXISTS idx_backup_records_email ON backup_records(email);

-- إضافة فهرس على التاريخ للترتيب السريع
CREATE INDEX IF NOT EXISTS idx_backup_records_created_at ON backup_records(created_at DESC);

-- تفعيل RLS (Row Level Security) للأمان
ALTER TABLE backup_records ENABLE ROW LEVEL SECURITY;

-- السماح للمستخدمين برؤية نسخهم الاحتياطية الخاصة فقط
CREATE POLICY "Users can view their own backups" ON backup_records
    FOR SELECT USING (email = auth.jwt() ->> 'email');

-- السماح بإدراج نسخ احتياطية جديدة
CREATE POLICY "Users can create their own backups" ON backup_records
    FOR INSERT WITH CHECK (email = auth.jwt() ->> 'email');

-- السماح بحذف نسخهم الاحتياطية الخاصة
CREATE POLICY "Users can delete their own backups" ON backup_records
    FOR DELETE USING (email = auth.jwt() ->> 'email');
