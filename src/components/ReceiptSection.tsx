import { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Receipt, PrintLanguage, Booking } from '@/lib/types';
import { generateReceiptNumber, getSettings } from '@/lib/storage';
import { numberToArabicWords, numberToEnglishWords } from '@/lib/numberToWords';
import { Receipt as ReceiptIcon, PlusCircle, Printer, Search, Eye, Trash2, Edit } from 'lucide-react';
import ReceiptPrint from './ReceiptPrint';
import { PasswordPromptDialog } from './PasswordPromptDialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface ReceiptSectionProps {
  receipts: Receipt[];
  bookings: Booking[];
  onSave: (receipt: Receipt) => void;
  onDelete?: (id: string) => void;
  prefillFrom?: string;
  prefillName?: string;
  prefillAmount?: number;
}

const ReceiptSection = ({ receipts = [], bookings = [], onSave, onDelete, prefillFrom, prefillName, prefillAmount }: ReceiptSectionProps) => {
  const pendingBookings = useMemo(() => {
    return (bookings || []).filter(b => (b.remainingAmount !== undefined ? b.remainingAmount : (b.totalAmount || 0) - (b.paidAmount || 0)) > 0);
  }, [bookings]);

  const [showForm, setShowForm] = useState(!!prefillFrom);
  const [receivedFrom, setReceivedFrom] = useState(prefillName || '');
  const [amount, setAmount] = useState(prefillAmount || 0);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer'>('cash');
  const [notes, setNotes] = useState('');
  const [bookingNumber, setBookingNumber] = useState(prefillFrom || '');

  const handleBookingSelect = (val: string) => {
    if (val === 'custom') {
      setReceivedFrom('');
      setBookingNumber('');
      setAmount(0);
      return;
    }
    const selected = pendingBookings.find(b => b.systemNumber === val);
    if (selected) {
      setReceivedFrom(selected.guestName || '');
      setBookingNumber(selected.systemNumber);
      setAmount(selected.remainingAmount !== undefined ? selected.remainingAmount : (selected.totalAmount || 0) - (selected.paidAmount || 0));
    }
  };

  const selectedBookingRef = pendingBookings.find(b => b.systemNumber === bookingNumber);
  const selectedCustomerBalance = selectedBookingRef ? (selectedBookingRef.remainingAmount !== undefined ? selectedBookingRef.remainingAmount : (selectedBookingRef.totalAmount || 0) - (selectedBookingRef.paidAmount || 0)) : 0;
  const [search, setSearch] = useState('');
  const [printReceipt, setPrintReceipt] = useState<Receipt | null>(null);
  const [printLang, setPrintLang] = useState<PrintLanguage>('ar');
  const [previewReceipt, setPreviewReceipt] = useState<{ receipt: Receipt; lang: PrintLanguage } | null>(null);

  const [editingReceiptId, setEditingReceiptId] = useState<string | null>(null);
  const [existingDate, setExistingDate] = useState<string>('');
  const [existingReceiptNumber, setExistingReceiptNumber] = useState<string>('');
  const [existingCreatedAt, setExistingCreatedAt] = useState<string>('');
  
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<{ type: 'delete' | 'edit', receipt: Receipt } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const receipt: Receipt = {
      id: editingReceiptId || crypto.randomUUID(),
      receiptNumber: editingReceiptId ? existingReceiptNumber : generateReceiptNumber(),
      bookingSystemNumber: bookingNumber || undefined,
      date: editingReceiptId ? existingDate : new Date().toISOString().split('T')[0],
      receivedFrom,
      amount,
      amountInWords: numberToArabicWords(amount),
      paymentMethod,
      notes: notes || undefined,
      createdAt: editingReceiptId ? existingCreatedAt : new Date().toISOString(),
    };
    onSave(receipt);
    setShowForm(false);
    setEditingReceiptId(null);
    setReceivedFrom('');
    setAmount(0);
    setNotes('');
    setBookingNumber('');
  };

  const initEdit = (r: Receipt) => {
    setReceivedFrom(r.receivedFrom);
    setAmount(r.amount);
    setPaymentMethod(r.paymentMethod);
    setNotes(r.notes || '');
    setBookingNumber(r.bookingSystemNumber || '');
    setEditingReceiptId(r.id);
    setExistingDate(r.date);
    setExistingReceiptNumber(r.receiptNumber);
    setExistingCreatedAt(r.createdAt);
    setShowForm(true);
  };

  const askPasswordForAction = (type: 'delete' | 'edit', receipt: Receipt) => {
    setPendingAction({ type, receipt });
    setPasswordDialogOpen(true);
  };

  const handlePasswordSuccess = () => {
    setPasswordDialogOpen(false);
    if (!pendingAction) return;

    if (pendingAction.type === 'delete' && onDelete) {
      onDelete(pendingAction.receipt.id);
    } else if (pendingAction.type === 'edit') {
      initEdit(pendingAction.receipt);
    }
    setPendingAction(null);
  };

  const handlePrint = (receipt: Receipt, lang: PrintLanguage) => {
    setPrintReceipt(receipt);
    setPrintLang(lang);
    setTimeout(() => window.print(), 300);
  };

  // Use useMemo to optimize the calculation of cash and transfer amounts
  const stats = useMemo(() => {
    return {
      total: receipts.length,
      cash: receipts.filter(r => r.paymentMethod === 'cash').reduce((sum, r) => sum + (Number(r.amount) || 0), 0),
      transfer: receipts.filter(r => r.paymentMethod === 'transfer').reduce((sum, r) => sum + (Number(r.amount) || 0), 0)
    };
  }, [receipts]);

  const filtered = useMemo(() => {
    return receipts.filter(r =>
      (r.receivedFrom || '').toLowerCase().includes((search || '').toLowerCase()) || 
      (r.receiptNumber || '').toLowerCase().includes((search || '').toLowerCase()) || 
      (r.bookingSystemNumber || '').toLowerCase().includes((search || '').toLowerCase())
    );
  }, [receipts, search]);

  return (
    <>
      <div className="space-y-6">

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <span className="bg-primary/20 p-2 rounded-lg text-primary">
              <ReceiptIcon size={28} />
            </span>
            سندات القبض
          </h1>
          <p className="text-muted-foreground mt-1">إدارة وعرض جميع الإيصالات المالية والمقبوضات.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="bg-muted/30 border-t-4 border-t-blue-500">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">إجمالي السندات</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </div>
            <div className="bg-blue-100 dark:bg-blue-900/30 p-3 rounded-full text-blue-600 dark:text-blue-400">
              <ReceiptIcon size={24} />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-muted/30 border-t-4 border-t-emerald-500">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">مقبوضات نقداً</p>
              <p className="text-2xl font-bold">{stats.cash}</p>
            </div>
            <div className="bg-emerald-100 dark:bg-emerald-900/30 p-3 rounded-full text-emerald-600 dark:text-emerald-400">
              <ReceiptIcon size={24} />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-muted/30 border-t-4 border-t-violet-500">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">مقبوضات تحويل</p>
              <p className="text-2xl font-bold">{stats.transfer}</p>
            </div>
            <div className="bg-violet-100 dark:bg-violet-900/30 p-3 rounded-full text-violet-600 dark:text-violet-400">
              <ReceiptIcon size={24} />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">سندات القبض</h2>
          <Button onClick={() => setShowForm(!showForm)} className="gap-1">
            <PlusCircle size={16} /> سند جديد
          </Button>
        </div>

        {showForm && (
          <Card>
            <CardHeader><CardTitle className="text-lg">{editingReceiptId ? "تعديل سند قبض" : "إنشاء سند قبض"}</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">استلمنا من *</label>
                  <Select
                    value={bookingNumber || (receivedFrom ? "custom" : undefined)}
                    onValueChange={handleBookingSelect}
                  >
                    <SelectTrigger dir="rtl">
                      <SelectValue placeholder="اختر عميل متبقي أو أدخل اسم يدوي" />
                    </SelectTrigger>
                    <SelectContent dir="rtl">
                      <SelectItem value="custom">إدخال اسم يدوي</SelectItem>
                      {pendingBookings.map((b) => (
                        <SelectItem key={b.systemNumber} value={b.systemNumber}>
                          {b.guestName} ({b.systemNumber}) - المتبقي {b.remainingAmount} ر.س
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {!bookingNumber && (
                    <Input
                      className="mt-2"
                      value={receivedFrom}
                      onChange={(e) => setReceivedFrom(e.target.value)}
                      required
                      placeholder="اسم العميل / المكتب"
                    />
                  )}
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">رقم الحجز (اختياري)</label>
                  <Input value={bookingNumber} onChange={e => setBookingNumber(e.target.value)} placeholder="TRH-XXXX" dir="ltr" readOnly={!!bookingNumber && pendingBookings.some(b => b.systemNumber === bookingNumber)} />
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">المبلغ (ر.س) *</label>
                  <Input type="number" min={0} step="0.01" value={amount || ''} onChange={e => setAmount(+e.target.value)} required dir="ltr" />
                  {amount > 0 && <p className="text-xs text-muted-foreground mt-1">{numberToArabicWords(amount)}</p>}
                  {bookingNumber && selectedCustomerBalance > 0 && amount < selectedCustomerBalance && (
                    <p className="text-xs text-orange-600 mt-1">المتبقي: {selectedCustomerBalance - amount} ر.س</p>
                  )}
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">طريقة الدفع</label>
                  <div className="flex gap-2">
                    <Button type="button" variant={paymentMethod === 'cash' ? 'default' : 'outline'} onClick={() => setPaymentMethod('cash')} className="flex-1">نقدي</Button>
                    <Button type="button" variant={paymentMethod === 'transfer' ? 'default' : 'outline'} onClick={() => setPaymentMethod('transfer')} className="flex-1">تحويل</Button>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">ملاحظات (اختياري)</label>
                  <Input value={notes} onChange={e => setNotes(e.target.value)} placeholder="ملاحظات..." />
                </div>
                <div className="md:col-span-2 flex gap-4">
                  <Button type="submit" className="flex-1">{editingReceiptId ? "حفظ التعديلات" : "إصدار سند القبض"}</Button>
                  <Button type="button" variant="outline" className="flex-1" onClick={() => {
                    setShowForm(false);
                    setEditingReceiptId(null);
                    setReceivedFrom('');
                    setAmount(0);
                    setNotes('');
                    setBookingNumber('');
                  }}>إلغاء</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="absolute right-3 top-3 text-muted-foreground" size={18} />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث بالاسم أو رقم السند..." className="pr-10" />
        </div>

        {/* List */}
        {filtered.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-muted-foreground">لا توجد سندات قبض</CardContent></Card>
        ) : (
          <div className="space-y-3">
            {filtered.map(r => (
              <Card key={r.id} className="border-border/50">
                <CardContent className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  <div>
                    <p className="font-mono text-primary font-bold">{r.bookingSystemNumber || r.receiptNumber}</p>
                    <p className="text-sm">استلمنا من: <span className="font-semibold">{r.receivedFrom}</span></p>
                    <p className="text-sm text-muted-foreground">{r.date} | {r.paymentMethod === 'cash' ? 'نقدي' : 'تحويل'}</p>
                    
                  </div>
                  <div className="text-left">
                    <p className="text-lg font-bold text-primary">{(Number(r.amount) || 0).toLocaleString()} ر.س</p>
                  </div>
                  <div className="flex gap-2 flex-wrap justify-end">
                    <Button size="sm" variant="ghost" onClick={() => setPreviewReceipt({ receipt: r, lang: 'ar' })} className="gap-1">
                      <Eye size={14} /> معاينة
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handlePrint(r, 'ar')} className="gap-1">
                      <Printer size={14} /> عربي
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handlePrint(r, 'en')} className="gap-1">
                      <Printer size={14} /> EN
                    </Button>
                    <Button size="sm" variant="ghost" className="text-blue-600 gap-1" onClick={() => askPasswordForAction('edit', r)}>
                      <Edit size={14} /> تعديل
                    </Button>
                    {onDelete && (
                      <Button size="sm" variant="ghost" className="text-red-600 gap-1" onClick={() => askPasswordForAction('delete', r)}>
                        <Trash2 size={14} /> حذف
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {printReceipt && createPortal(
        <div className="print-area">
          <ReceiptPrint receipt={printReceipt} language={printLang} settings={getSettings()} />
        </div>,
        document.body
      )}

      {/* Preview Dialog */}
      <Dialog open={!!previewReceipt} onOpenChange={(open) => !open && setPreviewReceipt(null)}>
        <DialogContent className="max-w-[700px] bg-white max-h-[90vh] overflow-y-auto">
          {previewReceipt && (
            <div className="p-4 rounded-lg bg-gray-50/50">
              <ReceiptPrint 
                receipt={previewReceipt.receipt} 
                language={previewReceipt.lang} 
                settings={getSettings()} 
              />
              <div className="flex justify-center gap-4 mt-6 no-print">
                <Button variant="outline" onClick={() => setPreviewReceipt({ ...previewReceipt, lang: 'ar' })}>
                  عربي
                </Button>
                <Button variant="outline" onClick={() => setPreviewReceipt({ ...previewReceipt, lang: 'en' })}>
                  English
                </Button>
                <Button onClick={() => {
                  handlePrint(previewReceipt.receipt, previewReceipt.lang);
                }} className="gap-2">
                  <Printer size={16} /> طباعة
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      <PasswordPromptDialog
        open={passwordDialogOpen}
        onOpenChange={setPasswordDialogOpen}
        onSuccess={handlePasswordSuccess}
      />
    </>
  );
};

export default ReceiptSection;
