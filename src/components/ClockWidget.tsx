import { useState, useEffect } from 'react';
import { getSettings } from '@/lib/storage';
import { CalendarDays, Clock } from 'lucide-react';

export function ClockWidget() {
  const [time, setTime] = useState(new Date());
  
  useEffect(() => {
    const timer = setInterval(() => {
      const settings = getSettings();
      if (settings.timeMode === 'manual' && settings.manualTimeOffset) {
        setTime(new Date(Date.now() + settings.manualTimeOffset));
      } else {
        setTime(new Date());
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="w-full flex-col pointer-events-none group mb-2">
      <div className="bg-background/80 backdrop-blur-xl border border-primary/20 shadow-sm dark:shadow-[0_8px_30px_rgb(0,0,0,0.1)] px-4 py-2.5 rounded-2xl flex flex-col items-center gap-1.5 transition-all duration-300 hover:shadow-primary/20">
        
        {/* Time */}
        <div className="flex items-center justify-center gap-2 px-3 py-1">
          <Clock className="w-5 h-5 text-amber-500 hidden sm:block animate-pulse" />
          <span className="text-primary font-black text-2xl tracking-tighter" dir="ltr">
            {time.toLocaleTimeString('ar-SA')}
          </span>
        </div>

        {/* Date */}
        <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-muted-foreground px-3 py-1 bg-muted/60 rounded-full w-full justify-center border border-muted-foreground/10">
          <CalendarDays className="w-3.5 h-3.5" />
          <span>
            {time.toLocaleDateString('ar-SA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </span>
        </div>

      </div>
    </div>
  );
}
