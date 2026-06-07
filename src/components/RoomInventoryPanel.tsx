import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { getSupplierBookings, getRoomAllocationsLog } from '@/lib/storage';
import { Building2, BedDouble, CheckCircle, AlertCircle, TrendingDown } from 'lucide-react';

interface RoomInventory {
  supplierId: string;
  supplierName: string;
  hotelName: string;
  city: string;
  country: string;
  roomTypes: Map<string, {
    total: number;
    used: number;
    available: number;
    percentage: number;
  }>;
  totalRooms: number;
  usedRooms: number;
  availableRooms: number;
}

export function RoomInventoryPanel({ showExhausted = false }: { showExhausted?: boolean }) {
  const inventory = useMemo(() => {
    const bookings = getSupplierBookings();
    const allocations = getRoomAllocationsLog();

    const inventoryMap = new Map<string, RoomInventory>();

    // جمع البيانات من الحجوزات (الإجمالي والمتاح)
    bookings.forEach(booking => {
      if (booking.status === 'cancelled') return;

      const processRooms = (hotelName: string, city: string, country: string, rooms: any[]) => {
        const key = `${booking.supplierId}|${hotelName}`;

        if (!inventoryMap.has(key)) {
          inventoryMap.set(key, {
            supplierId: booking.supplierId,
            supplierName: booking.supplierName,
            hotelName,
            city,
            country,
            roomTypes: new Map(),
            totalRooms: 0,
            usedRooms: 0,
            availableRooms: 0
          });
        }

        const inv = inventoryMap.get(key)!;

        rooms?.forEach(room => {
          const typeKey = room.type;
          if (!inv.roomTypes.has(typeKey)) {
            inv.roomTypes.set(typeKey, {
              total: 0,
              used: 0,
              available: 0,
              percentage: 0
            });
          }
          const roomInfo = inv.roomTypes.get(typeKey)!;
          roomInfo.total += 1;
          inv.totalRooms += 1;
        });
      };

      if (booking.hotels && booking.hotels.length > 0) {
        booking.hotels.forEach(h => {
          processRooms(h.hotelName, h.city || booking.city || '', h.country || booking.country || '', h.rooms || []);
        });
      } else if (booking.rooms && booking.rooms.length > 0) {
        processRooms(booking.hotelName || 'فندق غير محدد', booking.city || '', booking.country || '', booking.rooms);
      }
    });

    // حساب الغرف المستخدمة من التخصيصات
    allocations.forEach(alloc => {
      const key = `${alloc.supplierId}|${alloc.hotelName}`;
      if (inventoryMap.has(key)) {
        const inv = inventoryMap.get(key)!;
        const roomInfo = inv.roomTypes.get(alloc.roomType);
        if (roomInfo) {
          roomInfo.used += alloc.quantity;
          inv.usedRooms += alloc.quantity;
        }
      }
    });

    // حساب المتاح والنسبة المئوية
    inventoryMap.forEach(inv => {
      inv.availableRooms = inv.totalRooms - inv.usedRooms;
      inv.roomTypes.forEach(roomInfo => {
        roomInfo.available = roomInfo.total - roomInfo.used;
        roomInfo.percentage = roomInfo.total > 0 ? (roomInfo.used / roomInfo.total) * 100 : 0;
      });
    });

    let result = Array.from(inventoryMap.values());
    if (showExhausted) {
      result = result.filter(inv => inv.availableRooms <= 0);
    } else {
      result = result.filter(inv => inv.availableRooms > 0);
    }
    return result.sort((a, b) => 
      a.supplierName.localeCompare(b.supplierName)
    );
  }, [showExhausted]);

  return (
    <div className="space-y-6">
      {inventory.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8 text-muted-foreground">
              <BedDouble className="h-8 w-8 mx-auto mb-2 opacity-50" />
              {showExhausted ? <p>لا توجد فنادق مستنفذة حاليا</p> : <p>لا توجد فنادق متاحة حاليا</p>}
            </div>
          </CardContent>
        </Card>
      ) : (
        inventory.map((inv, idx) => (
          <Card key={idx} className="overflow-hidden">
            <CardHeader className={`bg-gradient-to-r border-b pb-4 ${showExhausted ? 'from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30' : 'from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20'}`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Building2 className={`h-5 w-5 ${showExhausted ? 'text-green-600' : 'text-amber-600'}`} />
                    {inv.hotelName}
                    {showExhausted && <CheckCircle className="h-5 w-5 text-green-600 mr-2" />}
                  </CardTitle>
                  <CardDescription className="mt-2 flex items-center gap-4">
                    <span className="flex items-center gap-1">
                      <Building2 className="h-3 w-3" />
                      {inv.supplierName}
                    </span>
                    {inv.city && <span>📍 {inv.city}</span>}
                    {inv.country && <span>🌍 {inv.country}</span>}
                  </CardDescription>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold text-blue-600">
                    {inv.availableRooms}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    من {inv.totalRooms}
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-6">
              {/* إحصائيات عامة */}
              <div className="grid grid-cols-3 gap-3 mb-6 pb-6 border-b">
                <div className="text-center p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                  <p className="text-xs text-muted-foreground font-semibold">إجمالي الغرف</p>
                  <p className="text-2xl font-bold text-blue-600">{inv.totalRooms}</p>
                </div>
                <div className="text-center p-3 bg-green-50 dark:bg-green-950/20 rounded-lg">
                  <p className="text-xs text-muted-foreground font-semibold">المتاح</p>
                  <p className="text-2xl font-bold text-green-600">{inv.availableRooms}</p>
                </div>
                <div className="text-center p-3 bg-orange-50 dark:bg-orange-950/20 rounded-lg">
                  <p className="text-xs text-muted-foreground font-semibold">المستخدم</p>
                  <p className="text-2xl font-bold text-orange-600">{inv.usedRooms}</p>
                </div>
              </div>

              {/* تفاصيل أنواع الغرف */}
              <div className="space-y-4">
                <h4 className="font-semibold text-sm mb-3">تفاصيل أنواع الغرف:</h4>
                {Array.from(inv.roomTypes.entries()).map(([roomType, info]) => (
                  <div key={roomType} className="space-y-2 p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <BedDouble className="h-4 w-4 text-primary" />
                        <span className="font-semibold text-sm">{roomType}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-900/30">
                          {info.used}/{info.total}
                        </Badge>
                        <span className="text-xs font-bold text-green-600">
                          {info.available} متاح
                        </span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>نسبة الاستخدام</span>
                        <span>{info.percentage.toFixed(0)}%</span>
                      </div>
                      <Progress 
                        value={info.percentage} 
                        className="h-2"
                      />
                    </div>

                    {/* حالة المخزون */}
                    <div className="mt-2 flex items-center gap-2 text-xs">
                      {info.available === 0 ? (
                        <>
                          <AlertCircle className="h-3 w-3 text-red-600" />
                          <span className="font-semibold text-red-600">مستنفذ</span>
                        </>
                      ) : info.available <= 1 ? (
                        <>
                          <AlertCircle className="h-3 w-3 text-orange-600" />
                          <span className="font-semibold text-orange-600">كمية محدودة</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-3 w-3 text-green-600" />
                          <span className="font-semibold text-green-600">متاح بكفاية</span>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* نسبة الاستخدام الكلي */}
              <div className="mt-6 pt-4 border-t">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <TrendingDown className="h-4 w-4" />
                    نسبة الاستخدام الكلي
                  </div>
                  <span className="text-lg font-bold text-amber-600">
                    {inv.totalRooms > 0 ? ((inv.usedRooms / inv.totalRooms) * 100).toFixed(0) : 0}%
                  </span>
                </div>
                <Progress 
                  value={inv.totalRooms > 0 ? (inv.usedRooms / inv.totalRooms) * 100 : 0}
                  className="h-3"
                />
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
