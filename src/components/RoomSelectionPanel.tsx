import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { getSupplierBookings } from '@/lib/storage';
import { Home, Plus, Minus, Building2, Clock, DollarSign, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

// نوع لتتبع مصدر الغرفة
export interface RoomAllocationSource {
  supplierBookingId: string;
  supplierBookingNumber: string;
  supplierId: string;
  supplierName: string;
  roomType: string;
  selectedCount: number;
  pricePerNight: number;
}

interface AvailableRoomType {
  roomType: string;
  pricePerNight: number;
  totalAvailable: number;
  sources: {
    supplierBookingId: string;
    supplierBookingNumber: string;
    supplierId: string;
    supplierName: string;
    roomsAvailable: number;
    pricePerNight: number;
  }[];
}

interface RoomSelectionPanelProps {
  hotelName: string;
  city: string;
  country: string;
  checkIn: string;
  checkOut: string;
  onRoomsSelected: (allocations: RoomAllocationSource[]) => void;
}

export function RoomSelectionPanel({
  hotelName,
  city,
  country,
  checkIn,
  checkOut,
  onRoomsSelected
}: RoomSelectionPanelProps) {
  const [selections, setSelections] = useState<Record<string, number>>({});
  const [expandedRooms, setExpandedRooms] = useState<Set<string>>(new Set());

  // حساب الغرف المتاحة من الموردين
  const availableRooms = useMemo(() => {
    const roomsMap = new Map<string, AvailableRoomType>();

    const supplierBookings = getSupplierBookings().filter(sb =>
      sb.status !== 'cancelled' &&
      sb.hotelName?.trim() === hotelName.trim() &&
      (sb.city?.trim() || '') === (city?.trim() || '') &&
      (sb.country?.trim() || '') === (country?.trim() || '')
    );

    supplierBookings.forEach(sb => {
      sb.rooms.forEach(room => {
        // تحقق من تقاطع التواريخ
        const roomStart = new Date(room.checkIn).getTime();
        const roomEnd = new Date(room.checkOut).getTime();
        const bookStart = new Date(checkIn).getTime();
        const bookEnd = new Date(checkOut).getTime();

        const overlaps = !(roomEnd <= bookStart || roomStart >= bookEnd);
        if (!overlaps) return;

        const key = room.type;
        if (!roomsMap.has(key)) {
          roomsMap.set(key, {
            roomType: room.type,
            pricePerNight: room.pricePerNight,
            totalAvailable: 0,
            sources: []
          });
        }

        const roomData = roomsMap.get(key)!;
        const available = room.quantity || 0;
        roomData.totalAvailable += available;
        roomData.sources.push({
          supplierBookingId: sb.id,
          supplierBookingNumber: sb.systemNumber || '',
          supplierId: sb.supplierId,
          supplierName: sb.supplierName,
          roomsAvailable: available,
          pricePerNight: room.pricePerNight
        });
      });
    });

    return Array.from(roomsMap.values());
  }, [hotelName, city, country, checkIn, checkOut]);

  const handleQuantityChange = (roomType: string, delta: number) => {
    const current = selections[roomType] || 0;
    const newVal = Math.max(0, current + delta);
    
    // تحقق من الحد الأقصى المتاح
    const roomData = availableRooms.find(r => r.roomType === roomType);
    if (roomData && newVal > roomData.totalAvailable) {
      toast.error(`الحد الأقصى المتاح: ${roomData.totalAvailable} غرفة`);
      return;
    }

    setSelections(prev => {
      const updated = { ...prev };
      if (newVal === 0) {
        delete updated[roomType];
      } else {
        updated[roomType] = newVal;
      }
      return updated;
    });
  };

  const toggleExpanded = (roomType: string) => {
    const newExpanded = new Set(expandedRooms);
    if (newExpanded.has(roomType)) {
      newExpanded.delete(roomType);
    } else {
      newExpanded.add(roomType);
    }
    setExpandedRooms(newExpanded);
  };

  const handleSubmit = () => {
    const allocations: RoomAllocationSource[] = [];

    Object.entries(selections).forEach(([roomType, quantity]) => {
      if (quantity <= 0) return;

      const roomData = availableRooms.find(r => r.roomType === roomType);
      if (!roomData) return;

      let remaining = quantity;
      for (const source of roomData.sources) {
        if (remaining <= 0) break;

        const toAllocate = Math.min(remaining, source.roomsAvailable);
        allocations.push({
          supplierBookingId: source.supplierBookingId,
          supplierBookingNumber: source.supplierBookingNumber,
          supplierId: source.supplierId,
          supplierName: source.supplierName,
          roomType,
          selectedCount: toAllocate,
          pricePerNight: source.pricePerNight
        });

        remaining -= toAllocate;
      }
    });

    if (allocations.length === 0) {
      toast.error('يرجى اختيار غرف');
      return;
    }

    onRoomsSelected(allocations);
    setSelections({});
  };

  if (availableRooms.length === 0) {
    return (
      <div className="p-6 text-center text-muted-foreground bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
        <Home className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="font-medium">لا توجد غرف متاحة لهذا الفندق خلال هذه الفترة</p>
        <p className="text-xs mt-2">تأكد من وجود حجوزات موردين للفندق نفسه خلال فترة الإقامة</p>
      </div>
    );
  }

  const totalSelected = Object.values(selections).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-4">
      {/* جدول الغرف */}
      <div className="border rounded-lg overflow-hidden bg-background">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="text-right w-12"></TableHead>
              <TableHead className="text-right">نوع الغرفة</TableHead>
              <TableHead className="text-center">السعر / ليلة</TableHead>
              <TableHead className="text-center">المتاح</TableHead>
              <TableHead className="text-center">المختار</TableHead>
              <TableHead className="text-center">الإجمالي</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {availableRooms.map(room => {
              const isExpanded = expandedRooms.has(room.roomType);
              const selected = selections[room.roomType] || 0;
              const total = selected * room.pricePerNight;

              return (
                <React.Fragment key={room.roomType}>
                  {/* الصف الرئيسي */}
                  <TableRow className="hover:bg-muted/50 transition-colors">
                    <TableCell className="text-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => toggleExpanded(room.roomType)}
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </Button>
                    </TableCell>
                    <TableCell className="font-bold text-primary">{room.roomType}</TableCell>
                    <TableCell className="text-center font-semibold">{room.pricePerNight} ر.س</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                        {room.totalAvailable} غرفة
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 w-7 p-0"
                          onClick={() => handleQuantityChange(room.roomType, -1)}
                          disabled={selected === 0}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="font-bold text-sm min-w-6 text-center">{selected}</span>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 w-7 p-0"
                          onClick={() => handleQuantityChange(room.roomType, 1)}
                          disabled={selected >= room.totalAvailable}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell className="text-center font-bold text-green-700">
                      {total > 0 ? `${total.toFixed(2)} ر.س` : '-'}
                    </TableCell>
                  </TableRow>

                  {/* الصف الموسع - جدول المصادر */}
                  {isExpanded && (
                    <TableRow className="bg-muted/20 border-t-2">
                      <TableCell colSpan={6} className="p-4">
                        <div className="space-y-3">
                          <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                            <Building2 className="h-4 w-4" />
                            المصادر (الموردون المتاحون)
                          </h4>
                          
                          <div className="border rounded-lg overflow-hidden">
                            <Table className="text-sm">
                              <TableHeader className="bg-muted/50">
                                <TableRow>
                                  <TableHead className="text-right">المورد</TableHead>
                                  <TableHead className="text-right">رقم الحجز</TableHead>
                                  <TableHead className="text-center">المتاح</TableHead>
                                  <TableHead className="text-center">السعر</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {room.sources.map((source, idx) => (
                                  <TableRow key={idx} className="hover:bg-muted/30">
                                    <TableCell className="font-semibold text-blue-700">
                                      {source.supplierName}
                                    </TableCell>
                                    <TableCell className="font-mono text-xs text-muted-foreground">
                                      {source.supplierBookingNumber}
                                    </TableCell>
                                    <TableCell className="text-center">
                                      <Badge variant="secondary">
                                        {source.roomsAvailable} غرفة
                                      </Badge>
                                    </TableCell>
                                    <TableCell className="text-center font-semibold">
                                      {source.pricePerNight} ر.س
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>

                          {selected > 0 && (
                            <div className="bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                              <p className="text-xs text-green-700 dark:text-green-300 font-semibold flex items-center gap-2">
                                <AlertCircle className="h-4 w-4" />
                                تم اختيار {selected} {selected === 1 ? 'غرفة' : 'غرفة'} × {room.pricePerNight} ر.س = <span className="font-bold text-sm">{total.toFixed(2)} ر.س</span> / ليلة
                              </p>
                            </div>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Button
        type="button"
        onClick={handleSubmit}
        disabled={totalSelected === 0}
        className="w-full h-11 font-bold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
      >
        <Plus className="h-4 w-4 mr-2" />
        تخصيص {totalSelected} غرفة من الموردين
      </Button>
    </div>
  );
}
