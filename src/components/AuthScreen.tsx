import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getSettings, saveSettings, saveNotification } from '@/lib/storage';
import { toast } from 'sonner';
import { Lock } from 'lucide-react';

interface AuthScreenProps {
  onAuthenticated: (role: 'manager' | 'cashier') => void;
}

const AuthScreen = ({ onAuthenticated }: AuthScreenProps) => {
  const [isSetup, setIsSetup] = useState(() => {
    const settings = getSettings();
    return !settings.adminPassword && !settings.appPassword;
  });
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Re-check just in case settings loaded late
  useEffect(() => {
    const settings = getSettings();
    if (!settings.adminPassword && !settings.appPassword) {
      setIsSetup(true);
    } else {
      setIsSetup(false);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const settings = getSettings();

    if (isSetup) {
      if (newPassword.length < 6) {
        toast.error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
        return;
      }
      if (newPassword !== confirmPassword) {
        toast.error('كلمات المرور غير متطابقة');
        return;
      }
      saveSettings({ ...settings, adminPassword: newPassword });
      localStorage.setItem('currentUserRole', 'manager');
      toast.success('تم تعيين كلمة المرور بنجاح');
      onAuthenticated('manager');
    } else {
      // تسجيل الدخول مع كلمة مرور موجودة
      if (password === settings.adminPassword || password === settings.appPassword) {
        localStorage.setItem('currentUserRole', 'manager');
        toast.success('تم تسجيل الدخول كمدير بنجاح');
        onAuthenticated('manager');
      } else if (settings.cashierPassword && password === settings.cashierPassword) {
        localStorage.setItem('currentUserRole', 'cashier');
        toast.success('تم تسجيل الدخول ككاشير');
        onAuthenticated('cashier');
      } else {
        toast.error('كلمة المرور غير صحيحة');
      }
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-lg border-primary/20">
        <CardHeader className="text-center pb-8 pt-10">
          <div className="mx-auto w-16 h-16 bg-primary/10 flex items-center justify-center rounded-full mb-4">
            <Lock className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-2xl font-bold">
            {isSetup ? 'إعداد كلمة المرور' : 'تسجيل الدخول'}
          </CardTitle>
          <CardDescription className="text-base mt-2">
            {isSetup
              ? 'الرجاء إعداد كلمة مرور جديدة لحماية نظام الحجوزات'
              : 'الرجاء إدخال كلمة المرور للوصول إلى النظام'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {isSetup ? (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">كلمة المرور الجديدة</label>
                  <Input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    dir="ltr"
                    required
                    className="text-center text-lg py-6"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">تأكيد كلمة المرور</label>
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    dir="ltr"
                    required
                    className="text-center text-lg py-6"
                  />
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">كلمة المرور</label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  dir="ltr"
                  required
                  autoFocus
                  className="text-center text-lg py-6"
                />
              </div>
            )}
            <Button type="submit" className="w-full py-6 text-lg font-bold mt-8">
              {isSetup ? 'حفظ ودخول' : 'تسجيل الدخول'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default AuthScreen;
