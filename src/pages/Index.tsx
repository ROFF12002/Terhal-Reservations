import { useState, useCallback, useEffect } from 'react';
import AppSidebar from '@/components/AppSidebar';
import Dashboard from '@/components/Dashboard';
import BookingForm from '@/components/BookingForm';
import ConfirmedBookings from '@/components/ConfirmedBookings';
import ReceiptSection from '@/components/ReceiptSection';
import ClientsSection from '@/components/ClientsSection';
import SettingsSection from '@/components/SettingsSection';
import AuthScreen from '@/components/AuthScreen';
import SupplierBookingForm from '@/components/SupplierBookingForm';
import SupplierBookings from '@/components/SupplierBookings';
import SuppliersSection from '@/components/SuppliersSection';
import ReportsSection from '@/components/ReportsSection';
import AuditLogSection from '@/components/AuditLogSection';
import { SupplierPaymentsLogSection } from '@/components/SupplierPaymentsLogSection';
import { RoomAllocationTracker } from '@/components/RoomAllocationTracker';
import { GlobalSearch } from '@/components/GlobalSearch';
import { NotificationCenter } from '@/components/NotificationCenter';
import { HelpButton } from '@/components/HelpButton';
import { Booking, Receipt, CompanySettings, Client, Supplier, SupplierBooking } from '@/lib/types';
import { getBookings, saveBooking, deleteBooking, getReceipts, saveReceipt, generateReceiptNumber, deleteReceipt, getSettings, saveSettings, getClients, deleteClient, getSuppliers, saveSupplier, deleteSupplier, getSupplierBookings, saveSupplierBooking, deleteSupplierBooking, addSupplierPayment, updateSupplierInitialPayment, saveNotification } from '@/lib/storage';
import { toast } from 'sonner';
import { numberToArabicWords } from '@/lib/numberToWords';
import { LogOut, User, Globe, Search, Bell, Sun, Moon, Undo2, Redo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PasswordPromptDialog } from '@/components/PasswordPromptDialog';


const Index = () => {
  // ابدأ بحالة عدم المصادقة (شاشة تسجيل الدخول)
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<"manager" | "cashier">("manager");
  
  const [sectionState, setSectionState] = useState('dashboard');
  const [history, setHistory] = useState<string[]>(['dashboard']);
  const [currentHistoryIndex, setCurrentHistoryIndex] = useState(0);
  
  // State for password prompt before undo/redo
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [pendingAction, setPendingAction] = useState<'back' | 'forward' | null>(null);

  const section = sectionState;

  const setSection = useCallback((newSection: string | ((prev: string) => string)) => {
    setSectionState(prev => {
      const nextSection = typeof newSection === 'function' ? newSection(prev) : newSection;
      
      if (nextSection === prev) return prev;
      
      setHistory(prevHistory => {
        const newHistory = prevHistory.slice(0, currentHistoryIndex + 1);
        newHistory.push(nextSection);
        return newHistory;
      });
      setCurrentHistoryIndex(prevIdx => prevIdx + 1);
      
      return nextSection;
    });
  }, [currentHistoryIndex]);

  const executePendingAction = useCallback(() => {
    setShowPasswordPrompt(false);
    if (pendingAction === 'back' && currentHistoryIndex > 0) {
      const newIdx = currentHistoryIndex - 1;
      setCurrentHistoryIndex(newIdx);
      setSectionState(history[newIdx]);
    } else if (pendingAction === 'forward' && currentHistoryIndex < history.length - 1) {
      const newIdx = currentHistoryIndex + 1;
      setCurrentHistoryIndex(newIdx);
      setSectionState(history[newIdx]);
    }
    setPendingAction(null);
  }, [pendingAction, currentHistoryIndex, history]);

  const goBack = useCallback(() => {
    if (currentHistoryIndex > 0) {
      setPendingAction('back');
      setShowPasswordPrompt(true);
    }
  }, [currentHistoryIndex]);

  const goForward = useCallback(() => {
    if (currentHistoryIndex < history.length - 1) {
      setPendingAction('forward');
      setShowPasswordPrompt(true);
    }
  }, [currentHistoryIndex, history]);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [settings, setSettingsState] = useState<CompanySettings>(getSettings());
  
  const [dark, setDark] = useState(() => {
    if (settings.themeMode) {
      return settings.themeMode === 'dark';
    }
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark';
    }
    return false;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  // مزامنة حالة `dark` مع إعدادات المظهر عند حفظها من صفحة الإعدادات
  useEffect(() => {
    if (settings.themeMode) {
      const isSettingsDark = settings.themeMode === 'dark';
      if (isSettingsDark !== dark) {
        setDark(isSettingsDark);
      }
    }
  }, [settings.themeMode]);

  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [supplierBookings, setSupplierBookings] = useState<SupplierBooking[]>([]);
  const [editSupplierBooking, setEditSupplierBooking] = useState<SupplierBooking | null>(null);
  const [receiptPrefillFrom, setReceiptPrefillFrom] = useState('');
  const [receiptPrefillName, setReceiptPrefillName] = useState('');
  const [receiptPrefillAmount, setReceiptPrefillAmount] = useState<number | undefined>(undefined);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);

  // حفظ التنبيه عند إغلاق التطبيق فجأة أو الضغط على (X)
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isAuthenticated) {
        const now = new Date();
        const timeString = now.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
        saveNotification({
          id: Date.now().toString(),
          title: 'تسجيل خروج من النظام',
          message: `تم تسجيل الخروج بصلاحية ${userRole === 'manager' ? 'مدير' : 'كاشير'} في تمام الساعة ${timeString} (إغلاق التطبيق)`,
          type: 'info',
          priority: 'low',
          category: 'system',
          timestamp: now.toISOString(),
          read: false,
          targetRole: 'all'
        });
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isAuthenticated, userRole]);

  // Apply color theme to document
  useEffect(() => {
    const colorTheme = settings.colorTheme || 'blue';
    const isDark = dark;
    
    // الألوان الكلاسيكية الهادئة والمريحة للعين (Classic, Calm, Professional Themes)
    const themes: Record<string, { light: Record<string, string>, dark: Record<string, string> }> = {
      gold: {
        light: {
          '--primary': '43 74% 49%',       // Refined Gold
          '--primary-foreground': '40 20% 98%',
          '--secondary': '35 20% 90%',     // Soft Warm Gray
          '--secondary-foreground': '43 74% 25%',
          '--accent': '43 74% 92%',
          '--accent-foreground': '43 74% 30%',
          '--muted': '40 10% 90%',
          '--muted-foreground': '40 10% 45%',
          '--background': '40 20% 99%',    // Pearl white
          '--foreground': '40 15% 15%',
          '--card': '0 0% 100%',
          '--card-foreground': '40 15% 15%',
          '--border': '40 15% 85%',
          '--ring': '43 74% 49%',
        },
        dark: {
          '--primary': '43 53% 64%',       // Soft Gold
          '--primary-foreground': '224 50% 9%',
          '--secondary': '217 33% 17%',    // Surface-like
          '--secondary-foreground': '210 40% 96%',
          '--accent': '43 53% 64%',
          '--accent-foreground': '224 50% 9%',
          '--muted': '217 33% 17%',
          '--muted-foreground': '215 25% 65%',
          '--background': '224 50% 9%',    // Deep Navy App Background (#0B1121)
          '--foreground': '210 40% 96%',   // F1F5F9
          '--card': '221 45% 13%',         // Surface Card (#121B2F)
          '--card-foreground': '210 40% 96%',
          '--border': '217 33% 17%',       // Border Color (#1E293B)
          '--ring': '43 53% 64%',
        }
      },
      blue: {
        light: {
          '--primary': '214 32% 45%',       // Slate Blue / Professional
          '--primary-foreground': '0 0% 100%',
          '--secondary': '210 20% 92%',
          '--secondary-foreground': '214 32% 25%',
          '--accent': '210 20% 92%',
          '--accent-foreground': '214 32% 30%',
          '--muted': '210 15% 94%',
          '--muted-foreground': '210 15% 45%',
          '--background': '210 20% 99%',
          '--foreground': '220 25% 15%',
          '--card': '0 0% 100%',
          '--card-foreground': '220 25% 15%',
          '--border': '220 15% 85%',
          '--ring': '214 32% 45%',
        },
        dark: {
          '--primary': '224 64% 33%',       // Secondary Deep Blue (#1E3A8A)
          '--primary-foreground': '210 40% 96%',
          '--secondary': '217 33% 17%',
          '--secondary-foreground': '210 40% 96%',
          '--accent': '224 64% 45%',
          '--accent-foreground': '210 40% 96%',
          '--muted': '217 33% 17%',
          '--muted-foreground': '215 25% 65%',
          '--background': '224 50% 9%',    // Deep Navy (#0B1121)
          '--foreground': '210 40% 96%',
          '--card': '221 45% 13%',         // Elevated Navy (#121B2F)
          '--card-foreground': '210 40% 96%',
          '--border': '217 33% 17%',       // Border (#1E293B)
          '--ring': '224 64% 33%',
        }
      },
      teal: {
        light: {
          '--primary': '165 25% 40%',       // Sage / Mint / Quiet Teal
          '--primary-foreground': '0 0% 100%',
          '--secondary': '160 20% 90%',
          '--secondary-foreground': '165 25% 20%',
          '--accent': '160 20% 90%',
          '--accent-foreground': '165 25% 25%',
          '--muted': '160 15% 94%',
          '--muted-foreground': '160 15% 40%',
          '--background': '160 20% 99%',
          '--foreground': '165 30% 15%',
          '--card': '0 0% 100%',
          '--card-foreground': '165 30% 15%',
          '--border': '160 15% 85%',
          '--ring': '165 25% 40%',
        },
        dark: {
          '--primary': '176 80% 34%',       // Petrol Teal / Primary (#119D94)
          '--primary-foreground': '210 40% 96%', // #F1F5F9
          '--secondary': '217 33% 17%',     // Border #1E293B reused for secondary buttons
          '--secondary-foreground': '210 40% 96%',
          '--accent': '176 80% 25%',
          '--accent-foreground': '210 40% 96%',
          '--muted': '217 33% 17%',
          '--muted-foreground': '215 25% 65%',   // Text Secondary #94A3B8
          '--background': '224 50% 9%',     // Deep Navy Background #0B1121
          '--foreground': '210 40% 96%',    // White text
          '--card': '221 45% 13%',          // Surface Card #121B2F
          '--card-foreground': '210 40% 96%',
          '--border': '217 33% 17%',        // Border color #1E293B
          '--ring': '176 80% 34%',
        }
      },
      purple: {
        light: {
          '--primary': '270 20% 50%',       // Dusty Plum / Mauve
          '--primary-foreground': '0 0% 100%',
          '--secondary': '270 15% 92%',
          '--secondary-foreground': '270 20% 25%',
          '--accent': '270 15% 92%',
          '--accent-foreground': '270 20% 30%',
          '--muted': '270 10% 94%',
          '--muted-foreground': '270 10% 45%',
          '--background': '270 15% 99%',
          '--foreground': '270 25% 15%',
          '--card': '0 0% 100%',
          '--card-foreground': '270 25% 15%',
          '--border': '270 15% 85%',
          '--ring': '270 20% 50%',
        },
        dark: {
          '--primary': '320 60% 40%',       // Purple variant
          '--primary-foreground': '210 40% 96%',
          '--secondary': '217 33% 17%',
          '--secondary-foreground': '210 40% 96%',
          '--accent': '320 60% 30%',
          '--accent-foreground': '210 40% 96%',
          '--muted': '217 33% 17%',
          '--muted-foreground': '215 25% 65%',
          '--background': '224 50% 9%',     // Deep Navy #0B1121
          '--foreground': '210 40% 96%',
          '--card': '221 45% 13%',          // Surface Card #121B2F
          '--card-foreground': '210 40% 96%',
          '--border': '217 33% 17%',
          '--ring': '320 60% 40%',
        }
      },
      red: {
        light: {
          '--primary': '15 35% 50%',        // Terracotta / Warm Clay
          '--primary-foreground': '0 0% 100%',
          '--secondary': '15 20% 92%',
          '--secondary-foreground': '15 35% 25%',
          '--accent': '15 20% 92%',
          '--accent-foreground': '15 35% 30%',
          '--muted': '15 15% 94%',
          '--muted-foreground': '15 15% 45%',
          '--background': '15 20% 99%',
          '--foreground': '15 25% 15%',
          '--card': '0 0% 100%',
          '--card-foreground': '15 25% 15%',
          '--border': '15 15% 85%',
          '--ring': '15 35% 50%',
        },
        dark: {
          '--primary': '15 60% 45%',        // Deep Terracotta
          '--primary-foreground': '210 40% 96%',
          '--secondary': '217 33% 17%',
          '--secondary-foreground': '210 40% 96%',
          '--accent': '15 60% 35%',
          '--accent-foreground': '210 40% 96%',
          '--muted': '217 33% 17%',
          '--muted-foreground': '215 25% 65%',
          '--background': '224 50% 9%',     // Deep Navy #0B1121
          '--foreground': '210 40% 96%',
          '--card': '221 45% 13%',          // Surface Card #121B2F
          '--card-foreground': '210 40% 96%',
          '--border': '217 33% 17%',
          '--ring': '15 60% 45%',
        }
      },
      gray: {
        light: {
          '--primary': '220 15% 40%',       // Sophisticated Slate/Charcoal
          '--primary-foreground': '0 0% 100%',
          '--secondary': '220 10% 92%',
          '--secondary-foreground': '220 15% 25%',
          '--accent': '220 10% 90%',
          '--accent-foreground': '220 15% 30%',
          '--muted': '220 10% 94%',
          '--muted-foreground': '220 10% 45%',
          '--background': '0 0% 99%',
          '--foreground': '220 20% 15%',
          '--card': '0 0% 100%',
          '--card-foreground': '220 20% 15%',
          '--border': '220 15% 85%',
          '--ring': '220 15% 40%',
        },
        dark: {
          '--primary': '210 20% 60%',       // Slate
          '--primary-foreground': '224 50% 9%',
          '--secondary': '217 33% 17%',
          '--secondary-foreground': '210 40% 96%',
          '--accent': '210 20% 50%',
          '--accent-foreground': '224 50% 9%',
          '--muted': '217 33% 17%',
          '--muted-foreground': '215 25% 65%',
          '--background': '224 50% 9%',     // Deep Navy #0B1121
          '--foreground': '210 40% 96%',
          '--card': '221 45% 13%',          // Surface Card #121B2F
          '--card-foreground': '210 40% 96%',
          '--border': '217 33% 17%',
          '--ring': '210 20% 60%',
        }
      },
    };

    const schemeObj = themes[colorTheme] || themes.blue;
    const activeScheme = isDark ? schemeObj.dark : schemeObj.light;
    
    // إزالة الأصناف القديمة إن وجدت للتهيئة الصحيحة
    Object.keys(themes.blue.light).forEach(key => {
      document.documentElement.style.removeProperty(key);
    });

    Object.entries(activeScheme).forEach(([key, value]) => {
      document.documentElement.style.setProperty(key, value);
    });
  }, [settings.colorTheme, dark]);

  useEffect(() => {
    // Only load heavy data after authentication
    if (!isAuthenticated) return;
    
    // تحميل البيانات من localStorage (التي تم استعادتها بواسطة App.tsx)
    console.log('ًں“‚ Loading data from localStorage in Index component...');
    
    // زيادة التأخير للتأكد من انتهاء استعادة App.tsx
    const loadTimer = setTimeout(() => {
      console.log('âڈ³ Delayed load triggered');
      
      // تحميل البيانات من localStorage
      const bookingsData = getBookings();
      const receiptsData = getReceipts();
      const clientsData = getClients();
      const suppliersData = getSuppliers();
      const supplierBookingsData = getSupplierBookings();
      const settingsData = getSettings();
      
      console.log('ًں“ٹ Data loaded from localStorage:', {
        bookings: bookingsData.length,
        receipts: receiptsData.length,
        clients: clientsData.length,
        suppliers: suppliersData.length,
        supplierBookings: supplierBookingsData.length,
        settings: settingsData ? 'loaded' : 'not found'
      });
      
      // Si no hay datos, intentar cargar de la base de datos directamente (fallback)
      if (bookingsData.length === 0 && receiptsData.length === 0 && clientsData.length === 0) {
        const isElectron = typeof window !== 'undefined' && 'require' in window && window.require;
        if (isElectron) {
          console.log('âڑ ï¸ڈ No data in localStorage, attempting fallback from database...');
          const { ipcRenderer } = window.require('electron');
          ipcRenderer.invoke('db-get-local-storage').then(async (savedData: any) => {
            if (savedData && savedData.success && savedData.data) {
              console.log('âœ“ Fallback: Retrieved data from database, restoring to localStorage...');
              const entries = Object.entries(savedData.data);
              for (let i = 0; i < entries.length; i++) {
                const [key, value] = entries[i];
                try {
                  const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
                  localStorage.setItem(key, stringValue);
                } catch (e) {
                  console.warn(`Could not restore ${key}:`, e);
                }
                if (i % 5 === 0) await new Promise(r => setTimeout(r, 0)); // yield
              }
              
              // Reload data from localStorage after restoration
              console.log('âڈ³ Reloading after fallback restoration...');
              setTimeout(() => {
                setBookings(getBookings());
                setReceipts(getReceipts());
                setClients(getClients());
                setSuppliers(getSuppliers());
                setSupplierBookings(getSupplierBookings());
                const reloadedSettings = getSettings();
                setSettingsState(reloadedSettings);
                console.log('âœ“ Fallback data loaded successfully');
              }, 100);
            } else {
              console.log('â„¹ï¸ڈ No fallback data available in database either');
            }
          }).catch((err: any) => {
            console.error('â‌Œ Fallback failed:', err);
          });
        }
      } else {
        // Datos encontrados, cargar normalmente
        setBookings(bookingsData);
        setReceipts(receiptsData);
        setClients(clientsData);
        setSuppliers(suppliersData);
        setSupplierBookings(supplierBookingsData);
        setSettingsState(settingsData);
        console.log('âœ“ Data loaded from localStorage successfully');
      }
    }, 100); // reduced timeout because it only starts after login
    
    return () => clearTimeout(loadTimer);
  }, [isAuthenticated]);

  // Non-blocking database sync using send() not invoke() to prevent UI freeze
  const syncToDatabase = useCallback(() => {
    const isElectron = typeof window !== 'undefined' && 'require' in window && window.require;
    if (isElectron) {
      try {
        const { ipcRenderer } = window.require('electron');
        // Only send essential compact data to DB
        const compactData = {
          receipts: getReceipts().slice(0, 100),
          bookings: getBookings().slice(0, 500),
          settings: getSettings()
        };
        
        // Fire and forget - non-blocking send
        ipcRenderer.send('db-save-compact-data', JSON.stringify(compactData));
      } catch (err) {
        console.warn('⚠️ Sync failed:', err);
      }
    }
  }, []);

  // إضافة استماع لحدث التزامن السحابي لتحديث الواجهة فوراً وبدون ريفرش
  useEffect(() => {
    const handleCloudSync = () => {
      console.log('🔄 تم التقاط تحديث سحابي - يتم تحديث حالة React فوراً...');
      setBookings(getBookings());
      setReceipts(getReceipts());
      setClients(getClients());
      setSuppliers(getSuppliers());
      setSupplierBookings(getSupplierBookings());
      
      const s = getSettings();
      setSettingsState(s);
      
      // Update theme if it changed
      if (s && s.themeMode) {
        setDark(s.themeMode === 'dark');
      }
    };
    
    window.addEventListener('cloud_data_synced', handleCloudSync);
    return () => window.removeEventListener('cloud_data_synced', handleCloudSync);
  }, []);

  useEffect(() => {
    const s = getSettings();
    const isElectron = typeof window !== 'undefined' && 'require' in window && window.require;
    
    let cleanupClosingListener: (() => void) | undefined;
    let cleanupInterval: (() => void) | undefined;
    let cleanupUnload: (() => void) | undefined;

    const getLocalDataString = () => {
      const data: Record<string, string> = {};
      for(let i=0; i<localStorage.length; i++) {
        const k = localStorage.key(i);
        if(k) {
          const v = localStorage.getItem(k) || '';
          data[k] = v;
        }
      }
      console.log(`ًں“¦ Collected ${Object.keys(data).length} items from localStorage for backup`);
      return JSON.stringify(data);
    };

    if (isElectron) {
      const { ipcRenderer } = window.require('electron');
      const handleAppClosing = async () => {
        try {
          // إجبار أخذ النسخة الاحتياطية عند الخروج دائمًا
          if (s.backupPath) {
            const localStorageData: Record<string, string> = {};
            for (let i = 0; i < localStorage.length; i++) {
              const k = localStorage.key(i);
              if (k) localStorageData[k] = localStorage.getItem(k) || '';
            }
            await ipcRenderer.invoke('backup:create', {
              savePath: s.backupPath,
              localStorageData,
              settings: s
            }).catch(console.error);
          }
          ipcRenderer.send('backup-complete');
        } catch (error) {
          console.error(error);
          ipcRenderer.send('backup-complete');
        }
      };
      
      ipcRenderer.on('app-closing', handleAppClosing);
      cleanupClosingListener = () => {
        ipcRenderer.removeListener('app-closing', handleAppClosing);
      };
    }

    if (s.backupSchedule && s.backupSchedule !== 'none' && s.backupPath) {
      let time = 0;
      if (s.backupSchedule === '30-seconds') time = 30 * 1000;
      else if (s.backupSchedule === 'minute') time = 60 * 1000;
      else if (s.backupSchedule === 'hour') time = 60 * 60 * 1000;
      else if (s.backupSchedule === 'day') time = 24 * 60 * 60 * 1000;
      else if (s.backupSchedule === 'week') time = 7 * 24 * 60 * 60 * 1000;
      else if (s.backupSchedule === 'month') time = 30 * 24 * 60 * 60 * 1000;
      
      if (time > 0) {
        const intervalId = setInterval(async () => {
          if (window.require) {
            const { ipcRenderer } = window.require('electron');
            const localStorageData: Record<string, string> = {};
            for (let i = 0; i < localStorage.length; i++) {
              const k = localStorage.key(i);
              if (k) localStorageData[k] = localStorage.getItem(k) || '';
            }
            ipcRenderer.invoke('backup:create', {
              savePath: s.backupPath,
              localStorageData,
              settings: s
            }).catch(console.error);
          }
        }, time);
        cleanupInterval = () => clearInterval(intervalId);
      }
    }

    if (!isElectron && s.backupPath) {
      const handler = async () => { 
        import('@/lib/backup').then(({ saveNativeBackup }) => {
          saveNativeBackup(s.backupPath!);
        });
      };
      window.addEventListener('beforeunload', handler);
      cleanupUnload = () => window.removeEventListener('beforeunload', handler);
    }

    return () => {
      if (cleanupClosingListener) cleanupClosingListener();
      if (cleanupInterval) cleanupInterval();
      if (cleanupUnload) cleanupUnload();
    };
  }, [settings.backupSchedule, settings.backupPath]);

  const handleSaveBooking = useCallback((booking: Booking) => {
    saveBooking(booking);

    const existingReceipts = getReceipts().filter(r => r.bookingSystemNumber === booking.systemNumber);
    const totalReceiptsAmount = existingReceipts.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

    if (booking.paidAmount > totalReceiptsAmount) {
      const amountToReceipt = booking.paidAmount - totalReceiptsAmount;
      const newReceipt = {
        id: crypto.randomUUID(),
        receiptNumber: generateReceiptNumber(),
        bookingSystemNumber: booking.systemNumber,
        date: new Date().toISOString().split('T')[0],
        receivedFrom: booking.guestName,
        amount: amountToReceipt,
        amountInWords: numberToArabicWords(amountToReceipt),
        paymentMethod: 'cash',
        notes: existingReceipts.length === 0 ? 'دفعة أولى عند تأكيد الحجز' : 'دفعة إضافية على الحجز',
        createdAt: new Date().toISOString(),
      };
      saveReceipt(newReceipt);
      setReceipts(getReceipts());
    }
    
    // تحديث الحالة فقط بناءً على القيم الحالية لتجنب قراءة localStorage الثقيلة
    setBookings(prev => {
      const idx = prev.findIndex(b => b.id === booking.id);
      if (idx >= 0) {
        const newArr = [...prev];
        newArr[idx] = booking;
        return newArr;
      }
      return [booking, ...prev];
    });
    
    setClients(getClients());
    setReceipts(getReceipts()); // Refresh receipts as well
    
    toast.success(`تم حفظ الحجز ${booking.systemNumber}`);
    setEditingBooking(null);
    setSection('confirmed');
    
    // حفظ فوري في قاعدة البيانات - يتم تنفيذه في الخلفية
    syncToDatabase();
  }, [syncToDatabase]);

  const handleEditBooking = useCallback((booking: Booking) => {
    setEditingBooking(booking);
    // Delay section change slightly to allow Dialogs to close properly
    setTimeout(() => setSection('new-booking'), 50);
  }, []);

  const handleDeleteBooking = useCallback((id: string) => {
    deleteBooking(id);
    setBookings(prev => prev.filter(b => b.id !== id));
    setReceipts(getReceipts()); // Refresh receipts so deleted ones disappear from the view
    toast.success('تم تعديل بيانات العميل بنجاح');
  }, []);

  const handleSaveSupplierBooking = useCallback((booking: SupplierBooking) => {
    console.log('ًں’¾ Saving supplier booking:', booking.systemNumber, 'Supplier:', booking.supplierName, 'SupplierId:', booking.supplierId);
    
    // تحديد ما إذا كان هذا حجز جديد أم تعديل
    const isNewBooking = !editSupplierBooking || editSupplierBooking.id !== booking.id;
    
    // FIX: Ensure supplier exists in the suppliers list
    if (booking.supplierId) {
      const supplierExists = suppliers.some(s => s.id === booking.supplierId);
      if (!supplierExists) {
        console.log('âڑ ï¸ڈ Supplier not found, creating:', booking.supplierName);
        const newSupplier: Supplier = {
          id: booking.supplierId,
          name: booking.supplierName,
          phone: '',
          createdAt: new Date().toISOString()
        };
        saveSupplier(newSupplier);
        setSuppliers(prev => {
          const exists = prev.some(s => s.id === newSupplier.id);
          return exists ? prev : [newSupplier, ...prev];
        });
      }
    }
    
    saveSupplierBooking(booking);

    // تسجيل الدفعات فقط للحجوزات الجديدة - لا نسجل شيء للتعديلات
    if (isNewBooking && booking.paidAmount && booking.paidAmount > 0) {
      console.log('ًں“‌ Recording initial payment for new booking:', booking.paidAmount);
      addSupplierPayment({
        supplierBookingId: booking.id,
        supplierBookingNumber: booking.systemNumber,
        supplierId: booking.supplierId,
        supplierName: booking.supplierName,
        guestName: booking.guestName,
        hotelName: booking.hotelName,
        amount: booking.paidAmount,
        remainingAmount: booking.remainingAmount || 0,
        paidAmount: booking.paidAmount,
        notes: `دفع أثناء إنشاء الحجز: ${booking.paidAmount} ر.س من أصل ${booking.netAmount} ر.س`
      });
    } else if (!isNewBooking) {
      console.log('âœڈï¸ڈ Editing existing booking - updating initial payment if changed');
      if (booking.paidAmount !== undefined) {
         updateSupplierInitialPayment(booking.id, booking.paidAmount);
      }
    }
    
    setSupplierBookings(prev => {
      const idx = prev.findIndex(b => b.id === booking.id);
      if (idx >= 0) {
        const newArr = [...prev];
        newArr[idx] = booking;
        return newArr;
      }
      return [booking, ...prev];
    });
    
    toast.success('تم تعديل بيانات العميل بنجاح');
    setEditSupplierBooking(null);
    setSection('supplier-bookings');
  }, [suppliers, editSupplierBooking]);

  const handleDeleteSupplierBooking = useCallback((id: string) => {
    deleteSupplierBooking(id);
    setSupplierBookings(prev => prev.filter(b => b.id !== id));
    toast.success('تم تعديل بيانات العميل بنجاح');
  }, []);

  const handlePaySupplierBooking = useCallback((booking: SupplierBooking, amount: number) => {
    const currentPaid = booking.paidAmount || 0;
    const newPaid = currentPaid + amount;
    const rem = booking.netAmount - newPaid;
    
    const updated: SupplierBooking = {
      ...booking,
      paidAmount: newPaid,
      remainingAmount: rem,
      status: rem <= 0 ? 'confirmed' : 'pending'
    };
    
    saveSupplierBooking(updated);
    
    // تسجيل الدفع مباشرة بدون استيراد ديناميكي
    addSupplierPayment({
      supplierBookingId: booking.id,
      supplierBookingNumber: booking.systemNumber,
      supplierId: booking.supplierId,
      supplierName: booking.supplierName,
      guestName: booking.guestName,
      hotelName: booking.hotelName,
      amount: amount,
      remainingAmount: rem,
      paidAmount: newPaid,
      notes: `تم سداد ${amount} ر.س من أصل ${booking.netAmount} ر.س`
    });
    
    setSupplierBookings(prev => {
      const idx = prev.findIndex(b => b.id === updated.id);
      if (idx >= 0) {
        const newArr = [...prev];
        newArr[idx] = updated;
        return newArr;
      }
      return prev;
    });
    
    toast.success(`تم تسجيل الدفعة ${amount} ر.س بنجاح`);
  }, []);

  const handleDeleteSupplier = useCallback((id: string) => {
    deleteSupplier(id);
    setSuppliers(prev => prev.filter(s => s.id !== id));
    // إعادة قراءة الحجوزات لحذف حجوزات المورد المحذوف
    setSupplierBookings(getSupplierBookings());
    toast.success('تم تعديل بيانات العميل بنجاح');
  }, []);

  const handleSaveSupplier = useCallback((supplier: Supplier) => {
    saveSupplier(supplier);
    setSuppliers(prev => {
      const idx = prev.findIndex(s => s.id === supplier.id);
      if (idx >= 0) {
        const newArr = [...prev];
        newArr[idx] = supplier;
        return newArr;
      }
      return [supplier, ...prev];
    });
    toast.success('تم تعديل بيانات العميل بنجاح');
  }, []);

  const recalculateBookingAmounts = useCallback((systemNumber: string) => {
    // FIX: Get fresh data from storage, not from state
    // This ensures we get the latest receipts even if state hasn't updated yet
    const allReceipts = getReceipts();
    const relevantReceipts = allReceipts.filter(r => r.bookingSystemNumber === systemNumber);
    const totalPaid = relevantReceipts.reduce((sum, r) => sum + r.amount, 0);

    console.log('ًں“ٹ Receipts for booking', systemNumber, ':', relevantReceipts);
    console.log('ًں’° Total paid:', totalPaid);

    const bookingIdx = bookings.findIndex(b => b.systemNumber === systemNumber);
    if (bookingIdx >= 0) {
      const booking = { ...bookings[bookingIdx] };
      const oldPaid = booking.paidAmount;
      booking.paidAmount = totalPaid;
      booking.remainingAmount = booking.totalAmount - booking.paidAmount;
      
      const depositRequired = booking.depositAmount ?? ((booking.totalAmount * (booking.depositPercentage || 0)) / 100);
      
      if (booking.status !== 'cancelled' && booking.status !== 'temporarily_cancelled') {
        booking.status = booking.remainingAmount <= 0 ? 'confirmed' : (booking.paidAmount >= depositRequired && depositRequired > 0 ? 'deposit_confirmed' : 'pending');
      }
      
      console.log(`? Booking ${systemNumber}: ${oldPaid} ? ${totalPaid} (remaining: ${booking.remainingAmount}), status: ${booking.status}`);
      
      saveBooking(booking);
      
      setBookings(prev => {
        const newArr = [...prev];
        newArr[bookingIdx] = booking;
        return newArr;
      });
    } else {
      console.warn('âڑ ï¸ڈ Booking not found:', systemNumber);
    }
  }, [bookings]);

  const handleSaveReceipt = useCallback((receipt: Receipt) => {
    console.log('ًں’¾ Saving receipt:', receipt.receiptNumber, 'Amount:', receipt.amount, 'Booking:', receipt.bookingSystemNumber);
    
    saveReceipt(receipt);
    
    setReceipts(prev => {
      const idx = prev.findIndex(r => r.id === receipt.id);
      if (idx >= 0) {
        const newArr = [...prev];
        newArr[idx] = receipt;
        return newArr;
      }
      return [receipt, ...prev];
    });
    
    if (receipt.bookingSystemNumber) {
      console.log('ًں”„ Recalculating amounts for booking:', receipt.bookingSystemNumber);
      recalculateBookingAmounts(receipt.bookingSystemNumber);
    }
    
    toast.success(`تم حفظ سند القبض ${receipt.bookingSystemNumber || receipt.receiptNumber}`);
    
    // حفظ فوري في قاعدة البيانات
    syncToDatabase();
  }, [recalculateBookingAmounts, syncToDatabase]);

  const handleDeleteReceipt = useCallback((id: string) => {
    const receiptToDelete = getReceipts().find(r => r.id === id);
    if (receiptToDelete) {
      // Need to import deleteReceipt from storage if not already
      import('@/lib/storage').then(({ deleteReceipt }) => {
        deleteReceipt(id);
        setReceipts(prev => prev.filter(r => r.id !== id));
        if (receiptToDelete.bookingSystemNumber) {
          recalculateBookingAmounts(receiptToDelete.bookingSystemNumber);
        }
        toast.success(`تم حذف سند القبض ${receiptToDelete.bookingSystemNumber || receiptToDelete.receiptNumber}`);
      });
    }
  }, [recalculateBookingAmounts]);

  const handleSaveSettings = useCallback((s: CompanySettings) => {
    saveSettings(s);
    setSettingsState(s);
  }, []);

  const handleCreateReceipt = useCallback((bookingNumber: string, guestName: string, remainingAmount: number) => {
    setReceiptPrefillFrom(bookingNumber);
    setReceiptPrefillName(guestName);
    setReceiptPrefillAmount(remainingAmount);
    setSection('receipts');
  }, []);

  const handleNavigate = useCallback((newSection: string) => {
    if (newSection === 'logout') {
      setIsAuthenticated(false);
      setSection('dashboard');
      return;
    }
    if (newSection === 'new-booking' && section !== 'new-booking') {
      setEditingBooking(null); // Clear edit state when clicking "New Booking" in sidebar
    }
    setSection(newSection);
  }, [section]);

  const renderSection = () => {
    switch (section) {
      case 'audit-log':
        return <AuditLogSection />;
      case 'reports':
        return <ReportsSection bookings={bookings} receipts={receipts} supplierBookings={supplierBookings} />;
      case 'dashboard':
        return <Dashboard bookings={bookings} receipts={receipts} supplierBookings={supplierBookings} />;
      case 'new-booking':
        return <BookingForm onSave={handleSaveBooking} editBooking={editingBooking} />;
      case 'confirmed':
        return (
          <ConfirmedBookings
            bookings={bookings}
            onCreateReceipt={handleCreateReceipt}
            onEdit={handleEditBooking}
            onDelete={handleDeleteBooking}
          />
        );
      
      case 'new-supplier-booking':
        return <SupplierBookingForm onSave={handleSaveSupplierBooking} editBooking={editSupplierBooking} />;
      case 'supplier-bookings':
        return (
          <SupplierBookings
            bookings={supplierBookings}
            onEdit={(b) => {
              setEditSupplierBooking(b);
              setSection('new-supplier-booking');
            }}
            onDelete={handleDeleteSupplierBooking}
            onPrint={() => toast.info('الطباعة غير متوفرة لحجوزات الموردين حالياً')}
            onPay={handlePaySupplierBooking}
          />
        );
      case 'suppliers':
        return (
          <SuppliersSection
            suppliers={suppliers}
            supplierBookings={supplierBookings}
            onDeleteSupplier={handleDeleteSupplier}
            onAddSupplier={handleSaveSupplier}
            onPayBooking={handlePaySupplierBooking}
          />
        );
      case 'receipts':
        return (
          <ReceiptSection
            receipts={receipts}
            bookings={bookings}
            onSave={handleSaveReceipt}
            onDelete={handleDeleteReceipt}
            prefillFrom={receiptPrefillFrom}
            prefillName={receiptPrefillName}
            prefillAmount={receiptPrefillAmount}
          />
        );
      case 'settings':
        return <SettingsSection settings={settings} onSave={handleSaveSettings} />;
      case 'clients':
        return (
          <ClientsSection
            clients={clients}
            bookings={bookings}
            receipts={receipts}
            onDeleteClient={(id) => {
              deleteClient(id);
              setClients(getClients());
              setBookings(getBookings());
              setReceipts(getReceipts());
              toast.success('تم حذف العميل بنجاح');
            }}
            onEditClient={(client, newName, newPhone) => {
              import('@/lib/storage').then(({ saveClient }) => {
                saveClient({
                  ...client,
                  name: newName,
                  phone: newPhone
                });
                setClients(getClients());
                setBookings(getBookings());
                setReceipts(getReceipts());
                toast.success('تم تعديل بيانات العميل بنجاح');
              });
            }}
            onCreateReceipt={handleCreateReceipt}
          />
        );
      case 'supplier-payments-log':
        return <SupplierPaymentsLogSection onPaymentUpdated={() => setSupplierBookings(getSupplierBookings())} />;
      case 'room-allocation-log':
        return <RoomAllocationTracker />;
      default:
        return <Dashboard bookings={bookings} receipts={receipts} supplierBookings={supplierBookings} />;
    }
  };

  if (!isAuthenticated) {
    return <AuthScreen onAuthenticated={(role) => { 
      setUserRole(role); 
      setIsAuthenticated(true); 
      const now = new Date();
      const timeString = now.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
      saveNotification({
        id: Date.now().toString(),
        title: 'تسجيل دخول للنظام',
        message: `تم تسجيل الدخول بصلاحية ${role === 'manager' ? 'مدير' : 'كاشير'} في تمام الساعة ${timeString}`,
        type: 'info',
        priority: 'low',
        category: 'system',
        timestamp: now.toISOString(),
        read: false,
        targetRole: 'all'
      });
    }} />;
  }

  return (
    <div className="min-h-screen bg-background">
      <AppSidebar activeSection={section} onNavigate={handleNavigate} settings={settings} userRole={userRole} />
      {settings.showHelpIcon !== false && <HelpButton variant="floating" />}

      <main className={`p-4 md:p-8 no-print relative pt-16 ${settings.sectionLayoutMode === 'horizontal' ? 'md:mr-0 md:pt-36' : 'md:mr-64 md:pt-16'}`}>
        <div className={`absolute left-4 flex gap-3 z-10 flex-row items-center top-4 ${settings.sectionLayoutMode === 'horizontal' ? 'md:left-8 md:top-24' : 'md:left-8 md:top-6'}`}>
          <NotificationCenter userRole={userRole} />
          <GlobalSearch 
              bookings={bookings} 
            clients={clients} 
            onSelectBooking={(booking) => {
              // المستخدم طلب: "في خانه البحث العام تظهر الحجوزات عند الضغط عليه يقوم بفتج حجز للتعديل عليه انا لا اريد ذالك اريد حانه البجث للبحث فقط دون تعديل"
              // لذلك تم إيقاف الانتقال لصفحة التعديل
            }}
            onSelectClient={(client) => {
              // setSection('clients');
            }}
          />
          <Button 
            onClick={() => {
              const now = new Date();
              const timeString = now.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
              saveNotification({
                id: Date.now().toString(),
                title: 'تسجيل خروج من النظام',
                message: `تم تسجيل الخروج بصلاحية ${userRole === 'manager' ? 'مدير' : 'كاشير'} في تمام الساعة ${timeString}`,
                type: 'info',
                priority: 'low',
                category: 'system',
                timestamp: now.toISOString(),
                read: false,
                targetRole: 'all'
              });
              setIsAuthenticated(false);
            }} 
            className="bg-[#e41e31] hover:bg-red-700 text-white rounded-xl px-6 py-2 flex items-center gap-2 shadow-sm font-bold"
            title="تسجيل الخروج والتبديل"
          >
            خروج
            <LogOut size={18} className="rotate-180" />
          </Button>
          
        </div>
        {renderSection()}
      </main>

      <PasswordPromptDialog
        open={showPasswordPrompt}
        onOpenChange={setShowPasswordPrompt}
        onSuccess={executePendingAction}
        title="تأكيد كلمة المرور"
        description="يرجى إدخال كلمة سر المدير للمتابعة في التنقل."
      />
    </div>
  );
};

export default Index;


