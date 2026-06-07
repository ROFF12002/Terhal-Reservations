import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getSettings } from '@/lib/storage';
import { toast } from 'sonner';

interface PasswordPromptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  title?: string;
  description?: string;
}

export function PasswordPromptDialog({ open, onOpenChange, onSuccess, title = 'تأكيد كلمة السر', description = 'يرجى إدخال كلمة سر المدير للمتابعة' }: PasswordPromptDialogProps) {
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (!open) {
      setPassword('');
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const settings = getSettings();
    const hasManagerPassword = settings.appPassword || settings.adminPassword;
    
    if (hasManagerPassword && (password === settings.appPassword || password === settings.adminPassword)) {
      onSuccess();
      onOpenChange(false);
    } else if (!hasManagerPassword) {
      // If no password set in settings, allow it safely
      onSuccess();
      onOpenChange(false);
    } else {
      toast.error('كلمة السر غير صحيحة');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-muted-foreground">{description}</p>
          <Input 
            type="password" 
            placeholder="كلمة السر..." 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={!open}
            autoFocus
          />
          <DialogFooter className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
            <Button type="submit">تأكيد</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
