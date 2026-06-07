import { useState, useMemo, Fragment } from 'react';
import { createPortal } from 'react-dom';
import { SupplierBookingPrint } from './SupplierBookingPrint';
import { PrintLanguage } from '@/lib/types';
import { getSettings } from '@/lib/storage';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordPromptDialog } from './PasswordPromptDialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { SupplierBooking } from '@/lib/types';
import { Search, CalendarDays, Edit, Trash2, Printer, CheckCircle, Clock, XCircle, DollarSign, Activity, Eye, CreditCard, Home, TrendingDown, ChevronDown, ChevronUp } from 'lucide-react';
import { calculateNights, getBookings, getSupplierPaymentsLog, getRoomAllocationsLog } from '@/lib/storage';
import { Badge } from '@/components/ui/badge';

interface SupplierBookingsProps {
  bookings: SupplierBooking[];
  onEdit: (booking: SupplierBooking) => void;
  onDelete: (id: string) => void;
  onPrint: (booking: SupplierBooking) => void;
  onPay: (booking: SupplierBooking, amount: number) => void;
}

const SupplierBookings = ({ bookings, onEdit, onDelete, onPrint, onPay }: SupplierBookingsProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [pendingAction, setPendingAction] = useState<{type: 'edit' | 'delete', booking: SupplierBooking} | null>(null);
  const [paymentBooking, setPaymentBooking] = useState<SupplierBooking | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [printBooking, setPrintBooking] = useState<SupplierBooking | null>(null);
  const [printLang, setPrintLang] = useState<PrintLanguage>('ar');
  const [previewPrint, setPreviewPrint] = useState<{booking: SupplierBooking, lang: PrintLanguage} | null>(null);
  const [viewDetailsBooking, setViewDetailsBooking] = useState<SupplierBooking | null>(null);
  const [viewUsageBooking, setViewUsageBooking] = useState<SupplierBooking | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const handlePrint = (booking: SupplierBooking, lang: PrintLanguage) => {
    setPreviewPrint({ booking, lang });
  };

  const confirmPrint = () => {
    if (!previewPrint) return;
    setPrintBooking(previewPrint.booking);
    setPrintLang(previewPrint.lang);
    setPreviewPrint(null);
    setTimeout(() => window.print(), 300);
  };

  const toggleRow = (id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // دالة لتجميع الغرف المتشابهة - محسوّنة مع useMemo لتقليل الحسابات
  const groupRoomsByType = (rooms: any[]) => {
    if (!rooms) return [];
    const groupedRooms = new Map<string, any>();
    rooms.forEach(room => {
      const key = `${room.type}|${room.pricePerNight}|${room.meal}|${room.view || 'no-view'}`;
      if (groupedRooms.has(key)) {
        const existing = groupedRooms.get(key);
        existing.quantity = (existing.quantity || 1) + 1;
      } else {
        groupedRooms.set(key, { ...room, quantity: 1 });
      }
    });
    return Array.from(groupedRooms.values());
  };

  const filteredBookings = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return bookings.filter(b => 
      (b.systemNumber && b.systemNumber.toLowerCase().includes(term)) ||
      (b.reservationNumber && b.reservationNumber.toLowerCase().includes(term)) ||
      (b.supplierName && b.supplierName.toLowerCase().includes(term)) ||
      (b.guestName && b.guestName.toLowerCase().includes(term)) ||
      (b.hotels && b.hotels.some(h => h.hotelName && h.hotelName.toLowerCase().includes(term))) ||
      (b.hotelName && b.hotelName.toLowerCase().includes(term))
    ).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [bookings, searchTerm]);

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-4 flex flex-col items-center justify-center text-center">
            <span className="text-sm text-muted-foreground font-semibold mb-1">الإجمالي</span>
            <span className="text-2xl font-bold text-primary">{bookings.length}</span>
          </CardContent>
        </Card>
        <Card className="bg-emerald-500/5 border-emerald-500/20">
          <CardContent className="p-4 flex flex-col items-center justify-center text-center">
            <span className="text-sm text-muted-foreground font-semibold mb-1">مؤكد</span>
            <span className="text-2xl font-bold text-emerald-600">{bookings.filter(b => b.status === 'confirmed').length}</span>
          </CardContent>
        </Card>
        <Card className="bg-amber-500/5 border-amber-500/20">
          <CardContent className="p-4 flex flex-col items-center justify-center text-center">
            <span className="text-sm text-muted-foreground font-semibold mb-1">في الانتظار</span>
            <span className="text-2xl font-bold text-amber-600">{bookings.filter(b => b.status === 'pending').length}</span>
          </CardContent>
        </Card>
        <Card className="bg-red-500/5 border-red-500/20">
          <CardContent className="p-4 flex flex-col items-center justify-center text-center">
            <span className="text-sm text-muted-foreground font-semibold mb-1">ملغي</span>
            <span className="text-2xl font-bold text-red-600">{bookings.filter(b => b.status === 'cancelled').length}</span>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="text-3xl font-bold text-primary flex items-center gap-2">
          <CalendarDays />
          حجوزات الموردين
        </h2>
        
        <div className="relative w-full md:w-72">
          <Input 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="بحث برقم الحجز، المورد، الضيف، الفندق..."
            className="pr-10"
          />
          <Search className="absolute right-3 top-2.5 h-5 w-5 text-muted-foreground" />
        </div>
      </div>

      {filteredBookings.length === 0 ? (
        <Card className="border-dashed border-2 bg-muted/30">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground">
            <CalendarDays className="mb-4 text-muted-foreground/50" size={64} />
            <p className="text-xl font-semibold mb-2">لا يوجد حجوزات للموردين</p>
            <p className="text-sm">لم يتم العثور على أي حجوزات *7'(B بحثك.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="bg-background rounded-lg border shadow-sm overflow-w-auto">
          <Table className="min-w-[900px]">
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-10" />
                <TableHead className="text-right font-bold text-foreground">رقم الحجز</TableHead>
                <TableHead className="text-right font-bold text-foreground">الحالة</TableHead>
                <TableHead className="text-right font-bold text-foreground">المكتب</TableHead>
                <TableHead className="text-right font-bold text-foreground">المندوب</TableHead>
                <TableHead className="text-center font-bold text-foreground">الغرف والفنادق</TableHead>
                <TableHead className="text-right font-bold text-foreground">الإجمالي</TableHead>
                <TableHead className="text-right font-bold text-foreground">المدفوع</TableHead>
                <TableHead className="text-right font-bold text-foreground">المتبقي</TableHead>
                <TableHead className="text-center font-bold text-foreground w-[100px]">إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(() => {
                const allValidBookings = getBookings().filter(bk => bk.status !== 'cancelled');
                return filteredBookings.map((b) => {
                  const isExpanded = expandedRows.has(b.id);
                  const amount = b.totalAmount || b.netAmount || 0;
                  const paid = b.paidAmount || 0;
                  const rem = b.remainingAmount !== undefined ? b.remainingAmount : amount - paid;
                  
                  const hotelCount = b.hotels?.length || 0;
                  const totalRooms = b.hotels 
                    ? b.hotels.reduce((acc, h) => acc + (h.rooms?.length || 0), 0)
                    : (b.rooms?.length || 0);
                  
                  let usedQuantity = 0;
                  allValidBookings.forEach(bk => {
                    const roomsToCheck = bk.hotels ? bk.hotels.flatMap((h: any) => h.rooms || []) : (bk.rooms || []);
                    roomsToCheck.forEach((r: any) => {
                      if (r.supplierBookingId === b.id || (r.supplierBookingId === b.supplierId && 
                        (b.hotels?.some((h:any) => h.hotelName === bk.hotelName) || b.hotelName === bk.hotelName))) {
                        usedQuantity += 1;
                      }
                    });
                  });

                  return (
                    <Fragment key={b.id}>
                    <TableRow className="hover:bg-muted/50 transition-colors cursor-pointer" onClick={() => toggleRow(b.id)}>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-6 w-6 p-0" onClick={(e) => { e.stopPropagation(); toggleRow(b.id); }}>
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </Button>
                      </TableCell>
                      <TableCell className="font-medium whitespace-nowrap">{b.systemNumber}</TableCell>
                      <TableCell>
                        <span className={`inline-flex py-1 px-2 rounded-full text-xs font-semibold items-center gap-1 ${
                          b.status === 'confirmed' ? 'bg-emerald-100 text-emerald-700' :
                          b.status === 'pending' ? 'bg-amber-100 text-amber-700' :    
                          'bg-red-100 text-red-700'
                        }`}>
                          {b.status === 'confirmed' && <CheckCircle size={12} />}     
                          {b.status === 'pending' && <Clock size={12} />}
                          {b.status === 'cancelled' && <XCircle size={12} />}
                          {b.status === 'confirmed' ? 'مؤكد' : b.status === 'pending' ? 'قيد الانتظار' : 'ملغي'}
                        </span>
                      </TableCell>
                      <TableCell className="font-semibold text-primary">{b.supplierName}</TableCell>
                      <TableCell>{b.guestName || '-'}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant="secondary" className="flex flex-col items-center gap-1 font-normal">
                          {hotelCount > 1 && <span>{hotelCount} فنادق</span>}
                          <span>إجمالي الغرف: {totalRooms}</span>
                          <span className={usedQuantity >= totalRooms ? "text-amber-600 font-bold" : "text-emerald-600 font-bold"}>
                            المستخدم: {usedQuantity} / {totalRooms}
                          </span>
                        </Badge>
                      </TableCell>
                      <TableCell className="font-bold text-primary whitespace-nowrap">{amount.toFixed(2)} ر.س</TableCell>
                      <TableCell className="font-bold text-emerald-600 whitespace-nowrap">{paid.toFixed(2)} ر.س</TableCell>
                      <TableCell className={`font-bold whitespace-nowrap ${(rem > 0) ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {rem.toFixed(2)} ر.س
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-center gap-2">
                          {rem > 0 && (
                            <Button variant="ghost" size="icon" title="سداد" className="h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-100 flex items-center justify-center gap-1" onClick={(e) => {
                              e.stopPropagation();
                              setPaymentBooking(b);
                              setPaymentAmount('');
                            }}>
                              <DollarSign size={16} />
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" title="عرض العمليات" className="h-8 w-8 text-purple-600 hover:text-purple-700 hover:bg-purple-100" onClick={(e) => { e.stopPropagation(); setViewUsageBooking(b); }}>
                            <Activity size={16} />
                          </Button>
                          <Button variant="ghost" size="icon" title="عرض التفاصيل" className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-100" onClick={(e) => { e.stopPropagation(); setViewDetailsBooking(b); }}>
                            <Eye size={16} />
                          </Button>
                          <Button variant="ghost" size="icon" title="7('9)" className="h-8 w-8 text-slate-600 hover:text-slate-700 hover:bg-slate-100" onClick={(e) => { e.stopPropagation(); handlePrint(b, 'ar'); }}>
                            <Printer size={16} />
                          </Button>
                          <Button variant="ghost" size="icon" title="تعديل" className="h-8 w-8 text-primary hover:text-primary hover:bg-primary/10" onClick={(e) => { e.stopPropagation(); setPendingAction({ type: 'edit', booking: b }); }}>
                            <Edit size={16} />
                          </Button>
                          <Button variant="ghost" size="icon" title="حذف" className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={(e) => { e.stopPropagation(); setPendingAction({ type: 'delete', booking: b }); }}>
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                    {isExpanded && (
                      <TableRow className="bg-muted/30">
                        <TableCell colSpan={10} className="p-0 border-b">
                          <div className="p-4 pr-12 bg-muted/10">
                            <Table size="sm" className="border rounded bg-background">
                              <TableHeader className="bg-muted/50">
                                <TableRow>
                                  <TableHead className="text-right">الفندق</TableHead>
                                  <TableHead className="text-right">المدينة</TableHead>
                                  <TableHead className="text-right">الدخول</TableHead>
                                  <TableHead className="text-right">الخروج</TableHead>
                                  <TableHead className="text-center">الغرف</TableHead>
                                  <TableHead className="text-center">حالة الاستخدام</TableHead>
                                  <TableHead className="text-right">الصافي</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {(() => {
                                  const renderHotels = b.hotels && b.hotels.length > 0 ? b.hotels : (b.rooms && b.rooms.length > 0 ? [{
                                    hotelName: b.hotelName || "فندق غير محدد",
                                    city: b.city || "-",
                                    checkIn: b.checkIn || (b.rooms[0] && b.rooms[0].checkIn) || "-",
                                    checkOut: b.checkOut || (b.rooms[0] && b.rooms[0].checkOut) || "-",
                                    rooms: b.rooms,
                                    netAmount: b.netAmount || b.totalAmount || 0
                                  }] : []);
                                  
                                  return renderHotels.map((h: any, idx: number) => {
                                  let usedQuantity = 0;
                                  try {
                                    const allBookings = getBookings();
                                    allBookings.forEach(bk => {
                                      const roomsToCheck = bk.hotels ? bk.hotels.flatMap((hh: any) => h.rooms || []) : (bk.rooms || []);
                                      roomsToCheck.forEach((r: any) => {
                                        if (r.supplierBookingId === b.id || (r.supplierBookingId === b.supplierId && bk.hotelName === h.hotelName)) {
                                          usedQuantity += 1;
                                        }
                                      });
                                    });
                                  } catch(e) {}
                                  const totalQuantity = h.rooms ? h.rooms.length : 0;
                                  const percentage = totalQuantity > 0 ? (usedQuantity / totalQuantity) * 100 : 0;
                                  return (
                                    <TableRow key={idx}>
                                      <TableCell className="font-medium">{h.hotelName}</TableCell>
                                      <TableCell>{h.city || '-'}</TableCell>
                                      <TableCell>{h.checkIn}</TableCell>
                                      <TableCell>
                                        {h.checkOut}
                                        <span className="text-xs text-muted-foreground mr-1">
                                          ({h.checkIn && h.checkOut ? calculateNights(h.checkIn, h.checkOut) : 0} ليالي)
                                        </span>
                                      </TableCell>
                                      <TableCell className="text-center">
                                        <div className="flex flex-col items-center gap-1 text-xs">
                                          {groupRoomsByType(h.rooms || []).map((r: any, rIdx: number) => (
                                            <div key={rIdx} className="bg-primary/10 text-primary px-1.5 py-0.5 rounded font-medium">
                                              {r.quantity} × {r.type}
                                            </div>
                                          ))}
                                        </div>
                                      </TableCell>
                                      <TableCell className="text-center">
                                        <div className="flex flex-col items-center gap-1">
                                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${usedQuantity === totalQuantity && totalQuantity > 0 ? 'bg-emerald-100 text-emerald-700' : usedQuantity > 0 ? 'bg-amber-100 text-amber-700' : 'bg-muted text-muted-foreground'}`}>
                                            {usedQuantity} / {totalQuantity}
                                          </span>
                                          <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                                            <div className="h-full bg-primary" style={{ width: `${Math.min(100, percentage)}%` }} />
                                          </div>
                                        </div>
                                      </TableCell>
                                      <TableCell>
                                        <span className="font-semibold">{h.netAmount?.toFixed(2) || '0.00'} ر.س</span>
                                      </TableCell>
                                    </TableRow>
                                  );
                                });
                                })()}
                              </TableBody>
                            </Table>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                );
                });
              })()}
            </TableBody>
          </Table>
        </div>
      )}

      {paymentBooking && (
        <Dialog open={!!paymentBooking} onOpenChange={(open) => !open && setPaymentBooking(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>تسجيل دفعة للمورد</DialogTitle>
              <DialogDescription>
                الحجز رقم: {paymentBooking.systemNumber}
                <br />
                المتبقي لسداده: {((paymentBooking.remainingAmount !== undefined ? paymentBooking.remainingAmount : (paymentBooking.totalAmount || paymentBooking.netAmount || 0) - (paymentBooking.paidAmount || 0))).toFixed(2)} ر.س
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <label className="block text-sm font-medium mb-1">المبلغ المدفوع (ر.س)</label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                placeholder="أدخل المبلغ"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPaymentBooking(null)}>إلغاء</Button>
              <Button onClick={() => {
                const amt = parseFloat(paymentAmount);
                if (!isNaN(amt) && amt > 0) {
                  onPay(paymentBooking, amt);
                  setPaymentBooking(null);
                }
              }}>تأكيد السداد</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      
      {/* Transaction/Usage View Dialog */}
      {viewUsageBooking && (
        <Dialog open={!!viewUsageBooking} onOpenChange={(open) => !open && setViewUsageBooking(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold text-purple-600 flex items-center gap-2">
                <Activity className="w-6 h-6" />
                العمليات والغرف المستخدمة - ({viewUsageBooking.systemNumber})
              </DialogTitle>
            </DialogHeader>

            {viewUsageBooking && (
              <div className="space-y-6 py-4">
                {/* Supplier and Room Summary */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-gradient-to-r from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
                  <div>
                    <h4 className="text-xs text-purple-600 font-bold mb-1">المكتب</h4>
                    <p className="font-bold text-foreground">{viewUsageBooking.supplierName}</p>
                  </div>
                  <div>
                    <h4 className="text-xs text-purple-600 font-bold mb-1">إجمالي الغرف</h4>
                    <p className="font-bold text-lg text-purple-700">
                      {viewUsageBooking.hotels 
                        ? viewUsageBooking.hotels.reduce((acc, h) => acc + (h.rooms?.length || 0), 0)
                        : (viewUsageBooking.rooms?.length || 0)}
                    </p>
                  </div>
                  <div>
                    {(() => {
                      const allBookings = getBookings();
                      let usedQuantity = 0;
                      allBookings.forEach(bk => {
                        const roomsToCheck = bk.hotels ? bk.hotels.flatMap((h: any) => h.rooms || []) : (bk.rooms || []);
                        roomsToCheck.forEach((r: any) => {
                          if (r.supplierBookingId === viewUsageBooking.id || (r.supplierBookingId === viewUsageBooking.supplierId && bk.hotelName === viewUsageBooking.hotelName)) {
                            usedQuantity += 1;
                          }
                        });
                      });
                      return (
                        <div>
                          <h4 className="text-xs text-purple-600 font-bold mb-1">المستخدمة</h4>
                          <p className="font-bold text-lg text-emerald-700">{usedQuantity}</p>
                        </div>
                      );
                    })()}
                  </div>
                  <div>
                    {(() => {
                      const allBookings = getBookings();
                      let usedQuantity = 0;
                      allBookings.forEach(bk => {
                        const roomsToCheck = bk.hotels ? bk.hotels.flatMap((h: any) => h.rooms || []) : (bk.rooms || []);
                        roomsToCheck.forEach((r: any) => {
                          if (r.supplierBookingId === viewUsageBooking.id || (r.supplierBookingId === viewUsageBooking.supplierId && bk.hotelName === viewUsageBooking.hotelName)) {
                            usedQuantity += 1;
                          }
                        });
                      });
                      const totalRooms = viewUsageBooking.hotels 
                        ? viewUsageBooking.hotels.reduce((acc, h) => acc + (h.rooms?.length || 0), 0)
                        : (viewUsageBooking.rooms?.length || 0);
                      const remaining = totalRooms - usedQuantity;
                      return (
                        <div>
                          <h4 className="text-xs text-purple-600 font-bold mb-1">المتبقية</h4>
                          <p className={`font-bold text-lg ${remaining > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>{remaining}</p>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Payment Transactions Section */}
                <div className="space-y-3">
                  <h3 className="text-lg font-bold border-b pb-2 flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-emerald-600" />
                    تاريخ الدفع والعمليات
                  </h3>
                  
                  {(() => {
                    const payments = getSupplierPaymentsLog().filter(p => p.supplierBookingId === viewUsageBooking.id);
                    
                    if (payments.length === 0) {
                      return (
                        <div className="bg-muted/30 p-6 rounded-lg text-center text-muted-foreground">
                          <p className="text-sm">لم يتم تسجيل أي دفعات لهذا الحجز</p>
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-3">
                        {payments.map((payment, idx) => (
                          <div key={idx} className="bg-card border rounded-lg p-4 hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-2">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                                  دفعة #{idx + 1}
                                </Badge>
                                <span className="text-xs text-muted-foreground">{new Date(payment.timestamp || payment.date || new Date().toISOString()).toLocaleDateString('ar-SA')}</span>
                              </div>
                              <p className="font-bold text-lg text-emerald-600">{payment.amount.toFixed(2)} ر.س</p>
                            </div>
                            {payment.notes && (
                              <p className="text-sm text-muted-foreground">
                                ملاحظات: {
                                  payment.notes.includes('ط') || payment.notes.includes('ظ') || payment.notes.includes('£')
                                  ? (payment.amount && payment.amount > 0 
                                      ? (payment.notes.includes('دفع') 
                                         ? `دفع أثناء إنشاء الحجز: ${payment.amount} ر.س` 
                                         : `تم سداد ${payment.amount} ر.س متبقي ${payment.remainingAmount || 0}`)
                                      : 'دفعة مسجلة')
                                  : payment.notes
                                }
                              </p>
                            )}
                          </div>
                        ))}
                        
                        {/* Payment Summary */}
                        <div className="border-t pt-4 mt-4 bg-muted/30 p-4 rounded-lg">
                          <div className="grid grid-cols-3 gap-4">
                            <div>
                              <h4 className="text-xs text-muted-foreground font-bold mb-1">إجمالي المدفوع</h4>
                              <p className="text-lg font-bold text-emerald-600">
                                {payments.reduce((sum, p) => sum + p.amount, 0).toFixed(2)} ر.س
                              </p>
                            </div>
                            <div>
                              <h4 className="text-xs text-muted-foreground font-bold mb-1">المتبقي</h4>
                              <p className="text-lg font-bold text-amber-600">
                                {((viewUsageBooking.totalAmount || viewUsageBooking.netAmount || 0) - payments.reduce((sum, p) => sum + p.amount, 0)).toFixed(2)} ر.س
                              </p>
                            </div>
                            <div>
                              <h4 className="text-xs text-muted-foreground font-bold mb-1">عدد الدفعات</h4>
                              <p className="text-lg font-bold text-primary">{payments.length}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Room Allocations Section */}
                <div className="space-y-3">
                  <h3 className="text-lg font-bold border-b pb-2 flex items-center gap-2">
                    <Home className="w-5 h-5 text-blue-600" />
                    الغرف المستخدمة
                  </h3>

                  {(() => {
                    const allocations = getRoomAllocationsLog().filter(a => a.supplierBookingId === viewUsageBooking.id);
                    const allBookings = getBookings();

                    if (allocations.length === 0) {
                      return (
                        <div className="bg-muted/30 p-6 rounded-lg text-center text-muted-foreground">
                          <p className="text-sm">لم تُستخدم أي غرف من هذا الحجز حتى الآن</p>
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-3">
                        {allocations.map((allocation, idx) => {
                          const guestBooking = allBookings.find(b => b.id === allocation.bookingId);
                          return (
                            <div key={idx} className="bg-card border rounded-lg p-4 hover:shadow-md transition-shadow">
                              <div className="flex justify-between items-start mb-3 pb-3 border-b">
                                <div className="flex flex-col gap-1">
                                  <p className="font-bold text-blue-700">
                                    حجز العميل رقم: {guestBooking?.systemNumber || 'غير متاح'}
                                  </p>
                                  <p className="text-sm text-muted-foreground">
                                    العميل: {guestBooking?.guestName || 'غير محدد'}
                                  </p>
                                </div>
                                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                  {allocation.roomType} × 1
                                </Badge>
                              </div>

                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                <div>
                                  <span className="text-xs text-muted-foreground">الدخول</span>
                                  <p className="font-semibold text-right" dir="ltr">{guestBooking?.checkIn}</p>
                                </div>
                                <div>
                                  <span className="text-xs text-muted-foreground">الخروج</span>
                                  <p className="font-semibold text-right" dir="ltr">{guestBooking?.checkOut}</p>
                                </div>
                                <div>
                                  <span className="text-xs text-muted-foreground">تاريخ التخصيص</span>
                                  <p className="font-semibold">{new Date(allocation.allocatedDate).toLocaleDateString('ar-SA')}</p>
                                </div>
                                <div>
                                  <span className="text-xs text-muted-foreground">الحالة</span>
                                  <Badge variant="secondary" className="block text-xs mt-1">
                                    {(() => {
                                      const s = guestBooking?.status;
                                      if (s === 'confirmed') return 'مؤكد كامل';
                                      if (s === 'deposit_confirmed') return 'مؤكد العربون';
                                      if (s === 'pending') return 'قيد الانتظار';
                                      if (s === 'temporarily_cancelled') return 'إلغاء مؤقت';
                                      if (s === 'cancelled') return 'ملغي';
                                      return s ? 'معلق' : 'غير معروف';
                                    })()}
                                  </Badge>
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {/* Usage Summary */}
                        <div className="border-t pt-4 mt-4 bg-muted/30 p-4 rounded-lg">
                          <div className="grid grid-cols-3 gap-4">
                            <div>
                              <h4 className="text-xs text-muted-foreground font-bold mb-1">إجمالي الغرف</h4>
                              <p className="text-lg font-bold text-primary">{viewUsageBooking.hotels ? viewUsageBooking.hotels.reduce((acc, h) => acc + (h.rooms?.length || 0), 0) : (viewUsageBooking.rooms?.length || 0)}</p>
                            </div>
                            <div>
                              <h4 className="text-xs text-muted-foreground font-bold mb-1">المستخدمة</h4>
                              <p className="text-lg font-bold text-emerald-600">{allocations.length}</p>
                            </div>
                            <div>
                              <h4 className="text-xs text-muted-foreground font-bold mb-1">المتبقية</h4>
                              <p className="text-lg font-bold text-amber-600">{(viewUsageBooking.hotels ? viewUsageBooking.hotels.reduce((acc, h) => acc + (h.rooms?.length || 0), 0) : (viewUsageBooking.rooms?.length || 0)) - allocations.length}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}

            <DialogFooter>
              <Button onClick={() => setViewUsageBooking(null)}>إغلاق</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* View Details Dialog */}
      
        
          
                              {/* Full Details Modal */}
          <Dialog open={!!viewDetailsBooking} onOpenChange={(open) => !open && setViewDetailsBooking(null)}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" dir="rtl">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold text-primary flex items-center gap-2">
                  <Eye className="w-6 h-6" />
                  تفاصيل حجز المورد ({viewDetailsBooking?.systemNumber})
                </DialogTitle>
              </DialogHeader>

              {viewDetailsBooking && (
                <div className="space-y-6 py-4">
                  {/* Basic Info */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-muted/50 p-4 rounded-lg">
                    <div>
                      <h4 className="text-sm text-muted-foreground mb-1">المكتب</h4>
                      <p className="font-bold">{viewDetailsBooking.supplierName}</p>
                    </div>
                    <div>
                      <h4 className="text-sm text-muted-foreground mb-1">الفندق</h4>
                      <p className="font-bold">
                        {viewDetailsBooking.hotels?.length 
                          ? viewDetailsBooking.hotels.map((h: any) => h.hotelName).join(' + ') 
                          : viewDetailsBooking.hotelName || '-'}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-sm text-muted-foreground mb-1">الدخول</h4>
                      <p className="font-semibold text-sm text-right" dir="ltr">
                        {viewDetailsBooking.hotels?.length 
                          ? viewDetailsBooking.hotels[0].checkIn 
                          : viewDetailsBooking.checkIn || '-'}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-sm text-muted-foreground mb-1">الخروج</h4>
                      <p className="font-semibold text-sm text-right" dir="ltr">
                        {viewDetailsBooking.hotels?.length 
                          ? viewDetailsBooking.hotels[viewDetailsBooking.hotels.length - 1].checkOut 
                          : viewDetailsBooking.checkOut || '-'}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-sm text-muted-foreground mb-1">اسم المندوب</h4>
                      <p className="font-bold">{viewDetailsBooking.guestName || "غير محدد"}</p>
                    </div>
                    <div>
                      <h4 className="text-sm text-muted-foreground mb-1">رقم الحجز</h4>
                      {viewDetailsBooking.reservationNumber ? <p className="font-bold text-right" dir="ltr">{viewDetailsBooking.reservationNumber}</p> : <p className="font-bold text-muted-foreground mt-1">لا يوجد</p>}
                    </div>
                    <div>
                      <h4 className="text-sm text-muted-foreground mb-1">إجمالي التكلفة</h4>
                      <p className="font-bold text-green-700">{viewDetailsBooking.totalAmount} ر.س</p>
                    </div>
                  </div>

                  {/* Rooms details */}
                  <div className="space-y-3">
                    <h3 className="text-lg font-bold border-b pb-2">تفاصيل الغرف</h3>
                    <div className="grid gap-3">
                      {(() => {
                        // تجميع الغرف من نفس النوع والسعر والوجبة H'D%7D'D) والتاريخ
                        const groupedRooms = new Map<string, any>();
                        const allRooms = viewDetailsBooking.hotels 
                          ? viewDetailsBooking.hotels.flatMap((h: any) => h.rooms || []) 
                          : (viewDetailsBooking.rooms || []);
                        allRooms.forEach((room: any) => {
                          const key = `${room.type}|${room.pricePerNight}|${room.meal}|${room.view || 'no-view'}|${room.checkIn}|${room.checkOut}`;
                          if (groupedRooms.has(key)) {
                            const existing = groupedRooms.get(key);
                            existing.totalQuantity = (existing.totalQuantity || 1) + 1;
                          } else {
                            groupedRooms.set(key, { ...room, totalQuantity: 1 });
                          }
                        });
                        return Array.from(groupedRooms.values()).map((room, idx) => {
                          const nights = calculateNights(room.checkIn, room.checkOut);
                          return (
                            <div key={idx} className="bg-card border rounded-lg p-4 flex flex-col gap-2 shadow-sm">
                              <div className="flex justify-between items-center border-b pb-2">
                                 <div className="flex items-center gap-2">
                                   <span className="bg-primary/10 text-primary px-3 py-1 rounded-full font-bold text-sm">
                                     {room.totalQuantity} × {room.type}
                                   </span>
                                   <span className="font-semibold text-sm text-muted-foreground">
                                     {room.totalQuantity} غرف
                                   </span>
                                 </div>
                                 <div className="font-bold text-lg text-primary">
                                   {(nights * room.totalQuantity * room.pricePerNight).toFixed(2)} ر.س
                                 </div>
                              </div>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2">
                                 <div className="flex flex-col">
                                    <span className="text-xs text-muted-foreground">الدخول</span>
                                    <span className="text-sm font-semibold text-right block" dir="ltr">{room.checkIn}</span>
                                 </div>
                                 <div className="flex flex-col">
                                    <span className="text-xs text-muted-foreground">الخروج</span>
                                    <span className="text-sm font-semibold text-right block" dir="ltr">{room.checkOut}</span>
                                 </div>
                                 <div className="flex flex-col">
                                    <span className="text-xs text-muted-foreground">عدد الليالي</span>
                                    <span className="text-sm font-semibold">{nights} ليالي</span>
                                 </div>
                                 <div className="flex flex-col">
                                    <span className="text-xs text-muted-foreground">السعر لليلة</span>
                                    <span className="text-sm font-semibold">{room.pricePerNight} ر.س</span>
                                 </div>
                                 <div className="flex flex-col">
                                    <span className="text-xs text-muted-foreground">الوجبة</span>
                                    <span className="text-sm font-semibold">{room.meal}</span>
                                 </div>
                                 <div className="flex flex-col">
                                    <span className="text-xs text-muted-foreground">'D%7D'D)</span>
                                    <span className="text-sm font-semibold">{room.view || "لا يوجد"}</span>
                                 </div>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>

                  {/* Notes */}
                  {viewDetailsBooking.notes && (
                    <div className="bg-muted/30 p-4 rounded-lg border">
                       <h4 className="text-sm font-bold mb-2">ملاحظات:</h4>
                       <p className="text-sm whitespace-pre-wrap">{viewDetailsBooking.notes}</p>
                    </div>
                  )}
                </div>
              )}
              <DialogFooter>
                <Button onClick={() => setViewDetailsBooking(null)}>إغلاق</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
  
  



      {/* Password Prompt for Edit/Delete */}
      <PasswordPromptDialog
        open={!!pendingAction}
        onOpenChange={(open) => !open && setPendingAction(null)}
        title={pendingAction?.type === 'edit' ? 'تأكيد التعديل' : 'تأكيد الحذف'}
        description={
          pendingAction?.type === 'edit' 
            ? 'يرجى إدخال كلمة سر المدير لتعديل هذا الحجز'
            : 'يرجى إدخال كلمة سر المدير لحذف هذا الحجز'
        }
        onSuccess={() => {
          if (pendingAction?.type === 'edit') {
            onEdit(pendingAction.booking);
          } else if (pendingAction?.type === 'delete') {
            onDelete(pendingAction.booking.id);
          }
          setPendingAction(null);
        }}
      />

      {/* Print Preview Dialog */}
      <Dialog open={!!previewPrint} onOpenChange={(open) => !open && setPreviewPrint(null)}>
        <DialogContent className="max-w-[850px] max-h-[90vh] overflow-y-auto w-[95vw] p-0" dir="rtl">
          <div className="p-4 bg-muted/30 border-b justify-between items-center sticky top-0 z-10 hidden print:hidden sm:flex">
            <h2 className="text-lg font-semibold">معاينة 'D7('9) - {previewPrint?.booking.systemNumber}</h2>
            <div className="flex items-center gap-2">
              <Button variant="default" onClick={confirmPrint} className="gap-2">
                <Printer size={16} /> تأكيد 'D7('9)
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setPreviewPrint(null)}>
                <span className="sr-only">إغلاق</span>
              </Button>
            </div>
          </div>
          <div className="p-4 bg-gray-100 min-h-[50vh]">
            {previewPrint && (
              <div className="shadow-lg mx-auto bg-white" style={{ maxWidth: '800px' }}>
                <SupplierBookingPrint 
                  booking={previewPrint.booking} 
                  language={previewPrint.lang} 
                  settings={getSettings()} 
                />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Print Area */}
      {printBooking && createPortal(
        <div className="print-area">
          <SupplierBookingPrint booking={printBooking} language={printLang} settings={getSettings()} />
        </div>,
        document.body
      )}

    </div>
  );
};

export default SupplierBookings;