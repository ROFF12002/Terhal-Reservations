import { useState } from 'react';
import { Client, Booking, Receipt } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Search, User, Briefcase, PlusCircle, Trash2, Eye, FileText, Edit } from 'lucide-react';
import BookingPrint from './BookingPrint';
import { getSettings } from '@/lib/storage';
import { PasswordPromptDialog } from './PasswordPromptDialog';

interface ClientsSectionProps {
  clients: Client[];
  bookings: Booking[];
  receipts: Receipt[];
  onDeleteClient: (id: string) => void;
  onEditClient?: (client: Client, newName: string, newPhone: string) => void;
  onCreateReceipt: (bookingNumber: string, guestName: string, remainingAmount: number) => void;
}

export default function ClientsSection({ clients, bookings, receipts, onDeleteClient, onEditClient, onCreateReceipt }: ClientsSectionProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [previewBooking, setPreviewBooking] = useState<Booking | null>(null);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [clientToEdit, setClientToEdit] = useState<Client | null>(null); 
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');

  const filteredClients = clients.filter(
    (c) =>
      c.name.includes(searchTerm) ||
      c.phone.includes(searchTerm) ||
      (c.email && c.email.includes(searchTerm))
  );

  const getClientStats = (client: Client) => {
    // We match by name and phone roughly, or we just rely on matching exact string.
    const clientBookings = bookings.filter(
      (b) => b.guestName.trim() === client.name.trim() && b.mobile.trim() === client.phone.trim()
    );
    const totalAmount = clientBookings.reduce((sum, b) => sum + b.totalAmount, 0);
    const totalPaid = clientBookings.reduce((sum, b) => sum + b.paidAmount, 0);
    const totalRemaining = clientBookings.reduce((sum, b) => sum + b.remainingAmount, 0);
    return { count: clientBookings.length, totalAmount, totalPaid, totalRemaining, clientBookings };
  };

  const getClientReceipts = (clientBookings: Booking[]) => {
    const bookingNumbers = clientBookings.map((b) => b.systemNumber);
    return receipts.filter((r) => r.bookingSystemNumber && bookingNumbers.includes(r.bookingSystemNumber));
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <span className="bg-primary/20 p-2 rounded-lg text-primary">
              <User size={28} />
            </span>
            إدارة العملاء
          </h1>
          <p className="text-muted-foreground mt-1">عرض وإدارة قائمة العملاء المسجلين في النظام.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="bg-muted/30 border-t-4 border-t-blue-500">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">إجمالي العملاء</p>
              <p className="text-2xl font-bold">{clients.length}</p>
            </div>
            <div className="bg-blue-100 dark:bg-blue-900/30 p-3 rounded-full text-blue-600 dark:text-blue-400">
              <User size={24} />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-muted/30 border-t-4 border-t-emerald-500">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">عملاء أفراد</p>
              <p className="text-2xl font-bold">{clients.filter(c => c.type === 'individual').length}</p>
            </div>
            <div className="bg-emerald-100 dark:bg-emerald-900/30 p-3 rounded-full text-emerald-600 dark:text-emerald-400">
              <User size={24} />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-muted/30 border-t-4 border-t-amber-500">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">شركات / مكاتب</p>
              <p className="text-2xl font-bold">{clients.filter(c => c.type !== 'individual').length}</p>
            </div>
            <div className="bg-amber-100 dark:bg-amber-900/30 p-3 rounded-full text-amber-600 dark:text-amber-400">
              <Briefcase size={24} />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <CardTitle>قائمة العملاء</CardTitle>
              <CardDescription>إجمالي {clients.length} عميل مسجل</CardDescription>
            </div>
            <div className="w-full md:w-72 relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input
                placeholder="بحث بالاسم أو الجوال..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pr-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredClients.length > 0 ? (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">الاسم</TableHead>
                    <TableHead className="text-right">النوع</TableHead>
                    <TableHead className="text-right">رقم الجوال</TableHead>
                    <TableHead className="text-right">عدد الحجوزات</TableHead>
                    <TableHead className="text-right">الإجمالي</TableHead>
                    <TableHead className="text-right">المدفوع</TableHead>
                    <TableHead className="text-right">المتبقي</TableHead>
                    <TableHead className="text-center">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredClients.map((client) => {
                    const stats = getClientStats(client);
                    return (
                      <TableRow key={client.id}>
                        <TableCell className="font-medium">{client.name}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-secondary w-fit">
                            {client.type === 'individual' ? <User size={12} /> : <Briefcase size={12} />}
                            {client.type === 'individual' ? 'فرد' : 'مكتب / شركة'}
                          </div>
                        </TableCell>
                        <TableCell dir="ltr" className="text-right">{client.phone}</TableCell>
                        <TableCell>{stats.count}</TableCell>
                        <TableCell>{stats.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ر.س</TableCell>
                        <TableCell>{stats.totalPaid.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ر.س</TableCell>
                        <TableCell className="text-rose-600 font-semibold">{stats.totalRemaining.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ر.س</TableCell>
                        <TableCell className="text-center">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="text-primary hover:text-primary hover:bg-primary/10 mr-1"
                            onClick={() => setSelectedClient(client)}
                            title="عرض التفاصيل"
                          >
                            <Eye size={16} />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="text-amber-500 hover:text-amber-600 hover:bg-amber-500/10 mr-1"
                            onClick={() => {
                              setEditName(client.name);
                              setEditPhone(client.phone);
                              setClientToEdit(client);
                            }}
                            title="تعديل اسم العميل"
                          >
                            <Edit size={16} />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => setClientToDelete(client)}
                          >
                            <Trash2 size={16} />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <User size={48} className="mx-auto mb-4 opacity-20" />
              <p>لا يوجد عملاء مطابقين للبحث</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Client Details Dialog */}
      <Dialog open={!!selectedClient} onOpenChange={(open) => !open && setSelectedClient(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تفاصيل العميل / المكتب: {selectedClient?.name}</DialogTitle>
            <DialogDescription>
              عرض جميع الحجوزات والسندات الخاصة بهذا العميل.
            </DialogDescription>
          </DialogHeader>

          {selectedClient && (
            <div className="space-y-6 mt-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
                <Card className="p-4 bg-muted/50">
                  <p className="text-sm text-muted-foreground mb-1">رقم الجوال</p>
                  <p className="font-semibold text-sm truncate" dir="ltr" title={selectedClient.phone}>{selectedClient.phone}</p>
                </Card>
                {selectedClient.email && (
                  <Card className="p-4 bg-muted/50 lg:col-span-2 xl:col-span-1">
                    <p className="text-sm text-muted-foreground mb-1">البريد الإلكتروني</p>
                    <p className="font-semibold text-sm truncate" dir="ltr" title={selectedClient.email}>{selectedClient.email}</p>
                  </Card>
                )}
                <Card className="p-4 bg-muted/50">
                  <p className="text-sm text-muted-foreground mb-1">عدد الحجوزات</p>
                  <p className="font-semibold">{getClientStats(selectedClient).count}</p>
                </Card>
                <Card className="p-4 bg-muted/50">
                  <p className="text-sm text-muted-foreground mb-1">المبلغ الإجمالي</p>
                  <p className="font-semibold text-sm">{getClientStats(selectedClient).totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ر.س</p>
                </Card>
                <Card className="p-4 bg-muted/50">
                  <p className="text-sm text-muted-foreground mb-1">المدفوع</p>
                  <p className="font-semibold text-sm">{getClientStats(selectedClient).totalPaid.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ر.س</p>
                </Card>
                <Card className="p-4 bg-muted/50">
                  <p className="text-sm text-muted-foreground mb-1">المتبقي</p>
                  <p className="font-semibold text-sm text-rose-600">{getClientStats(selectedClient).totalRemaining.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ر.س</p>
                </Card>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">حجوزات العميل</h3>
                {getClientStats(selectedClient).clientBookings.length > 0 ? (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-right">رقم الحجز</TableHead>
                          <TableHead className="text-right">الفندق</TableHead>
                          <TableHead className="text-right">الدخول</TableHead>
                          <TableHead className="text-right">المبلغ الإجمالي</TableHead>
                          <TableHead className="text-right">المدفوع</TableHead>
                          <TableHead className="text-right">المتبقي</TableHead>
                          <TableHead className="text-right">الحالة</TableHead>
                          <TableHead className="text-center">إجراءات</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {getClientStats(selectedClient).clientBookings.map((b) => (
                          <TableRow key={b.id}>
                            <TableCell className="font-medium">{b.systemNumber}</TableCell>
                            <TableCell>{b.hotels?.map(h => h.hotelName).join(' - ') || 'N/A'}</TableCell>
                            <TableCell dir="ltr" className="text-right">{new Date(b.hotels?.[0]?.checkIn || '').toLocaleDateString('ar-SA')}</TableCell>
                            <TableCell>{b.totalAmount.toLocaleString('en-US')} ر.س</TableCell>
                            <TableCell>{(b.totalAmount - b.remainingAmount).toLocaleString('en-US')} ر.س</TableCell>
                            <TableCell className="text-rose-600 font-medium">{b.remainingAmount.toLocaleString('en-US')} ر.س</TableCell>
                            <TableCell>
                              <span className={`px-2 py-1 rounded-full text-xs ${
                                b.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                                b.status === 'deposit_confirmed' ? 'bg-blue-100 text-blue-800' :
                                b.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-red-100 text-red-800'
                              }`}>
                                {b.status === 'confirmed' ? 'مؤكد كامل' : b.status === 'deposit_confirmed' ? 'مؤكد العربون' : b.status === 'pending' ? 'معلق' : 'ملغي'}
                              </span>
                            </TableCell>
                            <TableCell className="text-center space-x-2 rtl:space-x-reverse">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPreviewBooking(b)}
                                className="h-8 gap-1"
                              >
                                <Eye size={14} /> عرض
                              </Button>
                              {b.remainingAmount > 0 && (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    onCreateReceipt(b.systemNumber, b.guestName, b.remainingAmount);
                                    setSelectedClient(null);
                                  }}
                                  className="h-8 gap-1"
                                >
                                  <FileText size={14} /> سداد
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">لا توجد حجوزات لهذا العميل.</p>
                )}
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">سندات القبض</h3>
                {getClientReceipts(getClientStats(selectedClient).clientBookings).length > 0 ? (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-right">رقم السند</TableHead>
                          <TableHead className="text-right">التاريخ</TableHead>
                          <TableHead className="text-right">رقم الحجز</TableHead>
                          <TableHead className="text-right">طريقة الدفع</TableHead>
                          <TableHead className="text-right">المبلغ</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {getClientReceipts(getClientStats(selectedClient).clientBookings).map((r) => (
                          <TableRow key={r.id}>
                            <TableCell className="font-medium">{r.bookingSystemNumber || r.receiptNumber}</TableCell>
                            <TableCell dir="ltr" className="text-right">{new Date(r.date).toLocaleDateString('ar-SA')}</TableCell>
                            <TableCell>{r.bookingSystemNumber || '-'}</TableCell>
                            <TableCell>{r.paymentMethod === 'cash' ? 'نقدي' : 'تحويل بنكي'}</TableCell>
                            <TableCell>{r.amount.toLocaleString('en-US')} ر.س</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                   <p className="text-sm text-muted-foreground">لا توجد سندات قبض لهذا العميل.</p>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Booking Preview Dialog */}
      <Dialog open={!!previewBooking} onOpenChange={(open) => !open && setPreviewBooking(null)}>
        <DialogContent className="max-w-[850px] max-h-[90vh] overflow-y-auto w-[95vw] p-0">
          <div className="p-4 bg-muted/30 border-b flex justify-between items-center sticky top-0 z-10">
            <h2 className="text-lg font-semibold">تفاصيل الحجز - {previewBooking?.systemNumber}</h2>
            <Button variant="ghost" size="icon" onClick={() => setPreviewBooking(null)}>
              <span className="sr-only">إغلاق</span>
            </Button>
          </div>
          <div className="p-4 bg-white">
            {previewBooking && (
              <BookingPrint
                booking={previewBooking}
                language="ar"
                settings={getSettings()}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Client Dialog */}
      <Dialog open={!!clientToEdit} onOpenChange={(open) => !open && setClientToEdit(null)}>
        <DialogContent className="max-w-[400px]">
          <DialogHeader>
            <DialogTitle>تعديل بيانات العميل</DialogTitle>
            <DialogDescription>
              تحديث اسم العميل سيؤدي إلى تحديث اسمه في كافة الحجوزات والسندات السابقة.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">اسم العميل</label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="أدخل الاسم الجديد"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">رقم الجوال</label>
              <Input
                dir="ltr"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="أدخل رقم الجوال"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setClientToEdit(null)}>
              إلغاء
            </Button>
            <Button
              onClick={() => {
                if (clientToEdit && onEditClient && editName.trim()) {
                  setShowPasswordPrompt(true);
                }
              }}
              disabled={!editName.trim()}
            >
              حفظ التعديلات
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <PasswordPromptDialog
        open={!!clientToDelete}
        onOpenChange={(open) => !open && setClientToDelete(null)}
        title="تأكيد حذف عميل"
        description="يرجى إدخال كلمة سر المدير لحذف هذا العميل"
        onSuccess={() => {
          if (clientToDelete) {
            onDeleteClient(clientToDelete.id);
            setClientToDelete(null);
          }
        }}
      />

      <PasswordPromptDialog
        open={showPasswordPrompt}
        onOpenChange={(open) => !open && setShowPasswordPrompt(false)}
        title="تأكيد تعديل العميل"
        description="يرجى إدخال كلمة سر المدير لتعديل بيانات هذا العميل"
        onSuccess={() => {
          if (clientToEdit && onEditClient && editName.trim()) {
            onEditClient(clientToEdit, editName.trim(), editPhone.trim());
            setClientToEdit(null);
            setShowPasswordPrompt(false);
          }
        }}
      />
    </div>
  );
}
