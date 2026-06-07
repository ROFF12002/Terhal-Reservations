import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { CompanySettings } from '@/lib/types';
import { PlusCircle, Trash2, Eye, EyeOff, Copy, Upload, AlertTriangle, Save, FolderOpen, Sun, Moon, Palette, Sparkles, Zap, Infinity, Waves, Grid3x3, Check, ChevronUp, ChevronDown, ArrowUpDown, Rows3, Columns3, RotateCcw, CloudDownload, CloudUpload } from 'lucide-react';
import { toast } from 'sonner';
import { downloadBackup, restoreData, clearData, saveNativeBackup } from '@/lib/backup';
import { manualPushToCloud, manualPullFromCloud } from '@/lib/syncEngine';
import { updateManager, UpdateStatus } from '@/lib/updateManager';

import { PasswordPromptDialog } from './PasswordPromptDialog';

interface SettingsSectionProps {
  settings: CompanySettings;
  onSave: (settings: CompanySettings) => void;
}

const SettingsSection = ({ settings, onSave }: SettingsSectionProps) => {
  const [form, setForm] = useState(settings);
  const [draggedSectionIndex, setDraggedSectionIndex] = useState<number | null>(null);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [cashierManagerPassword, setCashierManagerPassword] = useState('');
  const [cashierNewPassword, setCashierNewPassword] = useState('');
  const [cashierConfirmPassword, setCashierConfirmPassword] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const restoreInputRef = useRef<HTMLInputElement>(null);
  
  const isElectron = typeof window !== 'undefined' && 'require' in window && window.require;

  const [subscriptionInfo, setSubscriptionInfo] = useState<{valid: boolean, type?: string, expiry?: number, message?: string, reason?: string, adminName?: string, clientPhone?: string, hwid?: string, licenseKey?: string} | null>(null);
  const [showSensitive, setShowSensitive] = useState(false);

  // تحديث: جلب حالة الاشتراك السحابي (E2EE) بدلاً من HWID القديم
  useEffect(() => {
    const fetchCloudStatus = () => {
      const email = localStorage.getItem('user_email');
      if (email) {
        setSubscriptionInfo({
          valid: true,
          message: 'الحساب سحابي مشفر (E2EE) - متصل',
          adminName: email,
          hwid: 'تم إلغاء HWID واستبداله بالتشفير السحابي',
          licenseKey: 'مخفي لأسباب أمنية (E2EE Session Key)'
        });
      }
    };
    fetchCloudStatus();
  }, []);

  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>({ type: 'idle' });

  useEffect(() => {
    const unsubscribe = updateManager.subscribe((status) => {
      setUpdateStatus(status);
      if (status.type === 'available') {
        toast.info('يتوفر تحديث جديد للبرنامج!');
      } else if (status.type === 'not-available') {
        toast.success('أنت تستخدم أحدث إصدار');
      } else if (status.type === 'error') {
        toast.error('خطأ في التحديث: ' + status.message);
      }
    });
    return unsubscribe;
  }, []);

  const handleCheckUpdate = async () => {
    if (!updateManager.isElectron) {
      toast.error('التحديثات التلقائية غير مدعومة في المتصفح');
      return;
    }
    toast.loading('جاري التحقق من وجود تحديثات...', { id: 'updateCheck' });
    try {
      await updateManager.checkForUpdates();
      toast.dismiss('updateCheck');
    } catch (e: any) {
      toast.error('حدث خطأ أثناء التحقق: ' + e.message, { id: 'updateCheck' });
    }
  };

  const handleDownloadUpdate = async () => {
    try {
      await updateManager.downloadUpdate();
    } catch (e: any) {
      toast.error('حدث خطأ أثناء التحميل: ' + e.message);
    }
  };

  const handleInstallUpdate = async () => {
    try {
      await updateManager.installUpdate();
    } catch (e: any) {
      toast.error('حدث خطأ أثناء التثبيت: ' + e.message);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword || oldPassword) {
      const hasManagerPassword = settings.appPassword || settings.adminPassword;
      if (hasManagerPassword && oldPassword !== settings.appPassword && oldPassword !== settings.adminPassword) {
        toast.error('كلمة المرور القديمة غير صحيحة');
        return;
      }
      if (newPassword.length < 4) {
        toast.error('كلمة المرور يجب أن تكون 4 أحرف أو أرقام على الأقل');
        return;
      }
      if (newPassword !== confirmPassword) {
        toast.error('كلمات المرور غير متطابقة');
        return;
      }
      form.appPassword = newPassword;
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }

    if (cashierNewPassword || cashierManagerPassword) {
      const hasManagerPassword = settings.appPassword || settings.adminPassword;
      if (hasManagerPassword && cashierManagerPassword !== settings.appPassword && cashierManagerPassword !== settings.adminPassword) {
        toast.error('كلمة مرور المدير غير صحيحة');
        return;
      }
      if (cashierNewPassword.length < 4) {
        toast.error('كلمة مرور مساعد المدير يجب أن تكون 4 أحرف أو أرقام على الأقل');
        return;
      }
      if (cashierNewPassword !== cashierConfirmPassword) {
        toast.error('كلمات مرور مساعد المدير غير متطابقة');
        return;
      }
      form.cashierPassword = cashierNewPassword;
      setCashierManagerPassword('');
      setCashierNewPassword('');
      setCashierConfirmPassword('');
    }

    onSave(form);
    
    if (isElectron) {
      // @ts-ignore
      const { ipcRenderer } = window.require('electron');
      ipcRenderer.invoke('db-save-settings', form).catch(console.error);
    }
    
    toast.success('تم حفظ الإعدادات بنجاح');
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {        
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setForm({ ...form, logoUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const addManager = () => {
    setForm({
      ...form,
      managers: [
        ...(form.managers || []),
        { id: crypto.randomUUID(), name: '', nameEn: '', title: '', titleEn: '', phones: [''] }
      ]
    });
  };

  const removeManager = (id: string) => {
    setForm({
      ...form,
      managers: (form.managers || []).filter(m => m.id !== id)
    });
  };

  const handleUpdateManager = (id: string, field: string, value: any) => {
    setForm({
      ...form,
      managers: (form.managers || []).map(m => m.id === id ? { ...m, [field]: value } : m)
    });
  };

  const addManagerPhone = (managerId: string) => {
    setForm({
      ...form,
      managers: (form.managers || []).map(m => m.id === managerId ? { ...m, phones: [...m.phones, ''] } : m)
    });
  };

  const updateManagerPhone = (managerId: string, idx: number, value: string) => {
    setForm({
      ...form,
      managers: (form.managers || []).map(m => {
        if (m.id === managerId) {
          const newPhones = [...m.phones];
          newPhones[idx] = value;
          return { ...m, phones: newPhones };
        }
        return m;
      })
    });
  };

  const removeManagerPhone = (managerId: string, idx: number) => {
    setForm({
      ...form,
      managers: (form.managers || []).map(m => {
        if (m.id === managerId) {
          return { ...m, phones: m.phones.filter((_, i) => i !== idx) };
        }
        return m;
      })
    });
  };

const handleManualBackup = async () => {
    try {
      if (window.require) {
        const { ipcRenderer } = window.require('electron');
        
        // استخدم مسار الحفظ من الإعدادات إذا كان موجوداً، وإلا اختر مجلداً جديداً
        let selectedPath = form.backupPath;
        
        if (!selectedPath) {
          // إذا لم يكن هناك مسار محفوظ، اختر مجلداً الآن
          selectedPath = await ipcRenderer.invoke('select-folder');
          if (!selectedPath) {
            toast.info('تم إلغاء عملية النسخ الاحتياطي');
            return;
          }
          
          // حفظ المسار المختار في الإعدادات
          setForm(prev => ({ ...prev, backupPath: selectedPath }));
          toast.info('تم حفظ مسار النسخة الاحتياطية في الإعدادات');
        }
        
        // جمع جميع بيانات localStorage
        const localStorageData: Record<string, string> = {};
        for(let i=0; i<localStorage.length; i++) {
          const k = localStorage.key(i);
          if(k) localStorageData[k] = localStorage.getItem(k) || '';
        }
        
        console.log('Creating backup at:', selectedPath);
        console.log('Backup includes settings:', localStorageData?.terhal_settings ? 'yes' : 'no');
        
        // استدعاء معالج الإنشاء مع المسار وبيانات التطبيق الكاملة
        const backupResult = await ipcRenderer.invoke('backup:create', {
          savePath: selectedPath,
          localStorageData,
          settings: form  // أضف الإعدادات الحالية للتأكد من أنها محفوظة
        });
        
        if (backupResult && backupResult.success) {
          toast.success(
            `✓ تم حفظ النسخة الاحتياطية بنجاح!\n\n` +
            `📁 المجلد: ${selectedPath}\n` +
            `📄 الملف: ${backupResult.data.filename}\n` +
            `💾 الحجم: ${backupResult.data.sizeFormatted}\n` +
            `⏱️  الوقت: ${backupResult.data.duration}s\n\n` +
            `✓ تم حفظ جميع البيانات:\n` +
            `  - البيانات العامة (اسم المؤسسة، الشعار)\n` +
            `  - جميع الحجوزات والعملاء\n` +
            `  - جميع الموردين والحجوزات\n` +
            `  - السجلات والأنشطة`
          );
          console.log('✓ Backup saved with settings');
        } else {
          toast.error('❌ فشل في إنشاء النسخة الاحتياطية:\n' + (backupResult?.error || 'خطأ غير معروف'));
        }
      } else {
        toast.error('هذه الميزة متاحة فقط في تطبيق سطح المكتب');
      }
    } catch (e: any) {
      toast.error('حدث خطأ: ' + e.message);
    }
  };

  const handleManualPush = async () => {
    try {
      toast.loading('جاري المزامنة للسحابة...', { id: 'manualPush' });
      const ok = await manualPushToCloud();
      if (ok) {
        toast.success('تم رفع البيانات ومزامنتها للسحابة بنجاح', { id: 'manualPush' });
      } else {
        toast.error('فشل المزامنة للسحابة', { id: 'manualPush' });
      }
    } catch(e) {
      toast.error('حدث خطأ أثناء المزامنة', { id: 'manualPush' });
    }
  };

  const handleManualPull = async () => {
    if (!window.confirm('ملاحظة: استعادة البيانات من السحابة سيقوم بتحديث البيانات الحالية بما هو متوفر سحابياً. هل أنت متأكد من رغبتك بالاستعادة؟')) return;
    try {
      toast.loading('جاري استرجاع البيانات من السحابة...', { id: 'manualPull' });
      const ok = await manualPullFromCloud();
      if (ok) {
        toast.success('تم تنزيل البيانات واستعادتها بنجاح! سيتم تحديث الشاشة...', { id: 'manualPull' });
        setTimeout(() => window.location.reload(), 2000);
      } else {
        toast.error('فشل الاستعادة من السحابة', { id: 'manualPull' });
      }
    } catch(e) {
      toast.error('حدث خطأ أثناء الاسترجاغ', { id: 'manualPull' });
    }
  };

  const handleRestore = async () => {
    if (!window.confirm('هل أنت متأكد من رغبتك في استعادة البيانات؟ سيتم استبدال البيانات الحالية بالكامل!')) return;
    try {
      if (window.require) {
        const { ipcRenderer } = window.require('electron');
        const filePath = await ipcRenderer.invoke('select-backup-file');
        
        if (!filePath) return; // User canceled selection
        
        toast.info('جاري استعادة النسخة الاحتياطية... يرجى الانتظار');
        
        const restoreResult = await ipcRenderer.invoke('db-restore-backup', filePath);
        if (restoreResult && restoreResult.success) {
          toast.success('تمت استعادة البيانات بنجاح! سيتم إعادة تشغيل التطبيق الآن...');
          // لا حاجة لإعادة تحميل يدوية - التطبيق سيعيد التشغيل تلقائياً
        } else {
          toast.error('فشل في استعادة النسخة الاحتياطية: ' + (restoreResult?.message || restoreResult?.error || 'خطأ غير معروف'));
        }
      } else {
        toast.error('هذه الميزة متاحة فقط في تطبيق سطح المكتب');
      }
    } catch (e: any) {
      toast.error('حدث خطأ: ' + e.message);
    }
  };

  const handleDeleteAll = () => {
    setDeleteDialogOpen(true);
  };

  const performDeleteAll = async () => {
    try {
      if (window.require) {
        const { ipcRenderer } = window.require('electron');
        
        // إظهار تنبيه أثناء عملية حذف البيانات
        const toastId = toast.loading('جاري إجراء عملية ضبط المصنع...');

        // استدعاء Factory Reset المحسّن
        // shouldBackup = true لأخذ نسخة احتياطية قبل الحذف
        
        // --- مسح النسخة السحابية أولاً للمزامنة ---
        try {
          const email = localStorage.getItem('user_email');
          if (email && navigator.onLine) {
            const { savePermanentBackup } = await import('@/lib/syncEngine');
            await savePermanentBackup(); // حفظ نسخة دائمة قبل الحذف

            const { supabase } = await import('@/lib/supabaseClient');
            await supabase.from('encrypted_bookings').update({ data_ciphertext: 'FACTORY_RESET' }).eq('email', email);
            await supabase.from('backup_records').delete().eq('email', email);
          }
        } catch(e) {
            console.error("Failed to delete cloud data", e);
        }
        // ------------------------------------

        const result = await ipcRenderer.invoke('app-factory-reset', {
          shouldBackup: false  // حذف نهائي بدون نسخ احتياطي
        });

        if (result.success) {
          toast.success(result.message || 'تم ضبط المصنع بنجاح. سيتم إعادة تشغيل التطبيق...', { id: toastId });
          // سيتم إعادة تشغيل التطبيق تلقائياً من قبل FactoryManager
        } else {
          toast.error(result.message || 'فشل ضبط المصنع: ' + result.error, { id: toastId });
        }
      } else {
        // fallback للتطبيق على الويب (غير بديسك)
        
        try {
          const email = localStorage.getItem('user_email');
          if (email && navigator.onLine) {
            const { savePermanentBackup } = await import('@/lib/syncEngine');
            await savePermanentBackup(); // حفظ نسخة دائمة قبل الحذف

            const { supabase } = await import('@/lib/supabaseClient');
            await supabase.from('encrypted_bookings').update({ data_ciphertext: 'FACTORY_RESET' }).eq('email', email);
            await supabase.from('backup_records').delete().eq('email', email);
          }
        } catch(e) {
          console.error("Failed to delete cloud data on web", e);
        }
        
        // مسح محلي
        
          const authTemp = {
            terhal_e2ee_key: localStorage.getItem('terhal_e2ee_key'),
            user_email: localStorage.getItem('user_email'),
            offline_auth_token: localStorage.getItem('offline_auth_token')
          };
          localStorage.clear();
          for(let k in authTemp) {
             if(authTemp[k]) localStorage.setItem(k, authTemp[k]);
          }
          clearData();

        toast.success('تم حذف جميع البيانات المحلية والسحابية للحساب');
        window.location.reload();
      }
    } catch (e: any) {
      console.error('Factory reset error:', e);
      toast.error('حدث خطأ أثناء عملية ضبط المصنع: ' + e.message);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <h2 className="text-2xl font-bold">الإعدادات</h2>

      <Tabs defaultValue="general" className="w-full">
        <TabsList className="w-full grid-cols-7" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)' }}>
          <TabsTrigger value="general">إعدادات المكتب</TabsTrigger>
          <TabsTrigger value="system">إعدادات عامة</TabsTrigger>
          <TabsTrigger value="appearance">المظهر</TabsTrigger>
          <TabsTrigger value="backup">الحفظ التلقائي</TabsTrigger>
          <TabsTrigger value="security">الأمان</TabsTrigger>
          <TabsTrigger value="visibility">الأقسام</TabsTrigger>
          <TabsTrigger value="subscription">الاشتراك</TabsTrigger>
        </TabsList>
        
        <TabsContent value="system" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>إعدادات عامة</CardTitle>
              <CardDescription>التحكم في إعدادات الضريبة والوقت والتاريخ للبرنامج</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-bold block mb-2">نسبة الضريبة المضافة (%)</label>
                  <Input 
                    type="number" 
                    min="0" 
                    max="100" 
                    value={form.taxRate !== undefined ? form.taxRate : 15}
                    onChange={e => setForm({...form, taxRate: parseFloat(e.target.value) || 0})}
                    className="max-w-[200px]"
                  />
                </div>
                
                <div className="pt-4 border-t border-border">
                  <h3 className="text-sm font-bold mb-4">إعدادات التاريخ والوقت</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 border border-border rounded-lg bg-muted/20">
                      <div>
                        <p className="font-semibold">تاريخ ووقت النظام تلقائي</p>
                        <p className="text-sm text-muted-foreground">استخدام تاريخ ووقت الجهاز الحالي</p>
                      </div>
                      <Switch 
                        checked={form.timeMode !== 'manual'}
                        onCheckedChange={checked => {
                          if (checked) {
                            setForm({...form, timeMode: 'auto', manualTimeOffset: 0});
                          } else {
                            setForm({...form, timeMode: 'manual'});
                          }
                        }}
                      />
                    </div>
                    {form.timeMode === 'manual' && (
                      <div className="flex gap-4 items-end bg-card p-4 rounded-lg border border-border">
                        <div className="flex-1">
                          <label className="text-sm font-bold block mb-2">ضبط الوقت والتاريخ يدوي</label>
                          <Input 
                            type="datetime-local" 
                            step="1"
                            value={
                              form.manualTimeOffset 
                                ? new Date(Date.now() + form.manualTimeOffset - (new Date().getTimezoneOffset() * 60000)).toISOString().slice(0, 19) 
                                : new Date(Date.now() - (new Date().getTimezoneOffset() * 60000)).toISOString().slice(0, 19)
                            }
                            onChange={e => {
                              const selected = new Date(e.target.value).getTime();
                              if (!isNaN(selected)) {
                                setForm({...form, manualTimeOffset: selected - Date.now()});
                              }
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-border">
                  <div className="flex justify-between items-center bg-card p-4 rounded-lg border border-border mt-4">
                    <div>
                      <h4 className="font-bold text-sm">إظهار أيقونة المساعدة</h4>
                      <p className="text-xs text-muted-foreground mt-1">عند تفعيل هذا الخيار ستظهر أيقونة المساعدة في التطبيق</p>
                    </div>
                    <Switch
                        checked={form.showHelpIcon !== false}
                        onCheckedChange={(checked) => setForm({ ...form, showHelpIcon: checked })}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="general" className="space-y-6 mt-6">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">     
                <CardTitle className="text-lg">شعار المؤسسة</CardTitle>    
                <div className="flex gap-2">
                    <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleLogoUpload}
                    accept="image/*"
                    className="hidden"
                    />
                    <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} className="gap-1">
                    <Upload size={16} /> رفع شعار
                    </Button>
                    {form.logoUrl && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => setForm({ ...form, logoUrl: undefined })} className="gap-1 text-destructive">      
                        <Trash2 size={16} /> مسح
                    </Button>
                    )}
                </div>
                </CardHeader>
                <CardContent>
                <div className="flex justify-center border-2 border-dashed rounded-lg p-6">
                    {form.logoUrl ? (
                    <img src={form.logoUrl} alt="Logo Preview" className="max-h-32 object-contain" />
                    ) : (
                    <div className="text-muted-foreground text-sm flex flex-col items-center">
                        <Upload size={32} className="mb-2 opacity-50" />
                        لم يتم اختيار شعار
                    </div>
                    )}
                </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader><CardTitle className="text-lg">بيانات المؤسسة</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">اسم المؤسسة (عربي)</label>
                    <Input value={form.companyName} onChange={e => setForm({ ...form, companyName: e.target.value })} />
                </div>
                <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">Company Name (EN)</label>
                    <Input value={form.companyNameEn} onChange={e => setForm({ ...form, companyNameEn: e.target.value })} dir="ltr" />
                </div>
                <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">البريد الإلكتروني (اختياري)</label>
                    <Input type="email" value={form.companyEmail || ''} onChange={e => setForm({ ...form, companyEmail: e.target.value })} dir="ltr" placeholder="example@company.com" />
                </div>
                <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">Email (EN - Optional)</label>
                    <Input type="email" value={form.companyEmailEn || ''} onChange={e => setForm({ ...form, companyEmailEn: e.target.value })} dir="ltr" placeholder="example@company.com" />
                </div>
                <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">رقم السجل التجاري</label>
                    <Input value={form.crNumber} onChange={e => setForm({ ...form, crNumber: e.target.value })} dir="ltr" placeholder="اختياري" />
                </div>
                <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">الرقم الضريبي</label>
                    <Input value={form.vatNumber} onChange={e => setForm({ ...form, vatNumber: e.target.value })} dir="ltr" placeholder="اختياري" />
                </div>
                </CardContent>
            </Card>

<div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-primary">بيانات المسؤولين</h3>
                <Button type="button" onClick={addManager} variant="outline" size="sm" className="gap-1 border-primary text-primary hover:bg-primary/10">
                  <PlusCircle size={16} /> إضافة مسؤول
                </Button>
              </div>
              
              {(form.managers || []).map((manager, index) => (
                <Card key={manager.id} className="relative overflow-hidden border-t-4 border-t-primary shadow-sm hover:shadow transition-all">
                  {index > 0 && (
                    <Button type="button" variant="ghost" size="icon" className="absolute top-2 left-2 h-8 w-8 z-10 text-destructive hover:bg-destructive/10" onClick={() => removeManager(manager.id)} title="حذف مسؤول">
                      <Trash2 size={16} />
                    </Button>
                  )}
                  <CardHeader className="pb-3 bg-muted/30">
                    <CardTitle className="text-base text-primary">المسؤول {index + 1}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-muted-foreground mb-1 block">اسم المسؤول (عربي)</label>
                        <Input value={manager.name} onChange={e => handleUpdateManager(manager.id, 'name', e.target.value)} />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground mb-1 block">Manager Name (EN)</label>
                        <Input value={manager.nameEn} onChange={e => handleUpdateManager(manager.id, 'nameEn', e.target.value)} dir="ltr" />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground mb-1 block">المسمى الوظيفي (عربي)</label>
                        <Input value={manager.title} onChange={e => handleUpdateManager(manager.id, 'title', e.target.value)} />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground mb-1 block">Title (EN)</label>
                        <Input value={manager.titleEn} onChange={e => handleUpdateManager(manager.id, 'titleEn', e.target.value)} dir="ltr" />
                      </div>
                    </div>

                    <div className="pt-4 mt-2 border-t border-border/50">
                      <div className="flex items-center justify-between mb-3">
                        <label className="text-sm font-bold text-muted-foreground">أرقام التواصل</label>
                        <Button type="button" variant="ghost" size="sm" onClick={() => addManagerPhone(manager.id)} className="h-8 text-xs text-primary hover:text-primary hover:bg-primary/10">
                          <PlusCircle size={14} className="mr-1" /> إضافة رقم
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {manager.phones.map((phone, pIdx) => (
                          <div key={pIdx} className="flex gap-2 items-center bg-muted/20 p-1 rounded-md border border-border/50">
                            <Input value={phone} onChange={e => updateManagerPhone(manager.id, pIdx, e.target.value)} dir="ltr" placeholder="رقم التواصل" className="h-9 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0" />
                            {manager.phones.length > 1 && (
                              <Button type="button" variant="ghost" size="icon" onClick={() => removeManagerPhone(manager.id, pIdx)} className="h-8 w-8 flex-shrink-0 text-destructive hover:bg-destructive/10">
                                <Trash2 size={14} />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

        </TabsContent>

        <TabsContent value="subscription" className="space-y-6 mt-6">
          <Card className="border-2 border-primary/20">
            <CardHeader className="bg-primary/5 pb-4 border-b border-primary/10">
              <CardTitle className="text-2xl font-bold flex items-center gap-2">
                <Zap className="text-primary w-6 h-6" />
                تفاصيل الاشتراك والرخصة
              </CardTitle>
              <CardDescription className="text-base text-muted-foreground mt-1">
                عرض حالة الترخيص الحالي وتاريخ الانتهاء
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              {subscriptionInfo ? (
                <div className="space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between bg-card p-6 rounded-2xl border-2 border-border shadow-sm">
                    <div className="space-y-2">
                      <p className="text-sm font-bold text-muted-foreground uppercase opacity-80">حالة الرخصة</p>
                      <div className="flex items-center gap-3">
                        <div className={`w-4 h-4 rounded-full animate-pulse ${subscriptionInfo.valid ? 'bg-green-500' : 'bg-red-500'}`}></div>
                        <h3 className="text-xl font-bold">
                          {subscriptionInfo.valid ? 'نشط وفعال' : 'غير فعال / منتهي'}
                        </h3>
                      </div>
                    </div>
                    {subscriptionInfo.message && (
                      <div className="mt-4 md:mt-0 text-left">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-primary/10 text-primary">
                          {subscriptionInfo.message}
                        </span>
                      </div>
                    )}
                  </div>

                  
                    {(subscriptionInfo.adminName || subscriptionInfo.clientPhone) && (
                      <div className="bg-card p-4 rounded-xl border border-border shadow-sm flex flex-col sm:flex-row gap-4 mt-4 text-right" dir="rtl">
                        <div className="flex-1">
                          <p className="text-xs text-muted-foreground mb-1">اسم العميل ورقم الاشتراك</p>
                          <p className="font-bold text-lg">{subscriptionInfo.adminName || 'غير مسجل'}</p>
                          {subscriptionInfo.clientPhone && <p className="font-mono text-primary text-sm mt-1">{subscriptionInfo.clientPhone}</p>}
                        </div>
                      </div>
                    )}
                    
                    {subscriptionInfo.valid && subscriptionInfo.type === 'lifetime' && (
                    <div className="bg-gradient-to-br from-yellow-400/20 to-orange-400/20 border-2 border-yellow-400/50 p-6 rounded-2xl flex items-center gap-4">
                      <div className="p-4 bg-yellow-400/20 rounded-full">
                        <Infinity className="w-10 h-10 text-yellow-600 dark:text-yellow-500" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-yellow-800 dark:text-yellow-400">ترخيص مدى الحياة</h3>
                        <p className="text-sm text-yellow-700/80 dark:text-yellow-400/80 mt-1">لا يوجد تاريخ انتهاء لهذا الاشتراك. تستمتع بكافة الميزات دائماً.</p>
                      </div>
                    </div>
                  )}

                  {subscriptionInfo.valid && subscriptionInfo.type === 'temporary' && subscriptionInfo.expiry && (
                    <div className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 border-2 border-blue-500/30 p-6 rounded-2xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div>
                        <h3 className="text-lg font-bold">تاريخ الانتهاء</h3>
                        <p className="text-2xl font-black mt-2 text-primary" dir="ltr">
                          {new Date(subscriptionInfo.expiry).toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </p>
                      </div>
                      <div className="text-left">
                         <div className="text-sm font-semibold text-muted-foreground uppercase mb-1">الوقت المتبقي</div>
                         <div className="text-lg font-bold text-rose-500">
                           {Math.ceil((subscriptionInfo.expiry - Date.now()) / (1000 * 60 * 60 * 24))} أيام
                         </div>
                      </div>
                    </div>
                  )}

                  {!subscriptionInfo.valid && subscriptionInfo.reason && (
                    <div className="bg-red-500/10 border-2 border-red-500/30 p-6 rounded-2xl">
                      <p className="text-red-600 font-bold flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5"/>
                        {subscriptionInfo.reason}
                      </p>
                    </div>
                  )}

                  {/* Manual Cloud Sync controls */}
                  {subscriptionInfo.valid && (
                    <div className="mt-8 pt-6 border-t border-border">
                      <h4 className="text-lg font-bold mb-4">المزامنة مع قاعدة بيانات (Supabase) للإيميل الخاص بك</h4>
                      <p className="text-sm text-muted-foreground mb-4">يتم حفظ نسخة احتياطية من جميع بياناتك بشكل آمن وخاص بإيميلك على (Supabase). يمكنك الدفع أو سحب البيانات في أي وقت.</p>
                      
                      <div className="flex flex-col sm:flex-row gap-4" dir="ltr">
                         <Button onClick={handleManualPull} variant="outline" className="flex-1 flex gap-2 h-12 text-blue-600 border-blue-200 hover:bg-blue-50">
                           <CloudDownload size={20} />
                           استعادة بيانات إيميلك من (Supabase)
                         </Button>
                         <Button onClick={handleManualPush} className="flex-1 flex gap-2 h-12 bg-blue-600 hover:bg-blue-700 text-white">
                           <CloudUpload size={20} />
                           مزامنة وحفظ في (Supabase)
                         </Button>
                      </div>
                    </div>
                  )}

                  {/* Software Update Section */}
                  <div className="mt-8 pt-6 border-t border-border">
                    <h4 className="text-lg font-bold mb-4 flex items-center gap-2">
                      <RotateCcw className="w-5 h-5 text-primary" />
                      تحديث البرنامج
                    </h4>
                    <p className="text-sm text-muted-foreground mb-4">
                      تحقق من وجود تحديثات جديدة للبرنامج لتنزيل أحدث الميزات والإصلاحات.
                    </p>
                    
                    <div className="flex flex-col sm:flex-row gap-4 items-center bg-card p-4 rounded-xl border border-border">
                      <div className="flex-1 text-sm font-medium">
                        {updateStatus.type === 'checking' && 'جاري التحقق...'}
                        {updateStatus.type === 'available' && 'تحديث جديد متاح!'}
                        {updateStatus.type === 'downloading' && `جاري التحميل... ${updateStatus.progress ? Math.round(updateStatus.progress.percent) : 0}%`}
                        {updateStatus.type === 'downloaded' && 'اكتمل التحميل، جاهز للتثبيت'}
                        {updateStatus.type === 'idle' && 'لم يتم التحقق مؤخراً'}
                        {updateStatus.type === 'not-available' && 'البرنامج محدث لآخر إصدار'}
                        {updateStatus.type === 'error' && <span className="text-red-500">حدث خطأ</span>}
                      </div>

                      {updateStatus.type === 'available' ? (
                        <Button type="button" onClick={handleDownloadUpdate} className="bg-primary hover:bg-primary/90 text-white w-full sm:w-auto">
                          تحميل التحديث
                        </Button>
                      ) : updateStatus.type === 'downloaded' ? (
                        <Button type="button" onClick={handleInstallUpdate} className="bg-green-600 hover:bg-green-700 text-white w-full sm:w-auto">
                          إعادة التشغيل وتثبيت
                        </Button>
                      ) : updateStatus.type === 'downloading' || updateStatus.type === 'checking' ? (
                        <Button type="button" disabled className="w-full sm:w-auto">
                          يرجى الانتظار...
                        </Button>
                      ) : (
                        <Button type="button" onClick={handleCheckUpdate} variant="outline" className="w-full sm:w-auto">
                          التحقق الآن
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-10 text-center text-muted-foreground">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                  جاري جلب تفاصيل الاشتراك...
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appearance" className="space-y-6 mt-6">
            {/* Theme Mode Section */}
            <div className="space-y-4">
                <div className="flex items-center gap-3 mb-6">
                    <Palette className="w-6 h-6 text-primary" />
                    <h3 className="text-2xl font-bold text-foreground">الثيم والمظهر</h3>
                </div>
                
                {/* Mode Selection */}
                <Card className="border-2 bg-card overflow-hidden shadow-sm">
                    <CardHeader className="bg-muted/30 dark:bg-muted/10 pb-4 border-b">
                        <CardTitle className="text-lg flex items-center gap-2">
                            <Sparkles className="w-5 h-5 text-primary" />
                            وضع العرض
                        </CardTitle>
                        <CardDescription>اختر بين الوضع الفاتح أو الداكن</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <div className="grid grid-cols-2 gap-4">
                            {/* Light Mode */}
                            <div
                                onClick={() => setForm({ ...form, themeMode: 'light' })}
                                className={`group relative p-6 rounded-2xl border-2 cursor-pointer transition-all duration-300 transform hover:scale-105 ${
                                    (form.themeMode || 'light') === 'light' 
                                        ? 'border-yellow-400 bg-gradient-to-br from-yellow-50/50 to-orange-50/50 shadow-lg shadow-yellow-400/20 dark:from-yellow-950/20 dark:to-orange-950/20' 
                                        : 'border-border bg-card hover:border-yellow-300'
                                }`}
                            >
                                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-yellow-400/0 to-orange-400/0 group-hover:from-yellow-400/5 group-hover:to-orange-400/5 transition-all"></div>
                                <div className="relative space-y-3">
                                    <div className="flex items-center justify-between">
                                        <Sun className="w-8 h-8 text-yellow-500 animate-pulse" />
                                        {(form.themeMode || 'light') === 'light' && <Check className="w-5 h-5 text-green-500 font-bold" />}
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-base">فاتح</h4>
                                        <p className="text-xs text-muted-foreground mt-1">واجهة نقية وواضحة</p>
                                    </div>
                                </div>
                            </div>

                            {/* Dark Mode */}
                            <div
                                onClick={() => setForm({ ...form, themeMode: 'dark' })}
                                className={`group relative p-6 rounded-2xl border-2 cursor-pointer transition-all duration-300 transform hover:scale-105 ${
                                    (form.themeMode || 'light') === 'dark' 
                                        ? 'border-slate-600 bg-gradient-to-br from-slate-900/50 to-slate-800/50 shadow-lg shadow-slate-600/20' 
                                        : 'border-border bg-card hover:border-slate-500'
                                }`}
                            >
                                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-slate-500/0 to-slate-600/0 group-hover:from-slate-500/5 group-hover:to-slate-600/5 transition-all"></div>
                                <div className="relative space-y-3">
                                    <div className="flex items-center justify-between">
                                        <Moon className="w-8 h-8 text-slate-400" />
                                        {(form.themeMode || 'light') === 'dark' && <Check className="w-5 h-5 text-green-500 font-bold" />}
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-base">داكن</h4>
                                        <p className="text-xs text-muted-foreground mt-1">واجهة مريحة في الليل</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Color Themes Section */}
            <div className="space-y-4">
                <div className="flex items-center gap-3 mb-6">
                    <Grid3x3 className="w-6 h-6 text-primary" />
                    <h3 className="text-2xl font-bold text-foreground">نظام الألوان</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Premium Gold Theme */}
                    <div
                        onClick={() => setForm({ ...form, colorTheme: 'gold' })}
                        className={`group relative p-6 rounded-2xl border-2 cursor-pointer transition-all duration-300 transform hover:scale-105 overflow-hidden ${
                            (form.colorTheme || 'blue') === 'gold' 
                                ? 'border-[hsl(43,74%,49%)] shadow-lg shadow-[hsl(43,74%,49%)]/30' 
                                : 'border-border hover:border-[hsl(43,74%,60%)]'
                        }`}
                    >
                        <div className="absolute inset-0 opacity-0 dark:opacity-10 bg-[hsl(43,74%,49%)] group-hover:opacity-[0.03] dark:group-hover:opacity-20 transition-all"></div>
                        <div className="relative space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[hsl(43,74%,49%)] to-[hsl(35,60%,40%)] shadow-lg"></div>
                                    <h4 className="font-bold text-lg">ذهبي فاخر</h4>
                                </div>
                                {(form.colorTheme || 'blue') === 'gold' && <Check className="w-5 h-5 text-green-500" />}
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                                <div className="w-full h-8 rounded-lg bg-[hsl(43,74%,49%)] shadow-md hover:shadow-lg transition-all" title="Primary"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(35,20%,90%)] dark:bg-[hsl(40,15%,20%)] shadow-md hover:shadow-lg transition-all" title="Secondary"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(40,20%,99%)] dark:bg-[hsl(40,15%,10%)] shadow-md hover:shadow-lg transition-all" title="Background"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(0,0%,100%)] dark:bg-[hsl(40,15%,12%)] shadow-md hover:shadow-lg transition-all" title="Card"></div>
                            </div>
                            <p className="text-xs text-muted-foreground">للمؤسسات الفاخرة والراقية والدافئة</p>
                        </div>
                    </div>

                    {/* Professional Blue Theme */}
                    <div
                        onClick={() => setForm({ ...form, colorTheme: 'blue' })}
                        className={`group relative p-6 rounded-2xl border-2 cursor-pointer transition-all duration-300 transform hover:scale-105 overflow-hidden ${
                            (form.colorTheme || 'blue') === 'blue' 
                                ? 'border-[hsl(214,32%,45%)] shadow-lg shadow-[hsl(214,32%,45%)]/30' 
                                : 'border-border hover:border-[hsl(214,32%,55%)]'
                        }`}
                    >
                        <div className="absolute inset-0 opacity-0 dark:opacity-10 bg-[hsl(214,32%,45%)] group-hover:opacity-[0.03] dark:group-hover:opacity-20 transition-all"></div>
                        <div className="relative space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[hsl(214,32%,45%)] to-[hsl(214,32%,35%)] shadow-lg"></div>
                                    <h4 className="font-bold text-lg">أزرق كلاسيكي</h4>
                                </div>
                                {(form.colorTheme || 'blue') === 'blue' && <Check className="w-5 h-5 text-green-500" />}
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                                <div className="w-full h-8 rounded-lg bg-[hsl(214,32%,45%)] shadow-md hover:shadow-lg transition-all" title="Primary"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(210,20%,92%)] dark:bg-[hsl(215,20%,20%)] shadow-md hover:shadow-lg transition-all" title="Secondary"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(210,20%,99%)] dark:bg-[hsl(220,25%,10%)] shadow-md hover:shadow-lg transition-all" title="Background"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(0,0%,100%)] dark:bg-[hsl(220,25%,13%)] shadow-md hover:shadow-lg transition-all" title="Card"></div>
                            </div>
                            <p className="text-xs text-muted-foreground">الثقة، الاحترافية، والهدوء الإداري</p>
                        </div>
                    </div>

                    {/* Modern Teal Theme */}
                    <div
                        onClick={() => setForm({ ...form, colorTheme: 'teal' })}
                        className={`group relative p-6 rounded-2xl border-2 cursor-pointer transition-all duration-300 transform hover:scale-105 overflow-hidden ${
                            (form.colorTheme || 'blue') === 'teal' 
                                ? 'border-[hsl(165,25%,40%)] shadow-lg shadow-[hsl(165,25%,40%)]/30' 
                                : 'border-border hover:border-[hsl(165,25%,50%)]'
                        }`}
                    >
                        <div className="absolute inset-0 opacity-0 dark:opacity-10 bg-[hsl(165,25%,40%)] group-hover:opacity-[0.03] dark:group-hover:opacity-20 transition-all"></div>
                        <div className="relative space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[hsl(165,25%,40%)] to-[hsl(165,25%,30%)] shadow-lg"></div>
                                    <h4 className="font-bold text-lg">أخضر مريمية</h4>
                                </div>
                                {(form.colorTheme || 'blue') === 'teal' && <Check className="w-5 h-5 text-green-500" />}
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                                <div className="w-full h-8 rounded-lg bg-[hsl(165,25%,40%)] shadow-md hover:shadow-lg transition-all" title="Primary"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(160,20%,90%)] dark:bg-[hsl(165,15%,20%)] shadow-md hover:shadow-lg transition-all" title="Secondary"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(160,20%,99%)] dark:bg-[hsl(165,25%,10%)] shadow-md hover:shadow-lg transition-all" title="Background"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(0,0%,100%)] dark:bg-[hsl(165,25%,13%)] shadow-md hover:shadow-lg transition-all" title="Card"></div>
                            </div>
                            <p className="text-xs text-muted-foreground">الطبيعة، الاسترخاء، والتوازن العصري</p>
                        </div>
                    </div>

                    {/* Elegant Purple Theme */}
                    <div
                        onClick={() => setForm({ ...form, colorTheme: 'purple' })}
                        className={`group relative p-6 rounded-2xl border-2 cursor-pointer transition-all duration-300 transform hover:scale-105 overflow-hidden ${
                            (form.colorTheme || 'blue') === 'purple' 
                                ? 'border-[hsl(270,20%,50%)] shadow-lg shadow-[hsl(270,20%,50%)]/30' 
                                : 'border-border hover:border-[hsl(270,20%,60%)]'
                        }`}
                    >
                        <div className="absolute inset-0 opacity-0 dark:opacity-10 bg-[hsl(270,20%,50%)] group-hover:opacity-[0.03] dark:group-hover:opacity-20 transition-all"></div>
                        <div className="relative space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[hsl(270,20%,50%)] to-[hsl(270,20%,40%)] shadow-lg"></div>
                                    <h4 className="font-bold text-lg">أرجواني ملكي</h4>
                                </div>
                                {(form.colorTheme || 'blue') === 'purple' && <Check className="w-5 h-5 text-green-500" />}
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                                <div className="w-full h-8 rounded-lg bg-[hsl(270,20%,50%)] shadow-md hover:shadow-lg transition-all" title="Primary"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(270,15%,92%)] dark:bg-[hsl(270,15%,20%)] shadow-md hover:shadow-lg transition-all" title="Secondary"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(270,15%,99%)] dark:bg-[hsl(270,20%,11%)] shadow-md hover:shadow-lg transition-all" title="Background"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(0,0%,100%)] dark:bg-[hsl(270,20%,14%)] shadow-md hover:shadow-lg transition-all" title="Card"></div>
                            </div>
                            <p className="text-xs text-muted-foreground">الفخامة، الحكمة، والإبداع الهادئ</p>
                        </div>
                    </div>

                    {/* Corporate Red Theme */}
                    <div
                        onClick={() => setForm({ ...form, colorTheme: 'red' })}
                        className={`group relative p-6 rounded-2xl border-2 cursor-pointer transition-all duration-300 transform hover:scale-105 overflow-hidden ${
                            (form.colorTheme || 'blue') === 'red' 
                                ? 'border-[hsl(15,35%,50%)] shadow-lg shadow-[hsl(15,35%,50%)]/30' 
                                : 'border-border hover:border-[hsl(15,35%,60%)]'
                        }`}
                    >
                        <div className="absolute inset-0 opacity-0 dark:opacity-10 bg-[hsl(15,35%,50%)] group-hover:opacity-[0.03] dark:group-hover:opacity-20 transition-all"></div>
                        <div className="relative space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[hsl(15,35%,50%)] to-[hsl(15,35%,40%)] shadow-lg"></div>
                                    <h4 className="font-bold text-lg">تيراكوتا دافئ</h4>
                                </div>
                                {(form.colorTheme || 'blue') === 'red' && <Check className="w-5 h-5 text-green-500" />}
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                                <div className="w-full h-8 rounded-lg bg-[hsl(15,35%,50%)] shadow-md hover:shadow-lg transition-all" title="Primary"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(15,20%,92%)] dark:bg-[hsl(15,15%,20%)] shadow-md hover:shadow-lg transition-all" title="Secondary"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(15,20%,99%)] dark:bg-[hsl(15,20%,11%)] shadow-md hover:shadow-lg transition-all" title="Background"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(0,0%,100%)] dark:bg-[hsl(15,20%,14%)] shadow-md hover:shadow-lg transition-all" title="Card"></div>
                            </div>
                            <p className="text-xs text-muted-foreground">الدفء، الضيافة، والكلاسيكية العريقة</p>
                        </div>
                    </div>

                    {/* Minimalist Slate Theme */}
                    <div
                        onClick={() => setForm({ ...form, colorTheme: 'gray' })}
                        className={`group relative p-6 rounded-2xl border-2 cursor-pointer transition-all duration-300 transform hover:scale-105 overflow-hidden ${
                            (form.colorTheme || 'blue') === 'gray' 
                                ? 'border-[hsl(220,15%,40%)] shadow-lg shadow-[hsl(220,15%,40%)]/30' 
                                : 'border-border hover:border-[hsl(220,15%,50%)]'
                        }`}
                    >
                        <div className="absolute inset-0 opacity-0 dark:opacity-10 bg-[hsl(220,15%,40%)] group-hover:opacity-[0.03] dark:group-hover:opacity-20 transition-all"></div>
                        <div className="relative space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[hsl(220,15%,40%)] to-[hsl(220,15%,30%)] shadow-lg"></div>
                                    <h4 className="font-bold text-lg">رمادي محايد</h4>
                                </div>
                                {(form.colorTheme || 'blue') === 'gray' && <Check className="w-5 h-5 text-green-500" />}
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                                <div className="w-full h-8 rounded-lg bg-[hsl(220,15%,40%)] shadow-md hover:shadow-lg transition-all" title="Primary"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(220,10%,92%)] dark:bg-[hsl(220,10%,20%)] shadow-md hover:shadow-lg transition-all" title="Secondary"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(0,0%,99%)] dark:bg-[hsl(220,15%,10%)] shadow-md hover:shadow-lg transition-all" title="Background"></div>
                                <div className="w-full h-8 rounded-lg bg-[hsl(0,0%,100%)] dark:bg-[hsl(220,15%,13%)] shadow-md hover:shadow-lg transition-all" title="Card"></div>
                            </div>
                            <p className="text-xs text-muted-foreground">البساطة، التركيز، والتصميم العصري المتقن</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Live Preview */}
            <Card className="border-2 bg-card overflow-hidden">
                <CardHeader className="bg-primary/5 pb-4">
                    <CardTitle className="text-lg flex items-center gap-2 text-primary">
                        <Zap className="w-5 h-5 text-primary" />
                        معاينة حية
                    </CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                    <div className={`p-8 rounded-2xl space-y-4 border transition-all ${
                        (form.themeMode || 'light') === 'dark' 
                            ? 'bg-card text-card-foreground border-border' 
                            : 'bg-white text-slate-800 border-slate-200 shadow-sm'
                    }`}>
                        <h4 className="text-xl font-bold">نموذج معاينة التطبيق</h4>
                        <p className="text-sm opacity-75">هذا هو المظهر الذي سيبدو عليه التطبيق</p>
                        <div className="flex flex-wrap gap-3 pt-4">
                            <button className={`px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1 ${
                                (form.colorTheme || 'blue') === 'gold' ? 'bg-yellow-500 text-black' :
                                (form.colorTheme || 'blue') === 'teal' ? 'bg-teal-600 text-white' :
                                (form.colorTheme || 'blue') === 'purple' ? 'bg-purple-600 text-white' :
                                (form.colorTheme || 'blue') === 'red' ? 'bg-red-600 text-white' :
                                (form.colorTheme || 'blue') === 'gray' ? 'bg-slate-700 text-white' :
                                'bg-blue-600 text-white'
                            }`}>
                                زر أساسي
                            </button>
                            <button className={`px-6 py-3 rounded-xl font-semibold border-2 transition-all transform hover:-translate-y-1 ${
                                (form.colorTheme || 'blue') === 'gold' ? 'border-yellow-500 bg-yellow-50/10 text-yellow-600' :
                                (form.colorTheme || 'blue') === 'teal' ? 'border-teal-600 bg-teal-50/10 text-teal-600' :
                                (form.colorTheme || 'blue') === 'purple' ? 'border-purple-600 bg-purple-50/10 text-purple-600' :
                                (form.colorTheme || 'blue') === 'red' ? 'border-red-600 bg-red-50/10 text-red-600' :
                                (form.colorTheme || 'blue') === 'gray' ? 'border-slate-600 bg-slate-50/10 text-slate-600' :
                                'border-blue-600 bg-blue-50/10 text-blue-600'
                            }`}>
                                زر ثانوي
                            </button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </TabsContent>

        <TabsContent value="backup" className="space-y-6 mt-6">
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">إعدادات الحفظ التلقائي والمسار</CardTitle>
                    <CardDescription>قم بضبط مسار ووقت أخذ النسخ الاحتياطية للبيانات. يفضل تحديد مجلد آمن.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-sm font-medium text-muted-foreground mb-1 block">جدولة النسخ الاحتياطي</label>
                            <Select 
                                value={form.backupSchedule || 'none'} 
                                onValueChange={(val: any) => setForm({ ...form, backupSchedule: val })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="اختر الجدولة" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">بدون جدولة</SelectItem>
                                    <SelectItem value="30-seconds">كل 30 ثانية</SelectItem>
                                    <SelectItem value="minute">كل دقيقة (للتجربة)</SelectItem>
                                    <SelectItem value="hour">كل ساعة</SelectItem>
                                    <SelectItem value="day">كل يوم</SelectItem>
                                    <SelectItem value="week">كل أسبوع</SelectItem>
                                    <SelectItem value="month">كل شهر</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-muted-foreground mb-1 block">مسار حفظ النسخ الاحتياطية (مجلد)</label>
                            <div className="flex gap-2">
                                <Input 
                                    value={form.backupPath || ''} 
                                    onChange={e => setForm({ ...form, backupPath: e.target.value })} 
                                    placeholder="مثال: C:\Backups أو D:\Terhal" 
                                    dir="ltr"
                                />
                                {isElectron && (
                                    <Button 
                                        type="button" 
                                        variant="outline" 
                                        onClick={async () => {
                                            const { ipcRenderer } = window.require('electron');
                                            const folderPath = await ipcRenderer.invoke('select-folder');
                                            if (folderPath) {
                                                setForm({ ...form, backupPath: folderPath });
                                            }
                                        }}
                                        className="whitespace-nowrap px-4"
                                    >
                                        اختر مسار
                                    </Button>
                                )}
                            </div>
                            {!isElectron && (
                                <p className="text-xs text-muted-foreground mt-1">تلميح: الحفظ التلقائي للمسار يعمل فقط في تطبيق سطح المكتب.</p>
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">إدارة النسخ الاحتياطية (قاعدة البيانات)</CardTitle>
                    <CardDescription>يمكنك أخذ نسخة احتياطية لقاعدة البيانات الآن أو استعادتها من ملف محفوظ مسبقاً.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col sm:flex-row gap-4">
                    <Button type="button" onClick={handleManualBackup} className="flex-1 gap-2 border-primary bg-primary/10 text-primary hover:bg-primary/20" variant="outline">
                        <Save size={18} />
                        حفظ نسخة احتياطية الآن
                    </Button>
                    
                    <Button type="button" onClick={handleRestore} className="flex-1 gap-2" variant="outline">
                        <FolderOpen size={18} />
                        استعادة بيانات من ملف
                    </Button>
                </CardContent>
            </Card>

            <Card className="border-destructive/50">
                <CardHeader>
                    <CardTitle className="text-lg text-destructive">منطقة الخطر</CardTitle>
                    <CardDescription>إجراءات لا يمكن التراجع عنها!</CardDescription>
                </CardHeader>
                <CardContent>
                    <Button type="button" onClick={handleDeleteAll} variant="destructive" className="w-full sm:w-auto gap-2">
                        <AlertTriangle size={18} />
                        حذف جميع البيانات بالكامل (فورمات)
                    </Button>
                </CardContent>
            </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-6 mt-6">
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">تغيير كلمة المرور</CardTitle>
                    <CardDescription>قم بتحديث كلمة مرور التطبيق الخاصة بك للوصول الآمن.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-sm font-medium text-muted-foreground mb-1 block">كلمة المرور القديمة</label>
                            <Input type="password" value={oldPassword} onChange={e => setOldPassword(e.target.value)} dir="ltr" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-sm font-medium text-muted-foreground mb-1 block">كلمة المرور الجديدة</label>
                            <Input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} dir="ltr" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-muted-foreground mb-1 block">تأكيد كلمة المرور الجديدة</label>
                            <Input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} dir="ltr" />
                        </div>
                    </div>
                    {(settings.appPassword || settings.adminPassword) && (
                        <p className="text-xs text-muted-foreground">اترك الحقول فارغة إذا كنت لا ترغب بتغيير كلمة المرور.</p>
                    )}
                </CardContent>
            </Card>
        

        
            
        

          
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">إعدادات مساعد المدير</CardTitle>
                    <CardDescription>إنشاء نظام لمساعد المدير، وتحديد أقسام معينة، وكلمة مرور مساعد المدير.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-4">
                        <h3 className="text-md font-medium border-b pb-2">كلمة مرور مساعد المدير</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-sm font-medium text-muted-foreground mb-1 block">كلمة السر الخاصة بالمدير</label>
                                <Input type="password" value={cashierManagerPassword} onChange={e => setCashierManagerPassword(e.target.value)} dir="ltr" />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-sm font-medium text-muted-foreground mb-1 block">إنشاء كلمة سر جديدة</label>
                                <Input type="password" value={cashierNewPassword} onChange={e => setCashierNewPassword(e.target.value)} dir="ltr" />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-muted-foreground mb-1 block">تأكيد كلمة السر</label>
                                <Input type="password" value={cashierConfirmPassword} onChange={e => setCashierConfirmPassword(e.target.value)} dir="ltr" />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h3 className="text-md font-medium border-b pb-2">إظهار أقسام معينة لمساعد المدير</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {[
                                { id: 'dashboard', label: 'لوحة التحكم' },
                                { id: 'new-booking', label: 'حجز جديد' },
                                { id: 'confirmed', label: 'الحجوزات' },
                                { id: 'receipts', label: 'سندات القبض' },
                                { id: 'clients', label: 'العملاء' },
                                { id: 'new-supplier-booking', label: 'حجز مورد جديد' },
                                { id: 'supplier-bookings', label: 'حجوزات الموردين' },
                              { id: 'supplier-payments-log', label: 'دفعات الموردين' },
                              { id: 'room-allocation-log', label: 'تخصيص الغرف' },
                                { id: 'suppliers', label: 'موردون الحجوزات' },
                                { id: 'reports', label: 'التقارير' },
                                { id: 'audit-log', label: 'سجل النشاط' },
                                { id: 'settings', label: 'الإعدادات' }
                            ].map(section => (
                                <div key={section.id} className="flex items-center justify-between p-4 border rounded-lg">
                                    <label className="text-sm font-medium">{section.label}</label>
                                    <Switch
                                        checked={form.cashierSectionVisibility?.[section.id] !== false}
                                        onCheckedChange={(checked) => setForm({
                                            ...form,
                                            cashierSectionVisibility: {
                                                ...(form.cashierSectionVisibility || {}),
                                                [section.id]: checked
                                            }
                                        })}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                </CardContent>
            </Card>
        </TabsContent>

          <TabsContent value="visibility" className="space-y-6 mt-6">
            {/* Layout Mode Toggle */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                        <Rows3 className="w-5 h-5 text-primary" />
                        وضع عرض الأقسام
                    </CardTitle>
                    <CardDescription>اختر طريقة عرض الأقسام في القائمة الجانبية: عمودي (كلاسيكي) أو أفقي (مضغوط).</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                        <div
                            onClick={() => setForm({ ...form, sectionLayoutMode: 'vertical' })}
                            className={`group relative p-5 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                                (form.sectionLayoutMode || 'vertical') === 'vertical'
                                    ? 'border-primary bg-primary/5 shadow-md'
                                    : 'border-border hover:border-primary/40'
                            }`}
                        >
                            <div className="flex flex-col items-center gap-3">
                                <Rows3 className={`w-8 h-8 ${(form.sectionLayoutMode || 'vertical') === 'vertical' ? 'text-primary' : 'text-muted-foreground'}`} />
                                <div className="text-center">
                                    <h4 className="font-bold text-sm">عمودي</h4>
                                    <p className="text-xs text-muted-foreground mt-1">العرض الكلاسيكي للقائمة</p>
                                </div>
                            </div>
                            {(form.sectionLayoutMode || 'vertical') === 'vertical' && (
                                <Check className="absolute top-2 left-2 w-4 h-4 text-primary" />
                            )}
                        </div>
                        <div
                            onClick={() => setForm({ ...form, sectionLayoutMode: 'horizontal' })}
                            className={`group relative p-5 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                                form.sectionLayoutMode === 'horizontal'
                                    ? 'border-primary bg-primary/5 shadow-md'
                                    : 'border-border hover:border-primary/40'
                            }`}
                        >
                            <div className="flex flex-col items-center gap-3">
                                <Columns3 className={`w-8 h-8 ${form.sectionLayoutMode === 'horizontal' ? 'text-primary' : 'text-muted-foreground'}`} />
                                <div className="text-center">
                                    <h4 className="font-bold text-sm">أفقي</h4>
                                    <p className="text-xs text-muted-foreground mt-1">عرض مضغوط على شكل شبكة</p>
                                </div>
                            </div>
                            {form.sectionLayoutMode === 'horizontal' && (
                                <Check className="absolute top-2 left-2 w-4 h-4 text-primary" />
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Section Ordering */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <ArrowUpDown className="w-5 h-5 text-primary" />
                                ترتيب الأقسام
                            </CardTitle>
                            <CardDescription>رتب الأقسام حسب رغبتك باستخدام أزرار الرفع والخفض.</CardDescription>
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="gap-1 text-xs"
                            onClick={() => {
                                const defaultOrder = ['dashboard','new-booking','confirmed','receipts','clients','new-supplier-booking','supplier-bookings','supplier-payments-log','room-allocation-log','suppliers','reports','audit-log','settings'];
                                setForm({ ...form, sectionOrder: defaultOrder });
                            }}
                        >
                            <RotateCcw size={14} />
                            استعادة الافتراضي
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {(() => {
                        const allSections = [
                            { id: 'dashboard', label: 'لوحة التحكم' },
                            { id: 'new-booking', label: 'حجز جديد' },
                            { id: 'confirmed', label: 'الحجوزات' },
                            { id: 'receipts', label: 'سندات القبض' },
                            { id: 'clients', label: 'العملاء' },
                            { id: 'new-supplier-booking', label: 'حجز مورد جديد' },
                            { id: 'supplier-bookings', label: 'حجوزات الموردين' },
                            { id: 'supplier-payments-log', label: 'دفعات الموردين' },
                            { id: 'room-allocation-log', label: 'تخصيص الغرف' },
                            { id: 'suppliers', label: 'موردون الحجوزات' },
                            { id: 'reports', label: 'التقارير' },
                            { id: 'audit-log', label: 'سجل النشاط' },
                            { id: 'settings', label: 'الإعدادات' }
                        ];
                        const defaultOrder = allSections.map(s => s.id);
                        const currentOrder = form.sectionOrder && form.sectionOrder.length > 0 ? form.sectionOrder : defaultOrder;
                        const sectionMap = new Map(allSections.map(s => [s.id, s.label]));
                        const fullOrder = [...currentOrder];
                        for (const id of defaultOrder) {
                            if (!fullOrder.includes(id)) fullOrder.push(id);
                        }
                        const moveSection = (index: number, direction: 'up' | 'down') => {
                            const newOrder = [...fullOrder];
                            const targetIndex = direction === 'up' ? index - 1 : index + 1;
                            if (targetIndex < 0 || targetIndex >= newOrder.length) return;
                            [newOrder[index], newOrder[targetIndex]] = [newOrder[targetIndex], newOrder[index]];
                            setForm({ ...form, sectionOrder: newOrder });
                        };

                        const handleDragStart = (index: number) => {
                            setDraggedSectionIndex(index);
                        };
                        const handleDragOver = (e: React.DragEvent, index: number) => {
                            e.preventDefault();
                            if (draggedSectionIndex === null || draggedSectionIndex === index) return;
                            const newOrder = [...fullOrder];
                            const draggedItem = newOrder[draggedSectionIndex];
                            newOrder.splice(draggedSectionIndex, 1);
                            newOrder.splice(index, 0, draggedItem);
                            setDraggedSectionIndex(index);
                            setForm({ ...form, sectionOrder: newOrder });
                        };
                        const handleDragEnd = () => setDraggedSectionIndex(null);

                        return (
                            <div className="space-y-1">
                                {fullOrder.map((sectionId, index) => {
                                    const label = sectionMap.get(sectionId) || sectionId;
                                    const isHidden = form.sectionVisibility?.[sectionId] === false;
                                    const isDragging = draggedSectionIndex === index;
                                    return (
                                        <div
                                            key={sectionId}
                                            draggable
                                            onDragStart={() => handleDragStart(index)}
                                            onDragOver={(e) => handleDragOver(e, index)}
                                            onDragEnd={handleDragEnd}
                                            className={`flex items-center gap-3 p-3 rounded-lg border transition-all cursor-grab active:cursor-grabbing ${
                                                isHidden ? 'bg-muted/30 border-dashed opacity-50' : 'bg-card border-border hover:border-primary/30'
                                            } ${isDragging ? 'opacity-30 border-primary border-dashed shadow-inner' : ''}`}
                                        >
                                            <span className="text-xs text-muted-foreground w-6 text-center font-mono">{index + 1}</span>
                                            <span className="flex-1 text-sm font-medium">{label}</span>
                                            {isHidden && (
                                                <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded">مخفي</span>
                                            )}
                                            <div className="flex gap-1">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-7 w-7"
                                                    disabled={index === 0}
                                                    onClick={() => moveSection(index, 'up')}
                                                    title="رفع"
                                                >
                                                    <ChevronUp size={16} />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-7 w-7"
                                                    disabled={index === fullOrder.length - 1}
                                                    onClick={() => moveSection(index, 'down')}
                                                    title="خفض"
                                                >
                                                    <ChevronDown size={16} />
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        );
                    })()}
                </CardContent>
            </Card>

            {/* Show/Hide Sections */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">إظهار/إخفاء الأقسام</CardTitle>
                    <CardDescription>اختر الأقسام التي تود عرضها في القائمة الجانبية.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                            { id: 'dashboard', label: 'لوحة التحكم' },
                            { id: 'new-booking', label: 'حجز جديد' },
                            { id: 'confirmed', label: 'الحجوزات' },
                            { id: 'receipts', label: 'سندات القبض' },
                            { id: 'clients', label: 'العملاء' },
                            { id: 'new-supplier-booking', label: 'حجز مورد جديد' },
                            { id: 'supplier-bookings', label: 'حجوزات الموردين' },
                            { id: 'supplier-payments-log', label: 'دفعات الموردين' },
                            { id: 'room-allocation-log', label: 'تخصيص الغرف' },
                            { id: 'suppliers', label: 'موردون الحجوزات' },
                            { id: 'reports', label: 'التقارير' },
                            { id: 'audit-log', label: 'سجل النشاط' },
                            { id: 'settings', label: 'الإعدادات' }
                        ].map(section => (
                            <div key={section.id} className="flex items-center justify-between p-4 border rounded-lg">
                                <label className="text-sm font-medium">{section.label}</label>
                                <Switch 
                                    checked={form.sectionVisibility?.[section.id] !== false}
                                    onCheckedChange={(checked) => setForm({ 
                                        ...form, 
                                        sectionVisibility: { 
                                            ...(form.sectionVisibility || {}), 
                                            [section.id]: checked 
                                        } 
                                    })}
                                />
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>

      <Button type="submit" className="w-full py-6 text-lg font-bold">حفظ الإعدادات</Button>
      <PasswordPromptDialog 
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onSuccess={performDeleteAll}
        title="تحذير خطير: سيتم حذف جميع البيانات بشكل نهائي"
        description="للتأكيد، يرجى إدخال كلمة مرور المدير:"
      />
    </form>
  );
};

export default SettingsSection;
