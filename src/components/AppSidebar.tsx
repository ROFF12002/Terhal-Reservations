import { useState, useMemo, useRef, useEffect } from 'react';
import { LayoutDashboard, PlusCircle, CheckCircle, Receipt, Settings as SettingsIcon, Menu, X, Users, Building2, BookOpen, FileText, History, CreditCard, Home } from 'lucide-react';
import { CompanySettings } from '@/lib/types';
import { ClockWidget } from './ClockWidget';

interface AppSidebarProps {
  activeSection: string;
  onNavigate: (section: string) => void;
  settings: CompanySettings;
  userRole?: "manager" | "cashier";
}

const defaultNavItems = [
  { id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard, color: 'text-blue-500' },
  { id: 'new-booking', label: 'حجز جديد', icon: PlusCircle, color: 'text-green-500' },
  { id: 'confirmed', label: 'الحجوزات', icon: CheckCircle, color: 'text-rose-500' },
  { id: 'receipts', label: 'سندات القبض', icon: Receipt, color: 'text-amber-500' },
  { id: 'clients', label: 'العملاء', icon: Users, color: 'text-purple-500' },
  { id: 'new-supplier-booking', label: 'حجز مورد جديد', icon: PlusCircle, color: 'text-teal-500' },
  { id: 'supplier-bookings', label: 'حجوزات الموردين', icon: BookOpen, color: 'text-cyan-500' },
  { id: 'supplier-payments-log', label: 'دفعات الموردين', icon: CreditCard, color: 'text-green-600' },
  { id: 'room-allocation-log', label: 'تخصيص الغرف', icon: Home, color: 'text-teal-600' },
  { id: 'suppliers', label: 'موردون الحجوزات', icon: Building2, color: 'text-indigo-500' },
  { id: 'reports', label: 'التقارير', icon: FileText, color: 'text-orange-500' },
  { id: 'audit-log', label: 'سجل النشاط', icon: History, color: 'text-red-500' },
  { id: 'settings', label: 'الإعدادات', icon: SettingsIcon, color: 'text-gray-500' },
];

const defaultSectionOrder = defaultNavItems.map(item => item.id);

const AppSidebar = ({ activeSection, onNavigate, settings, userRole = "manager" }: AppSidebarProps) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  
  const layoutMode = settings.sectionLayoutMode || 'vertical';

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    
    const handleWheel = (e: WheelEvent) => {
      if (layoutMode === 'horizontal' && window.innerWidth >= 768) {
        e.preventDefault();
        nav.scrollLeft -= e.deltaY;
      }
    };
    
    nav.addEventListener('wheel', handleWheel, { passive: false });
    return () => nav.removeEventListener('wheel', handleWheel);
  }, [layoutMode]);

  const isDragging = useRef(false);
  const startX = useRef(0);
  const startY = useRef(0);
  const startScrollLeft = useRef(0);
  const startScrollTop = useRef(0);
  const hasDragged = useRef(false);

  const handleMouseDown = (e: React.MouseEvent<HTMLElement>) => {
    isDragging.current = true;
    hasDragged.current = false;
    startX.current = e.pageX - navRef.current!.offsetLeft;
    startY.current = e.pageY - navRef.current!.offsetTop;
    startScrollLeft.current = navRef.current!.scrollLeft;
    startScrollTop.current = navRef.current!.scrollTop;
  };

  const handleMouseLeave = () => {
    isDragging.current = false;
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!isDragging.current) return;
    e.preventDefault();
    
    if (layoutMode === 'horizontal' && window.innerWidth >= 768) {
      const x = e.pageX - navRef.current!.offsetLeft;
      // For RTL, movements to the left (negative x delta) should increase scrollLeft
      // For standard, deltaX increases scrollLeft
      const walk = (x - startX.current) * 1.5; 
      if (Math.abs(walk) > 5) {
        hasDragged.current = true;
      }
      navRef.current!.scrollLeft = startScrollLeft.current - walk;
    } else {
      const y = e.pageY - navRef.current!.offsetTop;
      const walkY = (y - startY.current) * 1.5;
      if (Math.abs(walkY) > 5) {
        hasDragged.current = true;
      }
      navRef.current!.scrollTop = startScrollTop.current - walkY;
    }
  };

  const visibility = useMemo(() => {
    if (userRole === "cashier") {
      return settings.cashierSectionVisibility;
    }
    return settings.sectionVisibility;
  }, [userRole, settings.sectionVisibility, settings.cashierSectionVisibility]);

  const sectionOrder = useMemo(() => {
    if (userRole === "cashier" && settings.cashierSectionOrder && settings.cashierSectionOrder.length > 0) {
      return settings.cashierSectionOrder;
    }
    if (settings.sectionOrder && settings.sectionOrder.length > 0) {
      return settings.sectionOrder;
    }
    return defaultSectionOrder;
  }, [userRole, settings.sectionOrder, settings.cashierSectionOrder]);

  const sortedNavItems = useMemo(() => {
    const navMap = new Map(defaultNavItems.map(item => [item.id, item]));
    const ordered: typeof defaultNavItems = [];
    for (const id of sectionOrder) {
      const item = navMap.get(id);
      if (item) {
        ordered.push(item);
        navMap.delete(id);
      }
    }
    for (const item of navMap.values()) {
      ordered.push(item);
    }
    return ordered;
  }, [sectionOrder]);

  const visibleNavItems = useMemo(() => {
    return sortedNavItems.filter(item => {
      if (visibility && visibility[item.id] === false) {
        return false;
      }
      return true;
    });
  }, [sortedNavItems, visibility]);

  return (
    <>
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed top-4 right-4 z-50 md:hidden bg-secondary text-secondary-foreground p-2 rounded-lg shadow-lg"
      >
        {mobileOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <aside
        className={`fixed top-0 right-0 bg-card text-card-foreground z-40 transition-transform duration-300 md:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'
        } flex shadow-[0_0_20px_rgba(0,0,0,0.05)] dark:shadow-2xl border-border ${
          layoutMode === 'horizontal' 
            ? 'h-full w-64 flex-col border-l md:w-full md:h-16 md:flex-row md:items-center md:px-4 md:border-b md:border-l-0 md:justify-between' 
            : 'h-full w-64 flex-col border-l'
        }`}
      >
        <div className={`p-6 border-b border-border/50 flex flex-col items-center gap-2 text-center ${layoutMode === 'horizontal' ? 'md:hidden' : ''}`}>
          {settings.logoUrl && <img src={settings.logoUrl} alt="Logo" width={80} height={80} className="object-contain" />}
          <h1 className="text-lg font-bold text-primary">{settings.companyName || ''}</h1>
          <p className="text-xs text-muted-foreground">{settings.companyNameEn || ''}</p>
        </div>

        {layoutMode === 'horizontal' && (
          <div className="hidden md:flex items-center gap-3 pl-4 border-l border-border/20 ml-4 py-2 flex-shrink-0">
            {settings.logoUrl && <img src={settings.logoUrl} alt="Logo" className="w-8 h-8 object-contain" />}
            <span className="font-bold text-primary font-heading text-sm whitespace-nowrap">{settings.companyName || 'ترحال'}</span>
          </div>
        )}

        <nav 
          ref={navRef}
          className={`flex-1 overflow-y-auto scrollbar-hide cursor-grab active:cursor-grabbing ${
            layoutMode === 'horizontal' 
              ? 'p-4 space-y-1 md:p-0 md:flex md:flex-row md:items-center md:gap-2 md:h-full md:overflow-x-auto md:w-full md:px-4 md:scroll-smooth' 
              : 'p-4 space-y-1'
          }`}
          dir={layoutMode === 'horizontal' ? 'rtl' : undefined}
          onMouseDown={handleMouseDown}
          onMouseLeave={handleMouseLeave}
          onMouseUp={handleMouseUp}
          onMouseMove={handleMouseMove}
        >
          {visibleNavItems.map(item => (
            <button
              key={item.id}
              onClick={(e) => { 
                if (hasDragged.current) {
                  e.preventDefault();
                  hasDragged.current = false;
                  return;
                }
                onNavigate(item.id); 
                setMobileOpen(false); 
              }}
              className={`${
                layoutMode === 'horizontal'
                  ? `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group md:flex-row md:w-auto md:px-3 md:py-2 md:whitespace-nowrap md:gap-2 shrink-0 ${
                      activeSection === item.id
                        ? 'bg-primary text-primary-foreground shadow-md'
                        : 'hover:bg-primary/5 text-muted-foreground hover:text-foreground md:hover:translate-x-0 hover:translate-x-1'
                    }`
                  : `w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group ${
                      activeSection === item.id
                        ? 'bg-primary text-primary-foreground shadow-md'
                        : 'hover:bg-primary/5 text-muted-foreground hover:text-foreground hover:translate-x-1'
                    }`
              }`}
            >
              <item.icon size={layoutMode === 'horizontal' ? 18 : 20} className={`${activeSection === item.id ? 'text-primary-foreground' : item.color} transition-colors`} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className={`p-4 border-t border-sidebar-border flex flex-col items-center gap-3 ${layoutMode === 'horizontal' ? 'md:hidden' : ''}`}>
          <ClockWidget />
          <span className="text-xs text-sidebar-foreground/50">نظام ترحال للحجوزات v1.0</span>
        </div>
      </aside>
    </>
  );
};

export default AppSidebar;