import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SupplierBooking, SupplierPayment, SupplierRoomUsage } from '@/lib/types';
import { getSupplierPayments, getSupplierRoomUsage, saveSupplierPayment, deleteSupplierPayment } from '@/lib/storage';
import { getSupplierBookingStats } from '@/lib/utils';
import { DollarSign, Trash2, Plus, Package, Calendar, User } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface SupplierDetailsModalProps {
  booking: SupplierBooking | null;
  isOpen: boolean;
  onClose: () => void;
}

export const SupplierDetailsModal = ({ booking, isOpen, onClose }: SupplierDetailsModalProps) => {
  const [activeTab, setActiveTab] = useState<'payments' | 'usage' | 'overview'>('overview');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer' | 'check'>('cash');
  const [paymentNotes, setPaymentNotes] = useState('');

  if (!booking) return null;

  const payments = getSupplierPayments().filter(p => p.supplierBookingId === booking.id);
  const roomUsage = getSupplierRoomUsage().filter(u => u.supplierBookingId === booking.id);
  const stats = getSupplierBookingStats(booking, roomUsage);
  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const remaining = booking.totalAmount - totalPaid;

  const handleAddPayment = () => {
    const amount = parseFloat(paymentAmount);
    if (amount > 0 && amount <= remaining) {
      const newPayment: SupplierPayment = {
        id: crypto.randomUUID(),
        supplierBookingId: booking.id,
        supplierId: booking.supplierId,
        supplierName: booking.supplierName,
        systemNumber: booking.systemNumber,
        amount,
        paymentDate: new Date().toISOString().split('T')[0],
        paymentMethod,
        notes: paymentNotes,
        createdAt: new Date().toISOString()
      };
      saveSupplierPayment(newPayment);
      setPaymentAmount('');
      setPaymentNotes('');
    }
  };

  const handleDeletePayment = (id: string) => {
    deleteSupplierPayment(id);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-primary">
            تفاصيل حجز المورد ({booking.systemNumber})
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Tabs */}
          <div className="flex gap-2 border-b">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-2 font-semibold border-b-2 transition ${
                activeTab === 'overview'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              نظرة عامة
            </button>
            <button
              onClick={() => setActiveTab('payments')}
              className={`px-4 py-2 font-semibold border-b-2 transition ${
                activeTab === 'payments'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <DollarSign className="inline mr-2 w-4 h-4" />
              التعاملات المالية ({payments.length})
            </button>
            <button
              onClick={() => setActiveTab('usage')}
              className={`px-4 py-2 font-semibold border-b-2 transition ${
                activeTab === 'usage'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <Package className="inline mr-2 w-4 h-4" />
              الغرف المستخدمة ({roomUsage.length})
            </button>
          </div>

          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-muted/50 p-4 rounded-lg">
                <div>
                  <h4 className="text-sm text-muted-foreground mb-1">المورد</h4>
                  <p className="font-bold">{booking.supplierName}</p>
                </div>
                <div>
                  <h4 className="text-sm text-muted-foreground mb-1">الفندق</h4>
                  <p className="font-bold">{booking.hotelName}</p>
                </div>
                <div>
                  <h4 className="text-sm text-muted-foreground mb-1">الحالة</h4>
                  <p className="font-bold">{booking.status === 'confirmed' ? 'مؤكد' : booking.status === 'pending' ? 'قيد الانتظار' : 'ملغي'}</p>
                </div>
                <div>
                  <h4 className="text-sm text-muted-foreground mb-1">التاريخ</h4>
                  <p className="font-bold text-sm">{booking.checkIn} إلى {booking.checkOut}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-muted-foreground mb-1">إجمالي الغرف</p>
                  <p className="text-3xl font-bold text-blue-600">{stats.totalRooms}</p>
                </div>
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-sm text-muted-foreground mb-1">الغرف المستخدمة</p>
                  <p className="text-3xl font-bold text-green-600">{stats.usedRooms}</p>
                  <p className="text-xs text-muted-foreground mt-1">{stats.usagePercentage.toFixed(0)}%</p>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <p className="text-sm text-muted-foreground mb-1">الغرف المتاحة</p>
                  <p className="text-3xl font-bold text-amber-600">{stats.availableRooms}</p>
                </div>
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                  <p className="text-sm text-muted-foreground mb-1">الإجمالي المحجوز</p>
                  <p className="text-2xl font-bold text-purple-600">{booking.totalAmount.toFixed(2)} ر.س</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                  <p className="text-sm text-muted-foreground mb-1">المدفوع</p>
                  <p className="text-2xl font-bold text-emerald-600">{totalPaid.toFixed(2)} ر.س</p>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <p className="text-sm text-muted-foreground mb-1">المتبقي</p>
                  <p className="text-2xl font-bold text-amber-600">{remaining.toFixed(2)} ر.س</p>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-muted-foreground mb-1">نسبة الدفع</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {booking.totalAmount > 0 ? ((totalPaid / booking.totalAmount) * 100).toFixed(1) : 0}%
                  </p>
                </div>
              </div>

              {/* Rooms Details */}
              <div className="space-y-3">
                <h3 className="font-bold text-lg border-b pb-2">الغرف المحجوزة</h3>
                <div className="grid gap-3">
                  {booking.rooms.map((room, idx) => (
                    <div key={idx} className="bg-card border rounded-lg p-4">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-3">
                          <span className="bg-primary/10 text-primary px-3 py-1 rounded-full font-bold text-sm">
                            {room.type}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            العدد: <span className="font-bold">{room.quantity}</span>
                          </span>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-primary">{(room.pricePerNight * room.quantity).toFixed(2)} ر.س / ليلة</p>
                          <p className="text-xs text-muted-foreground">{room.meal}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Payments Tab */}
          {activeTab === 'payments' && (
            <div className="space-y-6">
              {/* Add Payment Form */}
              {remaining > 0 && (
                <div className="bg-card border rounded-lg p-4 space-y-4">
                  <h3 className="font-bold text-lg">إضافة دفعة جديدة</h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">المبلغ (ر.س)</label>
                      <Input
                        type="number"
                        min="0"
                        max={remaining}
                        step="0.01"
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)}
                        placeholder="أدخل المبلغ"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">طريقة الدفع</label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value as 'cash' | 'transfer' | 'check')}
                        className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <option value="cash">نقدي</option>
                        <option value="transfer">تحويل بنكي</option>
                        <option value="check">شيك</option>
                      </select>
                    </div>
                    <div className="md:col-span-1">
                      <label className="block text-sm font-medium mb-2">ملاحظات</label>
                      <Input
                        value={paymentNotes}
                        onChange={(e) => setPaymentNotes(e.target.value)}
                        placeholder="ملاحظات اختيارية"
                      />
                    </div>
                    <div className="flex items-end">
                      <Button
                        onClick={handleAddPayment}
                        className="w-full"
                        disabled={!paymentAmount || parseFloat(paymentAmount) <= 0}
                      >
                        <Plus className="w-4 h-4 ml-2" />
                        إضافة الدفعة
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Payments List */}
              <div className="space-y-3">
                <h3 className="font-bold text-lg border-b pb-2">سجل الدفعات</h3>
                {payments.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">لا توجد دفعات مسجلة</p>
                ) : (
                  <div className="overflow-x-auto bg-background rounded-lg border">
                    <Table>
                      <TableHeader className="bg-muted/50">
                        <TableRow>
                          <TableHead className="text-right font-bold">التاريخ</TableHead>
                          <TableHead className="text-center font-bold">المبلغ</TableHead>
                          <TableHead className="text-center font-bold">طريقة الدفع</TableHead>
                          <TableHead className="text-right font-bold">الملاحظات</TableHead>
                          <TableHead className="text-center font-bold w-[50px]">إجراء</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {payments.map((payment) => (
                          <TableRow key={payment.id} className="hover:bg-muted/50">
                            <TableCell className="text-sm font-medium">{payment.paymentDate}</TableCell>
                            <TableCell className="text-center font-bold text-primary">
                              {payment.amount.toFixed(2)} ر.س
                            </TableCell>
                            <TableCell className="text-center">
                              <span className="inline-block px-2 py-1 rounded text-xs font-semibold bg-muted">
                                {payment.paymentMethod === 'cash' ? 'نقدي' : payment.paymentMethod === 'transfer' ? 'تحويل' : 'شيك'}
                              </span>
                            </TableCell>
                            <TableCell className="text-sm">{payment.notes || '-'}</TableCell>
                            <TableCell className="text-center">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:bg-destructive/10"
                                onClick={() => handleDeletePayment(payment.id)}
                              >
                                <Trash2 size={16} />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Usage Tab */}
          {activeTab === 'usage' && (
            <div className="space-y-3">
              <h3 className="font-bold text-lg border-b pb-2">الغرف المستخدمة من هذا الحجز</h3>
              {roomUsage.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">لم تُستخدم أي غرف من هذا الحجز حتى الآن</p>
              ) : (
                <div className="overflow-x-auto bg-background rounded-lg border">
                  <Table>
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead className="text-right font-bold">رقم الحجز</TableHead>
                        <TableHead className="text-right font-bold">نوع الغرفة</TableHead>
                        <TableHead className="text-center font-bold">العدد</TableHead>
                        <TableHead className="text-right font-bold">اسم الضيف</TableHead>
                        <TableHead className="text-right font-bold">من - إلى</TableHead>
                        <TableHead className="text-right font-bold">تاريخ الاستخدام</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {roomUsage.map((usage) => (
                        <TableRow key={usage.id} className="hover:bg-muted/50">
                          <TableCell className="font-bold text-primary">{usage.bookingSystemNumber}</TableCell>
                          <TableCell>
                            <span className="inline-block px-2 py-1 rounded bg-blue-100 text-blue-700 text-xs font-semibold">
                              {usage.roomType}
                            </span>
                          </TableCell>
                          <TableCell className="text-center font-bold">{usage.quantity}</TableCell>
                          <TableCell className="text-sm">{usage.guestName}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {usage.checkIn} إلى {usage.checkOut}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">{usage.usageDate}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
