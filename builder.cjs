const fs = require('fs');

const code = `import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Booking, Receipt, SupplierBooking } from '@/lib/types';
import { getSettings } from '@/lib/storage';
import { Download, Printer, ChevronUp, ChevronDown, PieChart, Zap, FileText, TrendingUp, DollarSign } from 'lucide-react';

interface ReportsSectionProps {
  bookings: Booking[];
  receipts: Receipt[];
  supplierBookings: SupplierBooking[];
}

type Period = 'all' | 'today' | 'week' | 'month' | 'year' | 'custom';

// Helper to get date range
const getDateRange = (period: Period, customRange?: { start: Date; end: Date }): { start: Date; end: Date } => {
  if (period === 'custom' && customRange) return customRange;
  
  const today = new Date();
  const start = new Date();
  
  switch (period) {
    case 'today':
      start.setHours(0, 0, 0, 0);
      today.setHours(23, 59, 59, 999);
      return { start, end: today };
    case 'week':
      start.setDate(today.getDate() - today.getDay());
      start.setHours(0, 0, 0, 0);
      today.setHours(23, 59, 59, 999);
      return { start, end: today };
    case 'month':
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      today.setHours(23, 59, 59, 999);
      return { start, end: today };
    case 'year':
      start.setMonth(0, 1);
      start.setHours(0, 0, 0, 0);
      today.setHours(23, 59, 59, 999);
      return { start, end: today };
    case 'all':
    default:
      return { start: new Date(1900, 0, 1), end: today };
  }
};

const isDateInRange = (dateStr: string, range: { start: Date; end: Date }): boolean => {
  const date = new Date(dateStr);
  return date >= range.start && date <= range.end;
};

const KpiCard = ({ title, value, icon: Icon, previousValue, trend, trendPercentage, onClick, colorTheme }: any) => {
  const isUp = trend === "up";
  const isDown = trend === "down";

  return (
    <Card 
      onClick={onClick}
      className={\`shadow-md hover:border-amber-500/50 transition-all \${onClick ? 'cursor-pointer' : ''} group relative overflow-hidden \${colorTheme}\`}
    >
      <div className="absolute left-[-10px] bottom-[-10px] opacity-5 group-hover:opacity-10 transition-opacity">
        <Icon className="w-24 h-24" />
      </div>

      <CardHeader className="flex flex-row items-center justify-between pb-2 z-10 relative">
        <CardTitle className="text-sm font-bold opacity-80">{title}</CardTitle>
        <span className="p-2 rounded-full bg-black/10"><Icon className="w-4 h-4" /></span>
      </CardHeader>
      <CardContent className="pt-2 z-10 relative">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-black">{value}</span>
        </div>

        {previousValue !== undefined && previousValue !== null && (
          <div className="mt-4 pt-4 border-t border-black/10 flex items-center justify-between text-sm">
            <span className="opacity-70">السابق: {previousValue}</span>
            {trend && trendPercentage !== undefined && (
              <div className={\`flex items-center gap-1 font-medium \${
                isUp ? "text-emerald-500" : isDown ? "text-rose-500" : "opacity-70"
              }\`}>
                {isUp && <ChevronUp className="w-4 h-4" />}
                {isDown && <ChevronDown className="w-4 h-4" />}
                <span>{trendPercentage}</span>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export function ReportsSection({ bookings, receipts, supplierBookings }: ReportsSectionProps) {
  const [period, setPeriod] = useState<Period>('month');
  const [compareEnabled, setCompareEnabled] = useState(false);
  
  // Custom Date
  const [customRange, setCustomRange] = useState({ start: new Date(), end: new Date() });

  // Filters State
  const [selectedHotel, setSelectedHotel] = useState<string>('all');
  const [selectedClient, setSelectedClient] = useState<string>('all');
  const [selectedSupplier, setSelectedSupplier] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  
  const currency = getSettings().currency || 'ريال';

  // Dynamic Lists Generation for Dropdowns
  const { allHotels, allClients, allSuppliers } = useMemo(() => {
    const hotelsSet = new Set<string>();
    const clientsSet = new Set<string>();
    const suppliersSet = new Set<string>();

    bookings.forEach(b => {
      if (b.hotelName) hotelsSet.add(b.hotelName.trim());
      if (b.clientName) clientsSet.add(b.clientName.trim());
      else if (b.guestName) clientsSet.add(b.guestName.trim()); // Fallback for individuals
    });

    supplierBookings.forEach(s => {
      if (s.supplierName) suppliersSet.add(s.supplierName.trim());
    });

    return {
      allHotels: Array.from(hotelsSet).sort(),
      allClients: Array.from(clientsSet).sort(),
      allSuppliers: Array.from(suppliersSet).sort()
    };
  }, [bookings, supplierBookings]);

  // Main compute loop
  const filteredData = useMemo(() => {
    const dateRange = getDateRange(period, customRange);
    const previousDateRange = getDateRange(period, customRange);
    const periodLengthMs = dateRange.end.getTime() - dateRange.start.getTime();
    previousDateRange.end = new Date(dateRange.start.getTime() - 1000);
    previousDateRange.start = new Date(previousDateRange.end.getTime() - periodLengthMs);
    
    // Time Filtering
    let currentBookings = bookings.filter(b => isDateInRange(b.createdAt, dateRange));
    let previousBookings = bookings.filter(b => isDateInRange(b.createdAt, previousDateRange));
    
    let currentReceipts = receipts.filter(r => isDateInRange(r.createdAt, dateRange));
    let previousReceipts = receipts.filter(r => isDateInRange(r.createdAt, previousDateRange));
    
    let currentSupplierBookings = supplierBookings.filter(s => isDateInRange(s.createdAt, dateRange));
    let previousSupplierBookings = supplierBookings.filter(s => isDateInRange(s.createdAt, previousDateRange));

    // Dynamic Advanced Filters (Only apply to current bookings to show direct impact)
    if (selectedHotel !== 'all') {
      currentBookings = currentBookings.filter(b => b.hotelName === selectedHotel);
    }
    if (selectedClient !== 'all') {
      currentBookings = currentBookings.filter(b => b.clientName === selectedClient || b.guestName === selectedClient);
    }
    if (selectedSupplier !== 'all') {
      currentSupplierBookings = currentSupplierBookings.filter(s => s.supplierName === selectedSupplier);
    }
    if (statusFilter !== 'all') {
      currentBookings = currentBookings.filter(b => b.status === statusFilter);
    }

    const totalRevenue = currentBookings.filter(b => b.status !== 'cancelled').reduce((acc, b) => acc + (b.totalAmount || 0), 0);
    const totalCollected = currentReceipts.reduce((acc, r) => acc + (r.amount || 0), 0);
    const totalSupplierCost = currentSupplierBookings.reduce((acc, s) => acc + (s.netAmount || 0), 0);
    const netProfit = totalRevenue - totalSupplierCost;
    
    const previousRevenue = previousBookings.filter(b => b.status !== 'cancelled').reduce((acc, b) => acc + (b.totalAmount || 0), 0);
    const previousCollected = previousReceipts.reduce((acc, r) => acc + (r.amount || 0), 0);
    const previousSupplierCost = previousSupplierBookings.reduce((acc, s) => acc + (s.netAmount || 0), 0);
    const previousProfit = previousRevenue - previousSupplierCost;
    
    const calculateTrend = (current: number, previous: number) => {
      if (previous === 0) return current > 0 ? { trend: 'up' as const, percentage: '∞' } : { trend: 'stable' as const, percentage: '0%' };
      const change = ((current - previous) / previous) * 100;
      return {
        trend: change > 0 ? 'up' as const : change < 0 ? 'down' as const : 'stable' as const,
        percentage: \`\${Math.abs(change).toFixed(1)}%\`
      };
    };
    
    return {
      totalRevenue, totalCollected, totalSupplierCost, netProfit,
      bookingsCount: currentBookings.length,
      confirmedCount: currentBookings.filter(b => b.status === 'confirmed').length,
      pendingCount: currentBookings.filter(b => b.status === 'pending').length,
      cancelledCount: currentBookings.filter(b => b.status === 'cancelled').length,
      
      previousRevenue, previousCollected, previousSupplierCost, previousProfit,
      previousBookingsCount: previousBookings.length,
      previousConfirmedCount: previousBookings.filter(b => b.status === 'confirmed').length,
      
      revenueTrend: calculateTrend(totalRevenue, previousRevenue),
      collectedTrend: calculateTrend(totalCollected, previousCollected),
      supplierTrend: calculateTrend(totalSupplierCost, previousSupplierCost),
      profitTrend: calculateTrend(netProfit, previousProfit),
      
      currentBookingsData: currentBookings,
    };
  }, [bookings, receipts, supplierBookings, period, customRange, selectedHotel, selectedClient, selectedSupplier, statusFilter]);

  const getPeriodLabel = (p: Period): string => {
    const labels: Record<Period, string> = { 
      today: "اليوم", week: "هذا الأسبوع", month: "هذا الشهر", year: "هذا العام", all: "كل الوقت", custom: "فترة مخصصة"
    };
    return labels[p];
  };

  const handleCustomDateChange = (type: 'start'|'end', val: string) => {
    if (!val) return;
    const newDate = new Date(val);
    setCustomRange(prev => type === 'start' ? { ...prev, start: newDate } : { ...prev, end: newDate });
    setPeriod('custom');
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* 1. Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-2">
        <div>
          <h1 className="text-2xl font-bold mb-1">التقارير الشاملة</h1>
          <p className="text-sm text-muted-foreground">
            تعرض الأرقام بناءً على: <span className="text-amber-500 font-medium">{getPeriodLabel(period)}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="border-border text-muted-foreground hover:text-foreground">
            <Printer className="w-4 h-4 ml-2" /> طباعة التقرير
          </Button>
          <Button className="bg-amber-600 hover:bg-amber-700 text-white">
            <Download className="w-4 h-4 ml-2" /> تصدير Excel
          </Button>
        </div>
      </div>

      {/* 2. Insights Banner */}
      {filteredData.bookingsCount > 0 ? (
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 text-blue-600 dark:text-blue-400 flex items-center gap-2 text-sm font-medium">
          <Zap className="w-5 h-5 text-blue-500" /> 
          لديك {filteredData.confirmedCount} حجز مؤكد و{filteredData.pendingCount} حجز قيد الانتظار في {getPeriodLabel(period).toLowerCase()}
        </div>
      ) : (
        <div className="bg-gray-500/10 border border-gray-500/20 rounded-lg p-3 text-gray-600 dark:text-gray-400 flex items-center gap-2 text-sm font-medium">
          <FileText className="w-5 h-5 text-gray-500" /> 
          لا توجد بيانات متاحة لفترة التقرير
        </div>
      )}

      {/* 3. Top Filters Bar */}
      <div className="bg-card p-4 rounded-xl border flex flex-col xl:flex-row gap-6 shadow-sm">
        {/* Date Selector Group */}
        <div className="flex flex-col gap-3 border-l pl-6 min-w-max">
          <label className="text-xs font-semibold text-muted-foreground">النطاق الزمني</label>
          <div className="flex bg-muted/50 p-1 rounded-lg border w-full overflow-x-auto">
            {(["today", "week", "month", "year", "all", "custom"] as const).map((p) => (
              <button 
                key={p} onClick={() => setPeriod(p)} 
                className={\`px-3 py-1.5 rounded-md transition-all text-xs font-medium whitespace-nowrap \${
                  period === p ? 'bg-primary text-primary-foreground shadow' : 'hover:bg-muted text-muted-foreground'
                }\`}
              >
                {getPeriodLabel(p)}
              </button>
            ))}
          </div>

          {/* Custom Date Inputs */}
          {period === 'custom' && (
            <div className="flex items-center gap-2 mt-2">
              <input type="date" className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors"
                value={customRange.start.toISOString().split('T')[0]} onChange={(e) => handleCustomDateChange('start', e.target.value)} />
              <span className="text-muted-foreground">-</span>
              <input type="date" className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors"
                value={customRange.end.toISOString().split('T')[0]} onChange={(e) => handleCustomDateChange('end', e.target.value)} />
            </div>
          )}
          
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer mt-2 w-fit">
            <input type="checkbox" checked={compareEnabled} onChange={(e) => setCompareEnabled(e.target.checked)} className="rounded text-amber-600 focus:ring-amber-500 h-4 w-4" />
            مقارنة مع الفترة السابقة
          </label>
        </div>

        {/* Advanced Select Filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 flex-1">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-muted-foreground">الفندق</label>
            <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
              value={selectedHotel} onChange={(e) => setSelectedHotel(e.target.value)}>
              <option value="all">الكل</option>
              {allHotels.map(h => <option key={h} value={h}>{h}</option>)}
            </select>
          </div>
          
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-muted-foreground">العميل</label>
            <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
              value={selectedClient} onChange={(e) => setSelectedClient(e.target.value)}>
              <option value="all">الكل</option>
              {allClients.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-muted-foreground">المورد</label>
            <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
              value={selectedSupplier} onChange={(e) => setSelectedSupplier(e.target.value)}>
              <option value="all">الكل</option>
              {allSuppliers.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-muted-foreground">حالة الحجز</label>
            <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
              value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">الكل</option>
              <option value="confirmed">مؤكد</option>
              <option value="pending">قيد الانتظار</option>
              <option value="cancelled">ملغي</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4. Tabs & Content */}
      <Tabs defaultValue="financial" className="w-full">
        <TabsList className="mb-4 bg-transparent border-b rounded-none w-full justify-start h-auto p-0">
          <TabsTrigger value="financial" className="data-[state=active]:border-b-2 data-[state=active]:border-amber-500 rounded-none px-6 py-3 data-[state=active]:bg-transparent">
            التقارير المالية
          </TabsTrigger>
          <TabsTrigger value="operational" className="data-[state=active]:border-b-2 data-[state=active]:border-amber-500 rounded-none px-6 py-3 data-[state=active]:bg-transparent">
            التقارير التشغيلية
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="financial" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <KpiCard 
              title="إجمالي المبيعات" 
              value={\`\${filteredData.totalRevenue.toLocaleString()} \${currency}\`}
              icon={DollarSign}
              colorTheme="border-primary/20 bg-primary/5 text-primary"
              previousValue={compareEnabled ? \`\${filteredData.previousRevenue.toLocaleString()} \${currency}\` : undefined}
              trend={compareEnabled ? filteredData.revenueTrend.trend : undefined}
              trendPercentage={compareEnabled ? filteredData.revenueTrend.percentage : undefined}
            />
            <KpiCard 
              title="المبالغ المحصلة" 
              value={\`\${filteredData.totalCollected.toLocaleString()} \${currency}\`}
              icon={TrendingUp}
              colorTheme="border-green-500/20 bg-green-500/5 text-green-600 dark:text-green-500"
              previousValue={compareEnabled ? \`\${filteredData.previousCollected.toLocaleString()} \${currency}\` : undefined}
              trend={compareEnabled ? filteredData.collectedTrend.trend : undefined}
              trendPercentage={compareEnabled ? filteredData.collectedTrend.percentage : undefined}
            />
            <KpiCard 
              title="تكلفة الموردين" 
              value={\`\${filteredData.totalSupplierCost.toLocaleString()} \${currency}\`}
              icon={PieChart}
              colorTheme="border-orange-500/20 bg-orange-500/5 text-orange-600 dark:text-orange-500"
              previousValue={compareEnabled ? \`\${filteredData.previousSupplierCost.toLocaleString()} \${currency}\` : undefined}
              trend={compareEnabled ? filteredData.supplierTrend.trend : undefined}
              trendPercentage={compareEnabled ? filteredData.supplierTrend.percentage : undefined}
            />
            <KpiCard 
              title="صافي الربح" 
              value={\`\${filteredData.netProfit.toLocaleString()} \${currency}\`}
              icon={DollarSign}
              colorTheme="border-blue-500/20 bg-blue-500/5 text-blue-600 dark:text-blue-500"
              previousValue={compareEnabled ? \`\${filteredData.previousProfit.toLocaleString()} \${currency}\` : undefined}
              trend={compareEnabled ? filteredData.profitTrend.trend : undefined}
              trendPercentage={compareEnabled ? filteredData.profitTrend.percentage : undefined}
            />
          </div>

          <Card className="shadow-sm">
            <CardHeader className="border-b bg-muted/20 pb-4">
              <CardTitle className="text-lg">تفاصيل حجوزات الفترة</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-right">
                  <thead className="bg-muted/50 text-muted-foreground border-b">
                    <tr>
                      <th className="py-3 px-4 font-medium">رقم النظام</th>
                      <th className="py-3 px-4 font-medium">العميل / الضيف</th>
                      <th className="py-3 px-4 font-medium">الفندق</th>
                      <th className="py-3 px-4 font-medium">تاريخ الحجز</th>
                      <th className="py-3 px-4 font-medium">القيمة الاجمالية</th>
                      <th className="py-3 px-4 font-medium">المدفوع</th>
                      <th className="py-3 px-4 font-medium">المتبقي</th>
                      <th className="py-3 px-4 font-medium">الحالة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredData.currentBookingsData.slice(0, 10).map((b) => (
                      <tr key={b.id} className="border-b last:border-0 hover:bg-muted/30">
                        <td className="py-3 px-4">{b.systemNumber}</td>
                        <td className="py-3 px-4 font-medium">{b.clientName || b.guestName}</td>
                        <td className="py-3 px-4">{b.hotelName}</td>
                        <td className="py-3 px-4">{new Date(b.createdAt).toLocaleDateString('ar-SA')}</td>
                        <td className="py-3 px-4 text-amber-600 font-bold">{b.totalAmount} {currency}</td>
                        <td className="py-3 px-4 text-emerald-600">{b.paidAmount}</td>
                        <td className="py-3 px-4 text-rose-600">{b.remainingAmount}</td>
                        <td className="py-3 px-4">
                          <span className={\`px-2 py-1 rounded text-xs \${
                            b.status === 'confirmed' ? 'bg-emerald-100 text-emerald-700' :
                            b.status === 'cancelled' ? 'bg-rose-100 text-rose-700' :
                            'bg-amber-100 text-amber-700'
                          }\`}>
                            {b.status === 'confirmed' ? 'مؤكد' : b.status === 'cancelled' ? 'ملغي' : 'معلق'}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {filteredData.currentBookingsData.length === 0 && (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-muted-foreground">لا توجد حجوزات في هذه الفترة لتطابق الفلاتر المختارة</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="operational" className="space-y-6">
           {/* Placeholder for future operational charts. Added for structure per Phase 1 Design. */}
           <Card className="shadow-sm">
             <CardHeader>
               <CardTitle>التقارير التشغيلية ستتوفر لاحقاً</CardTitle>
             </CardHeader>
             <CardContent>
               اللوحة التشغيلية لمصادر الحجوزات والتحليلات الجغرافية سيتم برمجتها بشكل اختياري.
             </CardContent>
           </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

`;

try {
  fs.writeFileSync('src/components/ReportsSection.tsx', '\ufeff' + code, 'utf8');
  if (fs.existsSync('البرنامج/src/components/ReportsSection.tsx')) {
    fs.writeFileSync('البرنامج/src/components/ReportsSection.tsx', '\ufeff' + code, 'utf8');
    console.log("Updated both src and البرنامج directories.");
  } else {
    console.log("Updated src directory only (البرنامج not found).");
  }
} catch (e) {
  console.error("Error writing files:", e);
}
