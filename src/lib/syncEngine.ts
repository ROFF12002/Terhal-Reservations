import { supabase } from './supabaseClient';
import { encryptData, decryptData } from './cryptoHelper';

// المفاتيح التي سيتم مزامنتها سحابياً
const SYNC_KEYS = [
  'terhal_bookings', 
  'terhal_receipts',
  'terhal_clients', 
  'terhal_suppliers', 
  'terhal_supplier_bookings',
  'terhal_supplier_payments_log', 
  'terhal_room_allocations_log',
  'terhal_allocations',
  'terhal_settings',
  'terhal_counters',
  'terhal_audit_logs',
  'terhal_notifications',
  'terhal_notification_settings',
  'terhal_booking_draft'
];

let isSyncing = false; // لمنع التكرار
let syncQueued = false; // إذا كان هناك طلب مزامنة أثناء الرفع
let lastKnownCiphertext = localStorage.getItem('terhal_last_known_hash') || ''; // لحفظ آخر قيمة وتجنب التحديث اللانهائي

/**
 * 1. رفع البيانات المحلية إلى السحابة (تشفير + حفظ)
 */
export const pushToCloud = async (isManual = false) => {
  if (!navigator.onLine) return;
  
  if (isSyncing) {
    if (isManual) syncQueued = true;
    syncQueued = true;
    return;
  }
  
  const email = localStorage.getItem('user_email');
  if (!email) return;

  try {
    isSyncing = true;
    syncQueued = false;
    const dataToSync: Record<string, any> = {};
    
    // إزالة علامة التعليق محلياً قبل القراءة لكي نضمن أنه إذا تم إضافة أي شيء جديد أثناء عمل هذه الدالة، سيتم وضع العلامة مجدداً
    const originalRemoveItem = (window as any).originalRemoveItem || window.localStorage.constructor.prototype.removeItem;
    originalRemoveItem.call(localStorage, 'terhal_pending_sync');

    // جمع كل البيانات المحلية
    SYNC_KEYS.forEach(key => {
      const data = localStorage.getItem(key);
      if (data && data !== 'undefined' && data !== 'null') {
        try {
          dataToSync[key] = JSON.parse(data);
        } catch {
          dataToSync[key] = data; // إذا كان نصاً عادياً أو مصفوفة فارغة
        }
      } else {
        // في حال تم مسح القائمة نهائيًا أو لم تكن مدخلة بعد (لتتزامن بالحذف من الأجهزة الأخرى)
        if (key === 'terhal_settings' || key === 'terhal_counters' || key === 'terhal_notification_settings') {
          dataToSync[key] = {};
        } else {
          dataToSync[key] = [];
        }
      }
    });

    // إذا لم يكن هناك بيانات فلا داعي للرفع، ولكن الآن مع وجود الأصفار ستكون دائماً لها length
    if (Object.keys(dataToSync).length === 0) return;

    // تشفير الحزمة كاملة
    const ciphertext = encryptData(dataToSync);

    // البحث عن سجل المستخدم (هل رفع بيانات سابقاً؟)
    const { data: existing } = await supabase
      .from('encrypted_bookings')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    if (existing) {
      // تحديث البيانات الموجودة
      await supabase
        .from('encrypted_bookings')
        .update({ data_ciphertext: ciphertext, created_at: new Date().toISOString() })
        .eq('id', existing.id);
    } else {
      // إدخال لأول مرة
      await supabase
        .from('encrypted_bookings')
        .insert({ email, data_ciphertext: ciphertext });
    }
    
    console.log('✅ [Sync] تم رفع وتشفير البيانات للسحابة بنجاح');
    lastKnownCiphertext = ciphertext; // نحفظه لدينا حتى لا نقوم بتنزيله مرة أخرى في الخطوة التالية
    
    // استخدم الأصلي حتى لا ندخل في حلقة لا نهائية
    const originalSetItem = window.localStorage.constructor.prototype.setItem;
    originalSetItem.call(localStorage, 'terhal_last_known_hash', ciphertext);

  } catch (error) {
    if (isManual) throw error;
    // في حال حصل خطأ، نعيد علامة التعليق لكي يتم المحاولة مرة أخرى لاحقاً
    const originalSetItem = window.localStorage.constructor.prototype.setItem;
    originalSetItem.call(localStorage, 'terhal_pending_sync', 'true');
    console.error('❌ [Sync Error] خطأ أثناء الرفع للسحابة:', error);
  } finally {
    isSyncing = false;
    // إذا ظهرت أحداث جديدة أثناء المزامنة، أو أن الـ queue كانت شغالة، قم بالمحاولة مرة أخرى
    if (syncQueued || localStorage.getItem('terhal_pending_sync') === 'true') {
        setTimeout(() => pushToCloud(), 1000);
    }
  }
};

/**
 * 2. تنزيل البيانات من السحابة إلى الجهاز (مزامنة عكسية + فك تشفير)
 */
export const pullFromCloud = async (isManual = false) => {
  if (!navigator.onLine) return;

  const email = localStorage.getItem('user_email');
  if (!email) return;

  try {
    const { data, error } = await supabase
      .from('encrypted_bookings')
      .select('data_ciphertext, created_at')
      .eq('email', email)
      .maybeSingle();

    if (error) throw error;

    if (data && data.data_ciphertext) {
      if (data.data_ciphertext === 'FACTORY_RESET') {
        const originalSetItem = window.localStorage.constructor.prototype.setItem;
        originalSetItem.call(localStorage, 'terhal_last_known_hash', 'FACTORY_RESET');
        if (window.require) {
          const { ipcRenderer } = window.require('electron');
          ipcRenderer.invoke('app-factory-reset', { shouldBackup: false }).then(() => {
            window.location.reload();
          }).catch(console.error);
        } else {
          localStorage.clear();
          window.location.reload();
        }
        return;
      }
      if (data.data_ciphertext === 'FACTORY_RESET') {
        const originalSetItem = window.localStorage.constructor.prototype.setItem;
        originalSetItem.call(localStorage, 'terhal_last_known_hash', 'FACTORY_RESET');
        if (window.require) {
          const { ipcRenderer } = window.require('electron');
          ipcRenderer.invoke('app-factory-reset', { shouldBackup: false }).then(() => {
            window.location.reload();
          }).catch(console.error);
        } else {
          localStorage.clear();
          window.location.reload();
        }
        return;
      }
      if (!isManual && (data.data_ciphertext === lastKnownCiphertext || data.data_ciphertext === localStorage.getItem('terhal_last_known_hash'))) {
         // إذا لم تتغير البيانات المشفرة منذ آخر مرة نزلناها أو رفعناها، يتم إيقاف العملية
         return;
      }
      lastKnownCiphertext = data.data_ciphertext;
      
      const originalSetItemHash = window.localStorage.constructor.prototype.setItem;
      originalSetItemHash.call(localStorage, 'terhal_last_known_hash', data.data_ciphertext);
      
      const decryptedData = decryptData(data.data_ciphertext);
      
      if (decryptedData && typeof decryptedData === 'object') {
        let hasChanges = false;
        isSyncing = true; // نوقف الرفع أثناء التنزيل حتى لا يحدث لوب

        try {
          // وضع البيانات المفكوكة في الـ Local Storage
          Object.keys(decryptedData).forEach(key => {
            const cloudRaw = decryptedData[key];
            const cloudValue = typeof cloudRaw === 'string' ? cloudRaw : JSON.stringify(cloudRaw);
            const localValue = localStorage.getItem(key);
            
            // تحقق صارم من أن هناك اختلاف حقيقي (لأن طول المصفوفة أو حجم العنصر يمكن أن يكون أقل لو تم مسح عنصر)
            if (localValue !== cloudValue) {
              const originalSetItem = window.localStorage.constructor.prototype.setItem;
              originalSetItem.call(localStorage, key, cloudValue);
              hasChanges = true;
            }
          });

          // التحقق من المفاتيح المحلية التي لم تعد موجودة في السحابة
          SYNC_KEYS.forEach(key => {
              if (!(key in decryptedData) && localStorage.getItem(key) !== null) {
                const val = localStorage.getItem(key);
                // فقط إذا كان مفتاح حقيقي تم حذفه
              if (val !== null && val !== '[]' && val !== '{}' && val !== '""' && val !== 'null') {
                const originalRemoveItem = window.localStorage.constructor.prototype.removeItem;
                originalRemoveItem.call(localStorage, key);
                // نعيد تهيئته بقيمة فارغة بدلاً من حذفه نهائياً لتفادي كراش التطبيق
                const originalSetItem = window.localStorage.constructor.prototype.setItem;
                originalSetItem.call(localStorage, key, '[]'); // أو '{}' حسب المفتاح ولكن '[]' هي الأغلب للحجوزات
                  hasChanges = true;
                }
              }
          });
        } finally {
          isSyncing = false; // نفتح الرفع مرة أخرى
        }

        if (hasChanges) {
          console.log('⬇️ [Sync] تم تنزيل بيانات جديدة من السحابة وتحديث التطبيق');
          // إشعار التطبيق بأن هناك بيانات جديدة ليقوم بتحديث الشاشة بدون ريفرش للصفحة
          window.dispatchEvent(new Event('cloud_data_synced'));
        }
      }
    }
  } catch (error) {
    if (isManual) throw error;
    console.error('❌ [Sync Pull Error] خطأ أثناء تنزيل البيانات:', error);
  }
};

let isEngineStarted = false;

/**
 * 3. تشغيل المزامنة التلقائية اللحظية (Real-time Listener)
 */
export const startSyncEngine = () => {
  if (isEngineStarted) return;
  isEngineStarted = true;

  const email = localStorage.getItem('user_email');
  if (!email) return;

  console.log('🚀 [Sync Engine] بدء محرك المزامنة السحابية...');

  // 3- مراقبة التعديلات المحلية (إذا قام المستخدم بإضافة حجز، نرفعه للسحابة)
  // سنقوم بتغليف دالة setItem الخاصة بالمتصفح لالتقاط أي حفظ محلي يتم في التطبيق
  const originalSetItem = localStorage.setItem;
  localStorage.setItem = function(key, value) {
    originalSetItem.apply(this, [key, value]);
    if (SYNC_KEYS.includes(key)) {
      // وضع علامة أن هناك بيانات لم تُرفع بعد (تفيدنا إذا انقطع النت)
      originalSetItem.call(this, 'terhal_pending_sync', 'true');
      
      // وضع تأخير بسيط لتجميع التعديلات السريعة (Debounce)
      clearTimeout((window as any).syncTimeout);
      (window as any).syncTimeout = setTimeout(() => {
        pushToCloud();
      }, 500); // 500ms لتسريع رفع البيانات فوراً
    }
  };

  const originalRemoveItem = localStorage.removeItem;
  localStorage.removeItem = function(key) {
    originalRemoveItem.apply(this, [key]);
    if (SYNC_KEYS.includes(key)) {
      originalSetItem.call(this, 'terhal_pending_sync', 'true');
      clearTimeout((window as any).syncTimeout);
      (window as any).syncTimeout = setTimeout(() => {
        pushToCloud();
      }, 500); // 500ms 
    }
  };

  // 1- سحب البيانات أو رفعها عند أول تشغيل للتطبيق
  // إذا كان هناك بيانات أوفلاين لم ترفع، نرفعها أولاً! إذا لا يسحب عادي
  if (localStorage.getItem('terhal_pending_sync') === 'true') {
    console.log('🔄 [Sync] جاري رفع تعديلات تمت في وضع الأوفلاين...');
    pushToCloud();
  } else {
    pullFromCloud();
  }

  // 4- رفع البيانات فور عودة الإنترنت إذا كان مقطوعاً
  window.addEventListener('online', () => {
    console.log('🌐 [Sync] عاد الاتصال بالإنترنت، جاري التزامن التلقائي...');
    if (localStorage.getItem('terhal_pending_sync') === 'true') {
       pushToCloud();
    } else {
       pullFromCloud();
    }
  });

  // 2- الاستماع لأي تغيير من الأجهزة الأخرى
  // مسح المراقبة السابقة (إن وجدت) لتجنب تكرار الأحداث والخطأ
  supabase.removeAllChannels();

  supabase.channel('sync-channel')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'encrypted_bookings', filter: `email=eq.${email}` },
      (payload) => {
        console.log('🔄 [Sync] رصد تغيير في السحابة (من جهاز آخر)... جاري التنزيل');
        pullFromCloud();
      }
    )
    .subscribe();

  // 6- التحقق الدوري الذكي (Polling): مفيد جداً في حالة عدم قدرة السحابة إرسال الإشعارات بشكل لحظي بسبب حجب مزود الخدمة أو قيود الأجهزة!
  // سيعمل كل 8 ثواني ولن يستهلك موارد لأننا نتحقق من `lastKnownCiphertext` فقط! لذلك إذا حصل تغيير سينزله ويحدث الشاشة تلقائياً
  setInterval(() => {
    if (!isSyncing && navigator.onLine) {
        pullFromCloud();
    }
  }, 8000);

  // 5- توفير مزامنة إجبارية عند إغلاق الموقع إذا كانت هناك بيانات بالانتظار
  window.addEventListener('beforeunload', (e) => {
    if (localStorage.getItem('terhal_pending_sync') === 'true') {
      // إجبار المتصفح على رفع البيانات قبل الخروج لمنع ضياع أو عدم تزامن الحذف
      pushToCloud();
    }
  });
};

export const manualPushToCloud = async () => {
    try {
        await pushToCloud(true);
        console.log('Manual Push Success');
        return true;
    } catch(e) {
        console.error(e);
        return false;
    }
};

export const manualPullFromCloud = async () => {
    try {
        const email = localStorage.getItem('user_email');
        if (!email) return false;
        await pullFromCloud(true);
        console.log('Manual Pull Success');
        return true;
    } catch(e) {
        console.error(e);
        return false;
    }
};

/**
 * 4. إنشاء نسخة احتياطية من البيانات المحلية والسحابية
 */
export const createBackup = async () => {
    try {
        const email = localStorage.getItem('user_email');
        if (!email) {
            console.error('❌ لا يمكن إنشاء نسخة احتياطية بدون بريد إلكتروني');
            return false;
        }

        // جمع جميع البيانات المحلية
        const backupData: Record<string, any> = {};
        SYNC_KEYS.forEach(key => {
            const data = localStorage.getItem(key);
            if (data && data !== 'undefined' && data !== 'null') {
                try {
                    backupData[key] = JSON.parse(data);
                } catch {
                    backupData[key] = data;
                }
            }
        });

        // إضافة معلومات النسخة الاحتياطية
        const backupInfo = {
            timestamp: new Date().toISOString(),
            email: email,
            deviceName: navigator.userAgent || 'Unknown Device',
            backupData: backupData
        };

        // حفظ النسخة الاحتياطية في السحابة
        const { error } = await supabase
            .from('backup_records')
            .insert({
                email: email,
                backup_name: `Backup-${new Date().toLocaleDateString('ar-EG')}-${new Date().toLocaleTimeString('ar-EG')}`,
                backup_data: backupInfo,
                created_at: new Date().toISOString()
            });

        if (error) throw error;

        // حفظ معرف النسخة الاحتياطية محلياً
        const backupsList = JSON.parse(localStorage.getItem('terhal_backups_list') || '[]');
        const backupName = `Backup-${new Date().toLocaleDateString('ar-EG')}-${new Date().toLocaleTimeString('ar-EG')}`;
        backupsList.push({
            id: new Date().getTime(),
            name: backupName,
            timestamp: backupInfo.timestamp,
            size: JSON.stringify(backupData).length
        });
        localStorage.setItem('terhal_backups_list', JSON.stringify(backupsList));

        console.log('✅ تم إنشاء النسخة الاحتياطية بنجاح');
        return true;
    } catch (error) {
        console.error('❌ خطأ أثناء إنشاء النسخة الاحتياطية:', error);
        return false;
    }
};

/**
 * 5. حذف جميع البيانات من النسخة المحلية والسحابية
 */
export const deleteAllData = async () => {
    try {
        const email = localStorage.getItem('user_email');
        if (!email) {
            console.error('❌ لا يمكن حذف البيانات بدون بريد إلكتروني');
            return false;
        }

        // 1. إنشاء نسخة احتياطية أولاً
        console.log('💾 جاري إنشاء نسخة احتياطية قبل الحذف...');
        const backupSuccess = await createBackup();
        if (!backupSuccess) {
            console.warn('⚠️ لم يتم إنشاء النسخة الاحتياطية بشكل كامل، سيتم المتابعة مع الحذف');
        }

        // 2. حذف البيانات من السحابة
        console.log('☁️ جاري حذف البيانات من السحابة...');
        const { error: deleteError } = await supabase
            .from('encrypted_bookings')
            .delete()
            .eq('email', email);

        if (deleteError) throw deleteError;

        // 3. حذف جميع البيانات المحلية
        console.log('🗑️ جاري حذف البيانات المحلية...');
        SYNC_KEYS.forEach(key => {
            // إعادة تهيئة بدلاً من حذف نهائي لتجنب مشاكل التطبيق
            if (key === 'terhal_settings' || key === 'terhal_counters' || key === 'terhal_notification_settings') {
                localStorage.setItem(key, JSON.stringify({}));
            } else {
                localStorage.setItem(key, JSON.stringify([]));
            }
        });

        // 4. إزالة علم المزامنة
        localStorage.removeItem('terhal_pending_sync');
        localStorage.removeItem('terhal_last_known_hash');
        
        // 5. إعادة تعيين المتغيرات
        isSyncing = false;
        syncQueued = false;
        lastKnownCiphertext = '';

        console.log('✅ تم حذف جميع البيانات بنجاح وإعادة تعيين التطبيق');
        
        // إشعار التطبيق بأن البيانات تم حذفها
        window.dispatchEvent(new Event('data_cleared'));
        
        return true;
    } catch (error) {
        console.error('❌ خطأ أثناء حذف البيانات:', error);
        return false;
    }
};

/**
 * 6. استعادة النسخة الاحتياطية
 */
export const restoreFromBackup = async (backupId: number | null = null) => {
    try {
        const email = localStorage.getItem('user_email');
        if (!email) {
            console.error('❌ لا يمكن استعادة النسخة بدون بريد إلكتروني');
            return false;
        }

        let backupToRestore: any = null;

        if (backupId === null) {
            // إذا لم يحدد backupId، استعيد آخر نسخة احتياطية
            const { data, error } = await supabase
                .from('backup_records')
                .select('backup_data')
                .eq('email', email)
                .order('created_at', { ascending: false })
                .limit(1)
                .maybeSingle();

            if (error) throw error;
            if (!data) {
                console.warn('⚠️ لم يتم العثور على نسخة احتياطية');
                return false;
            }
            backupToRestore = data.backup_data;
        } else {
            // البحث عن نسخة احتياطية محددة من السحابة
            const { data, error } = await supabase
                .from('backup_records')
                .select('backup_data')
                .eq('email', email)
                .order('created_at', { ascending: false })
                .maybeSingle();

            if (error) throw error;
            if (!data) {
                console.warn('⚠️ لم يتم العثور على النسخة المطلوبة');
                return false;
            }
            backupToRestore = data.backup_data;
        }

        // استعادة البيانات للنسخة المحلية
        console.log('📂 جاري استعادة البيانات المحلية...');
        if (backupToRestore.backupData) {
            isSyncing = true;
            try {
                Object.keys(backupToRestore.backupData).forEach(key => {
                    const value = backupToRestore.backupData[key];
                    localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
                });
                console.log('✅ تم استعادة البيانات المحلية بنجاح');
            } finally {
                isSyncing = false;
            }
        }

        // رفع البيانات المستعادة للسحابة
        console.log('☁️ جاري رفع البيانات المستعادة للسحابة...');
        await pushToCloud();

        console.log('✅ تم استعادة النسخة الاحتياطية بنجاح');
        
        // إشعار التطبيق بأن البيانات تم استعادتها
        window.dispatchEvent(new Event('backup_restored'));
        
        return true;
    } catch (error) {
        console.error('❌ خطأ أثناء استعادة النسخة الاحتياطية:', error);
        return false;
    }
};

/**
 * 7. الحصول على قائمة النسخ الاحتياطية
 */
export const getBackupsList = async () => {
    try {
        const email = localStorage.getItem('user_email');
        if (!email) return [];

        const { data, error } = await supabase
            .from('backup_records')
            .select('id, backup_name, created_at')
            .eq('email', email)
            .order('created_at', { ascending: false })
            .limit(10); // آخر 10 نسخ احتياطية

        if (error) throw error;
        return data || [];
    } catch (error) {
        console.error('❌ خطأ أثناء جلب قائمة النسخ الاحتياطية:', error);
        return [];
    }
};

/**
 * 8. حذف نسخة احتياطية قديمة
 */
export const deleteBackup = async (backupId: number) => {
    try {
        const email = localStorage.getItem('user_email');
        if (!email) return false;

        const { error } = await supabase
            .from('backup_records')
            .delete()
            .eq('id', backupId)
            .eq('email', email);

        if (error) throw error;
        console.log('✅ تم حذف النسخة الاحتياطية بنجاح');
        return true;
    } catch (error) {
        console.error('❌ خطأ أثناء حذف النسخة الاحتياطية:', error);
        return false;
    }
};

/**
 * 9. حفظ نسخة احتياطية دائمة (للاستعادة عند طلب العميل)
 */
export const savePermanentBackup = async () => {
    try {
        const email = localStorage.getItem('user_email');
        if (!email) {
            console.error('❌ لا يمكن حفظ نسخة احتياطية دائمة بدون بريد إلكتروني');
            return false;
        }

        // جمع جميع البيانات المحلية
        const backupData: Record<string, any> = {};
        SYNC_KEYS.forEach(key => {
            const data = localStorage.getItem(key);
            if (data && data !== 'undefined' && data !== 'null') {
                try {
                    backupData[key] = JSON.parse(data);
                } catch {
                    backupData[key] = data;
                }
            }
        });

        // سحب نسخة من قاعدة البيانات السحابية (إن وجدت) لكي يتم نقلها للنسخ الدائمة
        const { data: dbData } = await supabase
            .from('encrypted_bookings')
            .select('data_ciphertext')
            .eq('email', email)
            .maybeSingle();

        // إضافة معلومات النسخة الدائمة
        const permanentBackup = {
            timestamp: new Date().toISOString(),
            email: email,
            deviceName: navigator.userAgent || 'Unknown Device',
            backupData: backupData,
            encrypted_db: dbData?.data_ciphertext || null,
            version: '2.0'
        };

        // حفظ أو تحديث النسخة الدائمة في السحابة
        const { error: upsertError } = await supabase
            .from('permanent_backups')
            .upsert({
                email: email,
                full_backup_data: permanentBackup,
                data_ciphertext: dbData?.data_ciphertext || null,
                updated_at: new Date().toISOString()
            }, { onConflict: 'email' });

        if (upsertError) throw upsertError;

        console.log('✅ تم حفظ النسخة الاحتياطية الدائمة بنجاح');
        return true;
    } catch (error) {
        console.error('❌ خطأ أثناء حفظ النسخة الدائمة:', error);
        return false;
    }
};

/**
 * 10. حذف جميع البيانات المحلية والسحابية مع حفظ نسخة دائمة
 */
export const deleteAllDataPermanently = async () => {
    try {
        const email = localStorage.getItem('user_email');
        if (!email) {
            console.error('❌ لا يمكن حذف البيانات بدون بريد إلكتروني');
            return false;
        }

        console.log('💾 جاري حفظ نسخة دائمة من البيانات...');
        // 1. حفظ نسخة احتياطية دائمة أولاً
        const backupSuccess = await savePermanentBackup();
        if (!backupSuccess) {
            console.warn('⚠️ لم تتمكن من حفظ النسخة الدائمة، لكن سيتم المتابعة مع الحذف');
        }

        console.log('☁️ جاري حذف البيانات من السحابة...');
        // 2. حذف البيانات المشفرة من السحابة
        const { error: deleteCloudError } = await supabase
            .from('encrypted_bookings')
            .delete()
            .eq('email', email);

        if (deleteCloudError) throw deleteCloudError;

        console.log('🗑️ جاري حذف النسخ الاحتياطية المؤقتة من السحابة...');
        // 3. حذف النسخ الاحتياطية المؤقتة
        const { error: deleteBackupsError } = await supabase
            .from('backup_records')
            .delete()
            .eq('email', email);

        if (deleteBackupsError) {
            console.warn('⚠️ تحذير: لم يتمكن من حذف النسخ المؤقتة:', deleteBackupsError);
        }

        console.log('💾 جاري حذف البيانات المحلية...');
        // 4. حذف جميع البيانات المحلية
        SYNC_KEYS.forEach(key => {
            if (key === 'terhal_settings' || key === 'terhal_counters' || key === 'terhal_notification_settings') {
                localStorage.setItem(key, JSON.stringify({}));
            } else {
                localStorage.setItem(key, JSON.stringify([]));
            }
        });

        // 5. حذف علم المزامنة
        localStorage.removeItem('terhal_pending_sync');
        localStorage.removeItem('terhal_last_known_hash');
        localStorage.removeItem('user_email');

        // 6. إعادة تعيين المتغيرات
        isSyncing = false;
        syncQueued = false;
        lastKnownCiphertext = '';

        console.log('✅ تم حذف جميع البيانات بنجاح');
        console.log('📝 النسخة الدائمة محفوظة في السحابة لاسترجاعها عند الحاجة');
        
        // إشعار التطبيق بأن البيانات تم حذفها
        window.dispatchEvent(new Event('all_data_deleted'));
        
        return true;
    } catch (error) {
        console.error('❌ خطأ أثناء حذف البيانات:', error);
        return false;
    }
};

/**
 * 11. استعادة النسخة الدائمة (للمسؤول فقط)
 */
export const restorePermanentBackup = async (userEmail: string) => {
    try {
        const { data, error } = await supabase
            .from('permanent_backups')
            .select('full_backup_data')
            .eq('email', userEmail)
            .maybeSingle();

        if (error) throw error;
        if (!data) {
            console.warn('⚠️ لم يتم العثور على نسخة احتياطية دائمة');
            return null;
        }

        console.log('✅ تم جلب النسخة الدائمة بنجاح');
        return data.full_backup_data;
    } catch (error) {
        console.error('❌ خطأ أثناء جلب النسخة الدائمة:', error);
        return null;
    }
};
