import { getSettings } from './storage';

export function getAllData() {
  return {
    bookings: localStorage.getItem('terhal_bookings'),
    receipts: localStorage.getItem('terhal_receipts'),
    settings: localStorage.getItem('terhal_settings'),
    counters: localStorage.getItem('terhal_counters'),
    clients: localStorage.getItem('terhal_clients'),
    suppliers: localStorage.getItem('terhal_suppliers'),
    supplier_bookings: localStorage.getItem('terhal_supplier_bookings'),
    notifications: localStorage.getItem('terhal_notifications'),
    notification_settings: localStorage.getItem('terhal_notification_settings'),
  };
}

export function restoreData(dataString: string) {
  try {
    const data = JSON.parse(dataString);
    if (data.bookings) localStorage.setItem('terhal_bookings', data.bookings);
    if (data.receipts) localStorage.setItem('terhal_receipts', data.receipts);
    if (data.settings) localStorage.setItem('terhal_settings', data.settings);
    if (data.counters) localStorage.setItem('terhal_counters', data.counters);
    if (data.clients) localStorage.setItem('terhal_clients', data.clients);
    if (data.suppliers) localStorage.setItem('terhal_suppliers', data.suppliers);
    if (data.supplier_bookings) localStorage.setItem('terhal_supplier_bookings', data.supplier_bookings);
    if (data.notifications) localStorage.setItem('terhal_notifications', data.notifications);
    if (data.notification_settings) localStorage.setItem('terhal_notification_settings', data.notification_settings);
    return true;
  } catch (error) {
    console.error("Restore failed", error);
    return false;
  }
}

export function clearData() {
    localStorage.removeItem('terhal_bookings');
    localStorage.removeItem('terhal_receipts');
    localStorage.removeItem('terhal_counters');
    localStorage.removeItem('terhal_clients');
    localStorage.removeItem('terhal_suppliers');
    localStorage.removeItem('terhal_supplier_bookings');
    localStorage.removeItem('terhal_settings');
    localStorage.removeItem('terhal_audit_logs');
    localStorage.removeItem('terhal_booking_draft');
    localStorage.removeItem('terhal_notifications');
    localStorage.removeItem('terhal_notification_settings');
    localStorage.clear();
    // Clear everything just in case
    localStorage.clear();
}

export function downloadBackup() {
    const data = getAllData();
    const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const dateStr = new Date().toISOString().split('T')[0];
    a.download = `terhal_backup_${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

export function saveNativeBackup(pathStr: string, manual: boolean = false) {
    // Only works in Electron
    // @ts-ignore
    if (typeof window !== 'undefined' && window.require) {
      try {
        // @ts-ignore
        const fs = window.require('fs');
        // @ts-ignore
        const path = window.require('path');
        const data = getAllData();
        const dateStr = new Date().toISOString().split('T')[0];
        const timeStr = new Date().toTimeString().split(':')[0] + '-' + new Date().toTimeString().split(':')[1];
        const fileName = `terhal_backup_${dateStr}_${timeStr}${manual ? '_manual' : ''}.json`;
        const fullPath = path.join(pathStr, fileName);
        fs.writeFileSync(fullPath, JSON.stringify(data, null, 2), 'utf-8');
        return true;
      } catch (err) {
        console.error('Failed native backup', err);
        return false;
      }
    }
    return false;
}
