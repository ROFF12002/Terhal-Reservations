import React, { useState, useEffect } from 'react';
import { Building2, Lock, ArrowRight, CheckCircle, Upload, CloudDownload } from 'lucide-react';
import { BackupService } from '@/lib/backupService';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabaseClient';
import { pullFromCloud } from '@/lib/syncEngine';

/**
 * FirstRunSetup - شاشة الإعداد الأول للتطبيق
 * تُعرض عند أول تشغيل التطبيق
 * 
 * الخطوات:
 * 1. شاشة ترحيب
 * 2. شاشة إعداد كلمة المرور (بدون اسم مستخدم)
 * 3. شاشة معلومات الشركة (بدون بريد إلكتروني)
 * 4. شاشة الانتهاء
 */
const FirstRunSetup: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [step, setStep] = useState<'welcome' | 'password' | 'company' | 'complete'>('welcome');
  const [passwordData, setPasswordData] = useState({
    password: '',
    confirmPassword: ''
  });
  const [companyData, setCompanyData] = useState({
    companyName: '',
    managerName: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [passwordsMatch, setPasswordsMatch] = useState(true);
  const [hasCloudSync, setHasCloudSync] = useState(false);
  const [checkingSync, setCheckingSync] = useState(true);

  useEffect(() => {
    const checkCloudData = async () => {
      if (!navigator.onLine) {
        setCheckingSync(false);
        return;
      }
      const email = localStorage.getItem('user_email');
      if (!email) {
        setCheckingSync(false);
        return;
      }
      try {
        const { data, error } = await supabase
          .from('encrypted_bookings')
          .select('id')
          .eq('email', email)
          .maybeSingle();
        
        if (data) {
          setHasCloudSync(true);
        }
      } catch (err) {
        console.error('Error checking cloud sync:', err);
      } finally {
        setCheckingSync(false);
      }
    };
    
    checkCloudData();
  }, []);

  const handleRestoreFromSync = async () => {
    setLoading(true);
    toast('جاري استعادة البيانات من السحابة...');
    try {
      await pullFromCloud();
      
      const isElectron = typeof window !== 'undefined' && 'require' in window;
      if (isElectron) {
        const settingsRaw = localStorage.getItem('terhal_settings');
        if (settingsRaw) {
          const settings = JSON.parse(settingsRaw);
          const { ipcRenderer } = (window as any).require('electron');
          await ipcRenderer.invoke('db-save-settings', settings);
          await ipcRenderer.invoke('mark-setup-complete');
        }
      }
      
      toast.success('تمت الاستعادة بنجاح، سيتم إنهاء الإعداد وإعادة التشغيل.');
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'فشل استعادة البيانات');
      setLoading(false);
    }
  };

  // التحقق من توافق كلمات المرور
  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newPassword = e.target.value;
    setPasswordData(prev => ({
      ...prev,
      password: newPassword
    }));
    if (passwordData.confirmPassword) {
      setPasswordsMatch(newPassword === passwordData.confirmPassword);
    }
  };

  const handleConfirmPasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const confirmPass = e.target.value;
    setPasswordData(prev => ({
      ...prev,
      confirmPassword: confirmPass
    }));
    setPasswordsMatch(passwordData.password === confirmPass);
  };

  const handleRestoreBackup = async () => {
    try {
      const isElectron = typeof window !== 'undefined' && 'require' in window;
      if (isElectron) {
        const { ipcRenderer } = (window as any).require('electron');
        const filePath = await ipcRenderer.invoke('select-backup-file');
        if (filePath) {
          setLoading(true);
          toast('جاري استعادة النسخة الاحتياطية...');
          const response = await BackupService.restore(filePath, true);
          if (response.success) {
            toast.success('تمت الاستعادة بنجاح، سيتم إعادة تشغيل التطبيق.');
          } else {
            setError(response.error || 'حدث خطأ أثناء الاستعادة');
            setLoading(false);
          }
        }
      } else {
        toast.error('هذه الميزة متاحة فقط من خلال التطبيق المكتبي');
      }
    } catch (err: any) {
      setError(err.message || 'فشل استعادة النسخة الاحتياطية');
      setLoading(false);
    }
  };

  // معالجة الخطوة التالية
  const handleNextStep = async () => {
    setError('');

    if (step === 'welcome') {
      setStep('password');
    } else if (step === 'password') {
      // التحقق من كلمة المرور
      if (!passwordData.password) {
        setError('يرجى إدخال كلمة المرور');
        return;
      }
      if (passwordData.password.length < 6) {
        setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
        return;
      }
      if (!passwordsMatch) {
        setError('كلمات المرور غير متطابقة');
        return;
      }

      setStep('company');
    } else if (step === 'company') {
      // التحقق من بيانات الشركة
      if (!companyData.companyName.trim()) {
        setError('يرجى إدخال اسم الشركة');
        return;
      }

      // حفظ بيانات الشركة وإكمال الإعداد
      try {
        setLoading(true);
        const settings = {
          companyName: companyData.companyName,
          managerName: companyData.managerName || '',
          companyNameEn: '',
          managerNameEn: '',
          crNumber: '',
          vatNumber: '',
          managerTitle: '',
          managerTitleEn: '',
          phone1: '',
          phone2: '',
          additionalPhones: [],
          logoUrl: '',
          sectionVisibility: {
            dashboard: true,
            'new-booking': true,
            confirmed: true,
            receipts: true,
            clients: true,
            'new-supplier-booking': true,
            'supplier-bookings': true,
            suppliers: true,
            reports: true,
            'audit-log': true,
            settings: true
          },
          cashierSectionVisibility: {
            dashboard: false,
            'new-booking': false,
            confirmed: false,
            receipts: true,
            clients: true,
            'new-supplier-booking': false,
            'supplier-bookings': false,
            suppliers: false,
            reports: false,
            'audit-log': false,
            settings: false
          },
          adminPassword: passwordData.password, // حفظ كلمة المرور
          setupCompletedAt: new Date().toISOString()
        };

        // حفظ الإعدادات في localStorage أولاً (لاستخدام التطبيق الفوري)
        localStorage.setItem('terhal_settings', JSON.stringify(settings));

        // حفظ الإعدادات في قاعدة البيانات أيضاً (للنسخ الاحتياطية)
        const isElectron = typeof window !== 'undefined' && 'require' in window;
        if (isElectron) {
          const { ipcRenderer } = (window as any).require('electron');
          await ipcRenderer.invoke('db-save-settings', settings);

          // إشارة إلى FactoryManager بأن الإعداد أول مكتمل
          await ipcRenderer.invoke('mark-setup-complete');
        }

        setStep('complete');
        
        // الانتظار قليلاً ثم الانتقال إلى الواجهة الرئيسية
        setTimeout(() => {
          onComplete();
        }, 2000);
      } catch (err: any) {
        setError('فشل حفظ الإعدادات: ' + err.message);
      } finally {
        setLoading(false);
      }
    }
  };

  // شاشة الترحيب
  if (step === 'welcome') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full text-center">
          <div className="mb-6">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
              <Building2 className="w-8 h-8 text-blue-600" />
            </div>
          </div>

          <h1 className="text-3xl font-bold text-gray-900 mb-2">مرحباً بك</h1>
          <h2 className="text-xl font-semibold text-gray-700 mb-4">نظام حجوزات الترفيه الشامل</h2>

          <p className="text-gray-600 mb-8">
            سيساعدك معالج الإعداد هذا في تهيئة التطبيق لأول مرة. يستغرق الأمر بضع دقائق فقط.
          </p>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="space-y-3">
            <button
              onClick={handleNextStep}
              disabled={loading || checkingSync}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              ابدأ الإعداد
              <ArrowRight className="w-5 h-5" />
            </button>
            
            <button
                onClick={handleRestoreFromSync}
                disabled={loading || checkingSync || !hasCloudSync}
                className="w-full bg-green-50 hover:bg-green-100 text-green-700 border border-green-300 font-semibold py-3 px-6 rounded-lg transition flex flex-col items-center justify-center gap-1 disabled:opacity-50 h-auto"
              >
                <div className="flex items-center justify-center gap-2">
                  <span>{checkingSync ? 'جاري فحص السحابة (Supabase)...' : (hasCloudSync ? 'استعادة بيانات هذا الإيميل من (Supabase)' : 'لا توجد بيانات محفوظة مسبقا في (Supabase)')}</span>
                  <CloudDownload className="w-5 h-5 ml-1" />
                </div>
                <span className="text-xs font-normal opacity-80">(نسخة خاصة ومشفرة ومربوطة بالإيميل حصرياً)</span>
              </button>

            <button
              onClick={handleRestoreBackup}
              disabled={loading || checkingSync}
              className="w-full bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 font-semibold py-3 px-6 rounded-lg transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              استعادة من نسخة احتياطية
              <Upload className="w-5 h-5 ml-2" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // شاشة إعداد كلمة المرور (بدون اسم مستخدم)
  if (step === 'password') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full">
          <div className="mb-6">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="w-6 h-6 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">
              إعداد كلمة المرور
            </h2>
            <p className="text-sm text-gray-600 text-center">
              أنشئ كلمة مرور قوية لحماية نظام الحجوزات
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                كلمة المرور الجديدة
              </label>
              <input
                type="password"
                value={passwordData.password}
                onChange={handlePasswordChange}
                placeholder="أدخل كلمة مرور قوية"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                تأكيد كلمة المرور
              </label>
              <input
                type="password"
                value={passwordData.confirmPassword}
                onChange={handleConfirmPasswordChange}
                placeholder="أعد إدخال كلمة المرور"
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none ${
                  !passwordsMatch && passwordData.confirmPassword ? 'border-red-300' : 'border-gray-300'
                }`}
                disabled={loading}
              />
              {!passwordsMatch && passwordData.confirmPassword && (
                <p className="mt-1 text-xs text-red-600">كلمات المرور غير متطابقة</p>
              )}
            </div>
          </div>

          <button
            onClick={handleNextStep}
            disabled={loading || !passwordsMatch}
            className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            التالي
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  // شاشة معلومات الشركة (بدون بريد إلكتروني)
  if (step === 'company') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full">
          <div className="mb-6">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-6 h-6 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">
              معلومات الشركة
            </h2>
            <p className="text-sm text-gray-600 text-center">
              أكمل معلومات شركتك / مؤسستك
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                اسم الشركة / المؤسسة *
              </label>
              <input
                type="text"
                value={companyData.companyName}
                onChange={(e) => setCompanyData(prev => ({ ...prev, companyName: e.target.value }))}
                placeholder="اسم شركتك"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                اسم المسؤول (اختياري)
              </label>
              <input
                type="text"
                value={companyData.managerName}
                onChange={(e) => setCompanyData(prev => ({ ...prev, managerName: e.target.value }))}
                placeholder="اسم المسؤول"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                disabled={loading}
              />
            </div>
          </div>

          <button
            onClick={handleNextStep}
            disabled={loading}
            className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? 'جاري الحفظ...' : 'إكمال الإعداد'}
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  // شاشة الانتهاء
  if (step === 'complete') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-600 to-green-800 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full text-center">
          <div className="mb-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            تم الإعداد بنجاح! 🎉
          </h2>

          <p className="text-gray-600 mb-6">
            التطبيق جاهز الآن للاستخدام. يتم تحميل واجهتك الآن...
          </p>

          <div className="flex justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default FirstRunSetup;
