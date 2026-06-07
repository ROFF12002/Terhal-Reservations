import React, { useState, useMemo, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Supplier, SupplierBooking, CompanySettings } from '@/lib/types';
import { getSettings } from '@/lib/storage';
import StatementPrint, { StatementItem } from '../StatementPrint';
import { Printer, CalendarDays, FileDown } from 'lucide-react';

interface SupplierStatementDialogProps {
  isOpen: boolean;
  onClose: () => void;
  supplier: Supplier | null;
  bookings: SupplierBooking[];
}

export function SupplierStatementDialog({ isOpen, onClose, supplier, bookings }: SupplierStatementDialogProps) {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'confirmed'>('all');
  const printRef = useRef<HTMLDivElement>(null);

  const settings = getSettings();

  const filteredItems = useMemo(() => {
    if (!supplier) return [];
    
    let filtered = bookings.filter(b => b.supplierId === supplier.id);

    if (dateFrom) {
      filtered = filtered.filter(b => b.checkIn >= dateFrom);
    }
    if (dateTo) {
      filtered = filtered.filter(b => b.checkIn <= dateTo);
    }
    if (statusFilter === 'confirmed') {
      filtered = filtered.filter(b => b.status !== 'cancelled');
    }

    return filtered.map(b => {
      // Aggregate hotel names
      const allHotelNames = b.hotels ? b.hotels.map(h => h.hotelName).filter(Boolean).join(', ') : b.hotelName;
      let earliestCheckIn = b.checkIn;
      let latestCheckOut = b.checkOut;
      if (b.hotels && b.hotels.length > 0) {
        const sortedIn = [...b.hotels].sort((x, y) => x.checkIn.localeCompare(y.checkIn));
        const sortedOut = [...b.hotels].sort((x, y) => x.checkOut.localeCompare(y.checkOut));
        earliestCheckIn = sortedIn[0].checkIn;
        latestCheckOut = sortedOut[sortedOut.length - 1].checkOut;
      }
      return {
        id: b.id,
        date: b.createdAt.split('T')[0],
        hotelName: allHotelNames || 'متعدد',
        guestName: b.guestName,
        bookingNumber: b.systemNumber,
        checkIn: earliestCheckIn,
        checkOut: latestCheckOut,
        totalAmount: b.netAmount || 0,
        paidAmount: b.paidAmount || 0,
      };
    }) as StatementItem[];
  }, [supplier, bookings, dateFrom, dateTo, statusFilter]);

  const handlePrint = () => {
    window.print();
  };

  if (!supplier) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-6xl max-h-[90vh] flex flex-col p-4 w-full" dir="rtl">
        <DialogHeader className="border-b pb-4 mb-4">
          <DialogTitle className="text-xl flex items-center justify-between">
            <span>كشف حساب وحجوزات: {supplier.name}</span>
            <Button onClick={handlePrint} className="gap-2 bg-primary text-white" variant="default">
              <Printer className="w-4 h-4" />
              طباعة التقرير
            </Button>
          </DialogTitle>
        </DialogHeader>

        {/* Toolbar (Filters) - Hidden in Print */}
        <div className="flex flex-wrap gap-4 items-end mb-6 print:hidden bg-muted/30 p-4 rounded-lg border">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
              <CalendarDays className="w-3 h-3" /> فترة الوصول من
            </label>
            <Input 
              type="date" 
              value={dateFrom} 
              onChange={(e) => setDateFrom(e.target.value)} 
              className="w-40"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
              <CalendarDays className="w-3 h-3" /> إلى
            </label>
            <Input 
              type="date" 
              value={dateTo} 
              onChange={(e) => setDateTo(e.target.value)} 
              className="w-40"
            />
          </div>
          {/* Using raw select since shadcn Select might need more setup or simple html select is fine */}
          <div className="space-y-1">
             <label className="text-xs font-semibold text-muted-foreground">حالة الحجز</label>
             <select 
               className="flex h-10 w-40 items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
               value={statusFilter}
               onChange={(e) => setStatusFilter(e.target.value as any)}
             >
               <option value="all">جميع الحجوزات</option>
               <option value="confirmed">المؤكدة فقط (استبعاد الملغي)</option>
             </select>
          </div>
        </div>

        {/* Live Preview Area - this is the only part that will be printed */}
        <div className="flex-1 overflow-auto bg-gray-200 p-8 rounded-lg flex justify-center print:p-0 print:bg-white print:overflow-visible">
          <div className="bg-white shadow-xl max-w-[210mm] w-full min-h-[297mm] print:shadow-none print:w-full print:m-0 print:max-w-none">
            <StatementPrint
              entityName={supplier.name}
              entityType="supplier"
              items={filteredItems}
              settings={settings as CompanySettings}
              dateFrom={dateFrom}
              dateTo={dateTo}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}