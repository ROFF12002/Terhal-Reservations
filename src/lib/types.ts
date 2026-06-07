export interface RoomDetail {
  id: string;
  type: string;
  quantity: number;
  view?: string;
  pricePerNight: number;
  meal: string;
  checkIn: string;
  checkOut: string;
  supplierBookingId?: string;
  supplierRoomId?: string;
  originalSupplierPrice?: number;
  isExternal?: boolean;
}

export interface Client {
  id: string;
  name: string;
  type: 'individual' | 'office';
  phone: string;
  email?: string;
  createdAt: string;
}

export interface Booking {
  id: string;
  systemNumber: string;
  guestName: string;
  clientName?: string;
  printClientName?: boolean;
  mobile: string;
  email?: string;
  hotelName: string;
  city?: string;
  country?: string;
  checkIn: string;
  checkOut: string;
  rooms: RoomDetail[];
  netAmount: number;
  vatAmount: number;
  totalAmount: number;
  depositPercentage: number;
  depositAmount: number;
  paidAmount: number;
  remainingAmount: number;
  confirmationDate: string;
  status: 'confirmed' | 'pending' | 'cancelled' | 'deposit_confirmed' | 'temporarily_cancelled';
  crNumber?: string;
  vatNumber?: string;
  hotelConfirmationNumber?: string;
  notes?: string;
  createdAt: string;
  exceptionGranted?: boolean;
}

export interface Manager {
  id: string;
  name: string;
  nameEn: string;
  title: string;
  titleEn: string;
  phones: string[];
}

export interface Receipt {
  id: string;
  receiptNumber: string;
  bookingSystemNumber?: string;
  date: string;
  receivedFrom: string;
  amount: number;
  amountInWords: string;
  paymentMethod: 'cash' | 'transfer';
  notes?: string;
  createdAt: string;
}

export interface CompanySettings {
  companyName: string;
  companyNameEn: string;
  companyEmail?: string;
  companyEmailEn?: string;
  crNumber: string;
  vatNumber: string;
  managerName: string;
  managerNameEn: string;
  managerTitle: string;
  managerTitleEn: string;
  phone1: string;
  phone2: string;
  additionalPhones: string[];
  managers?: Manager[];
  logoUrl?: string;
  backupSchedule?: 'none' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'on-exit';
  backupPath?: string;
  appPassword?: string;
  sectionVisibility?: Record<string, boolean>;
  sectionOrder?: string[];
  sectionLayoutMode?: 'vertical' | 'horizontal';
  cashierPassword?: string;
  cashierSectionVisibility?: Record<string, boolean>;
  cashierSectionOrder?: string[];
  adminPassword?: string;
  themeMode?: 'light' | 'dark';
  colorTheme?: string;
  taxRate?: number;
  timeMode?: 'auto' | 'manual';
  manualTimeOffset?: number;
  showHelpIcon?: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  companyName?: string;
  phone: string;
  email?: string;
  createdAt: string;
}

export interface SupplierBookingHotel {
  id: string;
  hotelName: string;
  city?: string;
  country?: string;
  checkIn: string;
  checkOut: string;
  rooms: RoomDetail[];
  netAmount: number;
  totalAmount: number;
  paidAmount?: number;
  remainingAmount?: number;
  status: 'confirmed' | 'pending' | 'cancelled';
  notes?: string;
}

export interface SupplierBooking {
  id: string;
  systemNumber: string;
  reservationNumber?: string;
  supplierId: string;
  supplierName: string;
  guestName: string;
  hotels: SupplierBookingHotel[];
  
  netAmount: number;
  totalAmount: number;
  paidAmount?: number;
  remainingAmount?: number;
  status: 'confirmed' | 'pending' | 'cancelled' | 'temporarily_cancelled';
  notes?: string;
  createdAt: string;

  hotelName?: string;
  city?: string;
  country?: string;
  checkIn?: string;
  checkOut?: string;
  rooms?: RoomDetail[];
}

export type PrintLanguage = 'ar' | 'en';

export interface AuditLog {
  id: string;
  timestamp: string;
  userRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  priority: 'low' | 'medium' | 'high';
  category: 'system' | 'booking' | 'receipt' | 'supplier' | 'financial' | 'reports';
  section?: string;
  entityId?: string;
  timestamp: string;
  read: boolean;
  targetRole: 'all' | 'manager' | 'cashier';
}

export interface NotificationSettings {
  enabled: boolean;
  desktopEnabled: boolean;
  soundEnabled: boolean;
  showBadge: boolean;
  notifyOnBooking: boolean;
  notifyOnReceipt: boolean;
  notifyOnSupplier: boolean;
  notifyOnSystem: boolean;
}