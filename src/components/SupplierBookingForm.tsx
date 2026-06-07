import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SupplierBooking, SupplierBookingHotel, RoomDetail, Supplier } from '@/lib/types';
import { calculateNights, getSuppliers, saveSupplier, getBookings, getSupplierBookings } from '@/lib/storage';
import { format } from 'date-fns';
import { PlusCircle, Trash2, Search, User, Building2, MapPin, BedDouble, FileText, CheckCircle, Copy, Hotel } from 'lucide-react';

interface SupplierBookingFormProps {
  onSave: (booking: SupplierBooking) => void;
  editBooking?: SupplierBooking | null;
}

const roomTypes = ['ثنائي', 'ثلاثي', 'رباعي', 'خماسي', 'فردي'];
const mealOptions = ['R.O', 'B.B', 'H.B', 'F.B'];

const createEmptyRoom = (): RoomDetail => {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return {
    id: crypto.randomUUID(),
    type: 'ثنائي',
    quantity: 1,
    pricePerNight: 0,
    meal: 'R.O',
    checkIn: format(today, 'yyyy-MM-dd'),
    checkOut: format(tomorrow, 'yyyy-MM-dd'),
    view: 'لا يوجد',
  };
};

const createEmptyHotel = (): SupplierBookingHotel => {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return {
    id: crypto.randomUUID(),
    hotelName: '',
    city: '',
    country: '',
    checkIn: format(today, 'yyyy-MM-dd'),
    checkOut: format(tomorrow, 'yyyy-MM-dd'),
    rooms: [createEmptyRoom()],
    netAmount: 0,
    totalAmount: 0,
    paidAmount: 0,
    remainingAmount: 0,
    status: 'pending',
    notes: ''
  };
};

const groupRoomsByType = (expandedRooms: RoomDetail[]): RoomDetail[] => {
  const grouped = new Map<string, RoomDetail>();
  
  expandedRooms.forEach(room => {
    const key = `${room.type}|${room.checkIn}|${room.checkOut}|${room.pricePerNight}|${room.meal}|${room.view}`;
    
    if (grouped.has(key)) {
      const existing = grouped.get(key)!;
      existing.quantity = (existing.quantity || 1) + 1;
    } else {
      grouped.set(key, { ...room, quantity: 1 });
    }
  });
  
  return Array.from(grouped.values());
};

const SupplierBookingForm = ({ onSave, editBooking }: SupplierBookingFormProps) => {
  interface SuggestedHotel {
    id: string; 
    hotelName: string;
    city: string;
    country: string;
    displayName: string;
  }
  
  const [suggestedHotels, setSuggestedHotels] = useState<SuggestedHotel[]>([]);
  const [supplierName, setSupplierName] = useState(editBooking?.supplierName || '');
  const [guestName, setGuestName] = useState(editBooking?.guestName || '');
  const [systemNumber, setSystemNumber] = useState(editBooking?.systemNumber || '');
  
  // Initialize hotels from editBooking or legacy fields or empty
  const [hotels, setHotels] = useState<SupplierBookingHotel[]>(() => {
    if (editBooking?.hotels && editBooking.hotels.length > 0) {
      return editBooking.hotels.map(h => ({
        ...h,
        rooms: h.rooms ? groupRoomsByType(h.rooms) : [createEmptyRoom()]
      }));
    } else if (editBooking) {
        // Legacy conversion
        return [{
            id: crypto.randomUUID(),
            hotelName: editBooking.hotelName || '',
            city: editBooking.city || '',
            country: editBooking.country || '',
            checkIn: editBooking.rooms?.[0]?.checkIn || new Date().toISOString().split('T')[0],
            checkOut: editBooking.rooms?.[0]?.checkOut || new Date(new Date().setDate(new Date().getDate() + 1)).toISOString().split('T')[0],
            rooms: editBooking.rooms ? groupRoomsByType(editBooking.rooms) : [createEmptyRoom()],
            netAmount: editBooking.netAmount || 0,
            totalAmount: editBooking.totalAmount || 0,
            paidAmount: editBooking.paidAmount || 0,
            remainingAmount: editBooking.remainingAmount || 0,
            status: editBooking.status || 'pending',
            notes: editBooking.notes || ''
        }];
    }
    return [createEmptyHotel()];
  });

  const [globalStatus, setGlobalStatus] = useState<'pending'|'confirmed'|'cancelled'>(editBooking?.status || 'pending');
  const [globalNotes, setGlobalNotes] = useState(editBooking?.notes || '');
  
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [searchSupplierTerm, setSearchSupplierTerm] = useState('');
  const [showSupplierDropdown, setShowSupplierDropdown] = useState(false);
  const [customTypeRooms, setCustomTypeRooms] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const hotelsMap = new globalThis.Map<string, SuggestedHotel>();
    [...getBookings(), ...getSupplierBookings()].forEach((b: any) => {
      const hName = b.hotelName?.trim() || '';
      if (hName) {
        const cty = b.city?.trim() || '';
        const ctry = b.country?.trim() || '';
        const key = `${hName}|${cty}|${ctry}`;
        
        if (!hotelsMap.has(key)) {
          let displayName = hName;
          if (cty) displayName += ` - ${cty}`;
          if (ctry) displayName += `، ${ctry}`;
          
          hotelsMap.set(key, { id: key, hotelName: hName, city: cty, country: ctry, displayName });
        }
      }
    });

    setSuggestedHotels(Array.from(hotelsMap.values()));
    setSuppliers(getSuppliers());
  }, []);

  const handleSupplierSelect = (supplier: Supplier) => {
    setSupplierName(supplier.name);
    setShowSupplierDropdown(false);
  };

  const handleResetForm = (e?: React.MouseEvent) => {
    if (e && e.preventDefault) e.preventDefault();
    
    // Fix issue with pointer-events staying locked from standard UI popups
    document.body.style.pointerEvents = 'auto';

    setTimeout(() => {
      const confirmed = window.confirm('هل تريد فعلاً مسح جميع البيانات المدخلة والبدء من جديد؟');
      
      // Force Electron window to regain focus lost to native dialog
      window.focus();
      if (document.body) {
        document.body.style.pointerEvents = 'auto';
        document.body.focus();
      }

      if (confirmed) {
        setSupplierName('');
        setGuestName('');
        setSystemNumber('');
        setHotels([createEmptyHotel()]);
        setGlobalStatus('pending');
        setGlobalNotes('');
        setSearchSupplierTerm('');
        setShowSupplierDropdown(false);
        setCustomTypeRooms({});
      }
    }, 10);
  };

  const calcHotelTotals = (hotel: SupplierBookingHotel) => {
    let net = 0;
    hotel.rooms.forEach(r => {
      const nights = calculateNights(r.checkIn, r.checkOut);
      net += (r.pricePerNight * nights * (Number(r.quantity) || 1));
    });
    const paid = hotel.paidAmount || 0;
    return { netAmount: net, totalAmount: net, paidAmount: paid, remainingAmount: net - paid };
  };

  const updateHotel = (hotelId: string, field: keyof SupplierBookingHotel, value: any) => {
    setHotels(hotels.map(h => {
      if (h.id === hotelId) {
         return { ...h, [field]: value };
      }
      return h;
    }));
  };

  const addHotel = () => setHotels([...hotels, createEmptyHotel()]);
  const removeHotel = (id: string) => setHotels(hotels.filter(h => h.id !== id));
  const copyHotel = (hotel: SupplierBookingHotel) => setHotels([...hotels, { ...hotel, id: crypto.randomUUID() }]);

  const updateRoom = (hotelId: string, roomId: string, field: keyof RoomDetail, value: any) => {
    setHotels(hotels.map(h => {
      if (h.id === hotelId) {
        const newRooms = h.rooms.map(r => r.id === roomId ? { ...r, [field]: value } : r);
        return { ...h, rooms: newRooms };
      }
      return h;
    }));
  };

  const addRoom = (hotelId: string) => {
    setHotels(hotels.map(h => {
      if (h.id === hotelId) {
        return { ...h, rooms: [...h.rooms, createEmptyRoom()] };
      }
      return h;
    }));
  };

  const removeRoom = (hotelId: string, roomId: string) => {
    setHotels(hotels.map(h => {
      if (h.id === hotelId) {
        return { ...h, rooms: h.rooms.filter(r => r.id !== roomId) };
      }
      return h;
    }));
  };

  const globalNetAmount = hotels.reduce((sum, h) => sum + calcHotelTotals(h).netAmount, 0);
  const globalTotalAmount = hotels.reduce((sum, h) => sum + calcHotelTotals(h).totalAmount, 0);
  const globalPaidAmount = hotels.reduce((sum, h) => sum + calcHotelTotals(h).paidAmount, 0);
  const globalRemainingAmount = globalNetAmount - globalPaidAmount;

  const handleSave = () => {
    if (!supplierName || !systemNumber) {
        alert('الرجاء تعبئة الحقول الإلزامية (رقم الحجز في النظام، اسم المكتب)');
        return;
    }

    if (hotels.length === 0) {
        alert('يجب إضافة فندق واحد على الأقل');
        return;
    }

    let supplierId = '';
    const existingSupplier = suppliers.find(s => s.name === supplierName);
    if (!existingSupplier) {
      const newSupplier: Supplier = {
        id: crypto.randomUUID(),
        name: supplierName,
        phone: '',
      };
      saveSupplier(newSupplier);
      supplierId = newSupplier.id;
    } else {
      supplierId = existingSupplier.id;
    }

    const expandedHotels = hotels.map(h => {
        let hTotal = calcHotelTotals(h);
        
        let expandedRooms: RoomDetail[] = [];
        h.rooms.forEach(r => {
            const qty = Number(r.quantity) || 1;
            for (let i = 0; i < qty; i++) {
                expandedRooms.push({
                    ...r,
                    id: crypto.randomUUID(),
                    quantity: 1
                });
            }
        });
        
        return {
            ...h,
            netAmount: hTotal.netAmount,
            totalAmount: hTotal.totalAmount,
            paidAmount: hTotal.paidAmount,
            remainingAmount: hTotal.remainingAmount,
            rooms: expandedRooms
        };
    });

    const bookingToSave: SupplierBooking = {
      id: editBooking?.id || crypto.randomUUID(),
      systemNumber,
      supplierId,
      supplierName,
      guestName,
      hotels: expandedHotels,
      netAmount: globalNetAmount,
      totalAmount: globalTotalAmount,
      paidAmount: globalPaidAmount,
      remainingAmount: globalRemainingAmount,
      status: globalStatus,
      notes: globalNotes,
      createdAt: editBooking?.createdAt || new Date().toISOString()
    };

    onSave(bookingToSave);
  };

  return (
    <Card className="shadow-lg border-2 dark:border-slate-800">
      <CardHeader className="bg-gradient-to-l from-emerald-50 to-teal-50 dark:from-emerald-950/20 dark:to-teal-950/20 border-b dark:border-slate-800 pb-6">
        <CardTitle className="flex items-center gap-2 text-2xl text-emerald-800 dark:text-emerald-400">
          <Building2 className="h-6 w-6" />
          {editBooking ? 'تعديل حجز مورد/وكيل' : 'إضافة حجز مورد/وكيل جديد'}
        </CardTitle>
      </CardHeader>
      
      <CardContent className="p-6 space-y-8">
        {/* Main Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4">
          <div className="space-y-2 relative">
            <label className="text-sm font-semibold flex items-center gap-2 dark:text-gray-200">
              <FileText className="h-4 w-4 text-emerald-600 dark:text-emerald-400"/> رقم الحجز في النظام <span className="text-red-500">*</span>
            </label>
            <Input 
              value={systemNumber}
              onChange={(e) => setSystemNumber(e.target.value)}
              placeholder="رقم الحجز"
              className="border-emerald-200 focus:border-emerald-500 dark:border-slate-700 dark:focus:border-emerald-400"
            />
          </div>

          <div className="space-y-2 relative">
            <label className="text-sm font-semibold flex items-center gap-2 dark:text-gray-200">
              <User className="h-4 w-4 text-emerald-600 dark:text-emerald-400"/> اسم المكتب <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2 relative">
              <Input
                value={searchSupplierTerm || supplierName}
                onChange={(e) => {
                  setSearchSupplierTerm(e.target.value);
                  setSupplierName(e.target.value);
                  setShowSupplierDropdown(true);
                }}
                onFocus={() => setShowSupplierDropdown(true)}
                placeholder="اسم المكتب"
                className="border-emerald-200 focus:border-emerald-500 dark:border-slate-700 dark:focus:border-emerald-400"
              />
            </div>
            {showSupplierDropdown && suppliers.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-md shadow-lg max-h-48 overflow-auto">
                {suppliers.filter(s => s.name.includes(searchSupplierTerm)).map(supplier => (
                  <div
                    key={supplier.id}
                    className="p-2 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 cursor-pointer text-sm dark:text-gray-200"
                    onClick={() => handleSupplierSelect(supplier)}
                  >
                    {supplier.name}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold flex items-center gap-2 dark:text-gray-200">
              <User className="h-4 w-4 text-emerald-600 dark:text-emerald-400"/> اسم مندوب المكتب (اختياري)
            </label>
            <Input 
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="اسم مندوب المكتب"
              className="border-emerald-200 focus:border-emerald-500 dark:border-slate-700 dark:focus:border-emerald-400"
            />
          </div>
        </div>

        {/* Hotels Mapping */}
        <div className="space-y-6 border-t dark:border-slate-800 pt-6">
          <div className="flex justify-between items-center mb-4">
               <div className="flex items-center gap-2">
                   <Hotel className="h-6 w-6 text-indigo-500"/>
                   <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">الفنادق</h3>
               </div>
               <Button onClick={addHotel} variant="outline" className="text-indigo-600 border-indigo-200 hover:bg-indigo-50 dark:text-indigo-400 dark:border-indigo-800 dark:hover:bg-indigo-950/50">
                   <PlusCircle className="w-4 h-4 ml-2" /> إدراج فندق
               </Button>
          </div>
          
          {hotels.map((hotel, hIndex) => {
              const hTotals = calcHotelTotals(hotel);
              return (
                <Card key={hotel.id} className="border border-indigo-100 dark:border-indigo-900/50 shadow-sm relative mb-6">
                    <div className="absolute top-2 left-2 flex gap-2">
                        <Button variant="ghost" size="icon" onClick={() => copyHotel(hotel)} className="text-blue-500 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/30 dark:hover:text-blue-400" title="نسخ الفندق">
                            <Copy className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => removeHotel(hotel.id)} className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/30 dark:hover:text-red-400" title="حذف الفندق">
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>

                    <CardHeader className="bg-indigo-50/50 dark:bg-indigo-950/20 pb-4 pt-4 px-4 border-b border-indigo-50 dark:border-indigo-900/50">
                        <CardTitle className="text-lg text-indigo-800 dark:text-indigo-300">تفاصيل الفندق {hIndex + 1}</CardTitle>
                    </CardHeader>

                    <CardContent className="space-y-6 pt-4 px-4 pb-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold flex items-center gap-2 dark:text-gray-200">الفندق</label>
                                <Input 
                                    value={hotel.hotelName}
                                    onChange={(e) => updateHotel(hotel.id, 'hotelName', e.target.value)}
                                    placeholder="اسم الفندق"
                                    list={"suggested-hotels-" + hIndex}
                                />
                                <datalist id={"suggested-hotels-" + hIndex}>
                                  {suggestedHotels.map(sh => (
                                    <option key={sh.id} value={sh.hotelName}>{sh.displayName}</option>
                                  ))}
                                </datalist>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-semibold flex items-center gap-2 dark:text-gray-200">المدينة</label>
                                <Input 
                                    value={hotel.city}
                                    onChange={(e) => updateHotel(hotel.id, 'city', e.target.value)}
                                    placeholder="المدينة"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-semibold flex items-center gap-2 dark:text-gray-200">الدولة</label>
                                <Input 
                                    value={hotel.country}
                                    onChange={(e) => updateHotel(hotel.id, 'country', e.target.value)}
                                    placeholder="الدولة"
                                />
                            </div>
                        </div>

                        {/* Rooms Mapping */}
                        <div className="space-y-4 border p-4 rounded-xl bg-gray-50/50 dark:bg-slate-900/50 dark:border-slate-800 shadow-inner">
                            <div className="flex justify-between items-center mb-2">
                                <h4 className="font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-2">
                                    <BedDouble className="w-5 h-5 text-emerald-500" />
                                    الغرف للحجز الفندقي
                                </h4>
                                <Button onClick={() => addRoom(hotel.id)} variant="outline" size="sm" className="text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:text-emerald-400 dark:border-emerald-800/50 dark:hover:bg-emerald-950/30">
                                    <PlusCircle className="w-4 h-4 ml-1" /> إضافة غرفة
                                </Button>
                            </div>
                            
                            {hotel.rooms.map((room, rIndex) => (
                                <div key={room.id} className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-8 gap-4 items-end bg-white dark:bg-slate-950 p-4 rounded-lg border border-gray-100 dark:border-slate-800 shadow-sm relative group pr-2 pl-12 lg:pr-4 lg:pl-12">
                                    <div className="absolute left-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Button variant="ghost" size="icon" onClick={() => removeRoom(hotel.id, room.id)} className="text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 h-8 w-8">
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                    <div className="md:col-span-2 lg:col-span-2 space-y-1.5">
                                        <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">تاريخ الدخول</label>
                                        <DatePicker
                                            value={room.checkIn}
                                            onChange={(date) => updateRoom(hotel.id, room.id, 'checkIn', date || room.checkIn)}
                                            className="w-full text-right font-mono flex-row-reverse justify-end"
                                        />
                                    </div>
                                    <div className="md:col-span-2 lg:col-span-2 space-y-1.5">
                                        <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">تاريخ الخروج</label>
                                        <DatePicker
                                            value={room.checkOut}
                                            onChange={(date) => updateRoom(hotel.id, room.id, 'checkOut', date || room.checkOut)}
                                            className="w-full text-right font-mono flex-row-reverse justify-end"
                                        />
                                    </div>
                                    <div className="lg:col-span-1 space-y-1.5 z-10 lg:z-auto">
                                        <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">نوع الغرفة</label>
                                        {customTypeRooms[room.id] ? (
                                        <Input
                                            value={room.type}
                                            onChange={(e) => updateRoom(hotel.id, room.id, 'type', e.target.value)}
                                            placeholder="أدخل النوع"
                                        />
                                        ) : (
                                        <Select value={room.type} onValueChange={(val) => {
                                            if (val === 'custom') {
                                                setCustomTypeRooms({ ...customTypeRooms, [room.id]: true });
                                                updateRoom(hotel.id, room.id, 'type', '');
                                            } else {
                                                updateRoom(hotel.id, room.id, 'type', val);
                                            }
                                        }}>
                                            <SelectTrigger>
                                            <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                            {roomTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                                            <SelectItem value="custom">نوع آخر...</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        )}
                                    </div>

                                    <div className="lg:col-span-1 space-y-1.5 z-10 lg:z-auto">
                                        <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">العدد</label>
                                        <Input
                                            type="number"
                                            value={room.quantity || 1}
                                            onChange={(e) => updateRoom(hotel.id, room.id, 'quantity', parseInt(e.target.value) || 1)}
                                            min="1"
                                        />
                                    </div>
                                    <div className="lg:col-span-1 space-y-1.5 z-10 lg:z-auto">
                                        <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">السعر</label>
                                        <Input
                                            type="number"
                                            value={room.pricePerNight}
                                            onChange={(e) => updateRoom(hotel.id, room.id, 'pricePerNight', parseFloat(e.target.value) || 0)}
                                            min="0"
                                        />
                                    </div>
                                    <div className="lg:col-span-1 space-y-1.5 z-10 lg:z-auto">
                                        <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">الوجبة</label>
                                        <Select value={room.meal} onValueChange={(val) => updateRoom(hotel.id, room.id, 'meal', val)}>
                                            <SelectTrigger><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                            {mealOptions.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Hotel Finance */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 rounded-xl items-end relative">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold flex items-center gap-2 dark:text-gray-200">المدفوع لهذا الفندق</label>
                                <Input 
                                    type="number"
                                    value={hotel.paidAmount || 0}
                                    onChange={(e) => updateHotel(hotel.id, 'paidAmount', parseFloat(e.target.value) || 0)}
                                    min="0"
                                />
                            </div>
                            <div className="md:col-span-3 flex gap-4 text-sm font-semibold px-2 items-center text-indigo-900 dark:text-indigo-300 justify-end pt-6">
                                <div>إجمالي الفندق: <span className="text-lg">{hTotals.netAmount.toFixed(2)}</span> ريال</div>
                                <div>المتبقي للفندق: <span className="text-lg text-red-600 dark:text-red-400">{hTotals.remainingAmount.toFixed(2)}</span> ريال</div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
              );
          })}
        </div>

        {/* Global Summary & Save */}
        <div className="border-t dark:border-slate-800 pt-6">
            <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2 mb-4">
               الخلاصة والإجمالي
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="space-y-2">
                    <label className="text-sm font-semibold flex items-center gap-2 dark:text-gray-200">الحالة العامة</label>
                    <Select value={globalStatus} onValueChange={(v: any) => setGlobalStatus(v)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="pending">معلق</SelectItem>
                            <SelectItem value="confirmed">مؤكد</SelectItem>
                            <SelectItem value="cancelled">ملغي</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="md:col-span-2 space-y-2">
                    <label className="text-sm font-semibold flex items-center gap-2 dark:text-gray-200">ملاحظات عامة</label>
                    <Input 
                        value={globalNotes}
                        onChange={(e) => setGlobalNotes(e.target.value)}
                        placeholder="أية ملاحظات..."
                    />
                </div>
            </div>

            <div className="bg-emerald-50 dark:bg-emerald-950/20 rounded-xl p-4 sm:p-6 mb-6 border dark:border-emerald-900/50">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">الإجمالي العام</p>
                        <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">{globalNetAmount.toFixed(2)}</p>
                    </div>
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">صافي الحجز</p>
                        <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">{globalTotalAmount.toFixed(2)}</p>
                    </div>
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">المدفوع للمورد</p>
                        <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{globalPaidAmount.toFixed(2)}</p>
                    </div>
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">المتبقي للمورد</p>
                        <p className="text-2xl font-bold text-red-600 dark:text-red-400">{globalRemainingAmount.toFixed(2)}</p>
                    </div>
                </div>
            </div>

            <div className="flex gap-3 justify-end pt-4">
                {!editBooking && (
                  <Button 
                    type="button"
                    onClick={handleResetForm}
                    variant="outline"
                    className="h-12 px-8 text-lg font-bold text-red-600 border-red-300 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                  >
                    إعادة تعيين
                  </Button>
                )}
                <Button onClick={handleSave} className="bg-emerald-600 hover:bg-emerald-700 text-white min-w-[200px] h-12 text-lg shadow-lg">
                    <CheckCircle className="w-5 h-5 ml-2" />
                    حفظ الحجز
                </Button>
            </div>
        </div>

      </CardContent>
    </Card>
  );
};

export default SupplierBookingForm;
