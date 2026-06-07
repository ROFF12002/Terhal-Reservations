import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input"; // Added Mail icon
import { Key, ShieldCheck, AlertCircle, User, CalendarDays, Mail } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabaseClient"; // Import supabase

interface ActivationScreenProps {
  onActivated: () => void;
}

export default function ActivationScreen({ onActivated }: ActivationScreenProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [activationResult, setActivationResult] = useState<any>(null);
  const [email, setEmail] = useState<string>(""); // New state for email

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitActivationRequest = async () => {
    if (!email.trim()) {
      toast.error("الرجاء إدخال البريد الإلكتروني");
      return;
    }
    setLoading(true);
    try {
      // Insert activation request into a Supabase table
      const { data, error: supabaseError } = await supabase
        .from('pending_activations') // Assuming a 'pending_activations' table
        .insert([
          {
            email: email.trim(),
            admin_name: "طلب عبر البريد", // Removed admin name input
            client_phone: "", // Removed phone input
            duration: "1y", // Default duration
            requested_at: new Date().toISOString(),
            status: 'pending'
          }
        ]);

      if (supabaseError) {
        throw supabaseError;
      }

      toast.success("✅ تم إرسال طلب التفعيل بنجاح! يرجى التواصل مع الإدارة للموافقة.", { duration: 7000 });
      setStep(2);
    } catch(e: any) {
      console.error("Error submitting activation request:", e);
      toast.error(e.message || "فشل إرسال طلب التفعيل. يرجى التواصل مع الإدارة يدوياً.");
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async () => {
    if (!email.trim()) {
      setError("الرجاء إدخال البريد الإلكتروني المرتبط بالترخيص");
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email.trim())) {
      setError("الرجاء إدخال بريد إلكتروني صالح");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Verify email against Supabase 'active_users' table
      let query = supabase
        .from('active_users')
        .select('*')
        .eq('email', email.trim());
      
      const { data, error: supabaseError } = await query.single();

      if (supabaseError) {
        if (supabaseError.code === 'PGRST116') { // No rows found
          setError("البريد الإلكتروني غير مسجل أو مفعل، يمكنك إرسال طلب تفعيل من الأسفل.");
        } else {
          throw supabaseError;
        }
      } else if (data) {
        if (!data.is_active) {
          setError("هذا الحساب غير نشط. يرجى التواصل مع الإدارة.");
        } else {
          toast.success("تم التفعيل بنجاح!");
          localStorage.setItem('user_email', email.trim()); // Save activated email for cloud sync
          localStorage.setItem('terhal_device_activated', 'true');
          onActivated(); // unlock app
        }
      } else {
        setError("بيانات التفعيل غير صالحة.");
      }
    } catch (e: any) {
      console.error("Activation error:", e);
      setError(e.message || "حدث خطأ أثناء الاتصال بنظام التفعيل.");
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
          هذه النسخة غير مفعلة. يرجى إدخال البريد الإلكتروني لتفعيل النسخة أو إرسال طلب جديد.
        </p>

        {step === 1 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="space-y-4">
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                  <Mail size={16} /> البريد الإلكتروني (المرخص)
                </label>
                <Input
                  type="email"
                  placeholder="your.email@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500 focus-visible:ring-emerald-500"
                  dir="ltr" 
                />
                <p className="text-xs text-slate-500">
                  يرجى إدخال البريد الإلكتروني للتحقق من الرخصة.
                </p>
              </div>

            </div>

            <div className="space-y-3 bg-slate-800/50 p-4 rounded-xl border border-slate-700">
              <div className="flex flex-col gap-3">
                <Button 
                  onClick={handleActivate}
                  disabled={loading || !email.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white w-full shadow-sm h-12 font-bold"
                >
                  {loading ? "..." : "تحقق من البريد ومتابعة"}
                </Button>
              </div>
              {error && (
                <p className="text-red-400 text-xs text-center mt-2">{error}</p>
              )}
            </div>
            
          </div>
        )}
      </div>
    </div>
  );
}
