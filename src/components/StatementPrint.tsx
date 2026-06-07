import { CompanySettings } from '@/lib/types';
import terhalLogo from '@/assets/terhal-logo.png';

export interface StatementItem {
  id: string;
  date: string;
  hotelName: string;
  guestName?: string;
  bookingNumber: string;
  checkIn: string;
  checkOut: string;
  totalAmount: number;
  paidAmount: number;
}

interface StatementPrintProps {
  entityName: string;
  entityType: 'client' | 'supplier';
  items: StatementItem[];
  settings: CompanySettings;
  dateFrom?: string;
  dateTo?: string;
}

const StatementPrint = ({ entityName, entityType, items, settings, dateFrom, dateTo }: StatementPrintProps) => {
  const currentDate = new Date().toLocaleDateString('en-GB');
  
  // Sort items by date ascending
  const sortedItems = [...items].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  let currentBalance = 0;

  return (
    <div className="bg-white text-black min-h-screen p-8 font-sans" dir="rtl" style={{ fontSize: '12px' }}>
      {/* Header */}
      <div className="flex justify-between items-start mb-8 border-b-2 border-gray-800 pb-6">
        {/* Logo and Date Details */}
        <div className="flex items-center gap-6">
          {settings.logoUrl && <img src={settings.logoUrl} alt="Logo" className="w-32 h-32 object-contain" />}
          <div className="space-y-1">
            <h1 className="text-2xl font-bold">{settings.companyName}</h1>
            <p className="text-md font-semibold">{settings.companyNameEn}</p>
            {settings.vatNumber && <p className="text-sm font-bold mt-2">الرقم الضريبي: {settings.vatNumber}</p>}
            {settings.companyEmail && <p className="text-sm font-semibold text-gray-700 mt-1">📧 {settings.companyEmail}</p>}
          </div>
        </div>
        
        {/* Document Title / Details */}
        <div className="text-left font-sans" dir="ltr">
          <h2 className="text-3xl font-black mb-2 uppercase tracking-wide">ACCOUNT STATEMENT</h2>
          <p className="font-bold text-lg">{settings.companyNameEn}</p>
          <div className="text-sm mt-2 space-y-1 text-gray-700">
            <p><span className="font-bold text-gray-900">Phone:</span> {settings.phone1}</p>
            <p><span className="font-bold text-gray-900">Print Date:</span> {currentDate}</p>
          </div>
        </div>
      </div>

      {/* Account Info Panel */}
      <div className="mb-6 flex justify-between bg-gray-50/50 p-4 rounded border border-gray-300">
        <div>
          <p className="mb-2"><span className="font-semibold inline-block w-28 text-gray-500">العميل / المصدر:</span> <span className="font-bold text-lg text-black">{entityName}</span></p>
          <p className="mb-2"><span className="font-semibold inline-block w-28 text-gray-500">نوع الكشف:</span> <span className="font-bold">{entityType === 'supplier' ? 'كشف حساب مورد / فنادق' : 'كشف حساب مكتب / عميل'}</span></p>
          {(dateFrom || dateTo) && (
            <p><span className="font-semibold inline-block w-28 text-gray-500">الفترة:</span> 
              <span className="font-bold">{dateFrom ? `من ${dateFrom}` : ''} {dateTo ? `إلى ${dateTo}` : ''}</span>
            </p>
          )}
        </div>
        <div className="text-left" dir="ltr">
          <p className="mb-2"><span className="font-semibold inline-block w-16 text-gray-500">Client:</span> <span className="font-bold text-lg text-black">{entityName}</span></p>
          <p><span className="font-semibold inline-block w-16 text-gray-500">Cur:</span> <span className="font-bold">SAR (ر.س)</span></p>
        </div>
      </div>

      {/* Table */}
      <table className="w-full border-collapse border border-gray-400 mb-8">
        <thead>
          <tr className="bg-gray-100 text-center font-bold text-[13px] border-b-2 border-gray-400">
            <th className="border border-gray-300 p-3 w-32">رقم الحجز<br/><span className="text-[10px] text-gray-500 font-normal">DOC NO.</span></th>
            <th className="border border-gray-300 p-3">اسم الفندق / البيان<br/><span className="text-[10px] text-gray-500 font-normal">HOTEL / DESC</span></th>
            <th className="border border-gray-300 p-3">اسم العميل<br/><span className="text-[10px] text-gray-500 font-normal">GUEST NAME</span></th>
            <th className="border border-gray-300 p-3 w-28">دخول - خروج<br/><span className="text-[10px] text-gray-500 font-normal">IN - OUT</span></th>
            <th className="border border-gray-300 p-3 bg-red-50 text-red-900 w-28">إجمالي الحجز<br/><span className="text-[10px] text-gray-500 font-normal">TOTAL</span></th>
            <th className="border border-gray-300 p-3 bg-green-50 text-green-900 w-28">مدفوع دائن<br/><span className="text-[10px] text-gray-500 font-normal">PAID</span></th>
            <th className="border border-gray-300 p-3 bg-blue-50 text-blue-900 w-32">الرصيد المتبقي<br/><span className="text-[10px] text-gray-500 font-normal">BALANCE</span></th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td colSpan={6} className="border border-gray-300 p-2 font-bold text-gray-600 bg-gray-50 text-center">رصيد بداية المدة (Balance of the beginning period)</td>
            <td className="border border-gray-300 p-2 text-center font-bold">0.00</td>
          </tr>
          {sortedItems.map((item) => {
            currentBalance += (item.totalAmount - item.paidAmount);
            return (
              <tr key={item.id} className="text-center text-[12px] hover:bg-gray-50">
                <td className="border border-gray-300 p-2 font-semibold" dir="ltr">{item.bookingNumber}<br/><span className="font-normal text-[10px] text-gray-500">{item.date}</span></td>
                <td className="border border-gray-300 p-2 font-bold text-right">{item.hotelName}</td>
                <td className="border border-gray-300 p-2 text-right">{item.guestName || '-'}</td>
                <td className="border border-gray-300 p-2" dir="ltr">{item.checkIn}<br/>{item.checkOut}</td>
                <td className="border border-gray-300 p-2 text-red-700 font-bold">{item.totalAmount.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                <td className="border border-gray-300 p-2 text-green-700 font-bold">{item.paidAmount.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                <td className="border border-gray-300 p-2 text-blue-800 font-black" dir="ltr">{currentBalance.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="bg-gray-100 font-bold text-[14px]">
            <td colSpan={4} className="border border-gray-300 p-4 text-left px-4">الإجمالي النهائي (Account Overview) :</td>
            <td className="border border-gray-300 p-4 text-center text-red-800">{sortedItems.reduce((acc, i) => acc + i.totalAmount, 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
            <td className="border border-gray-300 p-4 text-center text-green-800">{sortedItems.reduce((acc, i) => acc + i.paidAmount, 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
            <td className="border border-gray-300 p-4 text-center text-blue-900 border-b-4 border-b-blue-900 text-[16px]" dir="ltr">{currentBalance.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
          </tr>
        </tfoot>
      </table>

      {/* Footer Signatures */}
      <div className="grid grid-cols-2 gap-10 mt-16 pt-8">
        <div className="text-center">
          <p className="font-bold border-b-2 border-gray-400 inline-block w-48 pb-2 mb-2 text-gray-700">توقيع المستلم (Receiver)</p>
        </div>
        <div className="text-center">
          <p className="font-bold border-b-2 border-gray-400 inline-block w-48 pb-2 mb-2 text-gray-700">الختم والاعتماد (Authorized By)</p>
        </div>
      </div>
    </div>
  );
};

export default StatementPrint;
