import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordPromptDialog } from './PasswordPromptDialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Supplier, SupplierBooking } from '@/lib/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Building2, Phone, Calendar, Trash2, BedDouble, Plus, Users, Eye, DollarSign, FileText, Activity, CreditCard, Home, Badge as BadgeIcon } from 'lucide-react';
import { SupplierStatementDialog } from './Statement/SupplierStatementDialog';
import { calculateNights, getSupplierPaymentsLog, getRoomAllocationsLog, getBookings } from '@/lib/storage';
import { Badge } from '@/components/ui/badge';

interface SuppliersSectionProps {
  suppliers: Supplier[];
  supplierBookings: SupplierBooking[];
  onDeleteSupplier: (id: string) => void;
  onAddSupplier: (supplier: Supplier) => void;
  onPayBooking?: (booking: SupplierBooking, amount: number) => void;
}

const SuppliersSection = ({ suppliers, supplierBookings, onDeleteSupplier, onAddSupplier, onPayBooking }: SuppliersSectionProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [supplierToDelete, setSupplierToDelete] = useState<Supplier | null>(null);
  const [viewingSupplier, setViewingSupplier] = useState<Supplier | null>(null);
  const [statementSupplier, setStatementSupplier] = useState<Supplier | null>(null);
  const [isStatementOpen, setIsStatementOpen] = useState(false);
  const [paymentBooking, setPaymentBooking] = useState<SupplierBooking | null>(null);
  const [viewBooking, setViewBooking] = useState<SupplierBooking | null>(null);
  const [viewUsageBooking, setViewUsageBooking] = useState<SupplierBooking | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newSupplierPhone, setNewSupplierPhone] = useState('');
  const [newSupplierCompany, setNewSupplierCompany] = useState('');

  const handleAddSupplier = () => {
    if (!newSupplierName.trim()) return;

    onAddSupplier({
      id: Date.now().toString(),
      name: newSupplierName,
      phone: newSupplierPhone,
      companyName: newSupplierCompany,
      createdAt: new Date().toISOString()
    });

    setIsAddModalOpen(false);
    setNewSupplierName('');
    setNewSupplierPhone('');
    setNewSupplierCompany('');
  };

  const filteredSuppliers = useMemo(() => {
    return suppliers.filter(s => 
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.phone && s.phone.includes(searchTerm))
    );
  }, [suppliers, searchTerm]);

  // Calculate stats per supplier
  const supplierStats = useMemo(() => {
    const stats: Record<string, { bookingsCount: number, hotelsCount: number, roomsCount: number, totalAmount: number, paidAmount: number, remainingAmount: number }> = {};

    suppliers.forEach(s => {
      stats[s.id] = { bookingsCount: 0, hotelsCount: 0, roomsCount: 0, totalAmount: 0, paidAmount: 0, remainingAmount: 0 };
    });

    supplierBookings.forEach(sb => {
      if (sb.supplierId && stats[sb.supplierId]) {
        stats[sb.supplierId].bookingsCount += 1;
        const hotelsCount = sb.hotels ? sb.hotels.length : 1;
        stats[sb.supplierId].hotelsCount += hotelsCount;
        const roomsCount = (sb.hotels ? sb.hotels.flatMap((h: any) => h.rooms || []) : (sb.rooms || [])).length;
        stats[sb.supplierId].roomsCount += roomsCount;
        stats[sb.supplierId].totalAmount += (sb.totalAmount || 0);
        stats[sb.supplierId].paidAmount += (sb.paidAmount || 0);
        stats[sb.supplierId].remainingAmount += ((sb.totalAmount || 0) - (sb.paidAmount || 0));
      }
    });

    return stats;
  }, [suppliers, supplierBookings]);

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="text-3xl font-bold text-primary flex items-center gap-2">
          <Building2 />
          موردون الحجوزات
        </h2>
        
        <div className="flex gap-2 w-full md:w-auto">
          <div className="relative w-full md:w-72">
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="بحث بالاسم أو الجوال..."
              className="pr-10"
            />
            <Search className="absolute right-3 top-2.5 h-5 w-5 text-muted-foreground" />
          </div>
          
          <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 shrink-0">
                <Plus size={18} />
                إضافة مورد
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md" dir="rtl">
              <DialogHeader>
                <DialogTitle>إضافة مورد جديد</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">اسم المورد / المكتب *</label>
                  <Input 
                    value={newSupplierName} 
                    onChange={e => setNewSupplierName(e.target.value)} 
                    placeholder="أدخل اسم المورد..." 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">اسم الشركة (اختياري)</label>
                  <Input 
                    value={newSupplierCompany} 
                    onChange={e => setNewSupplierCompany(e.target.value)} 
                    placeholder="أدخل اسم الشركة..." 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">رقم الجوال</label>
                  <Input 
                    value={newSupplierPhone} 
                    onChange={e => setNewSupplierPhone(e.target.value)} 
                    placeholder="رقم الجوال..." 
                    dir="ltr"
                    className="text-right"
                  />
                </div>
                <Button 
                  className="w-full mt-4" 
                  onClick={handleAddSupplier}
                  disabled={!newSupplierName.trim()}
                >
                  حفظ المورد
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {filteredSuppliers.length === 0 ? (
        <Card className="border-dashed border-2 bg-muted/30">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground">
            <Building2 className="mb-4 text-muted-foreground/50" size={64} />
            <p className="text-xl font-semibold mb-2">لا يوجد موردين</p>
            <p className="text-sm">لم يتم إضافة أي مورد أو لم يسفر البحث عن نتائج.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSuppliers.map(supplier => {
              const stats = supplierStats[supplier.id] || { bookingsCount: 0, hotelsCount: 0, roomsCount: 0, totalAmount: 0, paidAmount: 0, remainingAmount: 0 };
            return (
              <Card key={supplier.id} className="shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
                <CardHeader className="pb-2 bg-muted/20">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg font-bold text-primary">
                      {supplier.name}
                    </CardTitle>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-primary hover:bg-primary/10 hover:text-primary h-8 w-8"
                        onClick={() => setViewingSupplier(supplier)}
                        title="عرض التفاصيل"
                      >
                        <Eye size={16} />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive h-8 w-8"
                        onClick={() => setSupplierToDelete(supplier)}
                        title="حذف"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </div>
                  {supplier.phone && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                      <Phone size={14} />
                      <span>{supplier.phone}</span>
                    </div>
                  )}
                </CardHeader>
                <CardContent className="pt-4">
                  <div className={`grid  gap-2`}>
                    <div className="bg-primary/5 rounded-lg p-2 text-center border border-primary/10">
                      <div className="flex items-center justify-center gap-1 text-primary mb-1">
                        <Calendar size={14} />
                        <span className="text-xs font-semibold">حجوزات</span>
                      </div>
                      <span className="text-lg font-bold">{stats.bookingsCount}</span>
                    </div>
                    {stats.hotelsCount > 1 && (<div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-lg p-2 text-center border border-indigo-100 dark:border-indigo-800/50"><div className="flex items-center justify-center gap-1 text-indigo-700 dark:text-indigo-400 mb-1"><Building2 size={14} /><span className="text-xs font-semibold">فنادق</span></div><span className="text-lg font-bold text-indigo-900 dark:text-indigo-300">{stats.hotelsCount}</span></div>)}
                      <div className="bg-secondary/50 rounded-lg p-2 text-center border border-border">
                      <div className="flex items-center justify-center gap-1 text-foreground mb-1">
                        <BedDouble size={14} />
                        <span className="text-xs font-semibold">غرف</span>
                      </div>
                      <span className="text-lg font-bold">{stats.roomsCount}</span>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t flex flex-col gap-2 text-sm">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">إجمالي التعاملات:</span>
                      <span className="font-bold">{stats.totalAmount.toFixed(2)} ر.س</span>
                    </div>
                    <div className="flex justify-between items-center text-sm text-emerald-700 font-semibold bg-emerald-50 px-2 py-1 -mx-2 rounded">
                      <span>إجمالي المدفوع:</span>
                      <span>{stats.paidAmount.toFixed(2)} ر.س</span>
                    </div>
                    <div className="flex justify-between items-center text-sm text-amber-700 font-bold bg-amber-50 px-2 py-1 -mx-2 rounded">
                      <span>إجمالي المتبقي:</span>
                      <span>{stats.remainingAmount.toFixed(2)} ر.س</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {viewingSupplier && (
        <Dialog open={!!viewingSupplier} onOpenChange={(open) => !open && setViewingSupplier(null)}>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <div className="flex items-center justify-between mt-2 mb-4 w-full pr-6">
                <DialogTitle className="flex items-center gap-2 text-xl">
                  <Building2 className="text-primary" />
                  تعاملات: {viewingSupplier.name}
                </DialogTitle>
                <Button 
                  onClick={() => {
                    setStatementSupplier(viewingSupplier);
                    setIsStatementOpen(true);
                  }} 
                  className="gap-2 bg-slate-800 hover:bg-slate-700 text-white ml-6"
                >
                  <FileText size={16} />
                  إصدار كشف حساب 📄
                </Button>
              </div>
            </DialogHeader>
            <div className="bg-muted/30 rounded-lg border">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="text-right">رقم الحجز</TableHead>
                    <TableHead className="text-right">الفندق</TableHead>
                    <TableHead className="text-right">العميل</TableHead>
                    <TableHead className="text-right">الدخول والخروج</TableHead>
                    <TableHead className="text-right">الغرف</TableHead>
                    <TableHead className="text-right">الإجمالي</TableHead>
                    <TableHead className="text-right">المدفوع</TableHead>
                    <TableHead className="text-right">المتبقي</TableHead>
                    <TableHead className="text-center w-[60px]">إجراء</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {supplierBookings
                    .filter(b => b.supplierId === viewingSupplier.id)
                    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                    .map(b => {
                      const remain = (b.remainingAmount !== undefined ? b.remainingAmount : b.netAmount - (b.paidAmount || 0));
                      return (
                      <TableRow key={b.id} className="hover:bg-muted/50">
                        <TableCell className="font-medium whitespace-nowrap">{b.systemNumber}</TableCell>
                        <TableCell>{b.hotels?.map(h => h.hotelName).join(' - ') || 'N/A'}</TableCell>
                        <TableCell>{b.guestName || '-'}</TableCell>
                        <TableCell>
                          <div className="text-xs whitespace-nowrap">
                            <div>من: {b.hotels?.[0]?.checkIn || ''}</div>
                            <div>إلى: {b.hotels?.[0]?.checkOut || ''}</div>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex flex-col items-center">
                            <span className="font-bold text-sm">{(b.hotels?.flatMap(h => h.rooms) || []).length} غرف</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-bold whitespace-nowrap">{b.netAmount.toFixed(2)}</TableCell>
                        <TableCell className="text-emerald-600 font-bold whitespace-nowrap">{(b.paidAmount || 0).toFixed(2)}</TableCell>
                        <TableCell className={'whitespace-nowrap font-bold ' + (remain > 0 ? 'text-amber-600' : 'text-emerald-600')}>
                          {remain.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              title="عرض العمليات"
                              className="h-8 w-8 text-purple-600 hover:text-purple-700 hover:bg-purple-100"
                              onClick={() => setViewUsageBooking(b)}
                            >
                              <Activity size={16} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="عرض التفاصيل"
                              className="h-8 w-8 text-slate-500 hover:text-slate-900 bg-slate-100/50 hover:bg-slate-200"
                              onClick={() => setViewBooking(b)}
                            >
                              <Eye size={16} />
                            </Button>
                            {remain > 0 && onPayBooking && (
                              <Button
                                variant="ghost"
                                size="icon"
                                title="سداد"
                                className="h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-100"
                                onClick={() => {
                                  setPaymentBooking(b);
                                  setPaymentAmount('');
                                }}
                              >
                                <DollarSign size={16} />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )})}
                  {supplierBookings.filter(b => b.supplierId === viewingSupplier.id).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                        لا توجد حجوزات مسجلة لهذا المورد
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* نافذة سداد المبلغ */}
      {paymentBooking && (
        <Dialog open={!!paymentBooking} onOpenChange={() => { setPaymentBooking(null); setPaymentAmount(''); }}>
          <DialogContent className="max-w-md bg-white border-2 border-emerald-100 shadow-xl rounded-xl p-0 overflow-hidden" dir="rtl">
            <DialogHeader className="bg-emerald-50 pb-4 border-b">
              <DialogTitle className="text-xl font-bold text-emerald-900 border-r-4 border-emerald-600 pr-3 mr-4 mt-6">
                سداد دفعة للمورد
              </DialogTitle>
            </DialogHeader>
            <div className="p-6 space-y-4">
              <div className="bg-slate-50 p-4 rounded-lg border flex justify-between items-center text-sm shadow-inner">
                <span className="text-slate-500 font-medium">المبلغ المتبقي:</span>
                <span className="font-bold text-amber-600 text-lg">
                  {((paymentBooking.totalAmount || 0) - (paymentBooking.paidAmount || 0)).toFixed(2)} ر.س
                </span>
              </div>
              
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  المبلغ المراد سداده (ر.س)
                </label>
                <div className="relative">
                  <Input 
                    type="number" 
                    placeholder="ادخل المبلغ..." 
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="pl-4 pr-10 py-6 text-lg font-bold shadow-sm border-2 focus-visible:ring-emerald-500 focus-visible:border-emerald-500 text-left transition-all"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                    <DollarSign size={20} />
                  </div>
                </div>
              </div>
              
              <div className="flex gap-3 pt-6">
                <Button 
                  onClick={() => {
                    const remain = (paymentBooking.totalAmount || 0) - (paymentBooking.paidAmount || 0);
                    setPaymentAmount(remain.toString());
                  }} 
                  className="w-1/3 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 font-bold border border-emerald-200 transition-colors"
                >
                  المتبقي كامل
                </Button>
                <Button 
                  className="w-2/3 bg-emerald-600 hover:bg-emerald-700 font-bold text-white shadow-md hover:shadow-lg transition-all"
                  disabled={!paymentAmount || Number(paymentAmount) <= 0 || Number(paymentAmount) > ((paymentBooking.totalAmount || 0) - (paymentBooking.paidAmount || 0))}
                  onClick={() => {
                    if (onPayBooking && paymentBooking && paymentAmount) {
                      onPayBooking(paymentBooking, Number(paymentAmount));
                      setPaymentBooking(null);
                      setPaymentAmount('');
                    }
                  }}
                >
                  سداد الآن
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Password Prompt for Delete */}
      <PasswordPromptDialog
        open={!!supplierToDelete}
        onOpenChange={(open) => !open && setSupplierToDelete(null)}
        title={'تأكيد الحذف'}
        description={'يرجى إدخال كلمة سر المدير لحذف هذا المورد'}
        onSuccess={() => {
          if (supplierToDelete) {
            onDeleteSupplier(supplierToDelete.id);
            setSupplierToDelete(null);
          }
        }}
      />

      {/* View Details Dialog - Expanded */}
      <Dialog open={!!viewBooking} onOpenChange={(open) => !open && setViewBooking(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-primary flex items-center gap-2">
              <Eye className="w-6 h-6" />
              تفاصيل حجز المورد ({viewBooking?.systemNumber})
            </DialogTitle>
          </DialogHeader>

          {viewBooking && (
            <div className="space-y-6 py-4">
              {/* Basic Info */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-muted/50 p-4 rounded-lg">
                <div>
                  <h4 className="text-sm text-muted-foreground mb-1">المورد</h4>
                  <p className="font-bold">{viewBooking.supplierName}</p>
                </div>
                <div>
                  <h4 className="text-sm text-muted-foreground mb-1">الفندق</h4>
                  <p className="font-bold">{(viewBooking.hotels?.map(h => h.hotelName).join(' - ') || '')}</p>
                </div>
                <div>
                  <h4 className="text-sm text-muted-foreground mb-1">الدخول</h4>
                  <p className="font-semibold text-sm text-right" dir="ltr">{(viewBooking.hotels?.[0]?.checkIn || '')}</p>
                </div>
                <div>
                  <h4 className="text-sm text-muted-foreground mb-1">الخروج</h4>
                  <p className="font-semibold text-sm text-right" dir="ltr">{(viewBooking.hotels?.[(viewBooking.hotels?.length || 1) - 1]?.checkOut || '')}</p>
                </div>
                <div>
                  <h4 className="text-sm text-muted-foreground mb-1">اسم العميل</h4>
                  <p className="font-bold">{viewBooking.guestName || "غير محدد"}</p>
                </div>
                <div>
                  <h4 className="text-sm text-muted-foreground mb-1">رقم الحجز</h4>
                  {viewBooking.reservationNumber ? <p className="font-bold text-right" dir="ltr">{viewBooking.reservationNumber}</p> : <p className="font-bold text-muted-foreground mt-1">لا يوجد</p>}
                </div>
                <div>
                  <h4 className="text-sm text-muted-foreground mb-1">المدينة</h4>
                  <p className="font-bold">{viewBooking.city || "غير محدد"}</p>
                </div>
                <div>
                  <h4 className="text-sm text-muted-foreground mb-1">إجمالي التكلفة</h4>
                  <p className="font-bold text-green-700">{viewBooking.totalAmount} ر.س</p>
                </div>
              </div>

              {/* Rooms details */}
              <div className="space-y-3">
                <h3 className="text-lg font-bold border-b pb-2">تفاصيل الغرف</h3>
                <div className="grid gap-3">
                  {(() => {
                    // تجميع الغرف من نفس النوع والسعر والوجبة والإطلالة والتاريخ
                    const groupedRooms = new Map<string, any>();
                    (viewBooking.hotels?.flatMap(h => h.rooms) || []).forEach(room => {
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
                              <span className="text-xs text-muted-foreground">الإطلالة</span>
                              <span className="text-sm font-semibold">{room.view || "لا يوجد"}</span>
                            </div>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

              {/* Financial Info */}
              <div className="space-y-3 bg-muted/30 p-4 rounded-lg border">
                <h3 className="text-lg font-bold border-b pb-2">معلومات مالية</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <h4 className="text-sm text-muted-foreground mb-2">الإجمالي</h4>
                    <p className="text-2xl font-bold text-primary">{viewBooking.netAmount.toFixed(2)} ر.س</p>
                  </div>
                  <div>
                    <h4 className="text-sm text-muted-foreground mb-2">المدفوع</h4>
                    <p className="text-2xl font-bold text-emerald-600">{(viewBooking.paidAmount || 0).toFixed(2)} ر.س</p>
                  </div>
                  <div>
                    <h4 className="text-sm text-muted-foreground mb-2">المتبقي</h4>
                    <p className="text-2xl font-bold text-amber-600">
                      {((viewBooking.remainingAmount !== undefined ? viewBooking.remainingAmount : viewBooking.netAmount - (viewBooking.paidAmount || 0))).toFixed(2)} ر.س
                    </p>
                  </div>
                </div>
              </div>

              {/* Notes */}
              {viewBooking.notes && (
                <div className="bg-muted/30 p-4 rounded-lg border">
                  <h4 className="text-sm font-bold mb-2">ملاحظات:</h4>
                  <p className="text-sm whitespace-pre-wrap">{viewBooking.notes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Supplier Statement Dialog */}
      <SupplierStatementDialog 
        isOpen={isStatementOpen}
        onClose={() => {
          setIsStatementOpen(false);
          setStatementSupplier(null);
        }}
        supplier={statementSupplier}
        bookings={supplierBookings}
      />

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
                    <h4 className="text-xs text-purple-600 font-bold mb-1">المورد</h4>
                    <p className="font-bold text-foreground">{viewUsageBooking.supplierName}</p>
                  </div>
                  <div>
                    <h4 className="text-xs text-purple-600 font-bold mb-1">إجمالي الغرف</h4>
                    <p className="font-bold text-lg text-purple-700">{(viewUsageBooking.hotels?.flatMap(h => h.rooms) || []).length}</p>
                  </div>
                  <div>
                    {(() => {
                      const allBookings = getBookings();
                      let usedQuantity = 0;
                      allBookings.forEach(bk => {
                        bk.rooms.forEach(r => {
                          if (r.supplierBookingId === viewUsageBooking.id || (r.supplierBookingId === viewUsageBooking.supplierId && bk.hotelName === (viewUsageBooking.hotels?.[0]?.hotelName || ''))) {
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
                        bk.rooms.forEach(r => {
                          if (r.supplierBookingId === viewUsageBooking.id || (r.supplierBookingId === viewUsageBooking.supplierId && bk.hotelName === (viewUsageBooking.hotels?.[0]?.hotelName || ''))) {
                            usedQuantity += 1;
                          }
                        });
                      });
                      const remaining = (viewUsageBooking.hotels?.flatMap(h => h.rooms) || []).length - usedQuantity;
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
                                <span className="text-xs text-muted-foreground">{new Date(payment.date).toLocaleDateString('ar-SA')}</span>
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
                                {(viewUsageBooking.netAmount - payments.reduce((sum, p) => sum + p.amount, 0)).toFixed(2)} ر.س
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
                              <p className="text-lg font-bold text-primary">{(viewUsageBooking.hotels?.flatMap(h => h.rooms) || []).length}</p>
                            </div>
                            <div>
                              <h4 className="text-xs text-muted-foreground font-bold mb-1">المستخدمة</h4>
                              <p className="text-lg font-bold text-emerald-600">{allocations.length}</p>
                            </div>
                            <div>
                              <h4 className="text-xs text-muted-foreground font-bold mb-1">المتبقية</h4>
                              <p className="text-lg font-bold text-amber-600">{(viewUsageBooking.hotels?.flatMap(h => h.rooms) || []).length - allocations.length}</p>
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
    </div>
  );
};

export default SuppliersSection;