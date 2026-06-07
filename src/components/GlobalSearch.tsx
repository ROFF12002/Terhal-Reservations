import { useState, useEffect } from "react";
import { Search } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { Booking, Client } from "@/lib/types";

interface GlobalSearchProps {
  bookings: Booking[];
  clients: Client[];
  onSelectBooking: (booking: Booking) => void;
  onSelectClient: (client: Client) => void;
}

export function GlobalSearch({ bookings, clients, onSelectBooking, onSelectClient }: GlobalSearchProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  // تحسين الأداء: تصفية البيانات وتقليل النتائج لتجنب تجمد المتصفح
  const filteredBookings = (!open || !searchQuery.trim()) ? [] : bookings.filter(b => {
    const q = searchQuery.toLowerCase();
    return (
      (b.systemNumber && b.systemNumber.toLowerCase().includes(q)) ||
      (b.bookingNumber && b.bookingNumber?.toLowerCase().includes(q)) ||
      (b.guestName && b.guestName.toLowerCase().includes(q)) ||
      (b.mobile && b.mobile.toLowerCase().includes(q)) ||
      (b.phoneNumber && b.phoneNumber?.toLowerCase().includes(q))
    );
  }).slice(0, 30); // عرض أول 30 نتيجة فقط

  const filteredClients = (!open || !searchQuery.trim()) ? [] : clients.filter(c => {
    const q = searchQuery.toLowerCase();
    return (
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.phone && c.phone.toLowerCase().includes(q)) ||
      (c.phoneNumber && c.phoneNumber?.toLowerCase().includes(q)) ||
      (c.idNumber && c.idNumber?.toLowerCase().includes(q))
    );
  }).slice(0, 30); // عرض أول 30 نتيجة فقط

  return (
    <>
      <Button
        variant="outline"
        className="relative h-9 justify-start rounded bg-background text-sm font-normal text-muted-foreground shadow-none sm:pr-12 md:w-64 lg:w-96 border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900 mx-2"
        onClick={() => setOpen(true)}
      >
        <Search className="mr-2 h-4 w-4" />
        <span className="inline-flex">بحث سريع... (عميل، جوال، حجز)</span>
        <kbd className="pointer-events-none absolute right-[0.3rem] top-[0.45rem] hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
          <span className="text-xs">⌘</span>K
        </kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput 
          placeholder="اكتب اسم العميل، رقم الجوال، أو رقم الحجز..." 
          className="text-right" 
          dir="auto" 
          value={searchQuery}
          onValueChange={setSearchQuery}
        />
        <CommandList className="text-right" dir="rtl">
          {searchQuery.trim() !== '' && <CommandEmpty>لم يتم العثور على نتائج.</CommandEmpty>}
          
          {filteredBookings.length > 0 && (
            <CommandGroup heading="الحجوزات">
              {filteredBookings.map((booking) => (
              <CommandItem
                key={`booking-${booking.id}`}
                value={`حجز ${booking.bookingNumber} ${booking.reservationName} ${booking.phoneNumber} ${booking.details}`}
                onSelect={() => {
                  onSelectBooking(booking);
                  // إبقاء النافذة مفتوحة إذا أراد المستخدم نسخ المعلومات؟
                  // لكن الأفضل إغلاقها أو ربما عدم استدعاء onSelectBooking أبداً
                  setOpen(false);
                }}
              >
                <div className="flex flex-col gap-1">
                  <span>رقم الحجز: {booking.bookingNumber} - {booking.reservationName?.substring(0, 30)} - جوال: {booking.phoneNumber}</span>
                  <span className="text-xs text-muted-foreground">
                    تاريخ الدخول: {booking.checkIn || 'غير محدد'} | تاريخ الخروج: {booking.checkOut || 'غير محدد'} | الصافي: {booking.netAmount || 0}
                  </span>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
          )}

          {filteredClients.length > 0 && (
            <CommandGroup heading="العملاء">
              {filteredClients.map((client) => (
                <CommandItem
                key={`client-${client.id}`}
                value={`عميل ${client.name} ${client.phoneNumber} ${client.idNumber} ${client.email}`}
                onSelect={() => {
                  onSelectClient(client);
                  setOpen(false);
                }}
              >
                <span>العميل: {client.name} - جوال: {client.phoneNumber}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}
