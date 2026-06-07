import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RoomAllocationRecord, getRoomAllocationsLog, getSupplierBookings } from '@/lib/storage';
import { Clock, Building2, User, Home, Link2, BedDouble, TrendingUp } from 'lucide-react';
import { RoomInventoryPanel } from './RoomInventoryPanel';

interface RoomAllocationTrackerProps {
  className?: string;
}

export function RoomAllocationTracker({ className = '' }: RoomAllocationTrackerProps) {
  const allAllocations = useMemo(() => getRoomAllocationsLog(), []);
  const allSupplierBookings = useMemo(() => getSupplierBookings(), []);

  // إحصائيات عامة (Global Stats)
  const globalStats = useMemo(() => {
    const inventoryMap = new Map<string, { total: number; used: number; available: number }>();
    const uniqueSuppliers = new Set<string>();

    allSupplierBookings.forEach(booking => {
      if (booking.status !== 'cancelled') {
        uniqueSuppliers.add(booking.supplierId);
        if (booking.hotels) {
          booking.hotels.forEach(h => {
            const key = `${booking.supplierId}|${h.hotelName}`;
            if (!inventoryMap.has(key)) {
              inventoryMap.set(key, { total: 0, used: 0, available: 0 });
            }
            const inv = inventoryMap.get(key)!;
            if (h.rooms) {
              inv.total += h.rooms.length;
            }
          });
        } else {
          // Fallback for legacy data without hotels
          const key = `${booking.supplierId}|legacy`;
          if (!inventoryMap.has(key)) {
            inventoryMap.set(key, { total: 0, used: 0, available: 0 });
          }
          
          const inv = inventoryMap.get(key)!;
          if (booking.rooms) {
            inv.total += booking.rooms.length;
          }
        }
      }
    });

    allAllocations.forEach(alloc => {
      const key = `${alloc.supplierId}|${alloc.hotelName}`;
      if (inventoryMap.has(key)) {
        inventoryMap.get(key)!.used += alloc.quantity;
      }
    });

    let totalRoomsProcured = 0;
    let totalRoomsUsed = 0;
    let totalHotels = 0;
    let exhaustedHotels = 0;
    let availableHotels = 0;

    inventoryMap.forEach(inv => {
      totalHotels++;
      inv.available = inv.total - inv.used;
      
      totalRoomsProcured += inv.total;
      totalRoomsUsed += inv.used;
      
      if (inv.available <= 0) {
        exhaustedHotels++;
      } else {
        availableHotels++;
      }
    });

    const occupancyRate = totalRoomsProcured > 0 ? ((totalRoomsUsed / totalRoomsProcured) * 100).toFixed(1) : "0.0";

    return {
      totalRoomsProcured,
      totalRoomsUsed,
      totalRoomsAvailable: Math.max(0, totalRoomsProcured - totalRoomsUsed),
      suppliersCount: uniqueSuppliers.size,
      totalHotels,
      exhaustedHotels,
      availableHotels,
      occupancyRate
    };
  }, [allAllocations, allSupplierBookings]);

  const [searchText, setSearchText] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'by-guest' | 'by-supplier'>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  // إحصائيات
  const stats = useMemo(() => {
    const totalRooms = allAllocations.reduce((sum, a) => sum + a.quantity, 0);
    const uniqueGuests = new Set(allAllocations.map(a => a.guestName)).size;
    const uniqueSuppliers = new Set(allAllocations.map(a => a.supplierId)).size;
    const uniqueHotels = new Set(allAllocations.map(a => a.hotelName)).size;

    return { totalRooms, uniqueGuests, uniqueSuppliers, uniqueHotels };
  }, [allAllocations]);

  // تصنيف البيانات
  const groupedData = useMemo(() => {
    let result = allAllocations;

    // البحث
    if (searchText) {
      const search = searchText.toLowerCase();
      result = result.filter(a =>
        a.guestName.toLowerCase().includes(search) ||
        a.bookingNumber.toLowerCase().includes(search) ||
        a.supplierName.toLowerCase().includes(search) ||
        a.hotelName.toLowerCase().includes(search)
      );
    }

    // الترتيب
    result = result.sort((a, b) => {
      const aTime = new Date(a.timestamp).getTime();
      const bTime = new Date(b.timestamp).getTime();
      return sortOrder === 'newest' ? bTime - aTime : aTime - bTime;
    });

    // التجميع
    if (filterType === 'by-guest') {
      const grouped = new Map<string, RoomAllocationRecord[]>();
      result.forEach(alloc => {
        if (!grouped.has(alloc.guestName)) {
          grouped.set(alloc.guestName, []);
        }
        grouped.get(alloc.guestName)!.push(alloc);
      });
      return grouped;
    } else if (filterType === 'by-supplier') {
      const grouped = new Map<string, RoomAllocationRecord[]>();
      result.forEach(alloc => {
        if (!grouped.has(alloc.supplierName)) {
          grouped.set(alloc.supplierName, []);
        }
        grouped.get(alloc.supplierName)!.push(alloc);
      });
      return grouped;
    }

    return new Map([['all', result]]);
  }, [allAllocations, searchText, filterType, sortOrder]);

  return (
    <div className={`space-y-6 ${className}`}>
      
      {/* Header section to match other pages */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-primary/5 p-4 rounded-xl border border-primary/20 gap-4">
        <h2 className="text-2xl font-bold flex items-center gap-2 text-primary">
          <Building2 className="h-6 w-6" />
          تخصيص الغرف
        </h2>
        <p className="text-sm font-semibold text-muted-foreground whitespace-nowrap">
          مراقبة الغرف المتاحة والمستخدمة من الموردين
        </p>
      </div>

      {/* Overview Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Rooms Card */}
        <Card className="bg-blue-50 dark:bg-slate-900/40 border-blue-200 dark:border-blue-800">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-blue-800 dark:text-blue-300">إحصائيات الغرف</h3>
              <BedDouble className="h-5 w-5 text-blue-600" />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center divide-x divide-x-reverse divide-blue-200 dark:divide-blue-800">
              <div>
                <p className="text-2xl font-bold text-blue-700 dark:text-blue-400">{globalStats.totalRoomsProcured}</p>
                <p className="text-xs text-muted-foreground mt-1">الإجمالي</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-green-600 dark:text-green-500">{globalStats.totalRoomsAvailable}</p>
                <p className="text-xs text-muted-foreground mt-1">المتاح</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-orange-500 dark:text-orange-400">{globalStats.totalRoomsUsed}</p>
                <p className="text-xs text-muted-foreground mt-1">المستخدم</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Hotels Card */}
        <Card className="bg-purple-50 dark:bg-slate-900/40 border-purple-200 dark:border-purple-800">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-purple-800 dark:text-purple-300">حالة الفنادق</h3>
              <Building2 className="h-5 w-5 text-purple-600" />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center divide-x divide-x-reverse divide-purple-200 dark:divide-purple-800">
              <div>
                <p className="text-2xl font-bold text-purple-700 dark:text-purple-400">{globalStats.totalHotels}</p>
                <p className="text-xs text-muted-foreground mt-1">العدد الكلي</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-green-600 dark:text-green-500">{globalStats.availableHotels}</p>
                <p className="text-xs text-muted-foreground mt-1">بها شواغر</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-red-500 dark:text-red-400">{globalStats.exhaustedHotels}</p>
                <p className="text-xs text-muted-foreground mt-1">مستنفذة</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Suppliers & Occupancy Card */}
        <Card className="bg-emerald-50 dark:bg-slate-900/40 border-emerald-200 dark:border-emerald-800">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-emerald-800 dark:text-emerald-300">الموردين ونسبة الإشغال</h3>
              <TrendingUp className="h-5 w-5 text-emerald-600" />
            </div>
            <div className="grid grid-cols-2 gap-2 text-center divide-x divide-x-reverse divide-emerald-200 dark:divide-emerald-800">
              <div>
                <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">{globalStats.suppliersCount}</p>
                <p className="text-xs text-muted-foreground mt-1">الموردين</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-700 dark:text-slate-300">{globalStats.occupancyRate}%</p>
                <p className="text-xs text-muted-foreground mt-1">تم إشغاله</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="inventory" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6 bg-muted/50 p-1 rounded-xl h-14">
          <TabsTrigger value="inventory" className="font-bold text-base h-full rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all">الغرف المتاحة</TabsTrigger>
          <TabsTrigger value="exhausted" className="font-bold text-base h-full rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all">الفنادق المستنفذة</TabsTrigger>
          <TabsTrigger value="allocations" className="font-bold text-base h-full rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all">سجل التخصيص</TabsTrigger>
        </TabsList>
        
        <TabsContent value="inventory" className="mt-0">
          <RoomInventoryPanel />
        </TabsContent>

        <TabsContent value="exhausted" className="mt-0">
          <RoomInventoryPanel showExhausted={true} />
        </TabsContent>
        
        <TabsContent value="allocations" className="mt-0 space-y-4">
          {/* الإحصائيات (Stats for Allocations) */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="bg-purple-50 dark:bg-purple-950/20">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-muted-foreground text-xs md:text-sm mb-1">إجمالي الغرف</p>
              <p className="text-xl md:text-2xl font-bold text-purple-600">{stats.totalRooms}</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-blue-50 dark:bg-blue-950/20">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-muted-foreground text-xs md:text-sm mb-1">العملاء</p>
              <p className="text-xl md:text-2xl font-bold text-blue-600">{stats.uniqueGuests}</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-orange-50 dark:bg-orange-950/20">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-muted-foreground text-xs md:text-sm mb-1">الموردون</p>
              <p className="text-xl md:text-2xl font-bold text-orange-600">{stats.uniqueSuppliers}</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-green-50 dark:bg-green-950/20">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-muted-foreground text-xs md:text-sm mb-1">الفنادق</p>
              <p className="text-xl md:text-2xl font-bold text-green-600">{stats.uniqueHotels}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* البحث والفلترة */}
      <Card>
        <CardHeader>
          <CardTitle>البحث والفلترة</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <Input
              placeholder="ابحث برقم الحجز أو اسم العميل أو المورد..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="flex-1"
            />
            
            <Select value={filterType} onValueChange={(v: any) => setFilterType(v)}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">عرض الكل</SelectItem>
                <SelectItem value="by-guest">تجميع حسب العميل</SelectItem>
                <SelectItem value="by-supplier">تجميع حسب المورد</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortOrder} onValueChange={(v: any) => setSortOrder(v)}>
              <SelectTrigger className="w-full md:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">الأحدث أولاً</SelectItem>
                <SelectItem value="oldest">الأقدم أولاً</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* سجل التخصيصات */}
      <Card>
        <CardHeader>
          <CardTitle>سجل تخصيص الغرف</CardTitle>
          <CardDescription>
            من أي موردين حصل كل عميل على غرفه
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4 max-h-[600px] overflow-y-auto">
            {allAllocations.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">لا توجد تخصيصات غرف حتى الآن</p>
            ) : (
              Array.from(groupedData.entries()).map(([groupKey, allocations]) => (
                <div key={groupKey}>
                  {groupKey !== 'all' && (
                    <div className="mb-3 pb-2 border-b">
                      <h3 className="font-bold text-lg">
                        {filterType === 'by-guest' ? (
                          <span className="flex items-center gap-2">
                            <User className="h-4 w-4" />
                            {groupKey}
                          </span>
                        ) : (
                          <span className="flex items-center gap-2">
                            <Building2 className="h-4 w-4" />
                            {groupKey}
                          </span>
                        )}
                      </h3>
                    </div>
                  )}

                  <div className="space-y-3">
                    {allocations.map((alloc) => {
                      const checkInDate = new Date(alloc.checkIn);
                      const checkOutDate = new Date(alloc.checkOut);
                      const nights = Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));

                      return (
                        <div
                          key={alloc.id}
                          className="p-3 border rounded-lg hover:bg-accent/50 transition-colors dark:border-slate-700 space-y-2"
                        >
                          {/* رأس البطاقة */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <Home className="h-4 w-4 text-green-600" />
                                <span className="font-bold">{alloc.roomType} - {alloc.quantity} غرفة</span>
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {alloc.hotelName}
                                {alloc.city && ` • ${alloc.city}`}
                                {alloc.country && ` • ${alloc.country}`}
                              </p>
                            </div>
                            <Badge variant="secondary" className="text-xs font-bold">
                              {alloc.quantity * alloc.pricePerNight * nights} ر.س
                            </Badge>
                          </div>

                          {/* تفاصيل الحجز والمورد */}
                          <div className="grid grid-cols-2 gap-2 p-2 bg-blue-50 dark:bg-blue-950/20 rounded border border-blue-200 dark:border-blue-800">
                            <div className="text-xs">
                              <p className="text-muted-foreground">حجز العميل</p>
                              <p className="font-mono text-blue-700 dark:text-blue-300 font-bold">
                                {alloc.bookingNumber}
                              </p>
                            </div>
                            <div className="text-xs">
                              <p className="text-muted-foreground">حجز المورد</p>
                              <p className="font-mono text-orange-700 dark:text-orange-300 font-bold">
                                {alloc.supplierBookingNumber}
                              </p>
                            </div>
                          </div>

                          {/* تفاصيل المتاريخ والسعر */}
                          <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground p-2 bg-gray-50 dark:bg-slate-900/20 rounded">
                            <div>
                              <p className="font-semibold">من</p>
                              <p>{new Date(alloc.checkIn).toLocaleDateString('ar-SA')}</p>
                            </div>
                            <div>
                              <p className="font-semibold">إلى</p>
                              <p>{new Date(alloc.checkOut).toLocaleDateString('ar-SA')}</p>
                            </div>
                            <div>
                              <p className="font-semibold">الليالي</p>
                              <p>{nights} ليلة</p>
                            </div>
                          </div>

                          {/* معلومات العميل والمورد */}
                          <div className="flex items-center gap-2 text-xs border-t pt-2">
                            <User className="h-3 w-3 text-blue-600" />
                            <span className="text-blue-700 dark:text-blue-300 font-semibold">
                              {alloc.guestName}
                            </span>
                            <Link2 className="h-3 w-3 text-gray-400 mx-1" />
                            <Building2 className="h-3 w-3 text-orange-600" />
                            <span className="text-orange-700 dark:text-orange-300 font-semibold">
                              {alloc.supplierName}
                            </span>
                          </div>

                          {/* الوقت */}
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {new Date(alloc.timestamp).toLocaleString('ar-SA')}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
