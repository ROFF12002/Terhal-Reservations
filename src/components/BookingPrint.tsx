import { Booking, CompanySettings, PrintLanguage } from '@/lib/types';
import { calculateNights } from '@/lib/storage';
import terhalLogo from '@/assets/terhal-logo.png';

interface BookingPrintProps {
  booking: Booking;
  language: PrintLanguage;
  settings: CompanySettings;
}

const BookingPrint = ({ booking, language, settings }: BookingPrintProps) => {
  const taxRate = settings.taxRate !== undefined ? settings.taxRate : 15;
  const isAr = language === 'ar';
  const dir = isAr ? 'rtl' : 'ltr';
  const hasView = booking.rooms.some(r => r.view && r.view !== 'لا يوجد');
  const terms = isAr
    ? [
      'الدخول الرسمي الساعة 3 عصراً والدخول المبكر حسب إمكانية الفندق',
      'موعد المغادرة الساعة 12 ظهراً',
      'يتم إلغاء الحجز في حالة عدم السداد خلال ساعة من التأكيد',
      'الحجوزات المؤكدة غير مستردة وغير قابلة للإلغاء أو التعديل حسب سياسة الفندق',
      'في حالة عدم الحضور للفندق يوم الوصول يتم احتساب ليلة',
      'اي تعديل في الحجز بعد التأكيد النهائي (تغيير تاريخ او عدد ليالي ) قد يترتب عليه تغيير ف السعر حسب إمكانية الفندق',
      'في حالة الإلغاء خلال أقل من ٤٨ ساعه من موعد الوصول يتم احتساب ليلة من قيمة الحجز الشركة غير مسؤولة عن التغييرات الطارئة',
    ]
    : [
      'Official check-in time is 3:00 PM. Early check-in is subject to hotel availability.',
      'Check-out time is 12:00 PM.',
      'Booking will be cancelled if payment is not made within 1 hour of confirmation.',
      'Confirmed bookings are non-refundable, non-cancellable, and non-amendable as per hotel policy.',
      'In case of no-show on arrival date, one night will be charged.',
      'Any modification to the booking after final confirmation (change of date or number of nights) may result in a price change subject to hotel availability.',
      'In case of cancellation less than 48 hours before arrival, one night of the booking value will be charged. The company is not responsible for emergency changes.',
    ];

  const roomTypeEn: Record<string, string> = {
    'فردي': 'Single',
    'ثنائي': 'Double/Twin',
    'ثلاثي': 'Triple',
    'رباعي': 'Quad',
    'خماسي': 'Quint',
  };

  return (
    <div dir={dir} className="bg-white text-black p-6 print:p-4 max-w-[794px] mx-auto text-[13px] relative shadow-lg print:shadow-none min-h-[1050px] print:min-h-0" style={{ fontFamily: "'Cairo', sans-serif" }}>
      {/* Decorative Borders for Luxurious Context */}
      <div className="absolute inset-0 border-[12px] border-white pointer-events-none z-0"></div>
      <div className="absolute inset-3 border-[2px] border-[#b8860b] pointer-events-none z-0"></div>
      <div className="absolute inset-[15px] border border-[#1a2744]/20 pointer-events-none z-0"></div>

      {/* Giant Background Watermark Stamp */}
      <div className="absolute left-[50%] top-[45%] -translate-x-[50%] -translate-y-[50%] -rotate-[15deg] pointer-events-none z-0 flex items-center justify-center opacity-[0.06] mix-blend-multiply">
        <div className="w-[450px] h-[450px] rounded-full border-[10px] border-double border-[#1a2744] flex flex-col items-center justify-center p-4">
          <div className="w-full h-full rounded-full border-[3px] border-dashed border-[#1a2744] flex flex-col items-center justify-center relative pb-6">
            <span className="text-[#1a2744] text-sm font-bold uppercase tracking-[0.4em] mb-6 mt-6">
              ★ OFFICIAL CONFIRMATION ★
            </span>
            <span className="text-[#1a2744] text-[90px] leading-none font-black mb-4">
              {isAr ? 'مؤكد' : 'CONFIRMED'}
            </span>
            <span className="text-[#1a2744] text-3xl font-bold tracking-widest uppercase text-center px-4">
              {settings.companyNameEn || ''}
            </span>
            <div className="w-2/3 border-t-[4px] border-[#1a2744] mt-8 pt-4 text-center">
              <span className="text-[#1a2744] font-mono text-2xl font-bold">
                {booking.systemNumber}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 px-2 pt-2 flex flex-col h-full">
        {/* Header */}
        <div className="flex items-start justify-between border-b-2 border-[#1a2744] pb-3 mb-3 print:pb-2 print:mb-2">
          <div className="flex items-center gap-3">
            {settings.logoUrl && (
              <div className="p-1.5 border border-gray-200 rounded-lg shadow-sm bg-gray-50">
                <img src={settings.logoUrl} alt="TERHAL" className="w-16 h-16 object-contain" />
              </div>
            )}
            <div>
              <h1 className="text-xl font-bold text-[#1a2744] tracking-wide mb-1">{settings.companyName}</h1>
              <p className="text-xs text-gray-500 tracking-wider mb-2 leading-none">{settings.companyNameEn}</p>
              {(settings.crNumber || settings.vatNumber || settings.companyEmail) && (
                <div className="space-y-1">
                  {(settings.crNumber || settings.vatNumber) && (
                    <div className="flex gap-3 text-[10px] font-semibold px-2 py-1 bg-gray-100 text-gray-700 rounded-md w-max border border-gray-200">
                      {settings.crNumber && <span>{isAr ? 'س.ت' : 'C.R'}: <span className="font-mono">{settings.crNumber}</span></span>}
                      {settings.vatNumber && <span>{isAr ? 'الرقم الضريبي' : 'VAT'}: <span className="font-mono">{settings.vatNumber}</span></span>}
                    </div>
                  )}
                  {settings.companyEmail && (
                    <div className="text-[10px] text-gray-600 font-medium">
                      📧 {settings.companyEmail}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          <div className={`flex flex-col items-${isAr ? 'start' : 'end'}`}>
            <div className={`bg-[#1a2744] text-white px-4 py-1.5 shadow-sm mb-2 border-${isAr ? 'r' : 'l'}-4 border-[#b8860b]`}>
              <h2 className="text-lg font-bold uppercase tracking-widest">
                {isAr ? 'تأكيد حجز' : 'Confirmation'}
              </h2>
            </div>
            <div className={`text-${isAr ? 'right' : 'left'}`}>
              <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-0.5">{isAr ? 'رقم المرجع' : 'Reference No.'}</p>
              <p className="font-mono text-lg font-bold text-[#1a2744]">{booking.systemNumber}</p>
              <p className="text-[10px] text-gray-500 mt-1">
                {isAr ? 'تاريخ الإصدار' : 'Issue Date'}: <span className="font-semibold text-gray-800">{booking.confirmationDate}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Guest & Hotel Info */}
        <div className="grid grid-cols-2 gap-3 mb-3 text-[12px]">
          <div className="border border-gray-200 rounded-md overflow-hidden bg-white shadow-sm">
            <div className="bg-[#f8f9fc] border-b border-gray-200 px-2 py-1">
              <p className="font-bold text-[#1a2744] uppercase tracking-wide">{isAr ? 'بيانات النزيل' : 'Guest Details'}</p>
            </div>
            <div className="p-2 space-y-1">
              {booking.printClientName && booking.clientName && (
                <p className="flex justify-between items-center"><span className="text-gray-500">{isAr ? 'اسم العميل:' : 'Client Name:'}</span> <span className="font-bold text-gray-900">{booking.clientName}</span></p>
              )}
              <p className="flex justify-between items-center"><span className="text-gray-500">{isAr ? 'اسم النزيل:' : 'Guest Name:'}</span> <span className="font-bold text-gray-900">{booking.guestName}</span></p>
              <p className="flex justify-between items-center"><span className="text-gray-500">{isAr ? 'الجوال:' : 'Mobile:'}</span> <span className="font-semibold font-mono" dir="ltr">{booking.mobile}</span></p>
              {booking.email && <p className="flex justify-between items-center"><span className="text-gray-500">{isAr ? 'البريد:' : 'Email:'}</span> <span className="font-semibold text-blue-600" dir="ltr">{booking.email}</span></p>}
            </div>
          </div>
          <div className="border border-gray-200 rounded-md overflow-hidden bg-white shadow-sm">
            <div className="bg-[#f8f9fc] border-b border-gray-200 px-2 py-1">
              <p className="font-bold text-[#1a2744] uppercase tracking-wide">{isAr ? 'بيانات الفندق' : 'Hotel Details'}</p>
            </div>
            <div className="p-2 space-y-1">
              <p className="flex justify-between items-center"><span className="text-gray-500">{isAr ? 'الفندق:' : 'Hotel:'}</span> <span className="font-bold text-[#b8860b]">{booking.hotelName}</span></p>
              {(booking.city || booking.country) && (
                <p className="flex justify-between items-center"><span className="text-gray-500">{isAr ? 'الموقع:' : 'Location:'}</span> <span className="font-semibold">{[booking.city, booking.country].filter(Boolean).join(' - ')}</span></p>
              )}
            </div>
          </div>
        </div>

        {/* Rooms Table */}
        <div className="border border-gray-200 rounded-md overflow-hidden mb-3 shadow-sm">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[#1a2744] text-white">
                <th className="border px-2 py-1.5">{isAr ? 'نوع الغرفة' : 'Room Type'}</th>
                <th className="border px-2 py-1.5">{isAr ? 'العدد' : 'Qty'}</th>
                {hasView && <th className="border px-2 py-1.5">{isAr ? 'إطلالة' : 'View'}</th>}
                <th className="border px-2 py-1.5">{isAr ? 'الوجبة' : 'Meal'}</th>
                <th className="border px-2 py-1.5">{isAr ? 'الوصول' : 'Check In'}</th>
                <th className="border px-2 py-1.5">{isAr ? 'المغادرة' : 'Check Out'}</th>
                <th className="border px-2 py-1.5">{isAr ? 'الليالي' : 'Nights'}</th>
                <th className="border px-2 py-1.5">{isAr ? 'السعر/ليلة' : 'Rate'}</th>
                <th className="border px-2 py-1.5">{isAr ? 'الإجمالي' : 'Total'}</th>
              </tr>
            </thead>
            <tbody>
              {booking.rooms.map((r, i) => {
                const nights = calculateNights(r.checkIn, r.checkOut);
                const total = r.pricePerNight * nights * (r.quantity || 1);
                return (
                  <tr key={i} className="text-center">
                    <td className="border px-2 py-1.5">{isAr ? r.type : (roomTypeEn[r.type] || r.type)}</td>
                    <td className="border px-2 py-1.5">{r.quantity || 1}</td>
                    {hasView && <td className="border px-2 py-1.5">{r.view === 'لا يوجد' || !r.view ? '-' : r.view}</td>}
                    <td className="border px-2 py-1.5">{r.meal}</td>
                    <td className="border px-2 py-1.5">{r.checkIn}</td>
                    <td className="border px-2 py-1.5">{r.checkOut}</td>
                    <td className="border px-2 py-1.5">{nights}</td>
                    <td className="border px-2 py-1.5">{r.pricePerNight.toFixed(2)}</td>
                    <td className="border px-2 py-1.5">{total.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Professional Summary & Totals Box */}
        <div className={`flex justify-${isAr ? 'start' : 'end'} mb-3 mt-4 relative`}>

          {/* Dynamic Stamp: Cancelled (Red Circle), Confirmed (Green Circle) OR Not Confirmed (Red Rectangle) */}
          {booking.status === 'cancelled' ? (
            <div className="absolute left-16 top-[10px] -rotate-[15deg] pointer-events-none z-30 opacity-[0.85] mix-blend-multiply">
              <div className="w-[130px] h-[130px] rounded-full border-[4px] border-double border-red-700 flex flex-col items-center justify-center p-1">
                <div className="w-full h-full rounded-full border border-red-700 flex flex-col items-center justify-center relative">
                  <span className="text-red-700 text-[10px] font-bold uppercase tracking-[0.2em] mb-1">
                    CANCELLED
                  </span>
                  <span className="text-red-700 text-[26px] font-black leading-none mb-1">
                    {isAr ? 'ملغى' : 'CANCELLED'}
                  </span>
                  <span className="text-red-700 text-[9px] font-mono font-bold border-t border-red-700 pt-1 w-[75%] text-center mt-1">
                    {booking.confirmationDate}
                  </span>
                </div>
              </div>
            </div>
          ) : booking.paidAmount >= booking.totalAmount ? (
            <div className="absolute left-16 top-[10px] -rotate-[15deg] pointer-events-none z-30 opacity-[0.85] mix-blend-multiply">
              <div className="w-[130px] h-[130px] rounded-full border-[4px] border-double border-green-700 flex flex-col items-center justify-center p-1">
                <div className="w-full h-full rounded-full border border-green-700 flex flex-col items-center justify-center relative">
                  <span className="text-green-700 text-[10px] font-bold uppercase tracking-[0.2em] mb-1">
                    APPROVED
                  </span>
                  <span className="text-green-700 text-[26px] font-black leading-none mb-1">
                    {isAr ? 'مؤكد' : 'CONFIRMED'}
                  </span>
                  <span className="text-green-700 text-[9px] font-mono font-bold border-t border-green-700 pt-1 w-[75%] text-center mt-1">
                    {booking.confirmationDate}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="absolute left-16 top-[30px] -rotate-[10deg] pointer-events-none z-30 opacity-[0.85] mix-blend-multiply">
              <div className="min-w-[200px] h-[90px] rounded-md border-[4px] border-double border-red-700 flex flex-col items-center justify-center p-1">
                <div className="w-full h-full border border-red-700 flex flex-col items-center justify-center text-center relative px-3">
                  <span className="text-red-700 text-[20px] font-black leading-tight mb-1">
                    {isAr ? 'لم يتم التأكيد' : 'NOT CONFIRMED'}
                  </span>
                  <span className="text-red-700 text-[12px] font-bold border-t border-red-700 pt-1 w-[90%] text-center">
                    {isAr ? 'لعدم سداد المبلغ كامل' : 'INCOMPLETE PAYMENT'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Invoice Totals */}
          {booking.status !== 'cancelled' && (
            <div className="w-64 border border-[#1a2744] rounded-md overflow-hidden shadow-sm flex-shrink-0 relative z-20 bg-white">
              <div className="bg-[#1a2744] text-white py-1 px-2 font-bold text-center tracking-wide text-[12px]">
                {isAr ? 'ملخص الفاتورة' : 'Invoice Summary'}
              </div>
              <div className="p-2 space-y-1.5 text-[12px] bg-white">
                <div className="flex justify-between items-center text-gray-600">
                  <span>{isAr ? 'صافي الإقامة' : 'Net Rate'}:</span>
                  <span className="font-mono">{booking.netAmount.toFixed(2)} SAR</span>
                </div>
                {booking.vatAmount > 0 && (
                  <div className="flex justify-between items-center text-gray-600">
                    <span>{isAr ? `ضريبة القيمة المضافة (${taxRate}%)` : `VAT (${taxRate}%)`}:</span>
                    <span className="font-mono">{booking.vatAmount.toFixed(2)} SAR</span>
                  </div>
                )}
                <div className="flex justify-between items-center border-t border-gray-200 pt-2 mt-1">
                  <span className="font-bold text-[#1a2744]">{isAr ? 'الإجمالي' : 'Total Amount'}:</span>
                  <span className="font-bold text-[#b8860b] text-base font-mono">{booking.totalAmount.toFixed(2)} SAR</span>
                </div>
                <div className="flex justify-between items-center bg-green-50 -mx-2 px-2 py-1.5 mt-2 border-y border-green-100">
                  <span className="font-semibold text-green-700">{isAr ? 'المبلغ المدفوع' : 'Amount Paid'}:</span>
                  <span className="font-bold text-green-700 font-mono">{booking.paidAmount.toFixed(2)} SAR</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Policies */}
        <div className="mt-4 mb-2">
          <div className="bg-[#b8860b] text-white rounded-md px-3 py-1.5 mb-2 drop-shadow-sm">
            <h3 className="font-bold text-[13px] uppercase tracking-wider">
              {isAr ? 'سياسة تأكيد الحجز' : 'Booking Confirmation Policy'}
            </h3>
          </div>
          <ul className="space-y-1 text-[12px] text-gray-700 px-2 font-medium">
            {terms.map((p, i) => (
              <li key={i} className="flex gap-2 items-start">
                <span className="text-[#b8860b] text-[10px] mt-1.5 ml-1">■</span>
                <span className="leading-relaxed">{p}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Footer */}
        <div className="border-t-2 border-[#b8860b] pt-2 mt-auto flex justify-around items-start gap-4">
          {(settings.managers || []).map((manager, idx) => (
            <div key={idx} className="flex-1 text-center text-xs space-y-1">
              <p className="font-bold text-[#1a2744]">{manager.nameEn || manager.name}</p>
              {(manager.titleEn || manager.title) && <p className="text-gray-500">{manager.titleEn || manager.title}</p>}
              <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 mt-1" dir="ltr">
                {manager.phones.map((p, i) => (
                  <span key={i} className="whitespace-nowrap">{p}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div> {/* End of Main Content Container */}
    </div>
  );
};

export default BookingPrint;
