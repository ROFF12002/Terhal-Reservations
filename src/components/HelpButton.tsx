import { useState } from 'react';
import { HelpCircle, Mail, Phone, MessageCircle, Send, Instagram, Facebook, X } from 'lucide-react';
import './HelpModal.css';

export function HelpButton({ layoutMode = 'vertical', variant = 'sidebar' }: { layoutMode?: 'horizontal' | 'vertical', variant?: 'sidebar' | 'icon' | 'floating' }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className={variant === 'icon' 
          ? 'flex h-10 w-10 items-center justify-center rounded-xl bg-background border shadow-sm text-blue-500 hover:text-blue-600 hover:bg-blue-50 transition-colors'
          : variant === 'floating'
          ? 'fixed bottom-6 left-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg opacity-25 hover:opacity-100 hover:bg-blue-700 hover:scale-105 transition-all duration-300'
          : layoutMode === 'horizontal'
            ? 'flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group md:flex-row md:w-auto md:px-3 md:py-2 md:whitespace-nowrap md:gap-2 shrink-0 hover:bg-primary/5 text-muted-foreground hover:text-foreground md:hover:translate-x-0 hover:translate-x-1'
            : 'w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group hover:bg-primary/5 text-muted-foreground hover:text-foreground hover:translate-x-1'
        }
        title="المساعدة والدعم"
      >
        <HelpCircle size={variant === 'floating' ? 24 : variant === 'icon' ? 20 : (layoutMode === 'horizontal' ? 18 : 20)} className={variant === 'icon' || variant === 'floating' ? '' : 'text-blue-500 group-hover:scale-110 transition-transform shrink-0'} />
        {variant === 'sidebar' && 'المساعدة والدعم'}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-6" style={{ zIndex: 99999 }}>
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity" onClick={() => setIsOpen(false)}></div>
          <div className="help-modal-content relative w-full max-w-sm sm:max-w-md overflow-hidden rounded-2xl shadow-2xl p-6 md:p-8 animate-in fade-in zoom-in-95 duration-200 z-10 text-foreground">
            <button 
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 text-foreground/60 hover:text-foreground transition-colors p-2 rounded-full hover:bg-foreground/10"
            >
              <X size={20} />
            </button>
            
            <div className="flex flex-col items-center text-center mb-8 mt-2">
              <div className="h-16 w-16 bg-blue-500/10 text-blue-500 dark:text-blue-400 rounded-full flex items-center justify-center mb-4 shadow-inner">
                <HelpCircle size={32} />
              </div>
              <h2 className="text-2xl font-bold mb-2">أهلاً بك في قسم المساعدة</h2>
              <p className="text-muted-foreground text-lg">المطور: <span className="font-semibold text-foreground">خالد محمد الغريب</span></p>
            </div>

            <div className="space-y-4 text-right" dir="rtl">
              <h3 className="font-semibold text-lg border-b border-border pb-2 mb-4">أرقام الدعم الفني:</h3>
              <div className="flex flex-col gap-3">
                <a href="tel:01060241230" className="flex items-center gap-3 p-3 rounded-xl hover:bg-foreground/5 transition-colors border border-transparent hover:border-border">
                  <div className="bg-green-500/20 p-2 rounded-full">
                    <Phone className="text-green-600 dark:text-green-400 shrink-0" size={18} />
                  </div>
                  <span className="text-lg font-medium" dir="ltr">010 6024 1230</span>
                </a>
                <a href="tel:01019948857" className="flex items-center gap-3 p-3 rounded-xl hover:bg-foreground/5 transition-colors border border-transparent hover:border-border">
                  <div className="bg-green-500/20 p-2 rounded-full">
                    <Phone className="text-green-600 dark:text-green-400 shrink-0" size={18} />
                  </div>
                  <span className="text-lg font-medium" dir="ltr">010 1994 8857</span>
                </a>
              </div>

              <h3 className="font-semibold text-lg border-b border-border pb-2 mb-4 mt-6">تواصل معي:</h3>
              <div className="flex flex-wrap justify-center gap-4 pt-2 pb-2">
                <a href="https://wa.me/+201060241230" target="_blank" rel="noopener noreferrer" className="social-icon-btn whatsapp" title="WhatsApp">
                  <MessageCircle size={22} />
                </a>
                <a href="https://t.me/samiensa3" target="_blank" rel="noopener noreferrer" className="social-icon-btn telegram" title="Telegram">
                  <Send size={20} className="-ml-1" />
                </a>
                <a href="https://www.facebook.com/samiensa1/" target="_blank" rel="noopener noreferrer" className="social-icon-btn facebook" title="Facebook">
                  <Facebook size={22} />
                </a>
                <a href="https://www.instagram.com/samiensa1/" target="_blank" rel="noopener noreferrer" className="social-icon-btn instagram" title="Instagram">
                  <Instagram size={22} />
                </a>
                <a href="https://mail.google.com/mail/?view=cm&to=khalerdkolkolkol@gmail.com" target="_blank" rel="noopener noreferrer" className="social-icon-btn gmail" title="Gmail">
                  <Mail size={22} />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}