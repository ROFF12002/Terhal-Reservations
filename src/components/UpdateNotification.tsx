import { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { updateManager, type UpdateStatus } from '@/lib/updateManager';
import { Download, RefreshCw, AlertCircle, CheckCircle2, CloudDownload, RotateCcw } from 'lucide-react';

const UpdateNotification = () => {
  const [status, setStatus] = useState<UpdateStatus>({ type: 'idle' });
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = updateManager.subscribe((newStatus) => {
      setStatus(newStatus);
      if (newStatus.type === 'available' || newStatus.type === 'downloaded' || newStatus.type === 'error') {
        setIsOpen(true);
      }
    });
    return unsubscribe;
  }, []);

  const handleCheck = useCallback(async () => {
    setIsOpen(true);
    await updateManager.checkForUpdates();
  }, []);
  const handleDownload = useCallback(async () => { await updateManager.downloadUpdate(); }, []);
  const handleInstall = useCallback(async () => { await updateManager.installUpdate(); }, []);

  const isElectron = updateManager.isElectron;
  if (!isElectron) return null;

  return (
    <>
      <Button
        onClick={handleCheck}
        variant="outline"
        className="flex-1 flex gap-2 h-12 border-primary/30 hover:bg-primary/5"
        disabled={status.type === 'checking' || status.type === 'downloading' || status.type === 'installing'}
      >
        {status.type === 'checking' ? (
          <><RefreshCw className="h-5 w-5 animate-spin" /> جاري الفحص...</>
        ) : status.type === 'downloading' ? (
          <><Download className="h-5 w-5" /> جاري التحميل...</>
        ) : (
          <><CloudDownload className="h-5 w-5" /> فحص التحديثات</>
        )}
      </Button>

      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          if (!open && status.type !== 'downloading' && status.type !== 'installing') setIsOpen(false);
        }}
      >
        <DialogContent className="sm:max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {status.type === 'downloaded' ? <CheckCircle2 className="h-5 w-5 text-green-500" /> :
               status.type === 'error' ? <AlertCircle className="h-5 w-5 text-red-500" /> :
               <Download className="h-5 w-5 text-primary" />}
              تحديث التطبيق
            </DialogTitle>
            <DialogDescription>
              {status.type === 'checking' && 'جاري فحص التحديثات...'}
              {status.type === 'available' && `يتوفر تحديث جديد للإصدار ${status.info.version}`}
              {status.type === 'not-available' && 'التطبيق محدث إلى آخر إصدار'}
              {status.type === 'downloading' && 'جاري تحميل التحديث...'}
              {status.type === 'downloaded' && `تم تحميل التحديث ${status.version}`}
              {status.type === 'error' && `حدث خطأ: ${status.message}`}
              {status.type === 'installing' && 'جاري تثبيت التحديث...'}
            </DialogDescription>
          </DialogHeader>

          {status.type === 'downloading' && (
            <div className="py-4">
              <Progress value={status.progress.percent} className="w-full" />
              <p className="text-sm text-muted-foreground mt-2 text-center">{status.progress.percent}%</p>
            </div>
          )}

          <div className="flex justify-center gap-3 pt-2">
            {status.type === 'available' && (
              <>
                <Button onClick={handleDownload} className="flex-1"><Download className="h-4 w-4 ml-2" />تحميل التحديث</Button>
                <Button variant="outline" onClick={() => setIsOpen(false)}>لاحقاً</Button>
              </>
            )}
            {status.type === 'downloaded' && (
              <Button onClick={handleInstall} className="flex-1"><RotateCcw className="h-4 w-4 ml-2" />إعادة التشغيل والتحديث</Button>
            )}
            {status.type === 'error' && (
              <Button variant="outline" onClick={() => setIsOpen(false)}>إغلاق</Button>
            )}
            {status.type === 'not-available' && (
              <Button variant="outline" onClick={() => setIsOpen(false)}>حسناً</Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default UpdateNotification;
