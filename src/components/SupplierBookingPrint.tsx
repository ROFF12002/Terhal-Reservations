import React from 'react';
import { SupplierBooking, SupplierBookingHotel, CompanySettings, PrintLanguage, RoomDetail } from '../lib/types';
import { calculateNights } from '../lib/storage';

interface SupplierBookingPrintProps {
  booking: SupplierBooking;
  language: PrintLanguage;
  settings: CompanySettings;
}

const getHotels = (b: SupplierBooking): SupplierBookingHotel[] => {
  if (b.hotels && b.hotels.length > 0) return b.hotels;
  if (b.hotelName || b.rooms) {
    return [{
       id: b.id,
       hotelName: b.hotelName || 'غير محدد',
       city: b.city || '',
       country: b.country || '',
       checkIn: b.checkIn || '',
       checkOut: b.checkOut || '',
       rooms: b.rooms || [],
       netAmount: b.netAmount,
       totalAmount: b.totalAmount,
       paidAmount: b.paidAmount,
       remainingAmount: b.remainingAmount,
       status: b.status,
       notes: b.notes || '',
       pnr: '',
       supplierReference: ''
    }];
  }
  return [];
};

export const SupplierBookingPrint = React.forwardRef<HTMLDivElement, SupplierBookingPrintProps>(
  ({ booking, language, settings }, ref) => {
    const isAr = language === 'ar';
    const dir = isAr ? 'rtl' : 'ltr';
    const hotels = getHotels(booking);
    
    const roomTypeEn: Record<string, string> = {
      'فردي': 'Single',
      'ثنائي': 'Double/Twin',
      'ثلاثي': 'Triple',
      'رباعي': 'Quad',
      'خماسي': 'Quint',
    };

    return (
      <div ref={ref} dir={dir} className="bg-white text-black p-6 print:p-4 max-w-[794px] w-[794px] mx-auto text-[13px] relative shadow-lg print:shadow-none min-h-[1050px] print:min-h-0 print:w-full" style={{ fontFamily: "'Cairo', sans-serif" }}>
        {/* Decorative Borders */}
        <div className="absolute inset-0 border-[12px] border-white pointer-events-none z-0 print:border-0"></div>
        <div className="absolute inset-3 border-[2px] border-[#b8860b] pointer-events-none z-0 print:inset-0"></div>
        <div className="absolute inset-[15px] border border-[#1a2744]/20 pointer-events-none z-0 print:inset-1"></div>
        
        {/* Background Watermark */}
        <div className="absolute left-[50%] top-[45%] -translate-x-[50%] -translate-y-[50%] -rotate-[15deg] pointer-events-none z-0 flex items-center justify-center opacity-[0.04] mix-blend-multiply">
          <div className="w-[450px] h-[450px] rounded-full border-[10px] border-double border-[#1a2744] flex flex-col items-center justify-center p-4">
            <div className="w-full h-full rounded-full border-[3px] border-dashed border-[#1a2744] flex flex-col items-center justify-center relative pb-6">
              <span className="text-[#1a2744] text-[80px] leading-none font-black mb-4 text-center">
                {isAr ? 'حجز مورد' : 'SUPPLIER'}
              </span>
            </div>
          </div>
        </div>

        <div className="relative z-10 px-2 pt-2 flex flex-col h-full">
          {/* Header */}
          <div className="flex items-start justify-between border-b-2 border-[#1a2744] pb-3 mb-4 print:pb-2 print:mb-3">
            <div className="flex items-center gap-3">
              {settings.logoUrl && (
                <div className="p-1.5 border border-gray-200 rounded-lg shadow-sm bg-gray-50">
                  <img src={settings.logoUrl} alt="Logo" className="w-16 h-16 object-contain" />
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
                  {isAr ? 'حجز مورد' : 'Supplier Booking'}
                </h2>
              </div>
              <div className={`text-${isAr ? 'right' : 'left'}`}>
                <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-0.5">{isAr ? 'رقم النظام' : 'System No.'}</p>
                <p className="font-mono text-lg font-bold text-[#1a2744]">{booking.systemNumber}</p>
                <p className="text-[10px] text-gray-500 mt-1">
                  {isAr ? 'تاريخ الإصدار' : 'Issue Date'}: <span className="font-semibold text-gray-800" dir="ltr">{new Date(booking.createdAt).toLocaleDateString('en-GB')}</span>
                </p>
              </div>
            </div>
          </div>

          {/* General Info */}
          <div className="grid grid-cols-2 gap-4 mb-4 text-[12px]">
            <div className="border border-gray-200 rounded-md overflow-hidden bg-white shadow-sm">
              <div className="bg-[#f8f9fc] border-b border-gray-200 px-3 py-1.5">
                <p className="font-bold text-[#1a2744] uppercase tracking-wide">{isAr ? 'بيانات المكتب' : 'Office Details'}</p>
              </div>
              <div className="p-3 space-y-2">
                <p className="flex justify-between items-center border-b border-gray-100 pb-1">
                  <span className="text-gray-500">{isAr ? 'اسم المكتب:' : 'Office Name:'}</span> 
                  <span className="font-bold text-[#1a2744]">{booking.supplierName}</span>
                </p>
                {booking.reservationNumber && (
                  <p className="flex justify-between items-center">
                    <span className="text-gray-500">{isAr ? 'رقم الحجز لدى المكتب:' : 'Office Ref:'}</span> 
                    <span className="font-bold text-[#b8860b] font-mono">{booking.reservationNumber}</span>
                  </p>
                )}
              </div>
            </div>
            <div className="border border-gray-200 rounded-md overflow-hidden bg-white shadow-sm">
              <div className="bg-[#f8f9fc] border-b border-gray-200 px-3 py-1.5">
                <p className="font-bold text-[#1a2744] uppercase tracking-wide">{isAr ? 'بيانات المندوب' : 'Representative Details'}</p>
              </div>
              <div className="p-3 space-y-2">
                <p className="flex justify-between items-center">
                  <span className="text-gray-500">{isAr ? 'اسم المندوب:' : 'Rep Name:'}</span> 
                  <span className="font-bold text-[#1a2744]">{booking.guestName}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Hotels loop */}
          <div className="flex-1 space-y-4">
            {hotels.map((hotel, hIndex) => {
              const hasView = hotel.rooms && hotel.rooms.some(r => r.view && r.view !== 'لا يوجد');
              return (
                <div key={hotel.id || hIndex} className="border-2 border-gray-100 rounded-lg overflow-hidden shadow-sm page-break-inside-avoid">
                  <div className="bg-[#1a2744] text-white px-3 py-2 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <span className="bg-[#b8860b] text-[#1a2744] font-bold px-2 py-0.5 rounded text-[10px]">
                        {isAr ? 'فندق' : 'Hotel'} {hIndex + 1}
                      </span>
                      <h3 className="font-bold text-sm">{hotel.hotelName}</h3>
                    </div>
                    {(hotel.city || hotel.country) && (
                      <span className="text-xs text-gray-300">
                        {[hotel.city, hotel.country].filter(Boolean).join(' - ')}
                      </span>
                    )}
                  </div>
                  
                  <div className="p-0">
                    <table className="w-full border-collapse text-xs text-center border-b border-gray-200">
                      <thead>
                        <tr className="bg-gray-50 text-gray-700 border-b border-gray-200">
                          <th className="px-2 py-2 font-semibold border-r border-gray-200">{isAr ? 'نوع الغرفة' : 'Room Type'}</th>
                          <th className="px-2 py-2 font-semibold border-r border-gray-200">{isAr ? 'الكمية' : 'Qty'}</th>       
                          {hasView && <th className="px-2 py-2 font-semibold border-r border-gray-200">{isAr ? 'إطلالة' : 'View'}</th>}
                          <th className="px-2 py-2 font-semibold border-r border-gray-200">{isAr ? 'الوجبة' : 'Meal'}</th>    
                          <th className="px-2 py-2 font-semibold border-r border-gray-200">{isAr ? 'الوصول' : 'Check In'}</th>
                          <th className="px-2 py-2 font-semibold border-r border-gray-200">{isAr ? 'المغادرة' : 'Check Out'}</th>
                          <th className="px-2 py-2 font-semibold border-r border-gray-200">{isAr ? 'الليالي' : 'Nights'}</th>
                          <th className="px-2 py-2 font-semibold border-r border-gray-200">
                            {isAr ? 'السعر/ليلة' : 'Rate'} <span className="text-[9px] text-gray-500">(SAR)</span>
                          </th>
                          <th className="px-2 py-2 font-semibold">{isAr ? 'الإجمالي' : 'Total'} <span className="text-[9px] text-gray-500">(SAR)</span></th>
                        </tr>
                      </thead>
                      <tbody>
                        {(hotel.rooms || []).map((r, i) => {
                          const nights = calculateNights(r.checkIn, r.checkOut);
                          const total = r.pricePerNight * nights * r.quantity;
                          return (
                            <tr key={i} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/50">
                              <td className="px-2 py-2 border-r border-gray-100">{isAr ? r.type : (roomTypeEn[r.type] || r.type)}</td>
                              <td className="px-2 py-2 border-r border-gray-100 font-bold">{r.quantity}</td>
                              {hasView && <td className="px-2 py-2 border-r border-gray-100 text-gray-600">{r.view === 'لا يوجد' || !r.view ? '-' : r.view}</td>}
                              <td className="px-2 py-2 border-r border-gray-100 text-gray-600">{r.meal}</td>
                              <td className="px-2 py-2 border-r border-gray-100 font-mono text-[10px]" dir="ltr">{r.checkIn}</td>
                              <td className="px-2 py-2 border-r border-gray-100 font-mono text-[10px]" dir="ltr">{r.checkOut}</td>
                              <td className="px-2 py-2 border-r border-gray-100 font-bold">{nights}</td>
                              <td className="px-2 py-2 border-r border-gray-100 font-mono text-[#b8860b] font-bold">{r.pricePerNight.toFixed(2)}</td>
                              <td className="px-2 py-2 font-mono font-bold text-[#1a2744] bg-gray-50/30">{total.toFixed(2)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    
                    {hotel.notes && (
                      <div className="px-3 py-2 bg-yellow-50 text-yellow-800 text-[11px] border-b border-yellow-100 italic">
                        <span className="font-bold mr-1">ملاحظات الفندق:</span>
                        {hotel.notes}
                      </div>
                    )}

                    <div className="bg-[#f8f9fc] px-4 py-3 flex justify-between items-center text-[12px] border-t border-gray-200">
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500 font-medium">{isAr ? 'حالة الحجز التأكيدية:' : 'Confirmation Status:'}</span>
                        <span className={`px-2 py-0.5 rounded text-white font-bold text-[11px] ${hotel.status === 'confirmed' ? 'bg-green-600' : hotel.status === 'cancelled' ? 'bg-red-600' : 'bg-yellow-600'}`}>
                          {hotel.status === 'confirmed' ? (isAr ? 'مؤكد' : 'Confirmed') : hotel.status === 'cancelled' ? (isAr ? 'ملغى' : 'Cancelled') : (isAr ? 'قيد الانتظار' : 'Pending')}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-gray-600 font-bold">{isAr ? 'إجمالي الفندق:' : 'Hotel Total:'}</span>
                        <div className="bg-white border border-gray-200 px-3 py-1 rounded shadow-sm">
                          <span className="text-[#1a2744] font-mono font-bold text-[14px]">{hotel.totalAmount.toFixed(2)} <span className="text-[10px] text-gray-500">SAR</span></span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Global Summary */}
          <div className="mt-8 mb-6 flex justify-between items-start gap-4 page-break-inside-avoid">
            <div className="flex-1 max-w-[60%]">
              {booking.notes && (
                <div className="border border-gray-200 rounded-lg p-3 bg-gray-50 shadow-sm relative overflow-hidden">
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#1a2744]"></div>
                  <span className="font-bold text-[#1a2744] flex items-center gap-1 mb-1.5 text-[12px]">
                    {isAr ? 'ملاحظات وتفاصيل إضافية:' : 'Additional Notes & Details:'}
                  </span>
                  <p className="text-[11.5px] text-gray-700 leading-relaxed whitespace-pre-wrap">{booking.notes}</p>
                </div>
              )}
            </div>
            
            <div className="w-64 border-2 border-[#1a2744] rounded-lg overflow-hidden shadow-sm flex-shrink-0 bg-white">
              <div className="bg-[#1a2744] text-white py-1.5 px-3 font-bold text-center tracking-wide text-[13px]">
                {isAr ? 'الخلاصة المالية والمحاسبية' : 'Financial Statement'}
              </div>
              <div className="p-0 text-[12px]">
                <div className="flex justify-between items-center px-3 py-2 border-b border-gray-100 bg-[#f8f9fc]">
                  <span className="font-bold text-[#1a2744]">{isAr ? 'الإجمالي العام' : 'Grand Total'}</span>
                  <span className="font-bold text-[#b8860b] text-[15px] font-mono">{booking.totalAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center px-3 py-2 border-b border-gray-100">
                  <span className="font-medium text-gray-600">{isAr ? 'المدفوع للمكتب' : 'Amount Paid'}</span>
                  <span className="font-mono text-green-700 font-bold">{booking.paidAmount?.toFixed(2) || '0.00'}</span>
                </div>
                <div className="flex justify-between items-center px-3 py-2 bg-red-50/50">
                  <span className="font-bold text-red-700">{isAr ? 'المتبقي للخلاص' : 'Balance Due'}</span>
                  <span className="font-mono text-red-700 font-bold text-[14px]">{(booking.totalAmount - (booking.paidAmount || 0)).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Signatures */}
          <div className="mt-auto border-t-2 border-gray-200 pt-6 flex justify-around items-start gap-4 page-break-inside-avoid">
            {settings.managers && settings.managers.length > 0 ? (
              settings.managers.map((manager, idx) => (
                <div key={idx} className="flex-1 text-center text-[11px] space-y-1">
                  <div className="w-32 border-b border-gray-300 mx-auto mb-2 opacity-50"></div>
                  <p className="font-bold text-[#1a2744] text-[12px]">{manager.nameEn || manager.name}</p>    
                  {(manager.titleEn || manager.title) && <p className="text-gray-500">{manager.titleEn || manager.title}</p>}
                  <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 mt-1 text-gray-400 font-mono text-[10px]" dir="ltr">
                    {manager.phones.map((p, i) => (
                      <span key={i} className="whitespace-nowrap">{p}</span>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div className="flex-1 text-center text-gray-400 italic text-xs">
                 {isAr ? 'لا توجد بيانات مدراء للتوقيع' : 'No managers configured'}
              </div>
            )}
          </div>
          
          <div className="text-center mt-3 text-[9px] text-gray-400 font-mono tracking-widest border-t border-gray-100 pt-2 opacity-60">
             PRINTED ON {new Date().toLocaleString('en-GB')} | BY SYSTEM ADMIN
          </div>
        </div>
      </div>
    );
  }
);

