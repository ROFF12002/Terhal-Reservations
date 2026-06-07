# ميزة تجميع الغرف المتشابهة

## الوصف
تم إضافة ميزة تجميع الغرف المتشابهة في قسم **حجوزات الموردين** (Supplier Bookings Section).

## المشكلة التي تم حلها
كانت الغرف المتشابهة (نفس النوع والسعر والوجبة والإطلالة) تعرض بشكل منفصل في جدول الحجوزات.

## الحل المطبق
### الملف المعدل
`src/components/SupplierBookings.tsx`

### الدالة المضافة
```typescript
const groupRoomsByType = (rooms: any[]) => {
  const groupedRooms = new Map<string, any>();
  rooms.forEach(room => {
    const key = `${room.type}|${room.pricePerNight}|${room.meal}|${room.view || 'no-view'}`;
    if (groupedRooms.has(key)) {
      const existing = groupedRooms.get(key);
      existing.quantity = (existing.quantity || 1) + 1;
    } else {
      groupedRooms.set(key, { ...room, quantity: 1 });
    }
  });
  return Array.from(groupedRooms.values());
};
```

### معايير التجميع
الغرف يتم تجميعها بناءً على:
- النوع (type) - مثل: مفردة، ثنائية، ثلاثية
- السعر لكل ليلة (pricePerNight)
- نوع الوجبة (meal)
- الإطلالة (view) - أو 'no-view' إذا لم تكن محددة

### موقع الاستخدام
في جدول الحجوزات الرئيسي (السطور 154-160):
```jsx
{groupRoomsByType(b.rooms).map((room, idx) => (
  <div key={idx} className="bg-primary/10 text-primary px-2 py-1 rounded text-xs font-semibold whitespace-nowrap">
    {room.quantity} × {room.type}
  </div>
))}
```

### صيغة العرض
الغرف تعرض بالصيغة: **العدد × النوع**
مثال: "3 × مفردة"، "2 × ثنائية"

## الفوائد
✅ عرض أفضل وأكثر وضوحاً للحجوزات
✅ سهولة قراءة عدد الغرف من كل نوع
✅ واجهة مستخدم نظيفة وأنيقة

## التاريخ
- تم الإضافة: 2026-04-01
- الإصدار: 1.0.0

- Also fixed Receipts filter calculation bug.
