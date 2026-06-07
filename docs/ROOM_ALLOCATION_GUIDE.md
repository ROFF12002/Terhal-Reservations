# دليل نظام إدارة الغرف المتكامل 🏨

## نظرة عامة

تم تطوير نظام متكامل لإدارة الغرف من حجوزات الموردين مع إمكانية:
- اختيار الفندق من حجوزات الموردين بسهولة
- عرض الغرف المتاحة والمستخدمة
- تتبع الغرف تلقائياً
- إحصائيات مفصلة عن استخدام الغرف

---

## المكونات الجديدة

### 1️⃣ **RoomInventoryPanel.tsx**

**الموقع:** `src/components/RoomInventoryPanel.tsx`

**الوظيفة:** عرض سجل متكامل للغرف المتاحة من كل مورد على لوحة التحكم

**المميزات:**
- 📊 عرض إجمالي الغرف والمتاح والمستخدم لكل فندق
- 📈 نسبة الاستخدام الكلي والنسبية لكل نوع غرفة
- 🎨 مؤشرات بصرية واضحة (أخضر = متاح، برتقالي = محدود، أحمر = مستنفذ)
- 🔍 بيانات مقسمة حسب:
  - اسم الفندق
  - اسم المورد
  - المدينة والدولة
  - نوع الغرفة

**مثال الاستخدام:**
```tsx
import { RoomInventoryPanel } from '@/components/RoomInventoryPanel';

// في Dashboard:
<RoomInventoryPanel />
```

---

### 2️⃣ **HotelSelectionDialog.tsx** (محدّث)

**الموقع:** `src/components/HotelSelectionDialog.tsx`

**التحديثات الجديدة:**
- ✨ عرض الغرف المتاح/الإجمالي لكل نوع
- ✨ حساب نسبة الاستخدام الفوري
- ✨ مؤشرات تحذيرية عند نقص الغرف

**استخدام الدالة:**
```tsx
<HotelSelectionDialog
  open={showDialog}
  onOpenChange={setShowDialog}
  onSelect={(hotel) => {
    setHotelName(hotel.hotelName);
    setCity(hotel.city);
    setCountry(hotel.country);
    // تم حفظ معلومات المورد تلقائياً
  }}
/>
```

---

### 3️⃣ **AvailableRoomsDisplay.tsx**

**الموقع:** `src/components/AvailableRoomsDisplay.tsx`

**الوظيفة:** عرض تفصيلي للغرف المتاحة عند اختيار فندق من المورد

**المميزات:**
- 🛏️ إحصائيات مفصلة لكل نوع غرفة
- 📊 شريط تقدم يوضح نسبة الاستخدام
- ⚠️ تحذيرات واضحة عند نقص الغرف
- 💡 نصائح توجيهية بناءً على الحالة

**مثال الاستخدام:**
```tsx
import { AvailableRoomsDisplay } from '@/components/AvailableRoomsDisplay';

{selectedSupplierHotel && hotelName && (
  <AvailableRoomsDisplay
    supplierId={selectedSupplierHotel.supplierId}
    hotelName={hotelName}
    supplierName={selectedSupplierHotel.supplierName}
    city={city}
    country={country}
  />
)}
```

---

### 4️⃣ **roomDeductionHelper.ts**

**الموقع:** `src/lib/roomDeductionHelper.ts`

**الدوال الرئيسية:**

#### أ) **getAvailableRoomsCount()**
```typescript
const count = getAvailableRoomsCount(
  supplierId: string,
  hotelName: string,
  roomType: string
): number;
```
يرجع عدد الغرف المتاحة من نوع معين لمورد وفندق معين

#### ب) **getRoomTypeUtilization()**
```typescript
const utilization = getRoomTypeUtilization(
  supplierId: string,
  hotelName: string
): Array<{
  type: string;
  total: number;
  used: number;
  available: number;
  utilization: number;
  status: 'available' | 'limited' | 'full';
}>;
```
تفاصيل الاستخدام لكل نوع غرفة

#### ج) **getSupplierHotelUtilization()**
```typescript
const stats = getSupplierHotelUtilization(
  supplierId: string,
  hotelName: string
): {
  totalRooms: number;
  usedRooms: number;
  availableRooms: number;
  utilization: number;
  status: 'available' | 'limited' | 'full';
};
```
إحصائيات شاملة للفندق

#### د) **validateRoomAvailability()**
```typescript
const validation = validateRoomAvailability(
  supplierId: string,
  hotelName: string,
  roomType: string,
  requestedQuantity: number
): {
  available: boolean;
  availableCount: number;
  message: string;
};
```
التحقق من توافر الكمية المطلوبة

#### هـ) **createRoomAllocation()**
```typescript
const allocation = createRoomAllocation(
  supplierId,
  supplierBookingId,
  supplierName,
  hotelName,
  roomType,
  quantity,
  city,
  country,
  checkInDate,
  checkOutDate,
  guestBookingId,
  guestName
): Omit<RoomAllocationRecord, 'id' | 'timestamp'>;
```
إنشاء سجل تخصيص جديد

#### و) **addRoomAllocationRecord()**
```typescript
addRoomAllocationRecord(allocation);
```
حفظ التخصيص في بيانات التطبيق

---

## سير العمل

### خطوة 1: اختيار الفندق من المورد
```
نموذج الحجز
    ↓
[زر اختيار من الموردين]
    ↓
HotelSelectionDialog (عرض الفنادق المتاحة)
    ↓
اختيار الفندق
    ↓
تعبئة تلقائية: hotelName, city, country, supplierId
```

### خطوة 2: عرض الغرف المتاحة
```
عند اختيار الفندق
    ↓
AvailableRoomsDisplay يظهر
    ↓
يعرض:
  - إجمالي الغرف من المورد
  - الغرف المستخدمة (المخصصة)
  - الغرف المتاحة
  - نسبة الاستخدام
  - تفاصيل كل نوع غرفة
    ↓
المستخدم يختار الغرف المطلوبة
```

### خطوة 3: تسجيل التخصيص
```
عند حفظ الحجز
    ↓
تتم مقارنة الغرف المختارة
    ↓
إنشاء سجل تخصيص
    ↓
ربط بين:
  - حجز العميل
  - حجز المورد
  - الفندق
  - نوع الغرفة
  - الكمية
    ↓
حفظ في RoomAllocationsLog
```

### خطوة 4: المراقبة والإحصائيات
```
Dashboard
    ↓
RoomInventoryPanel
    ↓
عرض جميع الفنادق والموردين
    ↓
إحصائيات:
  - استخدام الغرف الكلي
  - نسبة الاستخدام
  - الغرف المتاحة بالتفصيل
```

---

## أمثلة عملية

### مثال 1: عرض الغرف المتاحة
```typescript
import { getSupplierHotelUtilization } from '@/lib/roomDeductionHelper';

const stats = getSupplierHotelUtilization('supplier-123', 'فندق الرياض');

console.log(`
  إجمالي الغرف: ${stats.totalRooms}
  الغرف المتاحة: ${stats.availableRooms}
  نسبة الاستخدام: ${stats.utilization.toFixed(1)}%
  الحالة: ${stats.status}
`);
```

### مثال 2: التحقق من توافر الغرف
```typescript
import { validateRoomAvailability } from '@/lib/roomDeductionHelper';

const validation = validateRoomAvailability(
  'supplier-123',
  'فندق الرياض',
  'ثنائي',
  3 // عدد الغرف المطلوب
);

if (validation.available) {
  console.log(validation.message); // متاح: 5 من 8 غرف...
} else {
  console.log('تحذير: ' + validation.message); // غير متاح...
}
```

### مثال 3: إضافة تخصيص غرف
```typescript
import {
  createRoomAllocation,
  addRoomAllocationRecord
} from '@/lib/roomDeductionHelper';

const allocation = createRoomAllocation(
  'supplier-123',
  'supplier-booking-456',
  'مورد السياحة',
  'فندق الرياض',
  'ثنائي',
  2,
  'الرياض',
  'السعودية',
  '2024-01-15',
  '2024-01-20',
  'guest-booking-789',
  'أحمد محمد'
);

addRoomAllocationRecord(allocation);
```

---

## المؤشرات البصرية

### ألوان الحالة:

```
🟢 أخضر = متاح بكفاية
  - الاستخدام < 75%
  - الغرف المتاحة > 2

🟠 برتقالي = محدود
  - الاستخدام 75% - 99%
  - الغرف المتاحة = 1-2

🔴 أحمر = مستنفذ
  - الاستخدام >= 100%
  - لا توجد غرف متاحة
```

### الرسائل التوجيهية:

```
✅ يمكنك اختيار الغرف المتاحة من هذا الفندق
⚠️ كمية محدودة جداً
❌ جميع الغرف مستخدمة - اختر فندق آخر
```

---

## نصائح الاستخدام

### ✅ أفضل الممارسات:

1. **اختر الفندق من الموردين أولاً**
   - يقلل الأخطاء اليدوية
   - يملأ البيانات تلقائياً
   - يعرض الغرف المتاحة فوراً

2. **راقب نسبة الاستخدام**
   - اختر فنادق لديها غرف متاحة
   - تجنب الفنادق المكتفية

3. **استخدم الإحصائيات**
   - ابدأ كل يوم بمراجعة لوحة التحكم
   - تابع الغرف المتاحة بسهولة
   - توقع نقص الغرف مسبقاً

### ❌ تجنب:

1. عدم التحقق من توافر الغرف قبل الحجز
2. إدخال بيانات الفندق يدوياً عند توفره عند مورد
3. عدم مراقبة الغرف المستنفذة

---

## استكشاف الأخطاء

### مشكلة: لا تظهر الفنادق في الحوار

**الحل:**
- تحقق من وجود حجوزات موردين منشأة
- تأكد من أن الحجوزات لم تُحذف
- الحالة يجب ألا تكون "ملغي"

### مشكلة: الغرف المتاحة غير صحيحة

**الحل:**
- اضحك متصفحك وأعد تحميل الصفحة
- تحقق من سجل التخصيصات
- ابحث عن الأخطاء في وحدة التحكم

### مشكلة: الإحصائيات لا تتحدث

**الحل:**
- أضف حجز جديد لتةفعيل التحديث
- امسح بيانات localStorage (آخر الحل)
- انقل صفحة الموردين ثم عد للصفحة الرئيسية

---

## الملفات ذات العلاقة

```
src/
├── components/
│   ├── BookingForm.tsx          ✏️ (معدل)
│   ├── HotelSelectionDialog.tsx ✏️ (معدل)
│   ├── AvailableRoomsDisplay.tsx ✨ (جديد)
│   ├── RoomInventoryPanel.tsx    ✨ (جديد)
│   └── Dashboard.tsx              ✏️ (معدل)
└── lib/
    ├── storage.ts (RoomAllocationRecord موجود)
    └── roomDeductionHelper.ts    ✨ (جديد)
```

---

## الإصدار والتاريخ

- **الإصدار:** 1.0.0
- **التاريخ:** 2024
- **الحالة:** ✅ جاهز للإنتاج

---

## الدعم

للمساعدة أو الإبلاغ عن مشاكل، يرجى مراجعة:
- تسجيلات الأخطاء في وحدة التحكم
- سجل التدقيق في لوحة التحكم
- ملف السجل التفصيلي

---

**تم تطوير هذا النظام لتسهيل إدارة الغرف وتقليل الأخطاء اليدوية! 🎉**
