import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Booking, Receipt, SupplierBooking } from '@/lib/types';
import { Building2, TrendingUp, Users, CheckCircle, DollarSign, FileText, Home } from 'lucide-react';

interface DashboardProps {
  bookings: Booking[];
  receipts: Receipt[];
  supplierBookings?: SupplierBooking[];
}

const Dashboard = ({ bookings, receipts, supplierBookings = [] }: DashboardProps) => {
  // إحصائيات الموردين
  const supplierStats = useMemo(() => {
    const total = supplierBookings.length;
    const confirmed = supplierBookings.filter(b => b.status === 'confirmed').length;
    const totalAmount = supplierBookings.reduce((s, b) => s + b.totalAmount, 0);
    const paidAmount = supplierBookings.reduce((s, b) => s + b.paidAmount, 0);
    const remainingAmount = supplierBookings.reduce((s, b) => s + b.remainingAmount, 0);
    
    return { 
      total, 
      confirmed, 
      totalAmount,
      paidAmount,
      remainingAmount
    };
  }, [supplierBookings]);

  // إحصائيات العملاء
  const stats = useMemo(() => {
    const confirmed = bookings.filter(b => b.status === 'confirmed' || b.status === 'deposit_confirmed').length;
    const pending = bookings.filter(b => b.status === 'pending').length;
    const totalRevenue = bookings.reduce((s, b) => s + b.totalAmount, 0);
    const totalPaid = bookings.reduce((s, b) => s + b.paidAmount, 0);
    const totalRemaining = bookings.reduce((s, b) => s + b.remainingAmount, 0);
    const totalReceipts = receipts.reduce((s, r) => s + r.amount, 0);
    
    return { 
      total: bookings.length, 
      confirmed, 
      pending,
      totalRevenue, 
      totalPaid, 
      totalRemaining,
      totalReceipts, 
      receiptCount: receipts.length 
    };
  }, [bookings, receipts]);

  // بطاقات عملاء الحجوزات
  const customerCards = [
    { 
      title: 'إجمالي الحجوزات', 
      value: stats.total, 
      icon: Home, 
      color: 'bg-blue-100 text-blue-600',
      bgColor: 'bg-blue-50'
    },
    { 
      title: 'حجوزات مؤكدة', 
      value: stats.confirmed, 
      icon: CheckCircle, 
      color: 'bg-green-100 text-green-600',
      bgColor: 'bg-green-50'
    },
    { 
      title: 'حجوزات معلقة', 
      value: stats.pending, 
      icon: TrendingUp, 
      color: 'bg-yellow-100 text-yellow-600',
      bgColor: 'bg-yellow-50'
    },
    { 
      title: 'إجمالي الإيرادات', 
      value: `${stats.totalRevenue.toLocaleString()} ر.س`, 
      icon: DollarSign, 
      color: 'bg-indigo-100 text-indigo-600',
      bgColor: 'bg-indigo-50'
    },
    { 
      title: 'المبالغ المحصلة', 
      value: `${stats.totalPaid.toLocaleString()} ر.س`, 
      icon: DollarSign, 
      color: 'bg-emerald-100 text-emerald-600',
      bgColor: 'bg-emerald-50'
    },
    { 
      title: 'المتبقي', 
      value: `${stats.totalRemaining.toLocaleString()} ر.س`, 
      icon: DollarSign, 
      color: 'bg-red-100 text-red-600',
      bgColor: 'bg-red-50'
    },
  ];

  // بطاقات حجوزات الموردين
  const supplierCards = [
    { 
      title: 'إجمالي حجوزات الموردين', 
      value: supplierStats.total, 
      icon: Building2, 
      color: 'bg-purple-100 text-purple-600',
      bgColor: 'bg-purple-50'
    },
    { 
      title: 'حجوزات مؤكدة', 
      value: supplierStats.confirmed, 
      icon: CheckCircle, 
      color: 'bg-green-100 text-green-600',
      bgColor: 'bg-green-50'
    },
    { 
      title: 'إجمالي المبالغ', 
      value: `${supplierStats.totalAmount.toLocaleString()} ر.س`, 
      icon: DollarSign, 
      color: 'bg-indigo-100 text-indigo-600',
      bgColor: 'bg-indigo-50'
    },
    { 
      title: 'المدفوع للموردين', 
      value: `${supplierStats.paidAmount.toLocaleString()} ر.س`, 
      icon: DollarSign, 
      color: 'bg-emerald-100 text-emerald-600',
      bgColor: 'bg-emerald-50'
    },
    { 
      title: 'المتبقي للموردين', 
      value: `${supplierStats.remainingAmount.toLocaleString()} ر.س`, 
      icon: DollarSign, 
      color: 'bg-orange-100 text-orange-600',
      bgColor: 'bg-orange-50'
    },
  ];

  // بطاقات سندات القبض
  const receiptCards = [
    { 
      title: 'إجمالي سندات القبض', 
      value: stats.receiptCount, 
      icon: FileText, 
      color: 'bg-cyan-100 text-cyan-600',
      bgColor: 'bg-cyan-50'
    },
    { 
      title: 'إجمالي المبالغ', 
      value: `${stats.totalReceipts.toLocaleString()} ر.س`, 
      icon: DollarSign, 
      color: 'bg-teal-100 text-teal-600',
      bgColor: 'bg-teal-50'
    },
  ];

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h2 className="text-3xl font-bold text-foreground mb-6">📊 لوحة التحكم</h2>
        
        {/* قسم حجوزات العملاء */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
            <Home className="h-5 w-5" />
            حجوزات العملاء
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {customerCards.map(card => (
              <Card key={card.title} className="border-border/50 hover:shadow-md transition-shadow">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground line-clamp-2">
                    {card.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="text-2xl font-bold">{card.value}</div>
                    <div className={`p-2 rounded-lg ${card.color}`}>
                      <card.icon className="h-5 w-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* قسم حجوزات الموردين */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            حجوزات الموردين
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {supplierCards.map(card => (
              <Card key={card.title} className="border-border/50 hover:shadow-md transition-shadow">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground line-clamp-2">
                    {card.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="text-2xl font-bold">{card.value}</div>
                    <div className={`p-2 rounded-lg ${card.color}`}>
                      <card.icon className="h-5 w-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* قسم سندات القبض */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
            <FileText className="h-5 w-5" />
            سندات القبض
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {receiptCards.map(card => (
              <Card key={card.title} className="border-border/50 hover:shadow-md transition-shadow">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground">
                    {card.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="text-2xl font-bold">{card.value}</div>
                    <div className={`p-2 rounded-lg ${card.color}`}>
                      <card.icon className="h-5 w-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

      </div>

      {/* آخر الحجوزات */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">📌 آخر حجوزات العملاء</CardTitle>
        </CardHeader>
        <CardContent>
          {bookings.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">لا توجد حجوزات بعد</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/30 bg-muted/50">
                    <th className="py-3 px-3 text-right font-semibold text-muted-foreground">رقم الحجز</th>
                    <th className="py-3 px-3 text-right font-semibold text-muted-foreground">الضيف</th>
                    <th className="py-3 px-3 text-right font-semibold text-muted-foreground">الفندق</th>
                    <th className="py-3 px-3 text-right font-semibold text-muted-foreground">الإجمالي</th>
                    <th className="py-3 px-3 text-right font-semibold text-muted-foreground">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.slice(0, 5).map(b => (
                    <tr key={b.id} className="border-b border-border/20 hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-3 font-mono text-primary font-semibold">{b.systemNumber}</td>
                      <td className="py-3 px-3">{b.guestName}</td>
                      <td className="py-3 px-3">{b.hotels?.map(h => h.hotelName).join(' - ') || 'N/A'}</td>
                      <td className="py-3 px-3 font-semibold">{b.totalAmount.toLocaleString()} ر.س</td>
                      <td className="py-3 px-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          b.status === 'confirmed' ? 'bg-green-100 text-green-700' : 
                          b.status === 'deposit_confirmed' ? 'bg-blue-100 text-blue-700' : 
                          'bg-yellow-100 text-yellow-700'
                        }`}>
                          {b.status === 'confirmed' ? '✓ مؤكد كامل' : 
                           b.status === 'deposit_confirmed' ? '✓ مؤكد عربون' : 
                           '⏳ معلق'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* آخر حجوزات الموردين */}
      {supplierBookings.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">📌 آخر حجوزات الموردين</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/30 bg-muted/50">
                    <th className="py-3 px-3 text-right font-semibold text-muted-foreground">رقم الحجز</th>
                    <th className="py-3 px-3 text-right font-semibold text-muted-foreground">الضيف</th>
                    <th className="py-3 px-3 text-right font-semibold text-muted-foreground">المورد</th>
                    <th className="py-3 px-3 text-right font-semibold text-muted-foreground">الإجمالي</th>
                    <th className="py-3 px-3 text-right font-semibold text-muted-foreground">المدفوع</th>
                    <th className="py-3 px-3 text-right font-semibold text-muted-foreground">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {supplierBookings.slice(0, 5).map(b => (
                    <tr key={b.id} className="border-b border-border/20 hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-3 font-mono text-primary font-semibold">{b.systemNumber}</td>
                      <td className="py-3 px-3">{b.guestName}</td>
                      <td className="py-3 px-3">{b.supplierName}</td>
                      <td className="py-3 px-3 font-semibold">{b.totalAmount.toLocaleString()} ر.س</td>
                      <td className="py-3 px-3 text-green-600 font-semibold">{b.paidAmount.toLocaleString()} ر.س</td>
                      <td className="py-3 px-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          b.status === 'confirmed' ? 'bg-green-100 text-green-700' : 
                          b.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 
                          'bg-red-100 text-red-700'
                        }`}>
                          {b.status === 'confirmed' ? '✓ مؤكد' : 
                           b.status === 'pending' ? '⏳ معلق' : 
                           '✗ ملغي'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Dashboard;
