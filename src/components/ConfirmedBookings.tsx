import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Booking, PrintLanguage } from '@/lib/types';
import { Printer, FileText, Search, Eye, Edit, Trash, CheckCircle, Clock } from 'lucide-react';
import BookingPrint from './BookingPrint';
import { getSettings } from '@/lib/storage';
import { PasswordPromptDialog } from './PasswordPromptDialog';

interface ConfirmedBookingsProps {
  bookings: Booking[];
  onCreateReceipt: (bookingNumber: string, guestName: string, remainingAmount: number) => void;
  onEdit: (booking: Booking) => void;
  onDelete: (id: string) => void;
}

const ConfirmedBookings = ({ bookings, onCreateReceipt, onEdit, onDelete }: ConfirmedBookingsProps) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'deposit_confirmed' | 'confirmed' | 'temporarily_cancelled'>('all');
  const [printBooking, setPrintBooking] = useState<Booking | null>(null);
  const [printLang, setPrintLang] = useState<PrintLanguage>('ar');
  const [previewPrint, setPreviewPrint] = useState<{booking: Booking, lang: PrintLanguage} | null>(null);
  const [viewBooking, setViewBooking] = useState<Booking | null>(null);
  const [bookingToDelete, setBookingToDelete] = useState<Booking | null>(null);
  
  const [pendingAction, setPendingAction] = useState<{ type: 'edit' | 'delete', booking: Booking } | null>(null);

  const filtered = bookings.filter(b => {
    const matchesSearch = (b.guestName || '').includes(search) || (b.systemNumber || '').includes(search) || (b.hotelName || '').includes(search);
    const matchesStatus = statusFilter === 'all' ? true : b.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handlePrint = (booking: Booking, lang: PrintLanguage, asPaidOnly: boolean = false, asCancelled: boolean = false) => {
    let printData = { ...booking };
    if (asCancelled) {
      printData.status = 'cancelled';
    }
    if (asPaidOnly && booking.totalAmount > 0) {
      printData.paidAmount = booking.totalAmount;
      printData.remainingAmount = 0;
    }
    setPreviewPrint({ booking: printData, lang });
  };

  const confirmPrint = () => {
    if (!previewPrint) return;
    setPrintBooking(previewPrint.booking);
    setPrintLang(previewPrint.lang);
    setPreviewPrint(null);
    setTimeout(() => window.print(), 300);
  };

  const handlePasswordSuccess = () => {
    if (!pendingAction) return;
    if (pendingAction.type === 'edit') {
      onEdit(pendingAction.booking);
    } else if (pendingAction.type === 'delete') {
      onDelete(pendingAction.booking.id);
    }
    setPendingAction(null);
  };

  const totalBookingsCount = bookings.length;
  const confirmedBookingsCount = bookings.filter(b => b.status === 'confirmed').length;
  const depositConfirmedCount = bookings.filter(b => b.status === 'deposit_confirmed').length;
  const pendingBookingsCount = bookings.filter(b => b.status === 'pending').length; 
  const waitingExtraDayCount = bookings.filter(b => b.status === 'temporarily_cancelled').length;
  const totalAmountSum = bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0); 
  const paidAmountSum = bookings.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
  const remainingAmountSum = bookings.reduce((sum, b) => sum + (b.remainingAmount || 0), 0);

  return (
    <>
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 mb-6">
          <Card 
            className={`cursor-pointer transition-all duration-200 border-t-4 ${statusFilter === 'all' ? 'bg-primary/5 border-t-primary shadow-md ring-1 ring-primary/20' : 'bg-muted/20 border-t-primary/30 hover:bg-muted/40'}`}
            onClick={() => setStatusFilter('all')}
          >
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <span className="text-sm text-muted-foreground font-semibold mb-1">الكل</span>
              <span className="text-2xl font-bold text-primary">{totalBookingsCount}</span>
            </CardContent>
          </Card>
          
          <Card 
            className={`cursor-pointer transition-all duration-200 border-t-4 ${statusFilter === 'confirmed' ? 'bg-emerald-500/10 border-t-emerald-500 shadow-md ring-1 ring-emerald-500/20' : 'bg-muted/20 border-t-emerald-500/30 hover:bg-emerald-500/5'}`}
            onClick={() => setStatusFilter('confirmed')}
          >
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <span className="text-sm text-muted-foreground font-semibold mb-1">مؤكد</span>
              <span className="text-2xl font-bold text-emerald-600">{confirmedBookingsCount}</span>
            </CardContent>
          </Card>

          <Card 
            className={`cursor-pointer transition-all duration-200 border-t-4 ${statusFilter === 'deposit_confirmed' ? 'bg-blue-500/10 border-t-blue-500 shadow-md ring-1 ring-blue-500/20' : 'bg-muted/20 border-t-blue-500/30 hover:bg-blue-500/5'}`}
            onClick={() => setStatusFilter('deposit_confirmed')}
          >
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <span className="text-sm text-muted-foreground font-semibold mb-1">مدفوع العربون</span>
              <span className="text-2xl font-bold text-blue-600">{depositConfirmedCount}</span>
            </CardContent>
          </Card>

          <Card 
            className={`cursor-pointer transition-all duration-200 border-t-4 ${statusFilter === 'pending' ? 'bg-amber-500/10 border-t-amber-500 shadow-md ring-1 ring-amber-500/20' : 'bg-muted/20 border-t-amber-500/30 hover:bg-amber-500/5'}`}
            onClick={() => setStatusFilter('pending')}
          >
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <span className="text-sm text-muted-foreground font-semibold mb-1">معلق</span>
              <span className="text-2xl font-bold text-amber-600">{pendingBookingsCount}</span>
            </CardContent>
          </Card>

          <Card 
            className={`cursor-pointer transition-all duration-200 border-t-4 ${statusFilter === 'temporarily_cancelled' ? 'bg-orange-500/10 border-t-orange-500 shadow-md ring-1 ring-orange-500/20' : 'bg-muted/20 border-t-orange-500/30 hover:bg-orange-500/5'}`}
            onClick={() => setStatusFilter('temporarily_cancelled')}
          >
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
               <span className="text-sm text-muted-foreground font-semibold mb-1">ملغى مؤقتاً</span>
              <span className="text-2xl font-bold text-orange-600">{waitingExtraDayCount}</span>
            </CardContent>
          </Card>

          <Card 
            className="cursor-default bg-muted/10 border-t-4 border-t-gray-500/50 hidden lg:block"
          >
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <span className="text-sm text-muted-foreground font-semibold mb-1">المبالغ (ر.س)</span>
              <span className="text-xl font-bold text-gray-700 dark:text-gray-300">{totalAmountSum.toLocaleString()}</span>
            </CardContent>
          </Card>

          <Card 
            className="cursor-default bg-green-500/10 border-t-4 border-t-green-500/50 hidden lg:block"
          >
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <span className="text-sm text-muted-foreground font-semibold mb-1">المدفوع (ر.س)</span>
              <span className="text-xl font-bold text-green-700 dark:text-green-400">{paidAmountSum.toLocaleString()}</span>
            </CardContent>
          </Card>

          <Card 
            className="cursor-default bg-red-500/10 border-t-4 border-t-red-500/50 hidden lg:block"
          >
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <span className="text-sm text-muted-foreground font-semibold mb-1">المتبقي (ر.س)</span>
              <span className="text-xl font-bold text-red-700 dark:text-red-400">{remainingAmountSum.toLocaleString()}</span>
            </CardContent>
          </Card>
        </div>

        <div className="relative">
          <Search className="absolute right-3 top-3 text-muted-foreground" size={18} />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="بحث بالاسم أو رقم الحجز أو الفندق..."
            className="pr-10"
          />
        </div>

        {filtered.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              لا توجد حجوزات
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filtered.map(b => (
              <Card key={b.id} className="border-border/50">
                <CardContent className="p-4">
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      
                      {/* Booking Info */}
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center justify-between md:justify-start gap-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-primary font-bold text-lg">{b.systemNumber}</span>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${   
                              b.status === 'confirmed' ? 'bg-green-100 text-green-700' : b.status === 'deposit_confirmed' ? 'bg-blue-100 text-blue-700' : b.status === 'temporarily_cancelled' ? 'bg-orange-100 text-orange-800' : 'bg-yellow-100 text-yellow-700'
                            }`}>
                              {b.status === 'confirmed' ? 'مؤكد كامل' : b.status === 'deposit_confirmed' ? 'مؤكد العربون' : b.status === 'temporarily_cancelled' ? 'ملغى مؤقتاً' : 'معلق'}
                            </span>
                            {b.depositPercentage && (
                              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-800">
                                عربون {b.depositPercentage}%
                              </span>
                            )}
                          </div>
                          
                          {/* Quick Actions */}
                          <div className="flex items-center gap-1 md:hidden">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-gray-900" onClick={() => setViewBooking(b)}>
                              <Eye size={16} />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-500 hover:text-blue-700" onClick={() => setPendingAction({ type: 'edit', booking: b })} title="تعديل">
                              <Edit size={16} />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-red-700" onClick={() => setPendingAction({ type: 'delete', booking: b })} title="حذف">
                              <Trash size={16} />
                            </Button>
                          </div>
        
{b.status === 'temporarily_cancelled' && (
   <Button variant="ghost" size="sm" className="h-8 text-orange-600 hover:text-orange-800 font-semibold" onClick={() => {
     // call onEdit implicitly? Actually, if we just want to update the DB directly we can't easily without editing storage.
     // Let's pass a modified booking to onEdit
     const updated = { ...b, status: 'pending', exceptionGranted: true };
     onEdit(updated);
   }} title="تفعيل مؤقت (استثناء)">
     استثناء وتفعيل
   </Button>
)}
                        </div>

                        <div className="flex items-center gap-3">
                          <p className="font-bold text-lg">{b.guestName}</p>
                          <div className="hidden md:flex items-center gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-gray-900 dark:hover:text-gray-100" onClick={() => setViewBooking(b)} title="عرض">
                              <Eye size={16} />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-500 hover:text-blue-700" onClick={() => setPendingAction({ type: 'edit', booking: b })} title="تعديل">
                              <Edit size={16} />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-red-700" onClick={() => setPendingAction({ type: 'delete', booking: b })} title="حذف">
                              <Trash size={16} />
                            </Button>
                          </div>
        
{b.status === 'temporarily_cancelled' && (
   <Button variant="ghost" size="sm" className="h-8 text-orange-600 hover:text-orange-800 font-semibold" onClick={() => {
     // call onEdit implicitly? Actually, if we just want to update the DB directly we can't easily without editing storage.
     // Let's pass a modified booking to onEdit
     const updated = { ...b, status: 'pending', exceptionGranted: true };
     onEdit(updated);
   }} title="تفعيل مؤقت (استثناء)">
     استثناء وتفعيل
   </Button>
)}
                        </div>

                        <div className="text-sm text-muted-foreground flex flex-wrap items-center gap-2">
                          <span className="font-medium">{b.hotelName}</span>
                          <span className="text-border">•</span>
                          <span dir="ltr">{b.checkIn} &rarr; {b.checkOut}</span>
                        </div>
                      </div>

                      {/* Amounts Display */}
                      <div className="w-full md:w-auto flex justify-between gap-4 bg-muted/40 p-4 rounded-xl border border-border/50 shadow-sm">
                        <div className="flex flex-col items-center flex-1 md:px-2">
                          <span className="text-xs text-muted-foreground mb-1">الإجمالي</span>
                          <span className="font-bold text-base md:text-lg">{b.totalAmount.toLocaleString()} ر.س</span>
                        </div>
                        <div className="w-px bg-border/50 self-stretch"></div>
                        <div className="flex flex-col items-center flex-1 md:px-2">
                          <span className="text-xs text-muted-foreground mb-1">المدفوع</span>
                          <span className="font-bold text-base md:text-lg text-emerald-600 dark:text-emerald-400">{b.paidAmount.toLocaleString()} ر.س</span>
                        </div>
                        <div className="w-px bg-border/50 self-stretch"></div>
                        <div className="flex flex-col items-center flex-1 md:px-2">
                          <span className="text-xs text-muted-foreground mb-1">المتبقي</span>
                          <span className="font-bold text-base md:text-lg text-destructive">{b.remainingAmount.toLocaleString()} ر.س</span>
                        </div>
                      </div>
                    </div>

                    {/* Print & Actions Container */}
                    <div className="flex flex-wrap items-center justify-end gap-2 mt-2 pt-4 border-t border-border/50">
                      <Button size="sm" variant="outline" onClick={() => handlePrint(b, 'ar')} className="gap-1 border-blue-200 text-blue-700 hover:bg-blue-50 dark:border-blue-900 dark:text-blue-400 dark:hover:bg-blue-900/30">
                        <Printer size={14} /> طباعة عربي
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handlePrint(b, 'ar', true)} className="gap-1 border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-400 dark:hover:bg-emerald-900/30">
                        <Printer size={14} /> طباعة مدفوع (AR)        
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handlePrint(b, 'en', true)} className="gap-1 border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-400 dark:hover:bg-emerald-900/30">
                        <Printer size={14} /> Print Paid (EN)        
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handlePrint(b, 'en')} className="gap-1 border-blue-200 text-blue-700 hover:bg-blue-50 dark:border-blue-900 dark:text-blue-400 dark:hover:bg-blue-900/30">
                        <Printer size={14} /> Print EN
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handlePrint(b, 'ar', false, true)} className="gap-1 border-red-200 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-900/30">
                        <Printer size={14} /> طباعة إلغاء
                      </Button>
                      <div className="w-px h-6 bg-border mx-1 hidden sm:block"></div>
                      <Button size="sm" variant="secondary" onClick={() => onCreateReceipt(b.systemNumber, b.guestName, b.remainingAmount)} className="gap-1 font-semibold">
                        <FileText size={14} /> سند قبض
                      </Button>
                      {b.status === 'cancelled' && (
                        <Button size="sm" variant="default" onClick={() => onEdit({ ...b, status: 'pending' })} className="gap-1 font-semibold bg-green-600 hover:bg-green-700 text-white">
                          إعادة إحياء
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Print Area */}
      {printBooking && createPortal(
        <div className="print-area">
          <BookingPrint booking={printBooking} language={printLang} settings={getSettings()} />
        </div>,
        document.body
      )}

      {/* View Details Dialog */}
      <Dialog open={!!viewBooking} onOpenChange={(open) => !open && setViewBooking(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تفاصيل الحجز - {viewBooking?.guestName}</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 text-sm mt-4">
            <div className="grid grid-cols-2 gap-2">
              <span className="text-muted-foreground">رقم الحجز (السيستم):</span>
              <span className="font-medium">{viewBooking?.systemNumber}</span>
              
              <span className="text-muted-foreground">اسم الفندق:</span>
              <span className="font-medium">{viewBooking?.hotelName}</span>
              
              <span className="text-muted-foreground">رقم تأكيد الفندق:</span>
              <span className="font-medium">{viewBooking?.hotelConfirmationNumber || '-'}</span>
              
              <span className="text-muted-foreground">تاريخ الدخول:</span>
              <span className="font-medium">{viewBooking?.checkIn}</span>
              
              <span className="text-muted-foreground">تاريخ الخروج:</span>
              <span className="font-medium">{viewBooking?.checkOut}</span>
              
              <span className="text-muted-foreground">المدينة:</span>
              <span className="font-medium">{viewBooking?.city || '-'}</span>
              
              <span className="text-muted-foreground">الإجمالي:</span>
              <span className="font-medium">{viewBooking?.totalAmount.toLocaleString()} ر.س</span>
              
              <span className="text-muted-foreground">المدفوع:</span>
              <span className="text-green-600 font-medium">{viewBooking?.paidAmount.toLocaleString()} ر.س</span>
              
              <span className="text-muted-foreground">المتبقي:</span>
              <span className="text-destructive font-medium">{viewBooking?.remainingAmount.toLocaleString()} ر.س</span>
            </div>
            
            {viewBooking?.notes && (
              <div className="border-t pt-4 mt-4">
                <span className="text-muted-foreground block mb-1">ملاحظات:</span>
                <p className="bg-muted p-2 rounded-md">{viewBooking.notes}</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!bookingToDelete} onOpenChange={(open) => !open && setBookingToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تأكيد الحذف</DialogTitle>
          </DialogHeader>
          <p className="py-4">
            هل أنت متأكد من رغبتك في حذف الحجز الخاص بـ <span className="font-bold">{bookingToDelete?.guestName}</span>؟
            لا يمكن التراجع عن هذا الإجراء.
          </p>
          <DialogFooter className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setBookingToDelete(null)}>إلغاء</Button>
            <Button variant="destructive" onClick={() => {
              if (bookingToDelete) {
                onDelete(bookingToDelete.id);
                setBookingToDelete(null);
              }
            }}>
              تأكيد الحذف
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Print Preview Dialog */}
      <Dialog open={!!previewPrint} onOpenChange={(open) => !open && setPreviewPrint(null)}>
        <DialogContent className="max-w-[850px] max-h-[90vh] overflow-y-auto w-[95vw] p-0">
          <div className="p-4 bg-muted/30 border-b flex justify-between items-center sticky top-0 z-10">
            <h2 className="text-lg font-semibold">معاينة الطباعة - {previewPrint?.booking.systemNumber}</h2>
            <div className="flex items-center gap-2">
              <Button variant="default" onClick={confirmPrint} className="gap-2">
                <Printer size={16} /> تأكيد الطباعة
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setPreviewPrint(null)}>
                <span className="sr-only">إغلاق</span>
              </Button>
            </div>
          </div>
          <div className="p-4 bg-gray-100 min-h-[50vh]">
            {previewPrint && (
              <div className="shadow-lg mx-auto bg-white" style={{ maxWidth: '800px' }}>
                <BookingPrint 
                  booking={previewPrint.booking} 
                  language={previewPrint.lang} 
                  settings={getSettings()} 
                />
              </div>
            )}
          </div>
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
            setPendingAction(null);
          } else if (pendingAction?.type === 'delete') {
            setBookingToDelete(pendingAction.booking);
            setPendingAction(null);
          }
        }}
      />
    </>
  );
};

export default ConfirmedBookings;
