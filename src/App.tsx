import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import FirstRunSetup from "./components/FirstRunSetup.tsx";
import ActivationScreen from "./components/ActivationScreen.tsx";
import Login from "./components/Login.tsx";
import { useEffect, useState } from "react";
import { startSyncEngine } from "./lib/syncEngine.ts";
import { supabase } from "./lib/supabaseClient.ts";
import { clearSessionKey } from "./lib/cryptoHelper.ts";
import { toast } from "sonner";

const queryClient = new QueryClient();

// --- TEMPORARY FIX FOR GARBLED SUPPLIER PAYMENT NOTES ---
try {
  let logData = localStorage.getItem('terhal_supplier_payments_log');
  if (logData) {
    let logs = JSON.parse(logData);
    let updated = false;
    logs = logs.map((log) => {
      if (log.notes && typeof log.notes === 'string') {
        if (log.notes.includes('ط') || log.notes.includes('ظ') || log.notes.includes('£')) {
          if (log.paidAmount && log.paidAmount > 0) {
            log.notes = `دفع أثناء إنشاء الحجز: ${log.paidAmount} ر.س من أصل ${log.remainingAmount + log.paidAmount} ر.س`;
          } else if (log.amount && log.amount > 0) {
            log.notes = `تم سداد ${log.amount} ر.س متبقي ${log.remainingAmount || 0}`;
          } else {
             log.notes = 'دفعة مسجلة';
          }
          updated = true;
        }
      }
      return log;
    });
    if (updated) {
      localStorage.setItem('terhal_supplier_payments_log', JSON.stringify(logs));
      console.log('Fixed garbled arabic text in supplier payments log');
    }
  }
} catch(e) {
  console.error(e);
}
// --------------------------------------------------------


const AppContent = () => {
  const [isFirstRun, setIsFirstRun] = useState<boolean | null>(null);
  const [setupComplete, setSetupComplete] = useState(false);
  
  // هل قام المستخدم بالمرور على شاشة Setup (أول مرة)
  const [isSetupDone, setIsSetupDone] = useState<boolean>(() => {
    return localStorage.getItem('setup_wizard_completed') === 'true';
  });

  // قراءة مفتاح التشفير من المتصفح لمعرفة ما إذا كان المستخدم سجل دخوله مسبقاً (Auto-login)
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return !!localStorage.getItem('terhal_e2ee_key');
  });

  // Check if the application has been activated with an email (and has offline token)
  const [hasEncryptionKey, setHasEncryptionKey] = useState<boolean>(() => {
    return !!localStorage.getItem('offline_auth_token') && !!localStorage.getItem('user_email');
  });

  // Check if email activation is fully done
  const [isActivated, setIsActivated] = useState<boolean>(() => {
    return localStorage.getItem('terhal_device_activated') === 'true' || !!localStorage.getItem('user_email');
  });

  useEffect(() => {
    let interval: any = null;
    const checkLicense = async () => {
      if (typeof window !== "undefined" && "require" in window && window.require) {
        try {
          const { ipcRenderer } = window.require("electron");
          // Add a short delay to ensure backend fully initialized
          setTimeout(async () => {
            const status = await ipcRenderer.invoke("license:check-status");
            if (status.valid) { // This part is now handled by Supabase check
              // setIsLicensed(true);
            } else { // This part is now handled by Supabase check
              // setIsLicensed(false);
            }
          }, 200);

          // فحص دوري متكرر للتأكد من حالة الحظر والطرد التلقائي (كل دقيقتين)
          interval = setInterval(async () => {
            try {
              const status = await ipcRenderer.invoke("license:check-status");
              if (!status.valid) { // This part is now handled by Supabase check
                // setIsLicensed(false);
              }
            } catch(e) {}
          }, 5000); // 5 thwani instant ban check 
          
        } catch(e) {
          console.error("License check failed", e);
          // setIsLicensed(false);
        }
      } else {
        // If running in browser (dev), allow it or mock
        setIsLicensed(true);
      }
    };
    checkLicense();
    return () => { if (interval) clearInterval(interval); };
  }, []);

  useEffect(() => {
    // فحص أول تشغيل عند تحميل التطبيق
    const checkFirstRun = async () => {
      try {
        console.log('🔄 App loading...');
        // التحقق من توفر electron
        const isElectron = typeof window !== 'undefined' && 'require' in window && (window as any).require;
        
        if (isElectron) {
          const { ipcRenderer } = (window as any).require('electron');
          
          // Load settings first (small file, non-blocking)
          console.log('📥 Loading settings from database...');
          try {
            const dbSettings = await ipcRenderer.invoke('db-get-settings');
            if (dbSettings && dbSettings.success && dbSettings.data) {
              localStorage.setItem('terhal_settings', JSON.stringify(dbSettings.data));
              console.log('✓ Settings loaded');
            }
          } catch (err) {
            console.warn('⚠️ Could not load settings:', err);
          }
          
          // Check first run status
          console.log('🔍 Checking first run status...');
          const result = await ipcRenderer.invoke('check-first-run');
          
          const settingsStr = localStorage.getItem('terhal_settings');
          const settings = settingsStr ? JSON.parse(settingsStr) : null;
          const hasPassword = settings && (settings.adminPassword || settings.appPassword);
          const actualIsFirstRun = hasPassword ? false : result.isFirstRun;
          
          // عرض شاشة تسجيل الدخول فوراً
          setIsFirstRun(actualIsFirstRun);
          
          // Load large data in background (non-blocking)
          console.log('📥 Checking local storage status...');
          const hasExistingData = localStorage.getItem('terhal_bookings') && 
                                localStorage.getItem('terhal_bookings')!.length > 10;
          
          if (!hasExistingData) {
            console.log('⚠️ Local storage is empty, fetching data from database...');
            setTimeout(() => {
              ipcRenderer.invoke('db-get-local-storage')
                .then(async (savedData: any) => {
                  if (savedData && savedData.success && savedData.data) {
                    console.log('Loading database items...');
                    let restoredCount = 0;
                    const entries = Object.entries(savedData.data);
                    
                    for (let i = 0; i < entries.length; i++) {
                      const [key, value] = entries[i];
                      try {
                        const existing = localStorage.getItem(key);
                        const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
                        if (!existing || existing.length < 10) {
                          localStorage.setItem(key, stringValue);
                          restoredCount++;
                        }
                      } catch (e) {
                        console.warn(`Could not restore [${key}]`);
                      }
                      if (i % 5 === 0) {
                        await new Promise(resolve => setTimeout(resolve, 0));
                      }
                    }
                    console.log(`✓ Loaded ${restoredCount} data items conditionally in background`);
                  }
                })
                .catch((err: any) => console.warn('Background data load failed:', err));
            }, 100);
          } else {
            console.log('✓ Quick boot: Local data already exists, skipping DB full fetch.');
          }
          
          console.log('✓ App initialized successfully!', { actualIsFirstRun });
        } else {
          // في حالة الويب، افترض أنه ليس أول تشغيل
          console.warn('Electron not available, assuming not first run');
          setIsFirstRun(false);
        }
      } catch (error) {
        console.error('❌ Critical error during app initialization:', error);
        setIsFirstRun(false); // افترض أنه ليس أول تشغيل إذا فشل الفحص
      }
    };

    checkFirstRun();
  }, []);

  // تشغيل المزامنة والتحقق من تنشيط الحساب سحابياً إذا دخل التطبيق تلقائياً من الجلسة السابقة
  useEffect(() => {
    if (isLoggedIn) {
      const email = localStorage.getItem('user_email');
      
      const verifyAccountStatus = async () => {
        if (!navigator.onLine || !email) return;
        
        try {
          const { data, error } = await supabase
            .from('active_users') // Also select expires_at
            .select('is_active')
            .ilike('email', email)
            .single();
            
          if (error) {
             if (error.code === 'PGRST116') {
                clearSessionKey();
                localStorage.removeItem('offline_auth_token');
                localStorage.removeItem('user_email');
                setIsLoggedIn(false);
                toast.error('تم حذف حسابك أو إيقافه، الرجاء مراجعة الدعم الفني.', { duration: 8000 });
             }
             return;
          }

          if (data && !data.is_active) {
            // الحساب تم إيقافه من قبل الإدارة
            clearSessionKey();
            localStorage.removeItem('offline_auth_token');
            localStorage.removeItem('user_email'); // Clear email on deactivation/expiration
            setIsLoggedIn(false);
            toast.error('تم إيقاف حسابك من قبل الإدارة، الرجاء مراجعة الدعم الفني.', { duration: 8000 });
            return;
          }
        } catch (e) {
          console.error("Failed to verify account status", e);
        }
      };

      verifyAccountStatus();
      startSyncEngine();
      
      // فحص دوري كل دقيقة للتأكد من أن الحساب لم يتم إيقافه أثناء عمل التطبيق
      const banCheckInterval = setInterval(verifyAccountStatus, 60000);
      return () => clearInterval(banCheckInterval);
    }
  }, [isLoggedIn]);

  // التدفق (Flow) حسب طلب العميل:
  // 1. شاشة تسجيل البريد الإلكتروني للتفعيل (إذا لم يكن هناك إيميل محفوظ أصلاً)
  if (!isActivated) {
    return <ActivationScreen onActivated={() => setIsActivated(true)} />;
  }

  // 2. شاشة إنشاء كلمة المرور المشفره أو تسجيل الدخول (إذا لم يكن مفتاح الجلسة موجوداً في الذاكرة)
  if (!isLoggedIn) {
     return <Login onLoginSuccess={() => {
        setIsLoggedIn(true);
        setHasEncryptionKey(true);
        startSyncEngine(); // تشغيل المزامنة فور نجاح الدخول
     }} />;
  }

  // 3. شاشة إعداد البرنامج (FirstRunSetup) إذا كان مسجلاً الدخول ولم يكمل الإعداد
  if (isFirstRun === true && !setupComplete) {
    return <FirstRunSetup onComplete={() => setSetupComplete(true)} />;
  }

  // وإلا، عرّض التطبيق الرئيسي الطبيعي مباشرة (بدون شاشة تحميل)
  // البيانات تحمل في الخلفية والـ isFirstRun قد يكون null أو false
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Index />} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </HashRouter>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AppContent />
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
