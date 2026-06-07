import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { BedDouble, CheckCircle, AlertCircle, LogOut } from 'lucide-react';
import { getRoomTypeUtilization, getSupplierHotelUtilization } from '@/lib/roomDeductionHelper';

interface AvailableRoomsDisplayProps {
  supplierId: string;
  hotelName: string;
  supplierName: string;
  city?: string;
  country?: string;
}

export function AvailableRoomsDisplay({
  supplierId,
  hotelName,
  supplierName,
  city,
  country
}: AvailableRoomsDisplayProps) {
  const utilization = getSupplierHotelUtilization(supplierId, hotelName);
  const roomsDetails = getRoomTypeUtilization(supplierId, hotelName);

  if (utilization.totalRooms === 0) {
    return null;
  }

  const statusLabel = utilization.status === 'full' ? 'مستنفذ' : 
                      utilization.status === 'limited' ? 'محدود' : 'متاح بكفاية';

  const statusColor = utilization.status === 'full' ? 'text-red-600' : 
                      utilization.status === 'limited' ? 'text-orange-600' : 'text-green-600';

  const bgColor = utilization.status === 'full' ? 'bg-red-50 dark:bg-red-950/10' : 
                  utilization.status === 'limited' ? 'bg-orange-50 dark:bg-orange-950/10' : 'bg-green-50 dark:bg-green-950/10';

  return (
    <Card className={`border-2 ${bgColor}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-base flex items-center gap-2">
              <BedDouble className="h-4 w-4" />
              الغرف المتاحة - {hotelName}
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              {supplierName} {city && `• ${city}`} {country && `• ${country}`}
            </p>
          </div>
          <Badge className={statusColor === 'text-red-600' ? 'bg-red-100 text-red-700' : 
                           statusColor === 'text-orange-600' ? 'bg-orange-100 text-orange-700' : 
                           'bg-green-100 text-green-700'}>
            {statusLabel}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* الإحصائيات العامة */}
        <div className="grid grid-cols-4 gap-2">
          <div className="text-center p-2 bg-blue-100 dark:bg-blue-900/20 rounded">
            <p className="text-xs text-muted-foreground font-semibold">الإجمالي</p>
            <p className="text-xl font-bold text-blue-600">{utilization.totalRooms}</p>
          </div>
          <div className="text-center p-2 bg-orange-100 dark:bg-orange-900/20 rounded">
            <p className="text-xs text-muted-foreground font-semibold">المستخدم</p>
            <p className="text-xl font-bold text-orange-600">{utilization.usedRooms}</p>
          </div>
          <div className="text-center p-2 bg-green-100 dark:bg-green-900/20 rounded">
            <p className="text-xs text-muted-foreground font-semibold">المتاح</p>
            <p className="text-xl font-bold text-green-600">{utilization.availableRooms}</p>
          </div>
          <div className="text-center p-2 bg-purple-100 dark:bg-purple-900/20 rounded">
            <p className="text-xs text-muted-foreground font-semibold">الاستخدام</p>
            <p className="text-xl font-bold text-purple-600">{utilization.utilization.toFixed(0)}%</p>
          </div>
        </div>

        {/* شريط التقدم */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>نسبة الاستخدام الكلي</span>
            <span>{utilization.utilization.toFixed(1)}%</span>
          </div>
          <Progress value={utilization.utilization} className="h-2" />
        </div>

        {/* تفاصيل أنواع الغرف */}
        {roomsDetails.length > 0 && (
          <div className="space-y-2 pt-2 border-t">
            <p className="text-sm font-semibold text-muted-foreground">تفاصيل أنواع الغرف:</p>
            <div className="space-y-2">
              {roomsDetails.map((room, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {room.available > 0 ? (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-red-600" />
                      )}
                      <span className="font-semibold text-sm">{room.type}</span>
                    </div>
                    <Badge
                      variant="secondary"
                      className={
                        room.available > 0
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }
                    >
                      {room.available}/{room.total}
                    </Badge>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>نسبة الاستخدام</span>
                    <span>{room.utilization.toFixed(0)}%</span>
                  </div>
                  <Progress
                    value={room.utilization}
                    className="h-1.5"
                  />
                  {room.available === 0 && (
                    <p className="text-xs text-red-600 font-semibold">❌ لا توجد غرف متاحة</p>
                  )}
                  {room.available > 0 && room.available <= 2 && (
                    <p className="text-xs text-orange-600 font-semibold">⚠️ كمية محدودة جداً</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ملاحظة للمستخدم */}
        {utilization.availableRooms > 0 && (
          <div className="mt-3 p-2 bg-blue-50 dark:bg-blue-950/10 rounded text-xs text-blue-700 dark:text-blue-300">
            ✅ يمكنك اختيار الغرف المتاحة من هذا الفندق
          </div>
        )}
        {utilization.availableRooms === 0 && (
          <div className="mt-3 p-2 bg-red-50 dark:bg-red-950/10 rounded text-xs text-red-700 dark:text-red-300 font-semibold">
            ❌ جميع الغرف مستخدمة - يرجى اختيار فندق آخر أو إدخال البيانات يدوياً
          </div>
        )}
      </CardContent>
    </Card>
  );
}
