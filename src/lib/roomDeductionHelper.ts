/**
 * مساعد إدارة خفض الغرف من المورد
 * عندما يتم إضافة حجز جديد للعميل من حجوزات المورد
 * نقوم بخفض عدد الغرف من رصيد المورد
 */

import {
  getRoomAllocationsLog,
  getSupplierBookings,
  getBookings,
  addRoomAllocation,
  RoomAllocationRecord
} from './storage';

/**
 * حساب عدد الغرف المتاحة من نوع معين لمورد معين وفندق معين
 */
export function getAvailableRoomsCount(
  supplierId: string,
  hotelName: string,
  roomType: string
): number {
  const bookings = getSupplierBookings();
  const allocations = getRoomAllocationsLog();

  // حساب إجمالي الغرف من الحجز
  const supplierBooking = bookings.find(
    b => b.supplierId === supplierId && b.hotels?.some((h: any) => h.hotelName === hotelName)
  );

  if (!supplierBooking) return 0;

  const targetHotel = supplierBooking.hotels?.find((h: any) => h.hotelName === hotelName);

  const totalRoomsOfType = (targetHotel?.rooms || []).filter(
    (r: any) => r.type === roomType
  ).length;

  // حساب الغرف المستخدمة (المخصصة)
  const usedRoomsOfType = allocations
    .filter(
      a =>
        a.supplierId === supplierId &&
        a.hotelName === hotelName &&
        a.roomType === roomType
    )
    .reduce((sum, a) => sum + 1, 0);

  return totalRoomsOfType - usedRoomsOfType;
}

/**
 * إنشء سجل تخصيص جديد عندما يختار العميل غرف من حجز المورد
 */
export function createRoomAllocation(
  supplierId: string,
  supplierBookingId: string,
  supplierName: string,
  hotelName: string,
  roomType: string,
  quantity: number,
  city: string,
  country: string,
  checkInDate: string,
  checkOutDate: string,
  guestBookingId: string,
  guestName: string
): Omit<RoomAllocationRecord, 'id' | 'timestamp'> {
  return {
    bookingId: guestBookingId,
    bookingNumber: '',
    guestName,
    supplierBookingId,
    supplierBookingNumber: '',
    supplierId,
    supplierName,
    roomType,
    quantity,
    pricePerNight: 0,
    checkIn: checkInDate,
    checkOut: checkOutDate,
    hotelName,
    city,
    country
  };
}

/**
 * إضافة سجل تخصيص جديد وحفظه
 */
export function addRoomAllocationRecord(allocation: Omit<RoomAllocationRecord, 'id' | 'timestamp'>): void {
  addRoomAllocation(allocation);
}

/**
 * التحقق من توفر الغرف المطلوبة
 */
export function validateRoomAvailability(
  supplierId: string,
  hotelName: string,
  roomType: string,
  requestedQuantity: number
): {
  available: boolean;
  availableCount: number;
  message: string;
} {
  const availableCount = getAvailableRoomsCount(
    supplierId,
    hotelName,
    roomType
  );
  const available = availableCount >= requestedQuantity;

  return {
    available,
    availableCount,
    message: available
      ? `متاح: ${availableCount} غرفة من نوع ${roomType}`
      : `غير متاح: يتوفر فقط ${availableCount} غرفة من نوع ${roomType} (تطلب ${requestedQuantity})`
  };
}

/**
 * حساب نسبة الاستخدام لفندق معين
 */
export function getSupplierHotelUtilization(
  supplierId: string,
  hotelName: string
): {
  totalRooms: number;
  usedRooms: number;
  availableRooms: number;
  utilization: number;
  status: 'available' | 'limited' | 'full';
} {
  const bookings = getSupplierBookings();
  const allocations = getRoomAllocationsLog();

  const supplierBooking = bookings.find(
    b => b.supplierId === supplierId && b.hotels?.some((h: any) => h.hotelName === hotelName)
  );

  if (!supplierBooking) {
    return {
      totalRooms: 0,
      usedRooms: 0,
      availableRooms: 0,
      utilization: 0,
      status: 'available'
    };
  }

  const targetHotel = supplierBooking.hotels?.find((h: any) => h.hotelName === hotelName);
  const totalRooms = targetHotel?.rooms?.length || 0;

  const usedRooms = allocations
    .filter(
      a => a.supplierId === supplierId && a.hotelName === hotelName
    )
    .reduce((sum, a) => sum + 1, 0);

  const availableRooms = totalRooms - usedRooms;
  const utilization = totalRooms > 0 ? (usedRooms / totalRooms) * 100 : 0;

  let status: 'available' | 'limited' | 'full' = 'available';
  if (utilization >= 100) status = 'full';
  else if (utilization >= 75) status = 'limited';

  return {
    totalRooms,
    usedRooms,
    availableRooms,
    utilization,
    status
  };
}

/**
 * الحصول على تفاصيل استخدام الغرف حسب النوع
 */
export function getRoomTypeUtilization(
  supplierId: string,
  hotelName: string
): Array<{
  type: string;
  total: number;
  used: number;
  available: number;
  utilization: number;
  status: 'available' | 'limited' | 'full';
  originalPrice: number;
}> {
  const bookings = getSupplierBookings();
  const allocations = getRoomAllocationsLog();

  const supplierBooking = bookings.find(
    b => b.supplierId === supplierId && b.hotels?.some((h: any) => h.hotelName === hotelName)
  );

  const targetHotel = supplierBooking?.hotels?.find((h: any) => h.hotelName === hotelName);

  if (!supplierBooking || !targetHotel || !targetHotel.rooms) {
    return [];
  }

  // جمع أنواع الغرف الفريدة
  const roomTypesMap = new Map<
    string,
    { type: string; total: number; used: number; originalPrice: number }
  >();

  // العد من الحجوزات
  targetHotel.rooms.forEach((room: any) => {
    const key = room.type;
    if (!roomTypesMap.has(key)) {
      roomTypesMap.set(key, { type: key, total: 0, used: 0, originalPrice: room.pricePerNight || 0 });
    }
    roomTypesMap.get(key)!.total += 1;
  });

  // العد من التخصيصات
  allocations
    .filter(
      a => a.supplierId === supplierId && a.hotelName === hotelName
    )
    .forEach(alloc => {
      if (roomTypesMap.has(alloc.roomType)) {
        roomTypesMap.get(alloc.roomType)!.used += 1;
      }
    });

  // إرجاع النتائج مع حساب الإحصائيات
  return Array.from(roomTypesMap.values()).map(item => {
    const available = item.total - item.used;
    const utilization = item.total > 0 ? (item.used / item.total) * 100 : 0;

    let status: 'available' | 'limited' | 'full' = 'available';
    if (utilization >= 100) status = 'full';
    else if (utilization >= 75) status = 'limited';

    return {
      type: item.type,
      total: item.total,
      used: item.used,
      available,
      utilization,
      status,
      originalPrice: item.originalPrice
    };
  });
}

/**
 * حذف تخصيص الغرف (عند حذف الحجز)
 */
export function removeRoomAllocationForBooking(
  guestBookingId: string
): void {
  const allocations = getRoomAllocationsLog();

  const filtered = allocations.filter(a => a.bookingId !== guestBookingId);

  if (filtered.length !== allocations.length) {
    localStorage.setItem('terhal_room_allocations_log', JSON.stringify(filtered));
  }
}

/**
 * الحصول على ملخص الاستخدام الشامل
 */
export function getOverallRoomUtilizationSummary() {
  const bookings = getSupplierBookings();
  const allocations = getRoomAllocationsLog();

  let totalSupplierRooms = 0;
  let totalUsedRooms = 0;

  bookings.forEach(booking => {
    booking.hotels?.forEach((h: any) => {
      totalSupplierRooms += h.rooms?.length || 0;
    });
  });

  allocations.forEach(alloc => {
    totalUsedRooms += 1;
  });

  const availableRooms = totalSupplierRooms - totalUsedRooms;
  const utilizationPercentage = totalSupplierRooms > 0
    ? (totalUsedRooms / totalSupplierRooms) * 100
    : 0;

  const hotelNames = new Set<string>();
  bookings.forEach(b => b.hotels?.forEach((h: any) => hotelNames.add(h.hotelName)));

  return {
    totalSupplierRooms,
    totalUsedRooms,
    availableRooms,
    utilizationPercentage,
    hotelCount: hotelNames.size,
    supplierCount: new Set(bookings.map(b => b.supplierId)).size
  };
}


