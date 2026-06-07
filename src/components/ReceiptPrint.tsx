import { Receipt, CompanySettings, PrintLanguage } from '@/lib/types';
import { numberToArabicWords, numberToEnglishWords } from '@/lib/numberToWords';
import terhalLogo from '@/assets/terhal-logo.png';

interface ReceiptPrintProps {
  receipt: Receipt;
  language: PrintLanguage;
  settings: CompanySettings;
}

const ReceiptPrint = ({ receipt, language, settings }: ReceiptPrintProps) => {
  const isAr = language === 'ar';
  const dir = isAr ? 'rtl' : 'ltr';

  return (
    <div dir={dir} className="bg-white text-black p-8 max-w-[600px] mx-auto text-sm" style={{ fontFamily: "'Cairo', sans-serif" }}>
      {/* Header */}
      <div className="flex items-center justify-between border-b-2 border-[#b8860b] pb-4 mb-6">
        <div className="flex items-center gap-3">
          {settings.logoUrl && <img src={settings.logoUrl} alt="TERHAL" className="w-14 h-14 object-contain" />}
          <div>
            <h1 className="text-lg font-bold text-[#1a2744]">{settings.companyName}</h1>
            <p className="text-xs text-gray-500">{settings.companyNameEn}</p>
            {settings.companyEmail && (
              <p className="text-xs text-gray-600 mt-1">📧 {settings.companyEmail}</p>
            )}
          </div>
        </div>
        <div className={`text-${isAr ? 'left' : 'right'} flex flex-col items-${isAr ? 'start' : 'end'}`}>
          <p className="text-lg font-bold text-[#b8860b] mb-2">
            {isAr ? 'سند قبض' : 'Receipt Voucher'}
          </p>
          <div className="bg-[#f8f9fa] border border-[#1a2744] rounded px-3 py-1 inline-block">
            <p className="text-xs text-gray-500 mb-0.5">{isAr ? 'رقم الحجز :' : 'Booking No :'}</p>
            <p className="font-mono font-bold text-base text-[#1a2744]">{receipt.bookingSystemNumber || receipt.receiptNumber}</p>
          </div>
        </div>
      </div>

      {/* Details */}
      <div className="space-y-4 mb-4">
        <div className="grid grid-cols-3 gap-4">
          <div className="border rounded p-3">
            <p className="text-xs text-gray-500 mb-1">{isAr ? 'التاريخ' : 'Date'}</p>
            <p className="font-semibold">{receipt.date}</p>
          </div>
          <div className="border rounded p-3">
            <p className="text-xs text-gray-500 mb-1">{isAr ? 'طريقة الدفع' : 'Payment Method'}</p>
            <p className="font-semibold">{isAr ? (receipt.paymentMethod === 'cash' ? 'نقدي' : 'تحويل بنكي') : (receipt.paymentMethod === 'cash' ? 'Cash' : 'Bank Transfer')}</p>
          </div>
          <div className="border rounded p-3">
            <p className="text-xs text-gray-500 mb-1">{isAr ? 'المبلغ' : 'Amount'}</p>
            <p className="font-bold text-[#b8860b] text-lg">{receipt.amount.toLocaleString()} SAR</p>
          </div>
        </div>

        <div className="border rounded p-3">
          <p className="text-xs text-gray-500 mb-1">{isAr ? 'استلمنا من السيد/ السادة:' : 'Received From (Mr./Ms.):'}</p>
          <p className="font-semibold text-lg">{receipt.receivedFrom}</p>       
        </div>

        <div className="border rounded p-3">
          <p className="text-xs text-gray-500 mb-1">{isAr ? 'مبلغ وقدره' : 'Amount in Words'}</p>
          <p className="font-medium">{isAr ? numberToArabicWords(receipt.amount) : numberToEnglishWords(receipt.amount)}</p>
        </div>

        {receipt.notes && (
          <div className="border rounded p-3">
            <p className="text-xs text-gray-500 mb-1">{isAr ? 'ملاحظات' : 'Remarks'}</p>
            <p>{receipt.notes}</p>
          </div>
        )}
      </div>

      {/* Signatures */}
      <div className="mt-16 flex justify-between px-10 text-center">
        <div>
          <p className="font-bold text-[#1a2744] mb-1">{isAr ? 'المستلم' : 'Receiver'}</p>
          {isAr && <p className="font-bold text-[#1a2744] mb-2 font-mono" dir="ltr">Receiver</p>}
          <div className="w-32 border-b border-dashed border-gray-400"></div>
        </div>
        <div>
          <p className="font-bold text-[#1a2744] mb-1">{isAr ? 'التوقيع' : 'Signature'}</p>
          {isAr && <p className="font-bold text-[#1a2744] mb-2 font-mono" dir="ltr">Signature</p>}
          <div className="w-32 border-b border-dashed border-gray-400"></div>
        </div>
      </div>

    </div>
  );
};

export default ReceiptPrint;
