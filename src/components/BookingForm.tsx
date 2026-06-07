import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Booking, RoomDetail, Client } from '@/lib/types';
import { generateBookingNumber, calculateNights, getClients, saveClient, getBookings, getSupplierBookings, getBookingDraft, saveBookingDraft, clearBookingDraft, getSettings } from '@/lib/storage';
import { toast } from 'sonner';
import { PlusCircle, Trash2, Search, User, Phone, Mail, Building2, MapPin, Hotel, Calendar, BedDouble, FileText, CheckCircle, CreditCard, Map, Percent } from 'lucide-react';
import { HotelSelectionDialog } from './HotelSelectionDialog';
import { AvailableRoomsDisplay } from './AvailableRoomsDisplay';
import { getRoomTypeUtilization } from '@/lib/roomDeductionHelper';

interface BookingFormProps {
  onSave: (booking: Booking) => void;
  editBooking?: Booking | null;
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
    checkIn: today.toISOString().split('T')[0],
    checkOut: tomorrow.toISOString().split('T')[0],
    view: 'لا يوجد',
  };
};

const BookingForm = ({ onSave, editBooking }: BookingFormProps) => {
  interface SuggestedHotel {
    id: string; 
    hotelName: string;
    city: string;
    country: string;
    displayName: string;
    suppliers: string[];
  }
  const [suggestedHotels, setSuggestedHotels] = useState<SuggestedHotel[]>([]);
  const [customSystemNumber, setCustomSystemNumber] = useState(editBooking?.systemNumber || '');
  const [guestName, setGuestName] = useState(editBooking?.guestName || '');
  const [clientName, setClientName] = useState(editBooking?.clientName || '');
  const [printClientName, setPrintClientName] = useState(editBooking?.printClientName ?? false);
  const [mobile, setMobile] = useState(editBooking?.mobile || '');
  const [email, setEmail] = useState(editBooking?.email || '');
  const [clientType, setClientType] = useState<Client['type']>('individual');
  const [hotelName, setHotelName] = useState(editBooking?.hotelName || '');
  const [city, setCity] = useState(editBooking?.city || '');
  const [country, setCountry] = useState(editBooking?.country || '');
  const today = new Date().toISOString().split('T')[0];
  const [confirmationDate, setConfirmationDate] = useState(editBooking?.confirmationDate || today);
  const taxRate = getSettings().taxRate !== undefined ? getSettings().taxRate : 15;
      const [rooms, setRooms] = useState<RoomDetail[]>(editBooking?.rooms || []);
  const [customTypeRooms, setCustomTypeRooms] = useState<Record<string, boolean>>({});
  const [depositPercentage, setDepositPercentage] = useState<number>(editBooking?.depositPercentage || 30);
  const [paidAmount, setPaidAmount] = useState(editBooking?.paidAmount || 0);   
  const [depositReceived, setDepositReceived] = useState(editBooking?.status === 'confirmed' || editBooking?.status === 'deposit_confirmed');
  const [includeVat, setIncludeVat] = useState(editBooking ? (editBooking.vatAmount || 0) > 0 : false);
  const [clients, setClients] = useState<Client[]>([]);
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [showHotelDropdown, setShowHotelDropdown] = useState(false);
  const [showHotelSelectionDialog, setShowHotelSelectionDialog] = useState(false);
  const [selectedSupplierHotel, setSelectedSupplierHotel] = useState<{supplierId: string, supplierName: string} | null>(null);

  // الخيارات المحسوبة للغرف إذا تم اختيار فندق من مورد
  const supplierRoomOptions = useMemo(() => {
    if (!selectedSupplierHotel || !hotelName) return [];
    const baseOptions = getRoomTypeUtilization(selectedSupplierHotel.supplierId, hotelName);
    
    // نطرح الغرف المضافة حالياً في الفورم (غير الخارجية) من المتاح
    return baseOptions.map(opt => {
      const currentCount = rooms.filter(r => !r.isExternal && r.type === opt.type).length;
      const initialCount = (editBooking?.rooms || []).filter(r => !r.isExternal && r.type === opt.type).length;
      const addedCount = currentCount - initialCount;
      return {
        ...opt,
        available: Math.max(0, opt.available - addedCount)
      };
    });
  }, [selectedSupplierHotel, hotelName, rooms, editBooking]);
  
  // Load Draft
  useEffect(() => {
    if (!editBooking) {
      const draft = getBookingDraft();
      if (draft && Object.keys(draft).length > 0) {
        if (draft.guestName) setGuestName(draft.guestName);
        if (draft.clientName) setClientName(draft.clientName);
        if (typeof draft.printClientName === 'boolean') setPrintClientName(draft.printClientName);
        if (draft.mobile) setMobile(draft.mobile);
        if (draft.email) setEmail(draft.email);
        if (draft.hotelName) setHotelName(draft.hotelName);
        if (draft.city) setCity(draft.city);
        if (draft.country) setCountry(draft.country);
        if (draft.rooms && draft.rooms.length > 0) setRooms(draft.rooms);
        if (draft.depositPercentage !== undefined) setDepositPercentage(draft.depositPercentage);
        if (draft.paidAmount !== undefined) setPaidAmount(draft.paidAmount);
      }
    }
  }, [editBooking]);

  // Handle Auto-Save Draft
  useEffect(() => {
    if (!editBooking) {
      saveBookingDraft({
        guestName, clientName, printClientName, mobile, email, hotelName, city, country, rooms, depositPercentage, paidAmount
      });
    }
  }, [editBooking, guestName, clientName, printClientName, mobile, email, hotelName, city, country, rooms, depositPercentage, paidAmount]);

  useEffect(() => {
    const hotelsMap = new globalThis.Map<string, SuggestedHotel>();
    const hiddenHotels = JSON.parse(localStorage.getItem('hiddenManualHotels') || '[]');
    
    // أولاً نجلب الحجوزات اليدوية السابقة للعملاء (وهي التي كانت مفقودة)
    getBookings()
      .filter((b: any) => b.hotelName && b.status !== 'cancelled')
      .forEach((b: any) => {
        const hName = b.hotelName?.trim();
        if (!hName) return; 
        
        const cty = b.city?.trim() || '';
        const ctry = b.country?.trim() || '';
        const key = `${hName}|${cty}|${ctry}`;
        
        if (!hiddenHotels.includes(key) && !hotelsMap.has(key)) {
          let displayName = hName;
          if (cty) displayName += ` - ${cty}`;
          if (ctry) displayName += `، ${ctry}`;
          
          hotelsMap.set(key, {
            id: key,
            hotelName: hName,
            city: cty,
            country: ctry,
            displayName,
            suppliers: []
          });
        }
      });
      
    // ثانياً نجلب فنادق الموردين (الحجوزات الدورية)
    getSupplierBookings()
      .filter((b: any) => b.status !== 'cancelled')
      .forEach((b: any) => {
        b.hotels?.forEach((hotelObj: any) => {
          const hName = hotelObj.hotelName?.trim();
          if (!hName) return;
          
          const cty = hotelObj.city?.trim() || '';
          const ctry = hotelObj.country?.trim() || '';
          const key = `${hName}|${cty}|${ctry}`;
          
          if (!hiddenHotels.includes(key)) {
            if (!hotelsMap.has(key)) {
              let displayName = hName;
              if (cty) displayName += ` - ${cty}`;
              if (ctry) displayName += `، ${ctry}`;
              
              hotelsMap.set(key, {
                id: key,
                hotelName: hName,
                city: cty,
                country: ctry,
                displayName,
                suppliers: b.supplierName ? [b.supplierName] : []
              });
            } else {
              const existing = hotelsMap.get(key)!;
              if (b.supplierName && !existing.suppliers.includes(b.supplierName)) {
                existing.suppliers.push(b.supplierName);
              }
            }
          }
        });
      });
      
    setSuggestedHotels(Array.from(hotelsMap.values()));
  }, []);

  const deleteSuggestedHotel = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const hidden = JSON.parse(localStorage.getItem('hiddenManualHotels') || '[]');
    if (!hidden.includes(id)) {
      hidden.push(id);
      localStorage.setItem('hiddenManualHotels', JSON.stringify(hidden));
    }
    setSuggestedHotels(prev => prev.filter(h => h.id !== id));
  };

  const getAvailableRoomsCount = (hotel: string, cityStr: string, countryStr: string, rType: string, checkIn: string, checkOut: string, excludeRoomId: string) => {
    if (!hotel || !rType || !checkIn || !checkOut) return { count: null, price: null, individuals: null };

    const start = new Date(checkIn).getTime();
    const end = new Date(checkOut).getTime();
    if (start >= end) return { count: null, price: null, individuals: null };

    let minAvailable = Infinity;
    let minIndividualsAvailable = Infinity;
    let mainPrice: number | null = null;

    // Check overlapping dates day-by-day
    for (let d = new Date(start); d < new Date(end); d.setDate(d.getDate() + 1)) {
      const current = d.toISOString().split('T')[0];

      let supplied = 0;
      let suppliedIndiv = 0;
      getSupplierBookings().filter(sb => sb.status !== 'cancelled').forEach(sb => {
          sb.hotels?.forEach((hotelObj: any) => {
            if (
              hotelObj.hotelName?.trim() === hotel.trim() &&
              (hotelObj.city?.trim() || '') === (cityStr?.trim() || '') &&
              (hotelObj.country?.trim() || '') === (countryStr?.trim() || '')
            ) {
              hotelObj.rooms?.forEach((r: any) => {
                if (r.type === rType && r.checkIn <= current && r.checkOut > current) {
                  supplied += 1;
                  suppliedIndiv += (Number(r.quantity) || 0);
                  if (mainPrice === null) mainPrice = r.pricePerNight;
                }
              });
            }
          });
        });

      let booked = 0;
      let bookedIndiv = 0;
      getBookings().filter(b => b.status !== 'cancelled' && b.id !== editBooking?.id).forEach(b => {
        if (
          b.hotelName?.trim() === hotel.trim() &&
          (b.city?.trim() || '') === (cityStr?.trim() || '') &&
          (b.country?.trim() || '') === (countryStr?.trim() || '')
        ) {
          b.rooms.forEach(r => {
            if (r.type === rType && r.checkIn <= current && r.checkOut > current) {
                booked += 1;
                bookedIndiv += (Number(r.quantity) || 0);
            }
          });
        }
      });
      
      rooms.forEach(rf => {
         if (rf.type === rType && rf.checkIn <= current && rf.checkOut > current) {
            booked += 1;
            bookedIndiv += (Number(rf.quantity) || 0);
         }
      });

      const availableToday = supplied - booked;
      if (availableToday < minAvailable) minAvailable = availableToday;

      const availableIndivToday = suppliedIndiv - bookedIndiv;
      if (availableIndivToday < minIndividualsAvailable) minIndividualsAvailable = availableIndivToday;
    }
    return { 
      count: minAvailable === Infinity ? null : minAvailable, 
      price: mainPrice, 
      individuals: minIndividualsAvailable === Infinity ? null : minIndividualsAvailable 
    };
  };

  useEffect(() => {
    setClients(getClients());
  }, []);

  const handleClientSelect = (client: Client) => {
    setGuestName(client.name);
    setMobile(client.phone);
    if (client.email) setEmail(client.email);
    if (client.type) setClientType(client.type);
    setShowClientDropdown(false);
  };

  const addRoom = (isExternal = false, overrides: Partial<RoomDetail> = {}) => setRooms([...rooms, { ...createEmptyRoom(), isExternal, ...overrides }]);
  const removeRoom = (id: string) => setRooms(rooms.filter(r => r.id !== id));

  const updateRoom = (id: string, field: keyof RoomDetail, value: string | number) => {
    setRooms(rooms.map(r => r.id === id ? { ...r, [field]: value } : r));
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
        setCustomSystemNumber('');
        setGuestName('');
        setClientName('');
        setPrintClientName(false);
        setMobile('');
        setEmail('');
        setClientType('individual');
        setHotelName('');
        setCity('');
        setCountry('');
        const today = new Date().toISOString().split('T')[0];
        setConfirmationDate(today);
        setRooms([createEmptyRoom()]);
        setCustomTypeRooms({});
        setDepositPercentage(30);
        setPaidAmount(0);
        setDepositReceived(false);
        setShowClientDropdown(false);
        setShowHotelDropdown(false);
        if (typeof setSelectedSupplierHotel === 'function') setSelectedSupplierHotel(null);
        clearBookingDraft();
        toast.success('تم مسح جميع البيانات');
      }
    }, 10);
  };

  const calcTotals = () => {
    let net = 0;
    rooms.forEach(r => {
      const ci = r.checkIn;
      const co = r.checkOut;
      const nights = calculateNights(ci, co);
      net += r.pricePerNight * nights * (Number(r.quantity) || 1);
    });
    const vat = includeVat ? net * (taxRate / 100) : 0;
    const total = net + vat;
    const deposit = total * (depositPercentage / 100);
    return { net, vat, total, deposit, remaining: total - paidAmount };
  };

  const totals = calcTotals();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (rooms.length === 0) {
      toast.error('يجب إضافة غرفة واحدة على الأقل لإتمام الحجز.');
      return;
    }

    // Data validation: Phone format (optional field)
    const phoneRegex = /^[0-9+\-\s]+$/;
    if (mobile.trim()) {
      if (!phoneRegex.test(mobile.trim()) || mobile.replace(/[^0-9]/g, '').length < 9) {
        toast.error('رقم الجوال غير صحيح. يرجى إدخال أرقام صحيحة (9 أرقام على الأقل).');
        return;
      }
    }

    // Double Booking Check for New Bookings
    if (!editBooking) {
      const allBookings = getBookings();
      const hasDoubleBooking = allBookings.some(b => {
        if (b.status === 'cancelled') return false;
        const isSameClient = (mobile.trim() !== '' && b.mobile.trim() === mobile.trim()) || (b.guestName.trim() === guestName.trim());
        if (!isSameClient) return false;

        // Check date overlap for any room
        return b.rooms.some(bRoom => 
          rooms.some(nRoom => {
            const bIn = new Date(bRoom.checkIn);
            const bOut = new Date(bRoom.checkOut);
            const nIn = new Date(nRoom.checkIn);
            const nOut = new Date(nRoom.checkOut);
            // Overlap condition
            return (nIn < bOut) && (nOut > bIn);
          })
        );
      });

      if (hasDoubleBooking) {
        if (!window.confirm('🚨 تنبيه: يوجد حجز مسجل مسبقاً لهذا العميل في نفس الفترة (تداخل تواريخ).\n\nهل أنت متأكد من رغبتك في المتابعة؟')) {
          return;
        }
      }
    }

    // Manage client: save client based on guestName
    if (guestName.trim()) {
      if (editBooking) {
        // If we are editing, we should update the original client instead of creating a new one
        const originalClient = clients.find(
          c => c.name.trim() === editBooking.guestName.trim() && (!editBooking.mobile.trim() || c.phone.trim() === editBooking.mobile.trim())
        );
        
        if (originalClient && (originalClient.name !== guestName.trim() || originalClient.phone !== mobile.trim())) {
          saveClient({
            ...originalClient,
            name: guestName.trim(),
            phone: mobile.trim() || originalClient.phone,
            email: email?.trim() || originalClient.email,
            type: clientType || originalClient.type
          });
          // To keep everything perfectly in sync, we also update the old client's name in their past bookings
          const allBookingsForClient = getBookings().filter(
            b => b.guestName.trim() === editBooking.guestName.trim() && (!editBooking.mobile.trim() || b.mobile.trim() === editBooking.mobile.trim())
          );
          allBookingsForClient.forEach(b => {
             if (b.id !== editBooking.id) {
               saveBooking({...b, guestName: guestName.trim(), mobile: mobile.trim() || b.mobile});
             }
          });
        } else if (!originalClient) {
          const existingClient = clients.find(c => c.name.trim() === guestName.trim() && (!mobile.trim() || c.phone.trim() === mobile.trim()));
          if (!existingClient) {
            saveClient({
              id: crypto.randomUUID(),
              name: guestName.trim(),
              phone: mobile.trim() || '',
              email: email?.trim() || '',
              type: clientType || 'individual',
              createdAt: new Date().toISOString()
            });
          }
        }
      } else {
        const existingClient = clients.find(
          c => c.name.trim() === guestName.trim() && (!mobile.trim() || c.phone.trim() === mobile.trim())
        );
        if (!existingClient) {
          saveClient({
            id: crypto.randomUUID(),
            name: guestName.trim(),
            phone: mobile.trim() || '',
            email: email?.trim() || '',
            type: clientType || 'individual',
            createdAt: new Date().toISOString()
          });
        }
      }
      setClients(getClients()); // Refetch
    }

    const finalRooms = rooms.map(r => {
      const isExt = r.isExternal;
      return {
        ...r,
        ...((selectedSupplierHotel?.supplierId && !isExt) ? {
          supplierBookingId: getSupplierBookings().find(b => b.supplierId === selectedSupplierHotel.supplierId && b.hotels?.some((h: any) => h.hotelName === hotelName))?.id || selectedSupplierHotel.supplierId
        } : {})
      };
    });

    const booking: Booking = {
      id: editBooking?.id || crypto.randomUUID(),
      systemNumber: customSystemNumber.trim() !== '' ? customSystemNumber.trim() : (editBooking?.systemNumber || generateBookingNumber()),
      guestName,      clientName,
      printClientName,      mobile,
      email: email || undefined,
      hotelName,
      city: city || undefined,
      country: country || undefined,
      checkIn: finalRooms[0]?.checkIn || '',
      checkOut: finalRooms[0]?.checkOut || '',
      rooms: finalRooms,
      netAmount: totals.net,
      vatAmount: totals.vat,
      totalAmount: totals.total,
      depositPercentage,
      depositAmount: totals.deposit,
      paidAmount,
      remainingAmount: totals.remaining,
      confirmationDate,
      status: totals.remaining <= 0 ? 'confirmed' : (paidAmount >= totals.deposit && totals.deposit > 0 ? 'deposit_confirmed' : 'pending'),
      createdAt: editBooking?.createdAt || new Date().toISOString(),
    };

    onSave(booking);
    
    // Clear draft if it was a new booking
    if (!editBooking) {
      clearBookingDraft();
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl mx-auto pb-10">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-primary/5 p-4 rounded-xl border border-primary/20 gap-4">
        <h2 className="text-2xl font-bold flex items-center gap-2 text-primary">
          <FileText className="h-6 w-6" />
          {editBooking ? 'تعديل الحجز' : 'حجز جديد'}
        </h2>
        
        <div className="flex items-center gap-3">
          <label className="text-sm font-semibold text-muted-foreground whitespace-nowrap">رقم الحجز المخصص (اختياري)</label>
          <Input 
            value={customSystemNumber}
            onChange={e => setCustomSystemNumber(e.target.value)}
            placeholder="مثال: 56980"
            className="w-40 h-10 border-primary/20 focus:border-primary"
            dir="ltr"
          />
        </div>
      </div>

      {/* Guest Info */}
      <Card className="shadow-sm hover:shadow-md transition-shadow border-t-4 border-t-primary overflow-visible">
        <CardHeader className="bg-muted/30 pb-4 border-b">
          <CardTitle className="text-lg flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            بيانات النزيل
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 pt-6">
          <div className="relative">
            <label className="text-sm font-semibold text-muted-foreground mb-1.5 block">اسم النزيل *</label>
            <div className="relative">
              <Input
                value={guestName}
                autoComplete="off"
                onChange={e => {
                  setGuestName(e.target.value);
                  setShowClientDropdown(true);
                }}
                onFocus={() => setShowClientDropdown(true)}
                onBlur={() => setTimeout(() => setShowClientDropdown(false), 200)}
                required
                placeholder="اسم النزيل"
                className="pl-3 pr-9 h-11"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/60 w-4 h-4" />
            </div>
            {showClientDropdown && guestName.trim().length > 0 && clients.filter(c => (c.name || '').toLowerCase().includes((guestName || '').toLowerCase())).length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 max-h-48 overflow-auto bg-background border rounded-md shadow-lg z-50">
                {clients.filter(c => (c.name || '').toLowerCase().includes((guestName || '').toLowerCase())).map(client => (
                  <div
                    key={client.id}
                    className="p-2 hover:bg-primary/5 cursor-pointer text-sm border-b last:border-0"
                    onMouseDown={(e) => {
                      e.preventDefault(); 
                      handleClientSelect(client);
                    }}
                  >
                    <div className="font-medium text-foreground">{client.name}</div>
                    <div className="text-xs text-muted-foreground" dir="ltr">{client.phone}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className="text-sm font-semibold text-muted-foreground mb-1.5 block">رقم الجوال (اختياري)</label>
            <div className="relative">
              <Input autoComplete="off" value={mobile} onChange={e => setMobile(e.target.value)} placeholder="+966..." dir="ltr" className="pl-9 h-11" />
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/60 w-4 h-4" />
            </div>
          </div>
          <div>
            <label className="text-sm font-semibold text-muted-foreground mb-1.5 block">البريد الإلكتروني (اختياري)</label>
            <div className="relative">
              <Input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="email@example.com" dir="ltr" className="pl-9 h-11" />
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/60 w-4 h-4" />
            </div>
          </div>
          <div>
            <label className="text-sm font-semibold text-muted-foreground mb-1.5 block">نوع العميل</label>
            <Select value={clientType} onValueChange={(v: 'individual' | 'office') => setClientType(v)}>
              <SelectTrigger className="h-11">
                <SelectValue placeholder="اختر النوع" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="individual">عميل / فرد</SelectItem>
                <SelectItem value="office">شركة / مكتب</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-1 md:col-span-2 lg:col-span-4 bg-muted/20 p-4 rounded-lg border border-border/50">
            <label className="text-sm font-semibold text-muted-foreground mb-2 block">اسم العميل (الذي يظهر في الفاتورة - اختياري)</label>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <Input autoComplete="off" value={clientName} onChange={e => setClientName(e.target.value)} placeholder="اسم العميل المراد طباعته" className="flex-1 h-11 w-full" />
              <div className="flex items-center gap-2 bg-background px-4 py-2.5 rounded-md border min-w-[160px] cursor-pointer" onClick={() => setPrintClientName(!printClientName)}>
                <input
                  type="checkbox"
                  id="printClientName"
                  checked={printClientName}
                  onChange={e => setPrintClientName(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                />
                <label htmlFor="printClientName" className="text-sm font-medium text-foreground cursor-pointer">يظهر في الطباعة</label>
              </div>
            </div>
          </div>
        </CardContent>        {selectedSupplierHotel && hotelName && (
          <div className="px-6 pb-6 mt-2">
            <AvailableRoomsDisplay
              supplierId={selectedSupplierHotel.supplierId}
              hotelName={hotelName}
              supplierName={selectedSupplierHotel.supplierName}
              city={city}
              country={country}
            />
          </div>
        )}      </Card>

      {/* Hotel Info */}
      <Card className="shadow-sm hover:shadow-md transition-shadow border-t-4 border-t-primary overflow-visible">
        <CardHeader className="bg-muted/30 pb-4 border-b flex flex-row items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Hotel className="h-5 w-5 text-primary" />
            بيانات الفندق
          </CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowHotelSelectionDialog(true)}
            className="flex items-center gap-2 pr-3 bg-primary/5 hover:bg-primary/10 border-primary/20 hover:border-primary/30"
          >
            <Search className="h-4 w-4 text-primary" />
            اختيار فندق مورد مسبق الحجز
          </Button>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-5 pt-6">
          <div className="col-span-2 md:col-span-1">
            <label className="text-sm font-semibold text-muted-foreground mb-1.5 block">اسم الفندق *</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Input 
                  value={hotelName}
                  onChange={e => {
                    setHotelName(e.target.value);
                    setShowHotelDropdown(true);
                  }}
                  onFocus={() => setShowHotelDropdown(true)}
                  onBlur={() => setTimeout(() => setShowHotelDropdown(false), 200)}
                  placeholder="اختر أو اكتب اسم الفندق"
                  className="pr-10 h-11 bg-background"
                  required
                />
                <Building2 className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/60 w-4 h-4 z-10 pointer-events-none" />
                
                {showHotelDropdown && suggestedHotels.length > 0 && (
                  <div className="absolute top-full mt-1 w-full bg-background border rounded-md shadow-lg z-50 max-h-60 overflow-y-auto min-w-[250px]">
                    {suggestedHotels
                      .filter(h => (h.displayName || '').toLowerCase().includes((hotelName || '').toLowerCase()) || (h.hotelName || '').toLowerCase().includes((hotelName || '').toLowerCase()))
                      .map(h => (
                        <div
                          key={h.id}
                          className="p-3 hover:bg-muted cursor-pointer text-sm border-b last:border-b-0 flex justify-between items-center"
                          onMouseDown={() => {
                            setHotelName(h.hotelName);
                            setCity(h.city);
                            setCountry(h.country);
                            setShowHotelDropdown(false);
                          }}
                        >
                          <div>
                            <div className="font-semibold text-primary">{h.displayName}</div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:bg-destructive hover:text-white shrink-0"
                            onMouseDown={(e: any) => deleteSuggestedHotel(e, h.id)}
                            title="حذف من المقترحات"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    {suggestedHotels.filter(h => (h.displayName || '').toLowerCase().includes((hotelName || '').toLowerCase()) || (h.hotelName || '').toLowerCase().includes((hotelName || '').toLowerCase())).length === 0 && (
                      <div className="p-3 text-sm text-muted-foreground text-center">لا توجد فنادق مطابقة (سيتم إدراجه كفندق جديد)</div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
          <div>
            <label className="text-sm font-semibold text-muted-foreground mb-1.5 block">المدينة</label>
            <div className="relative">
              <Input 
                value={city} 
                onChange={e => setCity(e.target.value)}
                placeholder="المدينة" 
                className="pr-10 h-11 bg-background" 
              />
              <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/60 w-4 h-4 z-10 pointer-events-none" />
            </div>
          </div>
          <div>
            <label className="text-sm font-semibold text-muted-foreground mb-1.5 block">الدولة</label>
            <div className="relative">
              <Input 
                value={country} 
                onChange={e => setCountry(e.target.value)}
                placeholder="الدولة" 
                className="pr-10 h-11 bg-background" 
              />
              <Map className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/60 w-4 h-4 z-10 pointer-events-none" />
            </div>
          </div>
          <div className="col-span-2 md:col-span-1">
            <label className="text-sm font-semibold text-muted-foreground mb-1.5 block">تاريخ تأكيد الحجز</label>
            <div className="relative">
              <DatePicker value={confirmationDate} onChange={setConfirmationDate} className="h-11 bg-background text-sm font-bold pl-10" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Rooms */}
      <Card className="shadow-sm hover:shadow-md transition-shadow border-t-4 border-t-primary overflow-visible">
        <CardHeader className="bg-muted/30 pb-4 border-b flex flex-row items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <BedDouble className="h-5 w-5 text-primary" />
            تفاصيل الغرف
          </CardTitle>
          <div className="flex gap-2">
            {selectedSupplierHotel && supplierRoomOptions.length > 0 ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="default" size="sm" className="gap-1.5 h-9 font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm">
                    <PlusCircle size={16} /> إضافة غرفة
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 font-cairo" dir="rtl">
                  <DropdownMenuLabel>اختر نوع الغرفة المتاحة</DropdownMenuLabel>
                  <DropdownMenuSeparator />                    {supplierRoomOptions.every(opt => opt.available === 0) && (
                      <div className="px-2 py-3 text-sm text-center text-destructive font-bold">
                        لا يوجد غرف متاحة لهذا الفندق
                      </div>
                    )}                  {supplierRoomOptions.map(opt => (
                    <DropdownMenuItem
                      key={opt.type}
                      className="flex justify-between items-center cursor-pointer text-sm"
                      disabled={opt.available === 0}
                      onClick={() => addRoom(false, { type: opt.type, pricePerNight: opt.originalPrice })}
                    >
                      <span className="font-bold">{opt.type}</span>
                      <div className="flex gap-2 text-xs text-muted-foreground">
                        <span>متاح: {opt.available}</span>
                        <span>مورد: {opt.originalPrice}</span>
                      </div>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button type="button" onClick={() => addRoom(false)} variant="default" size="sm" className="gap-1.5 h-9 font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm">
                <PlusCircle size={16} /> إضافة غرفة
              </Button>
            )}
            {selectedSupplierHotel && (
              <Button type="button" onClick={() => addRoom(true)} variant="outline" size="sm" className="gap-1.5 h-9 font-bold border-primary text-primary hover:bg-primary/5 shadow-sm">
                <PlusCircle size={16} /> إضافة غرفة إضافية (مخصص)
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-6">
          {rooms.map((room, idx) => (
            <div key={room.id} className="border border-border/60 rounded-xl p-4 bg-gradient-to-br from-background to-muted/20 relative shadow-sm group">
              <div className="flex items-center justify-between mb-4 pb-2 border-b border-border/50">
                <span className="text-md font-bold text-primary flex items-center gap-2">
                  <span className="bg-primary/10 text-primary w-6 h-6 flex items-center justify-center rounded-full text-xs">{idx + 1}</span>
                  غرفة
                </span>
                {rooms.length > 1 && (
                  <Button type="button" variant="ghost" size="icon" className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive transition-colors" onClick={() => removeRoom(room.id)}>
                    <Trash2 size={16} />
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-5 lg:grid-cols-9 gap-3">
                <div className="col-span-2 md:col-span-1 lg:col-span-1">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">نوع الغرفة {room.isExternal && '(إضافية)'}</label>
                  {supplierRoomOptions.length > 0 && !room.isExternal ? (
                    <select
                      value={room.type}
                      onChange={e => {
                        const val = e.target.value;
                        const opt = supplierRoomOptions.find(o => o.type === val);
                        updateRoom(room.id, 'type', val);
                        // Do not constrain quantity (number of individuals) by room availability
                        
                        // Optionally set original price automatically if it's 0 currently
                        if (opt && (!room.pricePerNight || room.pricePerNight === 0)) {
                          updateRoom(room.id, 'pricePerNight', opt.originalPrice);
                        }
                      }}
                      className="w-full h-10 rounded-md border border-primary/30 bg-primary/5 px-2 text-[13px] font-bold text-primary focus:ring-1 focus:ring-primary"
                    >
                      <option value="" disabled>اختر...</option>
                      {supplierRoomOptions.map(t => (
                        <option key={t.type} value={t.type} disabled={t.available === 0}>
                          {t.type} (متاح: {t.available})
                        </option>
                      ))}
                    </select>
                  ) : customTypeRooms[room.id] || (room.type && !roomTypes.includes(room.type)) ? (
                    <div className="flex gap-1 items-center">
                      <Input
                        className="h-10 text-sm flex-1 px-2 font-medium"
                        value={room.type}
                        onChange={e => updateRoom(room.id, 'type', e.target.value)}
                        autoFocus
                        placeholder="مخصص..."
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        className="h-10 w-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive rounded-md"
                        onClick={() => {
                          setCustomTypeRooms(prev => ({...prev, [room.id]: false}));
                          updateRoom(room.id, 'type', roomTypes[0]);
                        }}
                      >
                        ×
                      </Button>
                    </div>
                  ) : (
                    <select
                      value={room.type}
                      onChange={e => {
                        if (e.target.value === 'مخصص') {
                          setCustomTypeRooms(prev => ({...prev, [room.id]: true}));
                          updateRoom(room.id, 'type', '');
                        } else {
                          updateRoom(room.id, 'type', e.target.value);
                        }
                      }}
                      className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm font-medium"
                    >
                      {roomTypes.map(t => <option key={t} value={t}>{t}</option>)}
                      <option value="مخصص">مخصص...</option>
                    </select>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">عدد الغرف</label>
                  <div className="space-y-1">
                    <Input
                      className="h-10 text-sm text-center font-bold"
                      type="number"
                      min={1}
                      value={room.quantity || 1}
                      onChange={e => updateRoom(room.id, 'quantity', +e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">إطلالة</label>
                  <select value={room.view || 'لا يوجد'} onChange={e => updateRoom(room.id, 'view', e.target.value)} className="w-full h-10 rounded-md border border-input bg-background px-2 text-sm font-medium">
                    {['المدينه', 'الحرم', 'الكعبه', 'مخصص', 'لا يوجد'].map(v => <option key={v} value={v}>{v}</option>)}
                  </select>
                </div>
                <div className="relative">
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[11px] font-semibold text-muted-foreground block">السعر/ليلة</label>
                    {supplierRoomOptions.length > 0 && supplierRoomOptions.find(o => o.type === room.type) && (
                      <span className="text-[9px] text-orange-600 font-bold bg-orange-50 px-1 rounded" title="سعر المورد الأصلي للغرفة">
                        المورد: {supplierRoomOptions.find(o => o.type === room.type)?.originalPrice || 0}
                      </span>
                    )}
                  </div>
                  <Input className="h-10 text-sm font-bold" type="number" min={0} step="0.01" value={room.pricePerNight || ''} onChange={e => updateRoom(room.id, 'pricePerNight', +e.target.value)} dir="ltr" />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">الوجبة</label>
                  <select value={room.meal} onChange={e => updateRoom(room.id, 'meal', e.target.value)} className="w-full h-10 rounded-md border border-input bg-background px-2 text-sm font-medium text-center" dir="ltr">
                    {mealOptions.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div className="col-span-1 lg:col-span-1">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">الوصول *</label>
                  <DatePicker className="h-10 text-sm px-1 font-mono w-[130px] flex-row-reverse justify-end" value={room.checkIn} onChange={date => updateRoom(room.id, 'checkIn', date || '')} />
                </div>
                <div className="col-span-1 lg:col-span-1">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">المغادرة *</label>
                  <DatePicker className="h-10 text-sm px-1 font-mono w-[130px] flex-row-reverse justify-end" value={room.checkOut} onChange={date => updateRoom(room.id, 'checkOut', date || '')} />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block text-center">الليالي</label>
                  <div className="h-10 flex items-center justify-center bg-muted/80 rounded-md text-sm font-bold">
                    {calculateNights(room.checkIn, room.checkOut)}
                  </div>
                </div>
                <div className="col-span-2 md:col-span-1 lg:col-span-1">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block text-center">الإجمالي</label>
                  <div className="h-10 flex items-center justify-center bg-primary text-primary-foreground rounded-md text-sm font-bold shadow-inner" dir="ltr">
                      {(room.pricePerNight * calculateNights(room.checkIn, room.checkOut) * (Number(room.quantity) || 1)).toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Payment */}
      <Card className="shadow-lg border-t-4 border-t-primary overflow-visible">
        <CardHeader className="bg-primary/5 pb-4 border-b">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary" />
              المبالغ والدفع
            </CardTitle>
            <div className="flex items-center gap-2 bg-background px-4 py-2 rounded-md border shadow-sm cursor-pointer" onClick={() => setIncludeVat(!includeVat)}>
              <input
                type="checkbox"
                id="includeVat"
                checked={includeVat}
                onChange={(e) => setIncludeVat(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
              />
              <label htmlFor="includeVat" className="text-sm font-bold cursor-pointer select-none">
                تفعيل الضريبة المضافة ({taxRate}%)
              </label>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6 pt-6 bg-gradient-to-b from-background to-muted/10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-background border rounded-xl shadow-sm">
            <div className="text-center p-2">
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">صافي الإقامة</label>
              <div className="text-lg font-mono font-bold text-foreground" dir="ltr">
                {totals.net.toFixed(2)} <span className="text-xs text-muted-foreground">SAR</span>
              </div>
            </div>
            <div className={`text-center p-2 border-r ${!includeVat ? 'opacity-50' : ''}`}>
              <label className={`text-xs font-semibold mb-1 block ${includeVat ? 'text-muted-foreground' : 'text-muted-foreground line-through'}`}>الضريبة ({taxRate}%)</label>
              <div className="text-lg font-mono font-bold text-foreground" dir="ltr">
                {totals.vat.toFixed(2)} <span className="text-xs text-muted-foreground">SAR</span>
              </div>
            </div>
            <div className="text-center p-2 border-r bg-primary/5 rounded-md">
              <label className="text-xs font-semibold text-primary mb-1 block">الإجمالي</label>
              <div className="text-xl font-mono font-black text-primary" dir="ltr">
                {totals.total.toFixed(2)} <span className="text-xs font-bold text-primary/70">SAR</span>
              </div>
            </div>
            <div className="text-center p-2 border-r bg-destructive/5 rounded-md">
              <label className="text-xs font-semibold text-destructive mb-1 block">المتبقي</label>
              <div className="text-xl font-mono font-black text-destructive" dir="ltr">
                {totals.remaining.toFixed(2)} <span className="text-xs font-bold text-destructive/70">SAR</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="col-span-1 md:col-span-2">
              <label className="text-sm font-semibold text-muted-foreground mb-2 block flex items-center gap-1">
                <Percent className="w-4 h-4" /> نسبة العربون
              </label>
              <div className="flex gap-2">
                <Button type="button" variant={depositPercentage === 30 ? 'default' : 'outline'} onClick={() => { setDepositPercentage(30); setDepositReceived(true); setPaidAmount(+(totals.total * 0.3).toFixed(2)); }} className={`flex-1 h-12 font-bold ${depositPercentage === 30 ? 'shadow-md scale-105 transition-transform' : ''}`}>30%</Button>
                <Button type="button" variant={depositPercentage === 50 ? 'default' : 'outline'} onClick={() => { setDepositPercentage(50); setDepositReceived(true); setPaidAmount(+(totals.total * 0.5).toFixed(2)); }} className={`flex-1 h-12 font-bold ${depositPercentage === 50 ? 'shadow-md scale-105 transition-transform' : ''}`}>50%</Button>
                <Button type="button" variant={depositPercentage === 100 ? 'default' : 'outline'} onClick={() => { setDepositPercentage(100); setDepositReceived(true); setPaidAmount(+(totals.total * 1.0).toFixed(2)); }} className={`flex-1 h-12 font-bold ${depositPercentage === 100 ? 'shadow-md scale-105 transition-transform' : ''}`}>100%</Button>
              </div>
              <p className="text-sm font-semibold text-primary mt-3 flex items-center gap-2">
                المبلغ المطلوب كعربون: 
                <span className="font-mono text-lg bg-primary/10 px-3 py-0.5 rounded border border-primary/20">{totals.deposit.toFixed(2)} ر.س</span>
              </p>
            </div>
            <div className="bg-muted/30 p-4 rounded-xl border border-border/50">
              <label className="text-sm font-semibold text-foreground mb-2 block">المبلغ المدفوع (الفعلي)</label>
              <Input className="h-12 text-center text-lg font-mono font-bold bg-background shadow-inner border-primary/30 focus-visible:ring-primary focus-visible:border-primary" type="number" min={0} step="0.01" value={paidAmount || ''} onChange={e => { setPaidAmount(+e.target.value); if (+e.target.value > 0) setDepositReceived(true); else setDepositReceived(false); }} dir="ltr" placeholder="0.00" />
              
              <div className="mt-4 pt-4 border-t">
                <label className="text-sm font-semibold text-foreground mb-2 block flex items-center gap-1">
                  <CheckCircle className="w-4 h-4 text-green-600" /> حالة الدفع
                </label>
                <select
                  value={depositReceived ? 'received' : 'not_received'}
                  onChange={e => {
                    const isReceived = e.target.value === 'received';
                    setDepositReceived(isReceived);
                    if (!isReceived) {
                      setPaidAmount(0);
                    } else if (paidAmount === 0) {
                      setPaidAmount(+(totals.total * (depositPercentage / 100)).toFixed(2));
                    }
                  }}
                  className={`w-full h-11 rounded-md border px-3 text-sm font-bold transition-colors ${depositReceived ? 'bg-green-50 border-green-200 text-green-700' : 'bg-background border-input'}`}
                >
                  <option value="not_received">لم يتم الاستلام (مسودة)</option>
                  <option value="received">تم استلام المبلغ</option>
                </select>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button 
          type="submit" 
          className={`flex-1 h-16 text-xl font-black shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 ${editBooking ? 'bg-primary' : (depositReceived ? 'bg-green-600 hover:bg-green-700' : 'bg-secondary hover:bg-secondary/90 text-secondary-foreground')}`}
        >
          {editBooking ? 'حفظ التعديلات' : (depositReceived ? 'تأكيد وحفظ الحجز' : 'حفظ كمسودة (بدون دفع)')}
        </Button>
        
        {!editBooking && (
          <Button 
            type="button"
            onClick={handleResetForm}
            variant="outline"
            className="h-16 px-8 text-lg font-bold text-red-600 border-red-300 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
          >
            إعادة تعيين
          </Button>
        )}
      </div>
      </form>

      <HotelSelectionDialog
        open={showHotelSelectionDialog}
        onOpenChange={setShowHotelSelectionDialog}
        onSelect={(hotel) => {
          setHotelName(hotel.hotelName);
          setCity(hotel.city);
          setCountry(hotel.country);
          setSelectedSupplierHotel({
            supplierId: hotel.supplierId,
            supplierName: hotel.supplierName
          });
          toast.success(`تم اختيار: ${hotel.hotelName}`);
        }}
      />
    </>
  );
};

export default BookingForm;

