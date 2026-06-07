import { toast } from 'sonner';
import { Booking, Receipt, CompanySettings, Client, Supplier, SupplierBooking, AuditLog, AppNotification, NotificationSettings } from './types';

const BOOKINGS_KEY = 'terhal_bookings';
const RECEIPTS_KEY = 'terhal_receipts';
const SETTINGS_KEY = 'terhal_settings';
const COUNTER_KEY = 'terhal_counters';
const CLIENTS_KEY = 'terhal_clients';
const SUPPLIERS_KEY = 'terhal_suppliers';
const SUPPLIER_BOOKINGS_KEY = 'terhal_supplier_bookings';
const AUDIT_LOGS_KEY = 'terhal_audit_logs';
const BOOKING_DRAFT_KEY = 'terhal_booking_draft';
const SUPPLIER_PAYMENTS_LOG_KEY = 'terhal_supplier_payments_log';
const ROOM_ALLOCATION_LOG_KEY = 'terhal_room_allocations_log';
const NOTIFICATIONS_KEY = 'terhal_notifications';
const NOTIFICATION_SETTINGS_KEY = 'terhal_notification_settings';

// نوع الدفع على الموردين
export interface SupplierPayment {
  id: string;
  supplierBookingId: string;
  supplierBookingNumber: string;
  supplierId: string;
  supplierName: string;
  guestName: string;
  hotelName: string;
  amount: number;
  remainingAmount: number;
  paidAmount: number;
  notes?: string;
  timestamp: string;
  userName?: string;
  userRole?: string;
}

// نوع تتبع الغرف المحجوزة من الموردين
export interface RoomAllocationRecord {
  id: string;
  bookingId: string; // الحجز الرئيسي (العميل)
  bookingNumber: string;
  guestName: string;
  
  supplierBookingId: string; // حجز المورد
  supplierBookingNumber: string;
  supplierId: string;
  supplierName: string;
  
  roomType: string;
  quantity: number;
  pricePerNight: number;
  
  checkIn: string;
  checkOut: string;
  
  hotelName: string;
  city: string;
  country: string;
  
  notes?: string;
  timestamp: string;
}

// دوال سجل الدفعات للموردين
export function getSupplierPaymentsLog(): SupplierPayment[] {
  const data = localStorage.getItem(SUPPLIER_PAYMENTS_LOG_KEY);
  if (!data) return [];
  try {
    const logs = JSON.parse(data);
    if (Array.isArray(logs) && logs.length > 10000) {
      console.warn(`âڑ ï¸ڈ Large supplier payments log detected (${logs.length} items). Keeping recent 10000 entries.`);
      return logs.slice(0, 10000);
    }
    return logs;
  } catch (e) {
    console.error('Error parsing supplier payments log:', e);
    return [];
  }
}

export function addSupplierPayment(payment: Omit<SupplierPayment, 'id' | 'timestamp' | 'userName' | 'userRole'>) {
  setImmediate(() => {
    try {
      const logs = getSupplierPaymentsLog();
      const userName = localStorage.getItem('currentUserName') || 'نظام';
      const userRole = localStorage.getItem('currentUserRole') || 'system';
      
      let roleLabel = 'النظام';
      if (userRole === 'manager') roleLabel = 'المدير';
      else if (userRole === 'cashier') roleLabel = 'الكاشير';
      
      const newPayment: SupplierPayment = {
        ...payment,
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        userName,
        userRole: roleLabel
      };
      
      logs.unshift(newPayment);
      localStorage.setItem(SUPPLIER_PAYMENTS_LOG_KEY, JSON.stringify(logs.slice(0, 10000)));
    } catch (e) {
      console.warn('Failed to add supplier payment:', e);
    }
  });
}

export function updateSupplierInitialPayment(bookingId: string, newAmount: number) {
  setImmediate(() => {
    try {
      const logs = getSupplierPaymentsLog();
      // Find the payment associated with the booking's initial creation.
      // Assuming it's the oldest payment for this booking, or has a specific note.
      const bookingPayments = logs.filter(p => p.supplierBookingId === bookingId);
      
      if (bookingPayments.length > 0) {
        // Sort by timestamp to find the first one (oldest)
        bookingPayments.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
        const initialPayment = bookingPayments[0];
        
        // Find it in the main logs array
        const index = logs.findIndex(p => p.id === initialPayment.id);
        
        if (index !== -1) {
          if (newAmount > 0) {
            // Update the amount
            logs[index].amount = newAmount;
            
            // Adjust the notes if it says "دفع أثناء إنشاء الحجز" (Paid during booking creation)
            if (logs[index].notes && logs[index].notes.includes('دفع أثناء إنشاء الحجز')) {
               logs[index].notes = `تعديل الدفعة الأولى عند الحجز لتصبح ${newAmount} ر.س`;
            }
          } else {
             // If new amount is 0, remove the initial payment log entirely
             logs.splice(index, 1);
          }
          localStorage.setItem(SUPPLIER_PAYMENTS_LOG_KEY, JSON.stringify(logs.slice(0, 10000)));
        }
      } else if (newAmount > 0) {
         // If for some reason there was no initial payment log but now there is an amount, 
         // we should ideally add it, but it might fall back to handleSaveSupplierBooking to add if isNewBooking.
         // However, since it's an edit, we can add a new log for the retroactive initial payment.
      }
    } catch (e) {
      console.warn('Failed to update supplier initial payment:', e);
    }
  });
}

export function getSupplierPaymentsForSupplier(supplierId: string): SupplierPayment[] {
  return getSupplierPaymentsLog().filter(payment => payment.supplierId === supplierId);
}

export function getSupplierPaymentsForBooking(bookingId: string): SupplierPayment[] {
  return getSupplierPaymentsLog().filter(payment => payment.supplierBookingId === bookingId);
}

// حذف دفعة محددة و إعادة حساب المتبقي
export function deleteSupplierPayment(paymentId: string) {
  try {
    const logs = getSupplierPaymentsLog();
    const index = logs.findIndex(p => p.id === paymentId);
    
    if (index !== -1) {
      const deletedPayment = logs[index];
      logs.splice(index, 1);
      localStorage.setItem(SUPPLIER_PAYMENTS_LOG_KEY, JSON.stringify(logs.slice(0, 10000)));
      
      // تحديث حجز المورد لإعادة حساب المتبقي
      const booking = getSupplierBookings().find(b => b.id === deletedPayment.supplierBookingId);
      if (booking) {
        const remainingPayments = logs
          .filter(p => p.supplierBookingId === booking.id)
          .reduce((sum, p) => sum + p.amount, 0);
        
        booking.paidAmount = remainingPayments;
        booking.remainingAmount = booking.totalAmount - remainingPayments;
        saveSupplierBooking(booking);
      }
      
      return true;
    }
    return false;
  } catch (e) {
    console.warn('Failed to delete supplier payment:', e);
    return false;
  }
}

// تعديل مبلغ الدفعة وإعادة حساب المتبقي
export function updateSupplierPayment(paymentId: string, newAmount: number) {
  try {
    const logs = getSupplierPaymentsLog();
    const payment = logs.find(p => p.id === paymentId);
    
    if (!payment) return false;
    
    // تحديث المبلغ
    payment.amount = newAmount;
    
    // تحديث حجز المورد
    const booking = getSupplierBookings().find(b => b.id === payment.supplierBookingId);
    if (booking) {
      const totalPaid = logs
        .filter(p => p.supplierBookingId === booking.id)
        .reduce((sum, p) => sum + p.amount, 0);
      
      booking.paidAmount = totalPaid;
      booking.remainingAmount = booking.totalAmount - totalPaid;
      saveSupplierBooking(booking);
      
      // تحديث البيانات في كائن الدفعة أيضاً ليعكس الحالة الجديدة
      payment.paidAmount = totalPaid;
      payment.remainingAmount = booking.remainingAmount;
    }
    
    // حفظ logs بعد جميع التحديثات
    localStorage.setItem(SUPPLIER_PAYMENTS_LOG_KEY, JSON.stringify(logs.slice(0, 10000)));
    return true;
  } catch (e) {
    console.warn('Failed to update supplier payment:', e);
    return false;
  }
}

// حذف جميع دفعات مورد محدد
export function deleteSupplierPaymentsBySupplierId(supplierId: string) {
  try {
    const logs = getSupplierPaymentsLog();
    const filtered = logs.filter(p => p.supplierId !== supplierId);
    localStorage.setItem(SUPPLIER_PAYMENTS_LOG_KEY, JSON.stringify(filtered.slice(0, 10000)));
    return true;
  } catch (e) {
    console.warn('Failed to delete supplier payments:', e);
    return false;
  }
}

// حذف جميع دفعات حجز مورد محدد
export function deleteSupplierPaymentsByBookingId(bookingId: string) {
  try {
    const logs = getSupplierPaymentsLog();
    const filtered = logs.filter(p => p.supplierBookingId !== bookingId);
    localStorage.setItem(SUPPLIER_PAYMENTS_LOG_KEY, JSON.stringify(filtered.slice(0, 10000)));
    return true;
  } catch (e) {
    console.warn('Failed to delete supplier payments by booking:', e);
    return false;
  }
}

export function clearSupplierPaymentsLog() {
  localStorage.removeItem(SUPPLIER_PAYMENTS_LOG_KEY);
}

// دوال تتبع تخصيص الغرف
export function getRoomAllocationsLog(): RoomAllocationRecord[] {
  const data = localStorage.getItem(ROOM_ALLOCATION_LOG_KEY);
  if (!data) return [];
  try {
    const logs = JSON.parse(data);
    if (Array.isArray(logs) && logs.length > 20000) {
      console.warn(`âڑ ï¸ڈ Large room allocations log detected (${logs.length} items). Keeping recent 20000 entries.`);
      return logs.slice(0, 20000);
    }
    return logs;
  } catch (e) {
    console.error('Error parsing room allocations log:', e);
    return [];
  }
}

export function addRoomAllocation(allocation: Omit<RoomAllocationRecord, 'id' | 'timestamp'>) {
  setImmediate(() => {
    try {
      const logs = getRoomAllocationsLog();
      
      const newRecord: RoomAllocationRecord = {
        ...allocation,
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString()
      };
      
      logs.unshift(newRecord);
      localStorage.setItem(ROOM_ALLOCATION_LOG_KEY, JSON.stringify(logs.slice(0, 20000)));
    } catch (e) {
      console.warn('Failed to add room allocation:', e);
    }
  });
}

export function getRoomAllocationsForBooking(bookingId: string): RoomAllocationRecord[] {
  return getRoomAllocationsLog().filter(record => record.bookingId === bookingId);
}

export function getRoomAllocationsForSupplierBooking(supplierBookingId: string): RoomAllocationRecord[] {
  return getRoomAllocationsLog().filter(record => record.supplierBookingId === supplierBookingId);
}

export function clearRoomAllocationsLog() {
  localStorage.removeItem(ROOM_ALLOCATION_LOG_KEY);
}

export function getBookingDraft(): Partial<Booking> | null {
  const data = localStorage.getItem(BOOKING_DRAFT_KEY);
  return data ? JSON.parse(data) : null;
}

export function saveBookingDraft(draft: Partial<Booking>) {
  localStorage.setItem(BOOKING_DRAFT_KEY, JSON.stringify(draft));
}

export function clearBookingDraft() {
  localStorage.removeItem(BOOKING_DRAFT_KEY);
}

export function getAuditLogs(): AuditLog[] {
  const data = localStorage.getItem(AUDIT_LOGS_KEY);
  return data ? JSON.parse(data) : [];
}

export function addAuditLog(log: Omit<AuditLog, 'id' | 'timestamp' | 'userRole'>) {
  // Non-blocking: Queue audit log in background without waiting
  setImmediate(() => {
    try {
      const logs = getAuditLogs();
      const userRole = localStorage.getItem('currentUserRole') || 'system';
      let roleLabel = 'النظام';
      if (userRole === 'manager') roleLabel = 'المدير';
      else if (userRole === 'cashier') roleLabel = 'الكاشير';
      
      const newLog: AuditLog = {
        ...log,
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        userRole: roleLabel
      };
      
      logs.unshift(newLog);
      localStorage.setItem(AUDIT_LOGS_KEY, JSON.stringify(logs.slice(0, 1000))); // keep limit
    } catch (e) {
      console.warn('Failed to add audit log:', e);
    }
  });
}

export function clearAuditLogs() {
  localStorage.removeItem(AUDIT_LOGS_KEY);
}

export const defaultSettings: CompanySettings = {
  companyName: '',
  companyNameEn: '',
  companyEmail: '',
  companyEmailEn: '',
  crNumber: '',
  vatNumber: '',
  managerName: '',
  managerNameEn: '',
  managerTitle: '',
  managerTitleEn: '',
  phone1: '',
  phone2: '',
  additionalPhones: [],
  themeMode: 'light',
  colorTheme: 'blue',
  taxRate: 15,
  timeMode: 'auto',
  manualTimeOffset: 0,
  sectionVisibility: {
    dashboard: true,
    bookings: true,
    suppliers: true,
    supplierBookings: true,
    receipts: true,
    clients: true,
      'audit-log': true,
      settings: true
    },
    cashierSectionVisibility: {
      dashboard: false,
      'new-booking': false,
      confirmed: false,
      receipts: false,
      clients: false,
      'new-supplier-booking': false,
      'supplier-bookings': false,
      suppliers: false,
      'audit-log': false,
      settings: false
    }
};

interface Counters {
  booking: number;
  receipt: number;
  supplierBooking: number;
}

function getCounters(): Counters {
  const data = localStorage.getItem(COUNTER_KEY);
  return data ? { supplierBooking: 1000, ...JSON.parse(data) } : { booking: 1000, receipt: 5000, supplierBooking: 1000 };
}

function saveCounters(counters: Counters) {
  localStorage.setItem(COUNTER_KEY, JSON.stringify(counters));
}

export function generateBookingNumber(): string {
  const counters = getCounters();
  counters.booking += 1;
  saveCounters(counters);
  return `TRH-${counters.booking}`;
}

export function generateSupplierBookingNumber(): string {
  const counters = getCounters();
  counters.supplierBooking += 1;
  saveCounters(counters);
  return `SUP-${counters.supplierBooking}`;
}

export function generateReceiptNumber(): string {
  const counters = getCounters();
  counters.receipt += 1;
  saveCounters(counters);
  return `RV-${counters.receipt}`;
}

export function getBookings(): Booking[] {
  const data = localStorage.getItem(BOOKINGS_KEY);
  if (!data) return [];
  try {
    const bookings = JSON.parse(data);
    // تحديد حد أقصى: إذا كان هناك أكثر من 2000 حجز، احم الذاكرة بتحميل آخرها فقط
    if (Array.isArray(bookings) && bookings.length > 2000) {
      console.warn(`âڑ ï¸ڈ Large bookings dataset detected (${bookings.length} items). Loading recent 2000 bookings only.`);
      return bookings.slice(0, 2000);
    }
    return bookings;
  } catch (e) {
    console.error('Error parsing bookings:', e);
    return [];
  }
}

export function saveBooking(booking: Booking) {
  const bookings = getBookings();
  const idx = bookings.findIndex(b => b.id === booking.id);
  if (idx >= 0) {
    const existing = bookings[idx];
    let details = `تحديث بيانات الحجز للضيف ${booking.guestName}`;
    if (existing.status !== booking.status) {
      const statuses: any = { confirmed: 'مؤكد', pending: 'قيد الانتظار', cancelled: 'ملغي', deposit_confirmed: 'مؤكد بعربون' };
      details += ` | تغيير الحالة إلى ${statuses[booking.status] || booking.status}`;
    }
    if (existing.totalAmount !== booking.totalAmount || existing.netAmount !== booking.netAmount) {
      details += '' + ' | تغيير السعر إلى ' + booking.totalAmount + '';
    }
    
    // Update associated receipts if guestName changed
    if (existing.guestName !== booking.guestName) {
      const receipts = getReceipts();
      let updatedReceipts = false;
      receipts.forEach(r => {
        if (r.bookingSystemNumber === booking.systemNumber) {
          r.receivedFrom = booking.guestName;
          updatedReceipts = true;
        }
      });
      if (updatedReceipts) {
        localStorage.setItem(RECEIPTS_KEY, JSON.stringify(receipts));
      }
    }

    addAuditLog({ action: "تعديل حجز", entityType: "حجز جديد", entityId: booking.systemNumber, details });
    bookings[idx] = booking;
  } else {
    addAuditLog({ action: 'إضافة', entityType: 'حجز', entityId: booking.systemNumber, details: `إضافة حجز جديد للضيف ${booking.guestName} بمبلغ ${booking.totalAmount}` });
    bookings.unshift(booking);
  }
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings));
    
    if (idx < 0 && typeof saveNotification === 'function') {
      saveNotification({
        id: 'noti_' + Date.now() + Math.random().toString(36).substr(2, 5),
        title: 'حجز جديد',
        message: `تم إضافة حجز جديد للضيف ${booking.guestName} برقم ${booking.systemNumber}`,
        type: 'success',
        priority: 'medium',
        category: 'booking',
        section: 'bookings',
        entityId: booking.systemNumber,
        timestamp: new Date().toISOString(),
        read: false
      });
    }
    
    
  
  // Sync room allocations automatically
  syncRoomAllocationsForBooking(booking);
}

export function deleteBooking(id: string) {
  const bookings = getBookings();
  const booking = bookings.find(b => b.id === id);
  if (booking) {
    addAuditLog({ action: 'حذف', entityType: 'حجز', entityId: booking.systemNumber, details: `حذف الحجز الخاص بالضيف ${booking.guestName}` });
    
    // Sync (remove) allocations
    syncRoomAllocationsForBooking({ ...booking, status: 'cancelled' });

    // === Cascading delete of linked receipts ===
    const receipts = getReceipts();
    const relatedReceipts = receipts.filter(r => r.bookingSystemNumber === booking.systemNumber);
    if (relatedReceipts.length > 0) {
      const filteredReceipts = receipts.filter(r => r.bookingSystemNumber !== booking.systemNumber);
      localStorage.setItem(RECEIPTS_KEY, JSON.stringify(filteredReceipts));
      relatedReceipts.forEach(r => {
        addAuditLog({ action: 'حذف', entityType: 'سند', entityId: r.receiptNumber, details: `حذف السند ${r.receiptNumber} الخاص بالحجز المحذوف ${booking.systemNumber}` });
      });
    }
  }
  const filtered = bookings.filter(b => b.id !== id);
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(filtered));
}

function syncRoomAllocationsForBooking(booking: Booking) {
  setImmediate(() => {
    try {
      let allocations = getRoomAllocationsLog();
      
      // 1. Remove ANY existing allocations for this booking to start fresh
      allocations = allocations.filter(a => a.bookingId !== booking.id);
      
      // 2. If it's not cancelled, create new ones matching the rooms and their supplierBookingId
      if (booking.status !== 'cancelled') {
        const allSupplierBookings = getSupplierBookings();
        
        booking.rooms.forEach(room => {
           const supplierId = room.supplierBookingId;
           if (!supplierId) return;
           
           // Match to an existing supplier booking using the supplierId and hotelName
           const matchedSupplierBooking = allSupplierBookings.find(sb => sb.id === supplierId || (sb.supplierId === supplierId && sb.hotelName === booking.hotelName));
           
           if (matchedSupplierBooking) {
             const newRecord: RoomAllocationRecord = {
               id: crypto.randomUUID(),
               timestamp: new Date().toISOString(),
               bookingId: booking.id,
               bookingNumber: booking.systemNumber,
               guestName: booking.guestName,
               supplierBookingId: matchedSupplierBooking.id,
               supplierBookingNumber: matchedSupplierBooking.systemNumber,
               supplierId: matchedSupplierBooking.supplierId,
               supplierName: matchedSupplierBooking.supplierName,
               roomType: room.type,
                 quantity: 1, // Fix: Each room object represents one physical room. room.quantity is actually the number of individuals
               pricePerNight: room.pricePerNight,
               checkIn: room.checkIn,
               checkOut: room.checkOut,
               hotelName: booking.hotelName,
               city: booking.city || '',
               country: booking.country || ''
             };
             allocations.unshift(newRecord);
           }
        });
      }
      
      localStorage.setItem(ROOM_ALLOCATION_LOG_KEY, JSON.stringify(allocations.slice(0, 20000)));
    } catch (e) {
      console.warn('Failed to sync room allocations:', e);
    }
  });
}

export function getReceipts(): Receipt[] {
  const data = localStorage.getItem(RECEIPTS_KEY);
  if (!data) return [];
  try {
    const receipts = JSON.parse(data);
    // حد أقصى: 2000 إيصالة فقط لتحسين الأداء
    if (Array.isArray(receipts) && receipts.length > 2000) {
      console.warn(`âڑ ï¸ڈ Large receipts dataset detected (${receipts.length} items). Loading recent 2000 receipts only.`);
      return receipts.slice(0, 2000);
    }
    return receipts;
  } catch (e) {
    console.error('Error parsing receipts:', e);
    return [];
  }
}

export function deleteReceipt(id: string) {
  const receipts = getReceipts();
  const receipt = receipts.find(r => r.id === id);
  if (receipt) {
    addAuditLog({ action: 'حذف', entityType: 'سند قبض', entityId: receipt.receiptNumber, details: `حذف سند قبض بمبلغ ${receipt.amount}` });
  }
  const filtered = receipts.filter(r => r.id !== id);
  localStorage.setItem(RECEIPTS_KEY, JSON.stringify(filtered));
}

export function saveReceipt(receipt: Receipt) {
  const receipts = getReceipts();
  const idx = receipts.findIndex(r => r.id === receipt.id);
  if (idx >= 0) {
    addAuditLog({ action: 'تعديل', entityType: 'سند قبض', entityId: receipt.receiptNumber, details: `تحديث سند قبض بمبلغ ${receipt.amount}` });
    receipts[idx] = receipt;
  } else {
    addAuditLog({ action: 'إضافة', entityType: 'سند قبض', entityId: receipt.receiptNumber, details: `إصدار سند قبض جديد بمبلغ ${receipt.amount}` });
    receipts.unshift(receipt);
  }
      localStorage.setItem(RECEIPTS_KEY, JSON.stringify(receipts));
    
    if (typeof saveNotification === 'function') {
      if (idx < 0) {
        saveNotification({
          id: 'noti_' + Date.now() + Math.random().toString(36).substr(2, 5),
          title: 'سند مالي جديد',
          message: `تم إنشاء سند مالي ${receipt.bookingSystemNumber ? `للحجز ${receipt.bookingSystemNumber}` : ''} بمبلغ ${receipt.amount}`,
          type: 'info',
          priority: 'low',
          category: 'receipt',
          section: 'receipts',
          entityId: receipt.receiptNumber,
          timestamp: new Date().toISOString(),
          read: false
        });
      } else {
        saveNotification({
          id: 'noti_' + Date.now() + Math.random().toString(36).substr(2, 5),
          title: 'تعديل سند مالي',
          message: `تم تعديل السند المالي ${receipt.bookingSystemNumber ? `للحجز ${receipt.bookingSystemNumber}` : ''} بمبلغ ${receipt.amount}`,
          type: 'info',
          priority: 'low',
          category: 'receipt',
          section: 'receipts',
          entityId: receipt.receiptNumber,
          timestamp: new Date().toISOString(),
          read: false
        });
      }
    }
    
    
}

export function getSettings(): CompanySettings {
  const data = localStorage.getItem(SETTINGS_KEY);
  let parsed: CompanySettings = data ? { ...defaultSettings, ...JSON.parse(data) } : { ...defaultSettings };
  
  if (!parsed.managers || parsed.managers.length === 0) {
    const phones = [parsed.phone1, parsed.phone2, ...(parsed.additionalPhones || [])].filter(Boolean);
    parsed.managers = [
      {
        id: crypto.randomUUID(),
        name: parsed.managerName || defaultSettings.managerName,
        nameEn: parsed.managerNameEn || defaultSettings.managerNameEn,
        title: parsed.managerTitle || defaultSettings.managerTitle,
        titleEn: parsed.managerTitleEn || defaultSettings.managerTitleEn,
        phones: phones.length > 0 ? phones : [defaultSettings.phone1, defaultSettings.phone2].filter(Boolean)
      }
    ];
  }
  return parsed;
}

export function saveSettings(settings: CompanySettings) {
  addAuditLog({ action: 'تعديل', entityType: 'إعدادات', entityId: 'settings', details: 'تحديث إعدادات النظام' });
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function getClients(): Client[] {
  const data = localStorage.getItem(CLIENTS_KEY);
  if (!data) {
    const clients = initClientsFromBookings();
    if (clients.length > 0) {
      localStorage.setItem(CLIENTS_KEY, JSON.stringify(clients));
      return clients;
    }
    return [];
  }
  try {
    const clients = JSON.parse(data);
    // حد أقصى: 2000 عميل
    if (Array.isArray(clients) && clients.length > 2000) {
      console.warn(`âڑ ï¸ڈ Large clients dataset detected (${clients.length} items). Loading recent 2000 clients to save memory.`);
      return clients.slice(0, 2000);
    }
    return clients;
  } catch (e) {
    console.error('Error parsing clients:', e);
    return [];
  }
}

function initClientsFromBookings(): Client[] {
  const bookings = getBookings();
  const clientsMap = new Map<string, Client>();
  
  for (const b of bookings) {
    const guestName = b.guestName || '';
    const mobile = b.mobile || '';
    if (!guestName && !mobile) continue;
    
    const key = `${guestName.trim().toLowerCase()}-${mobile.trim()}`;
    if (!clientsMap.has(key)) {
      clientsMap.set(key, {
        id: b.id || crypto.randomUUID(),
        name: guestName.trim(),
        phone: mobile.trim(),
        email: b.email ? b.email.trim() : undefined,
        type: 'individual', // Default value
        createdAt: b.createdAt || new Date().toISOString()
      });
    }
  }
  
  return Array.from(clientsMap.values());
}

export function saveClient(client: Client) {
  const clients = getClients();
  const idx = clients.findIndex(c => c.id === client.id);
  if (idx >= 0) {
    const oldClient = clients[idx];
    const oldName = oldClient.name ? oldClient.name.trim() : "";
    const newName = client.name ? client.name.trim() : "";
    const oldPhone = oldClient.phone ? oldClient.phone.trim() : "";
    const newPhone = client.phone ? client.phone.trim() : "";

    const hasNameChanged = oldName !== newName;
    const hasPhoneChanged = oldPhone !== newPhone;

    if (hasNameChanged || hasPhoneChanged) {
      // 1. Update all related Bookings
      const bookings = getBookings();
      let bookingsUpdated = false;
      const clientBookingsIds = new Set<string>();

      bookings.forEach(b => {
        const bName = b.guestName ? b.guestName.trim() : "";
        const bPhone = b.mobile ? b.mobile.trim() : "";
        if (bName === oldName && (!oldPhone || bPhone === oldPhone)) {
          b.guestName = newName;
          if (hasPhoneChanged) {
            b.mobile = newPhone || b.mobile;
          }
          bookingsUpdated = true;
          clientBookingsIds.add(b.systemNumber);
        }
      });
      if (bookingsUpdated) {
        localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings));
      }

      // 2. Update all related Receipts
      const receipts = getReceipts();
      let receiptsUpdated = false;
      receipts.forEach(r => {
        const rReceivedFrom = r.receivedFrom ? r.receivedFrom.trim() : "";
        if (rReceivedFrom === oldName || (r.bookingSystemNumber && clientBookingsIds.has(r.bookingSystemNumber))) {
          r.receivedFrom = newName;
          receiptsUpdated = true;
        }
      });

      if (receiptsUpdated) {
        localStorage.setItem(RECEIPTS_KEY, JSON.stringify(receipts));
      }
    }

    addAuditLog({ action: "تعديل", entityType: "عميل", entityId: client.id, details: `تحديث بيانات العميل ${client.name}` });
    clients[idx] = client;
  } else {
    addAuditLog({ action: "إضافة", entityType: "عميل", entityId: client.id, details: `إضافة عميل جديد ${client.name}` });
    clients.unshift(client);
  }
  localStorage.setItem(CLIENTS_KEY, JSON.stringify(clients));
}

export function deleteClient(id: string) {
  const clients = getClients();
  const client = clients.find(c => c.id === id);
  if (client) {
    addAuditLog({ action: 'حذف', entityType: 'عميل', entityId: id, details: `حذف العميل ${client.name}` });

    // === Cascading delete of linked bookings ===
    const bookings = getBookings();
    const clientBookings = bookings.filter(b => b.guestName.trim() === client.name.trim() && b.mobile.trim() === client.phone.trim());
    
    clientBookings.forEach(cb => {
      deleteBooking(cb.id);
    });
  }
  const filtered = clients.filter(c => c.id !== id);
  localStorage.setItem(CLIENTS_KEY, JSON.stringify(filtered));
}

export function calculateNights(checkIn: string, checkOut: string): number {
  const d1 = new Date(checkIn);
  const d2 = new Date(checkOut);
  const diff = Math.ceil((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}
export function getSuppliers(): Supplier[] { 
  const data = localStorage.getItem(SUPPLIERS_KEY); 
  if (!data) return [];
  try {
    const suppliers = JSON.parse(data);
    // حد أقصى: 1000 مورد
    if (Array.isArray(suppliers) && suppliers.length > 1000) {
      console.warn(`âڑ ï¸ڈ Large suppliers dataset detected (${suppliers.length} items). Loading recent 1000 suppliers to save memory.`);
      return suppliers.slice(0, 1000);
    }
    return suppliers;
  } catch (e) {
    console.error('Error parsing suppliers:', e);
    return [];
  }
}
export function saveSupplier(supplier: Supplier) {
  const suppliers = getSuppliers();
  const idx = suppliers.findIndex(s => s.id === supplier.id);
  if (idx >= 0) {
    addAuditLog({ action: 'تعديل', entityType: 'مورد', entityId: supplier.id, details: `تحديث بيانات المورد ${supplier.name}` });
    suppliers[idx] = supplier;
  } else {
    addAuditLog({ action: 'إضافة', entityType: 'مورد', entityId: supplier.id, details: `إضافة مورد جديد ${supplier.name}` });
    suppliers.unshift(supplier);
  }
  localStorage.setItem(SUPPLIERS_KEY, JSON.stringify(suppliers));
}
export function deleteSupplier(id: string) {
  const suppliers = getSuppliers();
  const supplier = suppliers.find(s => s.id === id);
  if (supplier) {
    addAuditLog({ action: 'حذف', entityType: 'مورد', entityId: id, details: `حذف المورد ${supplier.name}` });
    
    // حذف جميع حجوزات المورد أولاً
    const bookings = getSupplierBookings();
    const filteredBookings = bookings.filter(b => b.supplierId !== id);
    localStorage.setItem(SUPPLIER_BOOKINGS_KEY, JSON.stringify(filteredBookings));
    
    // حذف جميع دفعات المورد
    deleteSupplierPaymentsBySupplierId(id);
  }
  const filtered = suppliers.filter(s => s.id !== id);
  localStorage.setItem(SUPPLIERS_KEY, JSON.stringify(filtered));
}
export function getSupplierBookings(): SupplierBooking[] {
  const data = localStorage.getItem(SUPPLIER_BOOKINGS_KEY);
  if (!data) return [];
  try {
    const rawData = JSON.parse(data);
    const bookings = rawData.map((booking: any) => {
      // MIGRATION: Convert old single-hotel structure to multi-hotel structure
      if (!booking.hotels && booking.hotelName) {
        booking.hotels = [{
          id: booking.id + '-hotel-1',
          hotelName: booking.hotelName,
          city: booking.city,
          country: booking.country,
          checkIn: booking.checkIn,
          checkOut: booking.checkOut,
          rooms: booking.rooms || [],
          netAmount: booking.netAmount || 0,
          totalAmount: booking.totalAmount || 0,
          paidAmount: booking.paidAmount || 0,
          remainingAmount: booking.remainingAmount || 0,
          status: booking.status,
          notes: booking.notes
        }];
      } else if (!booking.hotels) {
        booking.hotels = [];
      }
      return booking;
    });
    
    // Sort logic from before?
    return bookings;
  } catch (e) {
    console.error('Error parsing supplier bookings:', e);
    return [];
  }
}
export function saveSupplierBooking(booking: SupplierBooking) {
  const bookings = getSupplierBookings();
  const idx = bookings.findIndex(b => b.id === booking.id);
  if (idx >= 0) {
    addAuditLog({ action: 'تعديل', entityType: 'حجز مورد', entityId: booking.systemNumber, details: `تحديث حجز مورد للضيف ${booking.guestName}` });
    bookings[idx] = booking;
  } else {
    addAuditLog({ action: 'إضافة', entityType: 'حجز مورد', entityId: booking.systemNumber, details: `إضافة حجز مورد للضيف ${booking.guestName}` });
    bookings.unshift(booking);
  }
  localStorage.setItem(SUPPLIER_BOOKINGS_KEY, JSON.stringify(bookings));
}
export function deleteSupplierBooking(id: string) {
  const bookings = getSupplierBookings();
  const booking = bookings.find(b => b.id === id);
  if (booking) {
    addAuditLog({ action: 'حذف', entityType: 'حجز مورد', entityId: booking.systemNumber, details: `حذف حجز المورد ${booking.systemNumber}` });
    // حذف جميع دفعات الحجز
    deleteSupplierPaymentsByBookingId(id);
  }
  const filtered = bookings.filter(b => b.id !== id);
  localStorage.setItem(SUPPLIER_BOOKINGS_KEY, JSON.stringify(filtered));
}


export function getNotifications(): AppNotification[] {
  const data = localStorage.getItem(NOTIFICATIONS_KEY);
  return data ? JSON.parse(data) : [];
}

export function saveNotification(notification: AppNotification) {
  const notifications = getNotifications();
  const isDuplicate = notifications.some(n => n.title === notification.title && n.message === notification.message && (new Date().getTime() - new Date(n.timestamp).getTime() < 5000));
  if (!isDuplicate) {
    notifications.unshift(notification);
    if (notifications.length > 1000) { notifications.length = 1000; }
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));
    window.dispatchEvent(new CustomEvent('terhal-notification'));
    
    const settings = getNotificationSettings();
    if (settings && settings.enabled) {
      // 1. Toast UI Notification
      const toastOpts = {
        description: notification.message,
        duration: 5000,
      };
      
      switch (notification.type) {
        case 'success': toast.success(notification.title, toastOpts); break;
        case 'error': toast.error(notification.title, toastOpts); break;
        case 'warning': toast.warning(notification.title, toastOpts); break;
        default: toast(notification.title, toastOpts); break;
      }
      
      // 2. Desktop OS Notification
      if (settings.desktopEnabled && 'Notification' in window) {
        if (Notification.permission === 'granted') {
          new Notification(notification.title, { body: notification.message, icon: '/favicon.ico' });
        } else if (Notification.permission !== 'denied') {
          Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
              new Notification(notification.title, { body: notification.message, icon: '/favicon.ico' });
            }
          });
        }
      }
    }
  }
}

export function markNotificationAsRead(id: string) {
  const notifications = getNotifications();
  const index = notifications.findIndex(n => n.id === id);
  if (index !== -1) {
    notifications[index].read = true;
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));
    window.dispatchEvent(new CustomEvent('terhal-notification'));
  }
}

export function markAllNotificationsAsRead() {
  const notifications = getNotifications();
  let changed = false;
  notifications.forEach(n => { if (!n.read) { n.read = true; changed = true; } });
  if (changed) {
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));
    window.dispatchEvent(new CustomEvent('terhal-notification'));
  }
}

export function deleteNotification(id: string) {
  const notifications = getNotifications().filter(n => n.id !== id);
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));
  window.dispatchEvent(new CustomEvent('terhal-notification'));
}

export function clearNotifications() {
  localStorage.removeItem(NOTIFICATIONS_KEY);
  window.dispatchEvent(new CustomEvent('terhal-notification'));
}

export function getNotificationSettings(): NotificationSettings {
  const data = localStorage.getItem(NOTIFICATION_SETTINGS_KEY);
  if (data) { return JSON.parse(data); }
  return { enabled: true, desktopEnabled: true, soundEnabled: true, showBadge: true, notifyOnBooking: true, notifyOnReceipt: true, notifyOnSupplier: true, notifyOnSystem: true };
}

export function saveNotificationSettings(settings: NotificationSettings) {
  localStorage.setItem(NOTIFICATION_SETTINGS_KEY, JSON.stringify(settings));
}




