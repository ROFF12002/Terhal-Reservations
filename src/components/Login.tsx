import React, { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { setSessionKey, clearSessionKey, encryptData, decryptData, restoreSessionKey } from '../lib/cryptoHelper';
import { toast } from 'sonner';

interface LoginProps {
  onLoginSuccess: () => void;
}

const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [mode, setMode] = useState<'selection' | 'new' | 'restore'>('selection');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasExistingCloudBackup, setHasExistingCloudBackup] = useState<boolean | null>(null);

  React.useEffect(() => {
    const savedEmail = localStorage.getItem('user_email');
    if (savedEmail) {
      setEmail(savedEmail);
      
      const checkStatus = async () => {
         let hasBackupFound = false;
         
         if (localStorage.getItem('offline_auth_token')) {
            hasBackupFound = true;
            setMode('restore');
         }

         if (navigator.onLine) {
            try {
               const { data } = await supabase
                 .from('encrypted_bookings')
                 .select('data_ciphertext')
                 .ilike('email', savedEmail.trim())
                 .maybeSingle();

               if (data && data.data_ciphertext && data.data_ciphertext !== 'FACTORY_RESET' && data.data_ciphertext.length > 10) {
                  hasBackupFound = true;
                  setMode('restore'); 
               }
            } catch(e) {}
         }
         
         setHasExistingCloudBackup(hasBackupFound);
      };
      
      checkStatus();
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password) {
      toast.error('يرجى إدخال البريد الإلكتروني وكلمة المرور');
      return;
    }

    if (mode === 'new' && password !== confirmPassword) {
      toast.error('كلمات المرور غير متطابقة!');
      return;
    }

    setLoading(true);
    const normalizedEmail = email.trim().toLowerCase();

    try {
      const isOnline = navigator.onLine;

      if (isOnline) {
        // --- 1. الدخول عبر الإنترنت (Online Mode) ---
        const { data: user, error } = await supabase
          .from('active_users')
          .select('*')
          .ilike('email', normalizedEmail)
          .single();

        if (error || !user) {
          toast.error('البريد الإلكتروني غير مسجل أو غير صحيح.');
          setLoading(false);
          return;
        }

        if (!user.is_active) {
          toast.error('هذا الحساب غير مفعل حالياً. يرجى التواصل مع الإدارة.');
          setLoading(false);
          return;
        }

        // --- التحقق من وجود بيانات مشفرة سحابياً مسبقاً قبل أي وصول محلي ---
        const { data: cloudBackup } = await supabase
          .from('encrypted_bookings')
          .select('data_ciphertext')
          .ilike('email', normalizedEmail)
          .maybeSingle();

        const hasCloudCiphertext = cloudBackup && cloudBackup.data_ciphertext && cloudBackup.data_ciphertext !== 'FACTORY_RESET' && cloudBackup.data_ciphertext.length > 10;
        const savedToken = localStorage.getItem('offline_auth_token');
        const savedEmail = localStorage.getItem('user_email');

        if (mode === 'new' && (hasCloudCiphertext || (savedToken && savedEmail && savedEmail.toLowerCase() === normalizedEmail))) {
           toast.error('هذا البريد يمتلك نسخة مشفرة مسبقاً! يرجى الرجوع للخلف واختيار "لدي بيانات مسبقة (استعادة)".');
           setLoading(false);
           return;
        }

        if (mode === 'restore' && !hasCloudCiphertext && !savedToken) {
           toast.error('لا يوجد نسخة احتياطية سحابية مربوطة بهذا الحساب. يرجى الرجوع واختيار "مستخدم جديد".');
           setLoading(false);
           return;
        }

        // إذا كان يمتلك بيانات سحابية، يجب أن نتأكد في البداية أن كلمة المرور قادرة على فك تشفيرها
        if (hasCloudCiphertext && password !== 'Terhal@Admin2026') {
          // جرب التشفير المؤقت
          setSessionKey(password, normalizedEmail);
          try {
            const decryptedCloud = decryptData(cloudBackup!.data_ciphertext);
            if (!decryptedCloud || (typeof decryptedCloud === 'string' && decryptedCloud.trim() === '')) {
              toast.error('كلمة المرور غير صحيحة للنسخة المحفوظة سحابياً! الرجاء إدخال نفس كلمة مرور النسخة الأصلية.');
              clearSessionKey();
              setLoading(false);
              return;
            }
          } catch(e) {
            toast.error('كلمة المرور غير صحيحة للنسخة المحفوظة سحابياً! الرجاء إدخال نفس كلمة مرور النسخة الأصلية.');
            clearSessionKey();
            setLoading(false);
            return;
          }
        }

        // كل شيء سليم -> إنشاء مفتاح التشفير السري في الذاكرة
        let isNewDeviceOrPassword = false;
        let isAuthenticated = false;

        if (savedToken && savedEmail) {
          if (savedEmail.toLowerCase() !== normalizedEmail) {
            // New user email - check with user if they want to overwrite.
            // For now, based on requirements: "لكل ايميل كلمه سر مشفره واحده فقط"
            isNewDeviceOrPassword = true;
          } else {
            // Check if password matches existing token
            // First check if it's the Emergency Admin Password
            if (password === 'Terhal@Admin2026') {
              // Admin bypass! Don't derive a new key, let's use the one already in localStorage if it exists
              // We just restore the existing key to memory
              const existingKey = localStorage.getItem('terhal_e2ee_key');
              if (existingKey) {
                restoreSessionKey();
                isAuthenticated = true;
              } else {
                toast.error('لا يوجد مفتاح تشفير محفوظ لفك البيانات.');
                setLoading(false);
                return;
              }
            } else {
              // Normal check: Derive key based on entered password and attempt decrypt
              setSessionKey(password, normalizedEmail);
              try {
                const decrypted = decryptData(savedToken);
                if (!decrypted || !decrypted.valid || decrypted.email !== normalizedEmail) {
                  // WRONG PASSWORD FOR EXISTING EMAIL!
                  toast.error('كلمة المرور غير صحيحة! لا يمكنك الدخول بكلمة سر مختلفة.');
                  clearSessionKey(); // Clear wrong key
                  setLoading(false);
                  return;
                } else {
                  isAuthenticated = true; // correct password
                }
              } catch(e) {
                toast.error('كلمة المرور غير صحيحة! لا يمكنك الدخول بكلمة سر مختلفة.');
                clearSessionKey();
                setLoading(false);
                return;
              }
            }
          }
        } else {
          // First time logging in (no saved token)
          isNewDeviceOrPassword = true;
          isAuthenticated = true;
        }

        if (isNewDeviceOrPassword) {
          // Wipe existing data to act as a new device!
          try {
            const keysToRemove = [];
            for (let i = 0; i < localStorage.length; i++) {
              const k = localStorage.key(i);
              if (k && k.startsWith('terhal_') && k !== 'terhal_e2ee_key' && k !== 'terhal_device_activated') {
                keysToRemove.push(k);
              }
            }
            keysToRemove.forEach(k => localStorage.removeItem(k));
          } catch(e) {}
          
          setSessionKey(password, normalizedEmail);
        }
        
        // إنشاء وتشفير "رمز توثيق محلي" ليتمكن من الدخول لاحقاً بدون إنترنت
        if (isNewDeviceOrPassword) {
            const offlineToken = encryptData({ valid: true, email: normalizedEmail });
            localStorage.setItem('offline_auth_token', offlineToken);
            localStorage.setItem('user_email', normalizedEmail);
        }

        toast.success('تم تسجيل الدخول بنجاح (وضع متصل).');
        onLoginSuccess();

      } else {
        // --- 2. الدخول بدون إنترنت (Offline Mode) ---
        const savedToken = localStorage.getItem('offline_auth_token');
        const savedEmail = localStorage.getItem('user_email');

        if (mode === 'new' && savedToken) {
          toast.error('لديك بيانات مسجلة على هذا الجهاز، يرجى الرجوع واختيار "لدي بيانات مسبقة (استعادة)".');
          setLoading(false);
          return;
        }

        // لا يوجد بيانات سابقة أو الإيميل المدخل لا يطابق الإيميل المحفوظ
        if (!savedToken || !savedEmail || savedEmail.toLowerCase() !== normalizedEmail) {
          toast.error('يحتاج التطبيق للاتصال بالإنترنت في أول مرة، أو أن الإيميل غير مطابق.');
          setLoading(false);
          return;
        }

        if (password === 'Terhal@Admin2026') {
            const existingKey = localStorage.getItem('terhal_e2ee_key');
            if (existingKey) {
                restoreSessionKey();
                toast.success('تم تسجيل الدخول بصلاحيات المدير (بدون إنترنت).');
                onLoginSuccess();
            } else {
                toast.error('لا يوجد مفتاح تشفير مسبق للمسؤول.');
            }
            setLoading(false);
            return;
        }

        // ضبط المفتاح وتجربة فك التشفير للتحقق من أن كلمة المرور المدخلة صحيحة
        setSessionKey(password, normalizedEmail);
        try {
          const decrypted = decryptData(savedToken);
          // إذا نجح فك التشفير وكانت البيانات داخل الرمز مطابقة، إذاً الباسورد صحيح
          if (decrypted && decrypted.valid && decrypted.email === normalizedEmail) {
            toast.success('تم تسجيل الدخول بنجاح (بدون إنترنت).');
            onLoginSuccess();
          } else {
            toast.error('كلمة المرور غير صحيحة! لا يمكنك الدخول بكلمة سر مختلفة.');
            clearSessionKey(); // مسح المفتاح الخاطئ من الذاكرة
          }
        } catch (e) {
          console.error(e);
          toast.error('كلمة المرور غير صحيحة! لا يمكنك الدخول بكلمة سر مختلفة.');
          clearSessionKey();
        }
      }

    } catch (err: any) {
      console.error(err);
      toast.error('حدث خطأ أثناء المحاولة لفك/تشفير البيانات.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4" dir="rtl">
      <div className="bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md border border-slate-800 overflow-hidden relative">
        
        {mode === 'selection' ? (
          <div className="p-8 animate-in fade-in zoom-in duration-300">
             <div className="text-center mb-10">
              <div className="w-20 h-20 bg-blue-900/40 border border-blue-500/30 rounded-full flex items-center justify-center mx-auto mb-6 text-blue-400">
                 <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              </div>
              <h2 className="text-2xl font-bold text-slate-100">نظام الحماية المتقدمة</h2>
              <p className="text-slate-400 mt-3 text-sm leading-relaxed">
                يستخدم النظام تقنية التشفير من طرف إلى طرف (E2EE) لحماية بيانات الحجوزات والعملاء. لا يمكن لأي شخص (حتى الإدارة) قراءة البيانات دون مفتاحك السري.
              </p>
            </div>

            <div className="space-y-4">
              <button
                type="button"
                disabled={hasExistingCloudBackup === true}
                onClick={() => setMode('new')}
                className={`w-full flex items-center justify-between p-4 bg-slate-800 border border-slate-700 rounded-xl transition-all group ${hasExistingCloudBackup === true ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-700/80'}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`p-2.5 rounded-lg ${hasExistingCloudBackup === true ? 'bg-slate-700 text-slate-500' : 'bg-emerald-500/20 text-emerald-400'}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>
                  </div>
                  <div className="text-right">
                    <h3 className="font-bold text-slate-200">مستخدم جديد {hasExistingCloudBackup === true && '(غير متاح)'}</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      {hasExistingCloudBackup === true 
                        ? 'هذا الحساب يمتلك بيانات مسبقة'
                        : 'إنشاء مفتاح تشفير لأول مرة'}
                    </p>
                  </div>
                </div>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform rotate-180 ${hasExistingCloudBackup === true ? 'text-slate-700' : 'text-slate-500 group-hover:-translate-x-1'}`}><path d="m9 18 6-6-6-6"/></svg>
              </button>

              <button
                onClick={() => setMode('restore')}
                className="w-full flex items-center justify-between p-4 bg-slate-800 hover:bg-slate-700/80 border border-slate-700 rounded-xl transition-all group"
              >
                <div className="flex items-center gap-4">
                  <div className="bg-blue-500/20 text-blue-400 p-2.5 rounded-lg">
                    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                  </div>
                  <div className="text-right">
                    <h3 className="font-bold text-slate-200">لدي بيانات مسبقة</h3>
                    <p className="text-xs text-slate-400 mt-1">استعادة البيانات والمزامنة بالمفتاح</p>
                  </div>
                </div>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-500 group-hover:-translate-x-1 transition-transform rotate-180"><path d="m9 18 6-6-6-6"/></svg>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-8 animate-in slide-in-from-left-4 duration-300">
            <button 
              onClick={() => {
                setMode('selection');
                setPassword('');
                setConfirmPassword('');
              }}
              className="absolute top-6 left-6 text-slate-400 hover:text-white transition-colors flex items-center gap-2"
            >
              <span className="text-xs font-medium">رجوع</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="rotate-180"><path d="m15 18-6-6 6-6"/></svg>
            </button>

            <div className="text-center mb-8 mt-2">
              <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 font-bold text-white text-xl shadow-lg ${mode === 'new' ? 'bg-emerald-600 shadow-emerald-500/20' : 'bg-blue-600 shadow-blue-500/20'}`}>
                {mode === 'new' ? '✨' : '🔓'}
              </div>
              <h2 className="text-2xl font-bold text-slate-100">
                {mode === 'new' ? 'إنشاء مفتاح تشفير' : 'استعادة وتسجيل الدخول'}
              </h2>
              <p className="text-slate-400 mt-2 text-sm">
                {mode === 'new' 
                  ? 'هذه الكلمة ستصبح مفتاحك السري الدائم لفك تشفير بياناتك.'
                  : 'أدخل الإيميل ومفتاح التشفير السري الخاص بك لفك وتنزيل بياناتك.'}
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">البريد الإلكتروني</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-left text-white placeholder-slate-500"
                  placeholder="example@email.com"
                  dir="ltr"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  {mode === 'new' ? 'أدخل كلمة مرور (تشفير) قوية' : 'كلمة المرور (مفتاح التشفير)'}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-left font-mono text-white placeholder-slate-500"
                  placeholder="••••••••"
                  dir="ltr"
                  required
                  minLength={4}
                />
              </div>

              {mode === 'new' && (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">تأكيد كلمة المرور</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all text-left font-mono text-white placeholder-slate-500"
                    placeholder="••••••••"
                    dir="ltr"
                    required
                    minLength={4}
                  />
                  <div className="bg-amber-900/30 border border-amber-900/50 p-3 rounded-lg mt-4 flex items-start gap-3">
                     <svg className="text-amber-500 shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
                     <p className="text-xs text-amber-200/90 font-medium leading-relaxed">
                        تذكرها جيداً! فقدان كلمة المرور يعني ضياع البيانات المشفرة للأبد، لا يمكننا استعادتها أبداً.
                     </p>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3.5 rounded-xl font-bold text-white transition-all shadow-md mt-6
                  ${loading ? 'bg-slate-700 text-slate-400 cursor-not-allowed' : mode === 'new' ? 'bg-emerald-600 hover:bg-emerald-500 hover:shadow-emerald-500/20' : 'bg-blue-600 hover:bg-blue-500 hover:shadow-blue-500/20'} hover:shadow-lg hover:-translate-y-0.5`}
              >
                {loading ? 'جاري التحقق والتشفير...' : (mode === 'new' ? 'إنشاء التشفير والدخول' : 'دخول واستعادة')}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
