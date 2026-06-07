import React, { useMemo, useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SupplierPayment, getSupplierPaymentsLog, getSuppliers, deleteSupplierPayment, updateSupplierPayment } from '@/lib/storage';
import { Clock, Search, Filter, DollarSign, Building2, Edit2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PasswordPromptDialog } from './PasswordPromptDialog';

interface SupplierPaymentsLogSectionProps {
  className?: string;
  onPaymentUpdated?: () => void;  // Callback when payment is edited or deleted
}

export function SupplierPaymentsLogSection({ className = '', onPaymentUpdated }: SupplierPaymentsLogSectionProps) {
  const [allPayments, setAllPayments] = useState(() => getSupplierPaymentsLog());
  const allSuppliers = useMemo(() => getSuppliers(), []);
  
  const [searchText, setSearchText] = useState('');
  const [supplierFilter, setSupplierFilter] = useState<'all' | string>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [editingPayment, setEditingPayment] = useState<SupplierPayment | null>(null);
  const [editAmount, setEditAmount] = useState<string>('');
  const [paymentToDelete, setPaymentToDelete] = useState<SupplierPayment | null>(null);
  const [pendingAction, setPendingAction] = useState<{ type: 'edit' | 'delete', payment: SupplierPayment } | null>(null);

  // إعادة قراءة البيانات عند تغيير الفلتر (للتأكد من عدم وجود بيانات قديمة)
  useEffect(() => {
    setAllPayments(getSupplierPaymentsLog());
  }, [supplierFilter]);

  // دالة لحفظ التعديل
  const handleUpdatePayment = () => {
    if (!editingPayment || !editAmount || Number(editAmount) <= 0) {
      toast.error('المبلغ غير صحيح');
      return;
    }

    const success = updateSupplierPayment(editingPayment.id, Number(editAmount));
    if (success) {
      setAllPayments(getSupplierPaymentsLog());
      setEditingPayment(null);
      setEditAmount('');
      toast.success('تم تحديث الدفعة بنجاح ✓');
      
      // إخبار الأب بإعادة قراءة البيانات
      onPaymentUpdated?.();
    } else {
      toast.error('فشل تحديث الدفعة');
    }
  };

  // دالة لحذف الدفعة
  const handleDeletePayment = () => {
    if (!paymentToDelete) return;

    const success = deleteSupplierPayment(paymentToDelete.id);
    if (success) {
      setAllPayments(getSupplierPaymentsLog());
      setPaymentToDelete(null);
      toast.success('تم حذف الدفعة بنجاح ✓');
      
      // إخبار الأب بإعادة قراءة البيانات
      onPaymentUpdated?.();
    } else {
      toast.error('فشل حذف الدفعة');
    }
  };

  // دالة معالجة نجاح كلمة السر
  const handlePasswordSuccess = () => {
    if (!pendingAction) return;
    
    if (pendingAction.type === 'edit') {
      setEditingPayment(pendingAction.payment);
      setEditAmount(pendingAction.payment.amount.toString());
    } else if (pendingAction.type === 'delete') {
      setPaymentToDelete(pendingAction.payment);
    }
    setPendingAction(null);
  };

  // إحصائيات الدفعات
  const stats = useMemo(() => {
    const totalPaid = allPayments.reduce((sum, p) => sum + p.amount, 0);
    const totalRemaining = allPayments.reduce((sum, p) => sum + p.remainingAmount, 0);
    const uniqueSuppliers = new Set(allPayments.map(p => p.supplierId)).size;
    const uniqueBookings = new Set(allPayments.map(p => p.supplierBookingId)).size;

    return {
      totalPayments: allPayments.length,
      totalPaid,
      totalRemaining,
      uniqueSuppliers,
      uniqueBookings
    };
  }, [allPayments]);

  // حساب إجمالي الدفعات والمتبقي لكل مورد
  const supplierStats = useMemo(() => {
    const stats = new Map<string, { 
      name: string; 
      paid: number; 
      total: number;
      remaining: number;
      count: number 
    }>();
    
    allPayments.forEach(payment => {
      const key = payment.supplierId;
      if (!stats.has(key)) {
        stats.set(key, { name: payment.supplierName, paid: 0, total: 0, remaining: 0, count: 0 });
      }
      const current = stats.get(key)!;
      current.paid += payment.amount;
      // الإجمالي = المدفوع + المتبقي
      current.total += (payment.amount + payment.remainingAmount);
      current.remaining += payment.remainingAmount;
      current.count += 1;
    });

    return Array.from(stats.entries()).map(([id, data]) => ({ id, ...data }));
  }, [allPayments]);

  // تطبيق الفلاتر والبحث
  const filtered = useMemo(() => {
    let result = allPayments;

    // تطبيق فلتر المورد
    if (supplierFilter !== 'all') {
      result = result.filter(p => p.supplierId === supplierFilter);
    }

    // تطبيق البحث
    if (searchText) {
      const search = searchText.toLowerCase();
      result = result.filter(p =>
        p.supplierBookingNumber.toLowerCase().includes(search) ||
        p.supplierName.toLowerCase().includes(search) ||
        p.guestName.toLowerCase().includes(search) ||
        p.hotelName.toLowerCase().includes(search) ||
        p.userName?.toLowerCase().includes(search)
      );
    }

    // تطبيق الترتيب
    return result.sort((a, b) => {
      const aTime = new Date(a.timestamp).getTime();
      const bTime = new Date(b.timestamp).getTime();
      return sortOrder === 'newest' ? bTime - aTime : aTime - bTime;
    });
  }, [allPayments, searchText, supplierFilter, sortOrder]);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* الإحصائيات الرئيسية */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="bg-blue-50 dark:bg-blue-950/20">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-muted-foreground text-xs md:text-sm mb-1">إجمالي الدفعات</p>
              <p className="text-xl md:text-2xl font-bold text-blue-600">{stats.totalPayments}</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-green-50 dark:bg-green-950/20">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-muted-foreground text-xs md:text-sm mb-1">المبالغ المدفوعة</p>
              <p className="text-lg md:text-2xl font-bold text-green-600">{stats.totalPaid.toLocaleString()} ر.س</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-red-50 dark:bg-red-950/20">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-muted-foreground text-xs md:text-sm mb-1">المتبقي</p>
              <p className="text-lg md:text-2xl font-bold text-red-600">{stats.totalRemaining.toLocaleString()} ر.س</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-purple-50 dark:bg-purple-950/20">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-muted-foreground text-xs md:text-sm mb-1">الموردون</p>
              <p className="text-xl md:text-2xl font-bold text-purple-600">{stats.uniqueSuppliers}</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-amber-50 dark:bg-amber-950/20">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-muted-foreground text-xs md:text-sm mb-1">الحجوزات</p>
              <p className="text-xl md:text-2xl font-bold text-amber-600">{stats.uniqueBookings}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* إحصائيات الموردين */}
      {supplierStats.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">إحصائيات الموردين</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {supplierStats.map(stat => (
                <div 
                  key={stat.id} 
                  onClick={() => setSupplierFilter(stat.id === supplierFilter ? 'all' : stat.id)}
                  className={`p-3 border rounded-lg cursor-pointer hover:bg-accent/50 transition-colors ${supplierFilter === stat.id ? 'ring-2 ring-primary border-primary bg-primary/5 dark:bg-primary/10' : 'dark:border-slate-700'}`}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Building2 className="h-4 w-4 text-blue-600" />
                    <p className="font-semibold text-sm">{stat.name}</p>
                  </div>
                  
                  {/* الإجمالي */}
                  <div className="flex justify-between items-center mb-2 p-2 bg-blue-50 dark:bg-blue-950/20 rounded text-sm">
                    <span className="text-muted-foreground">الإجمالي:</span>
                    <span className="font-bold text-blue-600">{stat.total.toLocaleString()} ر.س</span>
                  </div>
                  
                  {/* المدفوع */}
                  <div className="flex justify-between items-center mb-2 p-2 bg-green-50 dark:bg-green-950/20 rounded text-sm">
                    <span className="text-muted-foreground">المدفوع:</span>
                    <span className="font-bold text-green-600">{stat.paid.toLocaleString()} ر.س</span>
                  </div>
                  
                  {/* المتبقي */}
                  <div className="flex justify-between items-center mb-2 p-2 bg-orange-50 dark:bg-orange-950/20 rounded text-sm">
                    <span className="text-muted-foreground">المتبقي:</span>
                    <span className="font-bold text-orange-600">{stat.remaining.toLocaleString()} ر.س</span>
                  </div>
                  
                  {/* عدد الدفعات */}
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">عدد الدفعات:</span>
                    <Badge variant="secondary" className="text-xs">{stat.count}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* البحث والفلترة */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">البحث والفلترة</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="ابحث برقم الحجز أو المورد أو الضيف..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={supplierFilter} onValueChange={(v) => setSupplierFilter(v)}>
              <SelectTrigger className="w-full md:w-60">
                <SelectValue placeholder="اختر مورد" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الموردين</SelectItem>
                {allSuppliers.map(supplier => (
                  <SelectItem key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={sortOrder} onValueChange={(v: any) => setSortOrder(v)}>
              <SelectTrigger className="w-full md:w-40">
                <SelectValue placeholder="الترتيب" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">الأحدث أولاً</SelectItem>
                <SelectItem value="oldest">الأقدم أولاً</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* قائمة الدفعات */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">سجل الدفعات</CardTitle>
          <CardDescription>
            عدد الدفعات المعروضة: {filtered.length} / {allPayments.length}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-[600px] overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">لا توجد دفعات تطابق البحث</p>
            ) : (
              filtered.map((payment, idx) => {
                const date = new Date(payment.timestamp);

                return (
                  <div
                    key={payment.id}
                    className="p-3 border rounded-lg hover:bg-accent/50 transition-colors dark:border-slate-700"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <div className="p-1.5 rounded bg-green-100 dark:bg-green-900/30">
                              <DollarSign className="h-4 w-4 text-green-700 dark:text-green-400" />
                            </div>
                            <div>
                              <p className="font-semibold text-sm">💰 دفعة للمورد</p>
                              <p className="text-xs text-muted-foreground truncate">
                                {payment.supplierName} - {(payment as any).hotelName || 'N/A'}
                              </p>
                            </div>
                          </div>

                          {/* معلومات الدفع */}
                          <div className="mt-2 p-2 bg-green-50 dark:bg-green-950/20 rounded text-sm space-y-1">
                            <div className="flex justify-between">
                              <span className="font-semibold text-green-700 dark:text-green-400">المبلغ المدفوع:</span>
                              <span className="font-bold text-green-600 dark:text-green-300">{payment.amount.toLocaleString()} ر.س</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-green-700 dark:text-green-400">الإجمالي المدفوع:</span>
                              <span className="font-semibold text-green-600">{payment.paidAmount.toLocaleString()} ر.س</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-green-700 dark:text-green-400">المتبقي:</span>
                              <span className="font-semibold text-orange-600">{payment.remainingAmount.toLocaleString()} ر.س</span>
                            </div>
                          </div>

                          {/* معلومات الحجز والضيف */}
                          <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-950/20 rounded text-xs space-y-1 text-blue-700 dark:text-blue-400">
                            <p>
                              <span className="font-semibold">الحجز:</span> {payment.supplierBookingNumber}
                            </p>
                            <p>
                              <span className="font-semibold">الضيف:</span> {payment.guestName}
                            </p>
                            <p className="truncate">
                              <span className="font-semibold">الفندق:</span> {(payment as any).hotelName || 'N/A'}
                            </p>
                          </div>

                          {/* معلومات المستخدم والوقت */}
                          <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {date.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <span>
                              {date.toLocaleDateString('ar-SA', { year: '2-digit', month: 'short', day: 'numeric' })}
                            </span>
                            {payment.userName && <span>👤 {payment.userName}</span>}
                            {payment.userRole && <Badge variant="secondary" className="text-xs">{payment.userRole}</Badge>}
                          </div>
                        </div>

                        {/* رقم التسلسل والأزرار */}
                        <div className="flex flex-col items-end gap-2 ml-2">
                          <div className="text-xs text-muted-foreground font-mono">#{filtered.length - idx}</div>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900/30"
                              onClick={() => setPendingAction({ type: 'edit', payment })}
                              title="تعديل المبلغ"
                            >
                              <Edit2 size={16} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30"
                              onClick={() => setPendingAction({ type: 'delete', payment })}
                              title="حذف الدفعة"
                            >
                              <Trash2 size={16} />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Dialog تعديل المبلغ */}
      <Dialog open={!!editingPayment} onOpenChange={(open) => !open && setEditingPayment(null)}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit2 size={20} className="text-blue-600" />
              تعديل الدفعة
            </DialogTitle>
          </DialogHeader>

          {editingPayment && (
            <div className="space-y-4 py-4">
              {/* معلومات الدفعة */}
              <div className="bg-muted/50 p-3 rounded-lg space-y-2 text-sm">
                <p className="font-semibold text-primary">{editingPayment.supplierName}</p>
                <p className="text-muted-foreground">{editingPayment.hotelName}</p>
                <p className="text-muted-foreground">الحجز: {editingPayment.supplierBookingNumber}</p>
              </div>

              {/* المبالغ الحالية */}
              <div className="bg-green-50 dark:bg-green-950/20 p-3 rounded-lg space-y-1 text-sm">
                <div className="flex justify-between text-green-700 dark:text-green-400">
                  <span>المبلغ القديم:</span>
                  <span className="font-bold">{editingPayment.amount.toLocaleString()} ر.س</span>
                </div>
                <div className="flex justify-between text-amber-700 dark:text-amber-400">
                  <span>الإجمالي الحالي المدفوع:</span>
                  <span className="font-bold">{editingPayment.paidAmount.toLocaleString()} ر.س</span>
                </div>
              </div>

              {/* إدخال المبلغ الجديد */}
              <div className="space-y-2">
                <label className="text-sm font-semibold">المبلغ الجديد (ر.س)</label>
                <Input
                  type="number"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  placeholder="أدخل المبلغ الجديد"
                  className="text-lg font-bold"
                  dir="ltr"
                />
                <p className="text-xs text-muted-foreground">
                  الفرق: <span className="font-semibold">{(Number(editAmount) - editingPayment.amount).toFixed(2)}</span> ر.س
                </p>
              </div>

              {/* معاينة المبالغ الجديدة */}
              <div className="bg-blue-50 dark:bg-blue-950/20 p-3 rounded-lg space-y-1 text-sm">
                <div className="flex justify-between text-blue-700 dark:text-blue-400">
                  <span>إجمالي مدفوع (جديد):</span>
                  <span className="font-bold">{(editingPayment.paidAmount - editingPayment.amount + Number(editAmount || 0)).toLocaleString()} ر.س</span>
                </div>
                <div className="flex justify-between text-orange-700 dark:text-orange-400">
                  <span>المتبقي (جديد):</span>
                  <span className="font-bold">
                    {(editingPayment.remainingAmount + editingPayment.amount - Number(editAmount || 0)).toLocaleString()} ر.س
                  </span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => setEditingPayment(null)}
            >
              إلغاء
            </Button>
            <Button
              className="bg-blue-600 hover:bg-blue-700 gap-2"
              onClick={handleUpdatePayment}
              disabled={!editAmount || Number(editAmount) <= 0}
            >
              <Edit2 size={16} />
              حفظ التعديل
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog تأكيد الحذف */}
      <Dialog open={!!paymentToDelete} onOpenChange={(open) => !open && setPaymentToDelete(null)}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <Trash2 size={20} />
              حذف الدفعة
            </DialogTitle>
          </DialogHeader>

          {paymentToDelete && (
            <div className="space-y-4 py-4">
              <div className="bg-red-50 dark:bg-red-950/20 p-4 rounded-lg border border-red-200 dark:border-red-900">
                <p className="text-red-700 dark:text-red-400 font-semibold mb-3">
                  ⚠️ سيتم حذف الدفعة التالية بشكل نهائي:
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">المورد:</span>
                    <span className="font-semibold">{paymentToDelete.supplierName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">الفندق:</span>
                    <span className="font-semibold">{paymentToDelete.hotelName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">المبلغ المحذوف:</span>
                    <span className="font-bold text-red-600">{paymentToDelete.amount.toLocaleString()} ر.س</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">الحجز:</span>
                    <span className="font-mono text-xs">{paymentToDelete.supplierBookingNumber}</span>
                  </div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                ✓ سيتم إعادة حساب المتبقي تلقائياً
              </p>
            </div>
          )}

          <DialogFooter className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => setPaymentToDelete(null)}
            >
              إلغاء
            </Button>
            <Button
              variant="destructive"
              className="gap-2"
              onClick={handleDeletePayment}
            >
              <Trash2 size={16} />
              تأكيد الحذف
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* نافذة التحقق من كلمة السر */}
      <PasswordPromptDialog
        open={!!pendingAction}
        onOpenChange={(open) => !open && setPendingAction(null)}
        onSuccess={handlePasswordSuccess}
        title={pendingAction?.type === 'edit' ? 'تأكيد تعديل الدفعة' : 'تأكيد حذف الدفعة'}
        description={pendingAction?.type === 'edit' ? 'يرجى إدخال كلمة سر المدير لتعديل الدفعة' : 'يرجى إدخال كلمة سر المدير لحذف الدفعة'}
      />
    </div>
  );
}
