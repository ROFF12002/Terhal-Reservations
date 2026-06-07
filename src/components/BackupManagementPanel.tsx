import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Download, Upload, Trash2, RefreshCw, AlertTriangle, 
  CheckCircle, XCircle, Clock, Database, HardDrive 
} from 'lucide-react';
import { toast } from 'sonner';
import { BackupService } from '@/lib/backupService';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Backup {
  filename: string;
  path: string;
  size: number;
  sizeFormatted: string;
  createdAt: string;
  timestamp: number;
}

export const BackupManagementPanel = () => {
  const [backups, setBackups] = useState<Backup[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedBackup, setSelectedBackup] = useState<Backup | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showRestoreDialog, setShowRestoreDialog] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [validationResult, setValidationResult] = useState<any>(null);

  // تحميل قائمة النسخ الاحتياطية
  const loadBackups = async () => {
    setIsLoading(true);
    try {
      const response = await BackupService.list();
      if (response.success && response.data) {
        setBackups(response.data.backups);
        toast.success(`تم تحميل ${response.data.count} نسخة احتياطية`);
      } else {
        toast.error(response.error || 'فشل تحميل النسخ الاحتياطية');
      }
    } catch (error) {
      console.error('Error loading backups:', error);
      toast.error('خطأ في تحميل النسخ الاحتياطية');
    } finally {
      setIsLoading(false);
    }
  };

  // تحميل النسخ عند الفتح
  useEffect(() => {
    loadBackups();
  }, []);

  // إنشاء نسخة احتياطية جديدة
  const handleCreateBackup = async () => {
    setIsProcessing(true);
    try {
      // فتح dialog لاختيار مسار الحفظ (اختياري)
      const savePath = await BackupService.selectBackupFolder();
      
      const response = await BackupService.create(savePath || undefined);
      if (response.success) {
        toast.success('تم إنشاء النسخة الاحتياطية بنجاح! 📦');
        await loadBackups();
        
        // إظهار تفاصيل النسخة الجديدة
        if (response.data) {
          toast(`حجم النسخة: ${response.data.sizeFormatted} | المدة: ${response.data.duration}s`);
        }
      } else {
        toast.error(response.error || 'فشل إنشاء النسخة الاحتياطية');
      }
    } catch (error) {
      console.error('Error creating backup:', error);
      toast.error('خطأ في إنشاء النسخة الاحتياطية');
    } finally {
      setIsProcessing(false);
    }
  };

  // التحقق من سلامة نسخة احتياطية
  const handleValidateBackup = async (backup: Backup) => {
    setIsProcessing(true);
    try {
      const response = await BackupService.validate(backup.path);
      setValidationResult(response);
      
      if (response.success && response.data?.isValid) {
        toast.success('✓ النسخة الاحتياطية سليمة وآمنة');
      } else {
        toast.error('✗ النسخة الاحتياطية تحتوي على مشاكل');
      }
    } catch (error) {
      console.error('Validation error:', error);
      toast.error('خطأ في التحقق من النسخة');
    } finally {
      setIsProcessing(false);
    }
  };

  // استعادة من نسخة احتياطية
  const handleRestoreBackup = async () => {
    if (!selectedBackup) return;
    
    setIsProcessing(true);
    try {
      const response = await BackupService.restore(selectedBackup.path, true);
      if (response.success) {
        toast.success('تم استعادة البيانات بنجاح! ✨');
        toast('سيتم إعادة تشغيل التطبيق...');
        setShowRestoreDialog(false);
      } else {
        toast.error(response.error || 'فشل الاستعادة');
      }
    } catch (error) {
      console.error('Restore error:', error);
      toast.error('خطأ في استعادة البيانات');
    } finally {
      setIsProcessing(false);
    }
  };

  // حذف نسخة احتياطية
  const handleDeleteBackup = async () => {
    if (!selectedBackup) return;
    
    setIsProcessing(true);
    try {
      const response = await BackupService.delete(selectedBackup.path);
      if (response.success) {
        toast.success('تم حذف النسخة الاحتياطية');
        await loadBackups();
        setShowDeleteDialog(false);
        setSelectedBackup(null);
      } else {
        toast.error('فشل حذف النسخة');
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('خطأ في حذف النسخة');
    } finally {
      setIsProcessing(false);
    }
  };

  // تنظيف النسخ القديمة
  const handleCleanup = async () => {
    setIsProcessing(true);
    try {
      const response = await BackupService.cleanup(10);
      if (response.success) {
        await loadBackups();
        toast.success(`تم الاحتفاظ بآخر ${response.data?.keptCount} نسخة`);
      }
    } catch (error) {
      toast.error('خطأ في التنظيف');
    } finally {
      setIsProcessing(false);
    }
  };

  // فتح واستعادة من نسخة محددة
  const handleImportBackup = async () => {
    setIsProcessing(true);
    try {
      const backupPath = await BackupService.selectBackupFile();
      if (backupPath) {
        setSelectedBackup({
          filename: backupPath.split('\\').pop() || backupPath,
          path: backupPath,
          size: 0,
          sizeFormatted: '?',
          createdAt: new Date().toISOString(),
          timestamp: Date.now()
        });
        setShowRestoreDialog(true);
      }
    } catch (error) {
      toast.error('خطأ في فتح النسخة');
    } finally {
      setIsProcessing(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5" />
            إدارة النسخ الاحتياطية
          </CardTitle>
          <CardDescription>
            أنشئ واستعرض واستعد من نسخ احتياطية آمنة من كل بيانات التطبيق
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="backups" className="space-y-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="backups">النسخ الاحتياطية ({backups.length})</TabsTrigger>
              <TabsTrigger value="info">معلومات</TabsTrigger>
            </TabsList>

            {/* تبويب النسخ الاحتياطية */}
            <TabsContent value="backups" className="space-y-4">
              <div className="flex gap-2 flex-wrap">
                <Button 
                  onClick={handleCreateBackup}
                  disabled={isProcessing}
                  className="gap-2"
                >
                  <Download className="w-4 h-4" />
                  إنشاء نسخة احتياطية جديدة
                </Button>
                
                <Button 
                  variant="outline"
                  onClick={handleImportBackup}
                  disabled={isProcessing}
                  className="gap-2"
                >
                  <Upload className="w-4 h-4" />
                  استعادة من ملف
                </Button>

                <Button 
                  variant="outline"
                  onClick={handleCleanup}
                  disabled={isProcessing || backups.length === 0}
                  className="gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  تنظيف النسخ القديمة
                </Button>

                <Button 
                  variant="outline"
                  onClick={loadBackups}
                  disabled={isLoading}
                  className="gap-2"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                  تحديث
                </Button>
              </div>

              {/* قائمة النسخ الاحتياطية */}
              {backups.length === 0 ? (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription className="text-right">
                    لا توجد نسخ احتياطية حالياً. انقر على "إنشاء نسخة احتياطية جديدة" للبدء.
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {backups.map((backup) => (
                    <div 
                      key={backup.timestamp}
                      className={`p-4 border rounded-lg cursor-pointer transition ${ 
                        selectedBackup?.timestamp === backup.timestamp 
                          ? 'bg-blue-50 border-blue-300' 
                          : 'hover:bg-gray-50'
                      }`}
                      onClick={() => setSelectedBackup(backup)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-semibold break-all">{backup.filename}</h4>
                          <div className="text-sm text-gray-500 mt-2 space-y-1">
                            <div className="flex items-center gap-2 justify-between">
                              <span>📅 {formatDate(backup.createdAt)}</span>
                              <span className="flex items-center gap-1">
                                <HardDrive className="w-4 h-4" />
                                {backup.sizeFormatted}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {selectedBackup?.timestamp === backup.timestamp && (
                        <div className="flex gap-2 mt-4 pt-4 border-t">
                          <Button 
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleValidateBackup(backup);
                            }}
                            disabled={isProcessing}
                          >
                            التحقق من السلامة
                          </Button>
                          <Button 
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowRestoreDialog(true);
                            }}
                            disabled={isProcessing}
                          >
                            استعادة
                          </Button>
                          <Button 
                            size="sm"
                            variant="destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowDeleteDialog(true);
                            }}
                            disabled={isProcessing}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* نتائج التحقق */}
              {validationResult && (
                <Alert className={validationResult.data?.isValid ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}>
                  <div className="flex items-start gap-2">
                    {validationResult.data?.isValid ? (
                      <CheckCircle className="h-4 w-4 text-green-600 mt-0.5" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600 mt-0.5" />
                    )}
                    <div className="text-sm text-right flex-1">
                      <p className="font-semibold">
                        {validationResult.data?.isValid ? '✓ النسخة سليمة' : '✗ مشاكل في النسخة'}
                      </p>
                      <p>تم التحقق من {validationResult.data?.filesChecked} ملف</p>
                      {validationResult.data?.issues?.missing?.length > 0 && (
                        <p className="text-red-600">ملفات مفقودة: {validationResult.data.issues.missing.length}</p>
                      )}
                    </div>
                  </div>
                </Alert>
              )}
            </TabsContent>

            {/* تبويب المعلومات */}
            <TabsContent value="info" className="space-y-4">
              <div className="text-sm text-gray-600 space-y-3 text-right">
                <div>
                  <h4 className="font-semibold mb-2">📦 ما الذي تتضمنه النسخة الاحتياطية؟</h4>
                  <ul className="list-disc pr-5 space-y-1">
                    <li>قاعدة البيانات الكاملة (مع ملفات WAL)</li>
                    <li>ملفات الإعدادات والتكوين</li>
                    <li>الأصول والشعار</li>
                    <li>الملفات المرفقة</li>
                    <li>سجلات النشاط والتدقيق</li>
                    <li>manifest.json مع checksums للتحقق</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">🔒 الأمان</h4>
                  <ul className="list-disc pr-5 space-y-1">
                    <li>جميع الملفات مضغوطة في ملف ZIP واحد</li>
                    <li>كل ملف له checksum SHA-256 للتحقق من السلامة</li>
                    <li>نسخة احتياطية آمنة قبل الاستعادة</li>
                    <li>معالجة آمنة لـ SQLite WAL mode</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">💾 التخزين</h4>
                  <ul className="list-disc pr-5 space-y-1">
                    <li>يتم الاحتفاظ بآخر 10 نسخ احتياطية تلقائياً</li>
                    <li>يمكنك حذف النسخ القديمة يدويًا</li>
                    <li>يمكنك اختيار مسار مخصص للحفظ</li>
                  </ul>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* حوار التأكيد - الاستعادة */}
      <AlertDialog open={showRestoreDialog} onOpenChange={setShowRestoreDialog}>
        <AlertDialogContent>
          <div className="text-right">
            <AlertDialogTitle>استعادة من نسخة احتياطية؟</AlertDialogTitle>
            <AlertDialogDescription className="text-right mt-4">
              هذا سيستبدل جميع البيانات الحالية بالبيانات من النسخة الاحتياطية:
              <p className="font-semibold mt-2 text-gray-900">{selectedBackup?.filename}</p>
              <p className="text-xs mt-2 text-amber-600">سيتم أخذ نسخة احتياطية آمنة من البيانات الحالية قبل الاستعادة</p>
            </AlertDialogDescription>
          </div>
          <div className="flex gap-2 justify-end mt-4">
            <AlertDialogCancel disabled={isProcessing}>إلغاء</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleRestoreBackup} 
              disabled={isProcessing}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isProcessing ? 'جاري الاستعادة...' : 'نعم، استعد'}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* حوار التأكيد - الحذف */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <div className="text-right">
            <AlertDialogTitle>حذف النسخة الاحتياطية؟</AlertDialogTitle>
            <AlertDialogDescription className="text-right mt-4">
              هذا الإجراء لا يمكن التراجع عنه. سيتم حذف:
              <p className="font-semibold mt-2 text-gray-900">{selectedBackup?.filename}</p>
            </AlertDialogDescription>
          </div>
          <div className="flex gap-2 justify-end mt-4">
            <AlertDialogCancel disabled={isProcessing}>إلغاء</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteBackup} 
              disabled={isProcessing}
              className="bg-red-600 hover:bg-red-700"
            >
              {isProcessing ? 'جاري الحذف...' : 'نعم، احذف'}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
