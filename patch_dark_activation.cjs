const fs = require('fs');

const file = `import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Copy, Key, ShieldCheck, AlertCircle, User, CalendarDays } from "lucide-react";
import { toast } from "sonner";

interface ActivationScreenProps {
  onActivated: () => void;
}

export default function ActivationScreen({ onActivated }: ActivationScreenProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [activationResult, setActivationResult] = useState<any>(null);
  const [adminName, setAdminName] = useState<string>("");
  const [clientPhone, setClientPhone] = useState<string>("");
  const [duration, setDuration] = useState<string>("1y");

  const [hwid, setHwid] = useState<string>("");
  const [licenseKey, setLicenseKey] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fallback mount empty load
  useEffect(() => {
    if (typeof window !== "undefined" && "require" in window && window.require) {
      const { ipcRenderer } = window.require("electron");
      ipcRenderer.invoke("license:get-device-id", null).then((id: string) => {
        setHwid(id);
      }).catch((e: any) => {
        setHwid("ERROR_LOADING_HWID");
      });
    }
  }, []);

  const generateCustomHwid = async () => {
    if (!adminName.trim()) {
      toast.error("الرجاء كتابة اسم المسؤول أولاً");
      return;
    }
    setLoading(true);
    try {
      if (typeof window !== "undefined" && "require" in window && window.require) {
        const { ipcRenderer } = window.require("electron");
        // إرسال البيانات الوصفية لتصبح جزءاً من كود التفعيل
        const id = await ipcRenderer.invoke("license:get-device-id", { adminName: adminName.trim(), clientPhone: clientPhone.trim(), duration });
        setHwid(id);
        toast.success("تم تخصيص كود الجهاز باسمك ومدة اشتراكك!");
        setStep(2);
      }
    } catch(e) {
      toast.error("فشل توليد كود الجهاز المخصص.");
    } finally {
      setLoading(false);
    }
  };

  const copyHwid = () => {
    navigator.clipboard.writeText(hwid);
    toast.success("تم نسخ كود الجهاز بنجاح");
  };

  const requestActivation = async () => {
    copyHwid();
    setLoading(true);
    
    try {
      if (typeof window !== "undefined" && "require" in window && window.require) {
        const { ipcRenderer } = window.require("electron");
        const res = await ipcRenderer.invoke("license:request-activation", hwid);
        
        if (res.success) {
          toast.success("✅ تم إرسال طلب التفعيل إلى الإدارة بنجاح!", { duration: 5000 });
        } else {
          toast.error("فشل الإرسال التلقائي. الكود منسوخ، يرجى التواصل مع الإدارة.", { duration: 5000 });
        }
      }
    } catch (e) {
      console.error(e);
      toast.error("حدث خطأ أثناء الاتصال بالخادم.");
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async () => {
    if (!licenseKey.trim()) {
      setError("الرجاء إدخال كود التفعيل");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (typeof window !== "undefined" && "require" in window && window.require) {
        const { ipcRenderer } = window.require("electron");
        const result = await ipcRenderer.invoke("license:verify", licenseKey.trim());
        
        if (result.valid) {
          toast.success(result.message || "تم التفعيل بنجاح!");
          onActivated(); // unlock app
        } else {
          setError(result.reason || "كود التفعيل غير صالح");
        }
      } else {
        setError("بيئة التشغيل غير مدعومة للتفعيل");
      }
    } catch (e) {
      console.error("Activation error:", e);
      setError("حدث خطأ أثناء الاتصال بنظام التذاكر/التفعيل");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#020617] flex items-center justify-center p-4">
      <div className="bg-slate-900 rounded-2xl shadow-2xl p-8 max-w-md w-full border border-slate-800">
        
        <div className="flex justify-center mb-6">
          <div className="bg-emerald-900/30 p-4 rounded-full text-emerald-400">
            <ShieldCheck size={48} />
          </div>
        </div>

        <h1 className="text-2xl font-bold text-slate-100 text-center mb-2">
          تفعيل نظام ترحال
        </h1>
        <p className="text-slate-400 text-center mb-8 text-sm">
          هذه النسخة غير مفعلة أو انتهت صلاحيتها. يرجى إكمال إعداد التفعيل.
        </p>

        {step === 1 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                  <User size={16} /> اسم المدير / المسؤول
                </label>
                <Input 
                  placeholder="محمد أحمد - مكتب الرياض"
                  value={adminName}
                  onChange={e => setAdminName(e.target.value)}
                  className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500 focus-visible:ring-emerald-500"
                />
                <p className="text-xs text-slate-500">
                  سيتم دمج هذا الاسم بصمت وحفظه لمنع سرقة أو نقل النسخة مستقبلاً.
                </p>
              </div>

              
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                  <User size={16} /> رقم هاتف العميل (اختياري)
                </label>
                <Input 
                  placeholder="05xxxxxxx"
                  value={clientPhone}
                  onChange={e => setClientPhone(e.target.value)}
                  className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500 focus-visible:ring-emerald-500"
                />
              </div>
  
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                  <CalendarDays size={16} /> مدة الاشتراك المطلوبة
                </label>
                <select 
                  className="flex h-10 w-full items-center justify-between rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 ring-offset-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  value={duration}
                  onChange={e => setDuration(e.target.value)}
                >
                  <option value="5m">تجربة 5 دقائق</option>
                  <option value="1mo">شهر واحد</option>
                  <option value="3mo">ثلاثة أشهر (3 أشهر)</option>
                  <option value="6mo">نصف سنة (6 أشهر)</option>
                  <option value="1y">سنة كاملة (1y)</option>
                  <option value="lifetime">مدى الحياة (Lifetime)</option>
                </select>
              </div>
            </div>

            <Button 
              onClick={generateCustomHwid} 
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-12"
              disabled={loading || !adminName.trim()}
            >
              {loading ? "جاري التجهيز..." : "توليد كود الجهاز المخصص"}
            </Button>
            
            <div className="relative flex items-center py-4">
              <div className="flex-grow border-t border-slate-800"></div>
              <span className="flex-shrink-0 mx-4 text-slate-500 text-xs">أو التفعيل المباشر</span>
              <div className="flex-grow border-t border-slate-800"></div>
            </div>

            <div className="space-y-3 bg-slate-800/50 p-4 rounded-xl border border-slate-700">
              <label className="block text-sm font-medium flex items-center gap-2 text-emerald-400">
                <Key size={16} />
                أدخل مفتاح التفعيل (Serial)
              </label>
              <div className="flex gap-2">
                <Input 
                  value={licenseKey}
                  onChange={(e) => setLicenseKey(e.target.value)}
                  placeholder="إذا كان السريال معك ضعه هنا..."
                  className="font-mono text-center tracking-wider bg-slate-800 border-slate-700 text-slate-100 flex-grow placeholder:text-slate-500 focus-visible:ring-emerald-500"
                />
                <Button 
                  onClick={handleActivate}
                  disabled={loading || !licenseKey.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white w-24 shadow-sm"
                >
                  {loading ? "..." : "تنشيط الآن"}
                </Button>
              </div>
              {error && (
                <p className="text-red-400 text-xs text-center mt-2">{error}</p>
              )}
            </div>

          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 animate-in zoom-in-95 duration-500">
            {/* HWID Section */}
            <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
              <label className="block text-xs font-medium text-slate-400 mb-2">
                كود هذا الجهاز (Hardware ID):
              </label>
              <div className="flex gap-2">
                <Input 
                  readOnly 
                  value={hwid} 
                  className="font-mono text-center tracking-wider bg-slate-800 border-slate-700 select-all text-slate-100 focus-visible:ring-emerald-500"
                />
                <Button onClick={copyHwid} variant="outline" size="icon" title="نسخ الكود" className="bg-slate-800 border-slate-700 text-slate-100 hover:bg-slate-700 hover:text-white">
                  <Copy size={16} />
                </Button>
              </div>
              <p className="text-[10px] text-slate-500 mt-2 text-center">
                هذا الكود مرتبط بـ: {adminName} - لمدة: {duration}
              </p>
            </div>

            <Button 
              disabled={loading || hwid === "جاري التحميل..." || hwid === "ERROR_LOADING_HWID"}
              onClick={requestActivation}
              className="w-full bg-slate-700 hover:bg-slate-600 text-white shadow-sm gap-2"
              variant="default"
            >
              إرسال طلب التفعيل للإدارة تلقائياً
            </Button>

            <div className="relative flex items-center py-2">
              <div className="flex-grow border-t border-slate-800"></div>
              <span className="flex-shrink-0 mx-4 text-slate-500 text-xs">أو لديك كود واشتراك مسبق؟</span>
              <div className="flex-grow border-t border-slate-800"></div>
            </div>

            {/* License Input */}
            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-300">
                أدخل مفتاح التفعيل (License Key)
              </label>
              <Input 
                value={licenseKey}
                onChange={(e) => setLicenseKey(e.target.value)}
                placeholder="أدخل الرمز المشفر هنا..."
                className="font-mono text-center tracking-wider bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500 focus-visible:ring-emerald-500"
              />
              
              {error && (
                <div className="flex items-center gap-2 text-red-300 bg-red-950/40 p-3 rounded-lg text-sm border border-red-900/50 animate-in fade-in slide-in-from-top-1">
                  <AlertCircle size={16} className="shrink-0" />
                  <p>{error}</p>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <Button 
                variant="outline" 
                className="w-1/3 border-slate-700 bg-transparent text-slate-300 hover:bg-slate-800 hover:text-slate-100"
                onClick={() => setStep(1)}
              >
                تعديل البيانات
              </Button>
              <Button 
                className="w-2/3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-12 shadow-sm gap-2"
                onClick={handleActivate}
                disabled={loading || !licenseKey.trim()}
              >
                <Key size={18} />
                {loading ? "جاري التحقق..." : "تنشيط النظام"}
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6 animate-in zoom-in duration-500 text-center py-4">
            <div className="flex justify-center mb-4">
              <div className="bg-emerald-900/30 p-5 rounded-full text-emerald-400 ring-4 ring-emerald-900/20">
                <ShieldCheck size={64} />
              </div>
            </div>
            
            <div className="space-y-2">
              <h2 className="text-3xl font-bold text-slate-100">تم التفعيل بنجاح!</h2>
              <p className="text-emerald-400 font-medium">مرحباً بك في نظام ترحال</p>
            </div>
            
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 mt-6 text-right space-y-3">
              <div className="flex justify-between items-center border-b border-slate-700 pb-3">
                <span className="text-slate-400 text-sm">اسم العميل</span>
                <span className="font-bold text-slate-100">{activationResult?.adminName || adminName}</span>
              </div>
              <div className="flex justify-between items-center pb-1">
                <span className="text-slate-400 text-sm">خطة الاشتراك</span>
                <span className="font-bold text-emerald-300 bg-emerald-950/40 px-3 py-1 rounded-full text-sm">
                   مفعل ({duration})
                </span>
              </div>
            </div>

            <Button 
                onClick={onActivated} 
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-14 shadow-md rounded-xl mt-6 text-lg"
            >
                متابعة للنظام
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
`;

fs.writeFileSync('src/components/ActivationScreen.tsx', file, 'utf-8');
console.log('Done rewriting into dark mode!');
