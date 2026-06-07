import React, { useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getSupplierBookings } from '@/lib/storage';
import { Building2, MapPin, Globe, Users, Search, CheckCircle, AlertCircle } from 'lucide-react';
import { getRoomTypeUtilization, getSupplierHotelUtilization } from '@/lib/roomDeductionHelper';

interface HotelAndRooms {
  hotelName: string;
  city: string;
  country: string;
  supplierName: string;
  supplierId: string;
  totalRooms: number;
  rooms: Array<{
    type: string;
    count: number;
    pricePerNight?: number;
  }>;
}

interface HotelSelectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (hotel: HotelAndRooms) => void;
}

export function HotelSelectionDialog({ open, onOpenChange, onSelect }: HotelSelectionDialogProps) {
  const [searchText, setSearchText] = useState('');

  // جمع الفنادق الفريدة من حجوزات الموردين مع غرفها
  const availableHotels = useMemo(() => {
    const bookings = getSupplierBookings();
    const hotelsMap = new Map<string, HotelAndRooms>();

    bookings.forEach(booking => {
      const hotelsList = booking.hotels && booking.hotels.length > 0 
        ? booking.hotels 
        : (booking.hotelName ? [{
            hotelName: booking.hotelName,
            city: booking.city || '',
            country: booking.country || '',
            rooms: booking.rooms || [],
          } as any] : []);

      hotelsList.forEach(h => {
        if (!h.hotelName) return;
        const key = `${h.hotelName}|${h.city || ''}|${h.country || ''}|${booking.supplierId}`;
        
        if (!hotelsMap.has(key)) {
          hotelsMap.set(key, {
            hotelName: h.hotelName,
            city: h.city || '',
            country: h.country || '',
            supplierName: booking.supplierName,
            supplierId: booking.supplierId,
            totalRooms: 0,
            rooms: []
          });
        }

        const hotel = hotelsMap.get(key)!;
        
        h.rooms?.forEach((room: any) => {
          const existingRoom = hotel.rooms.find(r => r.type === room.type);
          if (existingRoom) {
            existingRoom.count += 1;
          } else {
            hotel.rooms.push({
              type: room.type,
              count: 1,
              pricePerNight: room.pricePerNight
            });
          }
          hotel.totalRooms += 1;
        });
      });
    });

    // الب�ث
    let result = Array.from(hotelsMap.values()).filter(h => getSupplierHotelUtilization(h.supplierId, h.hotelName).availableRooms > 0);
    if (searchText) {
      const search = searchText.toLowerCase();
      result = result.filter(h =>
        h.hotelName.toLowerCase().includes(search) ||
        h.city.toLowerCase().includes(search) ||
        h.country.toLowerCase().includes(search) ||
        h.supplierName.toLowerCase().includes(search)
      );
    }

    return result;
  }, [searchText, open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            اختر الفندق من حجوزات الموردين
          </DialogTitle>
          <DialogDescription>
            اختر فندقاً من الفنادق المحجوزة بالفعل من الموردين - ستملأ البيانات تلقائياً
          </DialogDescription>
        </DialogHeader>

        {/* شريط البحث */}
        <div className="flex items-center gap-2 mb-4">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="ابحث عن الفندق أو المدينة أو المورد..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="flex-1"
          />
          <Badge variant="secondary" className="whitespace-nowrap">
            {availableHotels.length} فندق
          </Badge>
        </div>

        {/* قائمة الفنادق */}
        <div className="space-y-3 max-h-[50vh] overflow-y-auto">
          {availableHotels.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Building2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>لا توجد فنادق محجوزة من الموردين حتى الآن</p>
            </div>
          ) : (
            availableHotels.map((hotel, idx) => (
              <Card
                key={`${hotel.hotelName}|${hotel.supplierId}`}
                className="cursor-pointer hover:bg-accent/50 transition-colors"
                onClick={() => {
                  onSelect(hotel);
                  onOpenChange(false);
                }}
              >
                <CardContent className="pt-4">
                  <div className="space-y-3">
                    {/* اسم الفندق والمورد */}
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-bold text-lg">{hotel.hotelName}</h3>
                        <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          {hotel.city} {hotel.country && `• ${hotel.country}`}
                        </div>
                      </div>
                      <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                        {hotel.supplierName}
                      </Badge>
                    </div>

                    {/* معلومات الغرف */}
                    <div className="grid grid-cols-2 gap-2 p-2 bg-muted/50 rounded">
                      <div>
                        <p className="text-xs text-muted-foreground font-semibold">إجمالي الغرف</p>
                        <p className="text-lg font-bold text-green-600">{hotel.totalRooms}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-semibold">أنواع الغرف</p>
                        <p className="text-lg font-bold text-blue-600">{hotel.rooms.length}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-semibold">المتاح</p>
                        <p className="text-lg font-bold text-emerald-600">
                          {getSupplierHotelUtilization(hotel.supplierId, hotel.hotelName).availableRooms}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-semibold">الاستخدام</p>
                        <p className="text-lg font-bold text-orange-600">
                          {getSupplierHotelUtilization(hotel.supplierId, hotel.hotelName).utilization.toFixed(0)}%
                        </p>
                      </div>
                    </div>

                    {/* تفاصيل أنواع الغرف */}
                    <div className="flex flex-wrap gap-2">
                      {getRoomTypeUtilization(hotel.supplierId, hotel.hotelName).map((room, roomIdx) => (
                        <div
                          key={roomIdx}
                          className={`flex items-center gap-1 px-2 py-1 rounded text-sm font-semibold ${
                            room.available > 0
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                              : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                          }`}
                        >
                          {room.available > 0 ? (
                            <CheckCircle className="h-3 w-3" />
                          ) : (
                            <AlertCircle className="h-3 w-3" />
                          )}
                          <span>{room.type}</span>
                          <Badge
                            variant="secondary"
                            className="ml-1 text-xs"
                          >
                            {room.available}/{room.total}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <p className="text-xs text-muted-foreground">
            اضغط على أي فندق للاختيار
          </p>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
