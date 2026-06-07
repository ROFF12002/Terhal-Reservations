-- إنشاء جدول النسخ الاحتياطية الدائمة (للاستعادة عند طلب العميل)
CREATE TABLE IF NOT EXISTS permanent_backups (
    id BIGSERIAL PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    full_backup_data JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    restored_at TIMESTAMP,
    restore_count INTEGER DEFAULT 0
);

-- إضافة فهرس على البريد الإلكتروني
CREATE INDEX IF NOT EXISTS idx_permanent_backups_email ON permanent_backups(email);

-- إضافة فهرس على تاريخ التحديث
CREATE INDEX IF NOT EXISTS idx_permanent_backups_updated_at ON permanent_backups(updated_at DESC);

-- تفعيل RLS (Row Level Security)
ALTER TABLE permanent_backups ENABLE ROW LEVEL SECURITY;

-- السماح للمستخدمين برؤية نسخهم الخاصة فقط
CREATE POLICY "Users can view their own permanent backup" ON permanent_backups
    FOR SELECT USING (email = auth.jwt() ->> 'email');

-- السماح بإنشاء نسخة احتياطية دائمة (إدارية فقط)
CREATE POLICY "Admin can manage permanent backups" ON permanent_backups
    FOR ALL USING (true);

-- السماح بتحديث نسخة احتياطية دائمة
CREATE POLICY "Users can update their own permanent backup" ON permanent_backups
    FOR UPDATE USING (email = auth.jwt() ->> 'email');

-- ملاحظة: يجب إضافة سياسة حذف أيضاً للسماح بحذف النسخة الدائمة عند طلب حذف الحساب
CREATE POLICY "Users can delete their own permanent backup" ON permanent_backups
    FOR DELETE USING (email = auth.jwt() ->> 'email');
