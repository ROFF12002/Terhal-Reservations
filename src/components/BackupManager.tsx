import React, { useState } from 'react';
import {
  deleteAllDataPermanently
} from '@/lib/syncEngine';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Trash2 } from 'lucide-react';

export const BackupManager = () => {
  const [loading, setLoading] = useState(false);
  const [showClearDataConfirm, setShowClearDataConfirm] = useState(false);

  const handleClearAllData = async () => {
    setLoading(true);
    try {
      const success = await deleteAllDataPermanently();
      if (success) {
        alert('✅ تم حذف جميع البيانات بنجاح!\n\n📝 النسخة الدائمة محفوظة في السحابة\nيمكنك استعادتها عند الحاجة');
        // إعادة تحميل الصفحة للذهاب إلى صفحة الإعداد الأولى
        setTimeout(() => window.location.reload(), 2000);
      } else {
        alert('❌ فشل حذف البيانات');
      }
    } catch (error) {
      console.error('خطأ:', error);
      alert('❌ حدث خطأ أثناء حذف البيانات');
    } finally {
      setLoading(false);
      setShowClearDataConfirm(false);
    }
  };

  return (
    <>
      <Card className="border-red-200 dark:border-red-900">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
            <Trash2 className="w-5 h-5" />
            منطقة الخطر - حذف جميع البيانات
          </CardTitle>
          <CardDescription>
            إجراءات لا يمكن التراجع عنها! سيتم حذف جميع البيانات المحلية والسحابية.
            لكن سيتم حفظ نسخة دائمة لاستعادتها عند الحاجة.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            onClick={() => setShowClearDataConfirm(true)}
            disabled={loading}
            className="w-full gap-2 bg-red-600 hover:bg-red-700"
          >
            <Trash2 className="w-4 h-4" />
            {loading ? 'جاري الحذف...' : 'حذف جميع البيانات بالكامل (فورمات)'}
          </Button>
        </CardContent>
      </Card>

      {/* تأكيد حذف جميع البيانات */}
      <AlertDialog open={showClearDataConfirm} onOpenChange={setShowClearDataConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-red-600">⚠️ تحذير حرج جداً</AlertDialogTitle>
            <AlertDialogDescription className="space-y-3 text-base">
              <p>
                أنت على وشك حذف <strong>جميع البيانات نهائياً</strong> بما فيها:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm">
                <li>✓ جميع الحجوزات</li>
                <li>✓ جميع العملاء والموردين</li>
                <li>✓ جميع السجلات والإشعارات</li>
                <li>✓ الإعدادات والتخصيصات</li>
              </ul>
              <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded p-3">
                <p className="font-semibold text-green-700 dark:text-green-400">💾 نسخة احتياطية دائمة</p>
                <p className="text-sm text-green-600 dark:text-green-300 mt-1">
                  سيتم حفظ نسخة احتياطية دائمة من كل البيانات على Supabase.
                  إذا طلب منك العميل استعادة بياناته، يمكنك استعادتها من لوحة التحكم.
                </p>
              </div>
              <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded p-3">
                <p className="font-semibold text-blue-700 dark:text-blue-400">🔄 إعادة التشغيل</p>
                <p className="text-sm text-blue-600 dark:text-blue-300 mt-1">
                  سيعود التطبيق إلى صفحة الإعداد الأولى وستحتاج لإعادة إدخال بيانات الحساب.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogCancel disabled={loading}>إلغاء</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleClearAllData}
            disabled={loading}
            className="bg-red-600 hover:bg-red-700"
          >
            {loading ? 'جاري الحذف...' : 'نعم، أنا متأكد - حذف كل شيء'}
          </AlertDialogAction>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default BackupManager;
