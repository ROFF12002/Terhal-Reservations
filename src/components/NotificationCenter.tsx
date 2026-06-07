import React, { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bell, Check, Trash2, Info, AlertTriangle, AlertCircle, CheckCircle2, Search, XCircle, Settings2 } from 'lucide-react';
import { getNotifications, markNotificationAsRead, markAllNotificationsAsRead, deleteNotification, clearNotifications, getNotificationSettings } from '@/lib/storage';
import { AppNotification } from '@/lib/types';
import { formatDistanceToNow } from 'date-fns';
import { arSA } from 'date-fns/locale';
import { PasswordPromptDialog } from '@/components/PasswordPromptDialog';

interface NotificationCenterProps {
  userRole: 'manager' | 'cashier';
}

export function NotificationCenter({ userRole }: NotificationCenterProps) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(() => getNotificationSettings());
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);

  const loadNotifications = () => {
    let all = getNotifications();
    // Filter by role
    all = all.filter(n => n.targetRole === 'all' || n.targetRole === userRole);
    setNotifications(all);
  };

  useEffect(() => {
    loadNotifications();
    const setts = getNotificationSettings();
    setSettings(setts);

    const handleUpdate = () => {
      loadNotifications();
      setSettings(getNotificationSettings());
    };

    window.addEventListener('terhal-notification', handleUpdate);
    return () => window.removeEventListener('terhal-notification', handleUpdate);
  }, [userRole]);

  const unreadCount = useMemo(() => notifications.filter(n => !n.read).length, [notifications]);

  // إيقاف إخفاء الزر بالكامل حتى لو كانت الإعلانات منبثقة مغلقة من الإعدادات
  // if (!settings.enabled) return null;

  const getIcon = (type: string) => {
    switch (type) {
      case 'success': return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'warning': return <AlertTriangle className="h-5 w-5 text-amber-500" />;
      case 'error': return <XCircle className="h-5 w-5 text-red-500" />;
      default: return <Info className="h-5 w-5 text-blue-500" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      case 'medium': return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
      default: return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300';
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon" className="relative h-10 w-10 rounded-full border-primary/20 hover:bg-primary/5 transition-all">
          <Bell className="h-5 w-5 text-slate-700 dark:text-slate-300" />
          {settings.showBadge && unreadCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1.5 -right-1.5 h-5 w-5 flex items-center justify-center p-0 text-[10px] animate-in zoom-in"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md p-0 flex flex-col border-l border-primary/10 shadow-2xl" side="left">
        <SheetHeader className="p-6 border-b border-border bg-muted/30">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-xl flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              الإشعارات والتنبيهات
            </SheetTitle>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <Button variant="ghost" size="sm" onClick={() => markAllNotificationsAsRead()} className="text-xs h-8 text-muted-foreground hover:text-primary">
                  <Check className="h-4 w-4 ml-1" /> تحديد الكل كمقروء
                </Button>
              )}
            </div>
          </div>
        </SheetHeader>

        <ScrollArea className="flex-1 p-0">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-muted-foreground gap-3">
              <Bell className="h-8 w-8 opacity-20" />
              <p>لا توجد إشعارات حالياً</p>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-border/50">
              {notifications.map((n) => (
                <div 
                  key={n.id} 
                  className={`p-4 flex gap-4 transition-colors hover:bg-muted/50 ${!n.read ? 'bg-primary/5 dark:bg-primary/10' : ''}`}
                  onClick={() => !n.read && markNotificationAsRead(n.id)}
                >
                  <div className="flex-shrink-0 mt-1">
                    {getIcon(n.type)}
                  </div>
                  <div className="flex-1 space-y-1 overflow-hidden">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className={`font-semibold text-sm leading-tight ${!n.read ? 'text-primary' : 'text-foreground'}`}>
                        {n.title}
                      </h4>
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                        {formatDistanceToNow(new Date(n.timestamp), { addSuffix: true, locale: arSA })}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed break-words whitespace-pre-wrap">
                      {n.message}
                    </p>
                    <div className="flex items-center justify-between pt-2">
                      <div className="flex gap-2">
                        {n.priority !== 'low' && (
                          <Badge variant="outline" className={`text-[10px] border-none px-1.5 py-0 h-4 ${getPriorityColor(n.priority)}`}>
                            {n.priority === 'high' ? 'هام جداً' : 'متوسط'}
                          </Badge>
                        )}
                        <Badge variant="outline" className="text-[10px] h-4 px-1.5 py-0 bg-secondary/50 border-border">
                          {n.category}
                        </Badge>
                      </div>
                      <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive opacity-50 hover:opacity-100" onClick={(e) => { e.stopPropagation(); deleteNotification(n.id); }}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  {!n.read && (
                    <div className="flex-shrink-0 w-2 flex items-center justify-center">
                      <div className="h-2 w-2 rounded-full bg-primary" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
        
        {notifications.length > 0 && (
          <div className="p-4 border-t border-border bg-muted/20">
            <Button variant="outline" className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/20" onClick={() => setShowPasswordDialog(true)}>
              <Trash2 className="h-4 w-4 ml-2" />
              مسح جميع السجل
            </Button>
          </div>
        )}
      </SheetContent>

      <PasswordPromptDialog 
        open={showPasswordDialog}
        onOpenChange={setShowPasswordDialog}
        onSuccess={() => {
          clearNotifications();
          setShowPasswordDialog(false);
        }}
        title="مسح سجل التنبيهات"
        description="يرجى إدخال كلمة سر المدير لتأكيد عملية مسح جميع الإشعارات والتنبيهات."
      />
    </Sheet>
  );
}