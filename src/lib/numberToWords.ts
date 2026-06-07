const ones = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
const teens = ['عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
const tens = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
const hundreds = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];

function convertGroup(n: number): string {
  if (n === 0) return '';
  if (n < 10) return ones[n];
  if (n < 20) return teens[n - 10];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const o = n % 10;
    return o ? `${ones[o]} و${tens[t]}` : tens[t];
  }
  const h = Math.floor(n / 100);
  const rem = n % 100;
  return rem ? `${hundreds[h]} و${convertGroup(rem)}` : hundreds[h];
}

export function numberToArabicWords(num: number): string {
  if (num === 0) return 'صفر';
  const intPart = Math.floor(num);
  const parts: string[] = [];

  if (intPart >= 1000000) {
    const m = Math.floor(intPart / 1000000);
    parts.push(m === 1 ? 'مليون' : m === 2 ? 'مليونان' : `${convertGroup(m)} ملايين`);
  }
  const afterMillion = intPart % 1000000;
  if (afterMillion >= 1000) {
    const t = Math.floor(afterMillion / 1000);
    parts.push(t === 1 ? 'ألف' : t === 2 ? 'ألفان' : `${convertGroup(t)} آلاف`);
  }
  const afterThousand = afterMillion % 1000;
  if (afterThousand > 0) {
    parts.push(convertGroup(afterThousand));
  }

  return parts.join(' و') + ' ريال سعودي';
}

const onesEn = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
const teensEn = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const tensEn = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function convertGroupEn(n: number): string {
  if (n === 0) return '';
  if (n < 10) return onesEn[n];
  if (n < 20) return teensEn[n - 10];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const o = n % 10;
    return o ? `${tensEn[t]}-${onesEn[o]}` : tensEn[t];
  }
  const h = Math.floor(n / 100);
  const rem = n % 100;
  return rem ? `${onesEn[h]} Hundred ${convertGroupEn(rem)}` : `${onesEn[h]} Hundred`;
}

export function numberToEnglishWords(num: number): string {
  if (num === 0) return 'Zero';
  const intPart = Math.floor(num);
  const parts: string[] = [];

  if (intPart >= 1000000) {
    parts.push(`${convertGroupEn(Math.floor(intPart / 1000000))} Million`);
  }
  const afterMillion = intPart % 1000000;
  if (afterMillion >= 1000) {
    parts.push(`${convertGroupEn(Math.floor(afterMillion / 1000))} Thousand`);
  }
  const afterThousand = afterMillion % 1000;
  if (afterThousand > 0) {
    parts.push(convertGroupEn(afterThousand));
  }

  return parts.join(' ') + ' SAR';
}
