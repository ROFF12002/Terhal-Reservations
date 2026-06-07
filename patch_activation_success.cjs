const fs = require('fs');
let code = fs.readFileSync('src/components/ActivationScreen.tsx', 'utf-8');

// Update state declaration
code = code.replace(`const [step, setStep] = useState<1 | 2>(1);`, `const [step, setStep] = useState<1 | 2 | 3>(1);\n  const [activationResult, setActivationResult] = useState<any>(null);`);

// Update handleActivate logic
const oldHandleActivate = `        const result = await ipcRenderer.invoke("license:verify", licenseKey.trim());
        
        if (result.valid) {
          toast.success(result.message || "تم التفعيل بنجاح!");
          onActivated(); // unlock app
        } else {
          setError(result.reason || "كود التفعيل غير صالح");
        }`;

const newHandleActivate = `        const result = await ipcRenderer.invoke("license:verify", licenseKey.trim());
        
        if (result.valid) {
          toast.success(result.message || "تم التفعيل بنجاح!");
          
          try {
            const checkStatus = await ipcRenderer.invoke("license:check-status");
            setActivationResult({
              ...result,
              adminName: checkStatus?.adminName || adminName || 'عميل مسجل',
            });
          } catch(e) {
            setActivationResult({
              ...result,
              adminName: adminName || 'عميل مسجل',
            });
          }
          
          setStep(3); // Show Success Screen instead of immediate continue
        } else {
          setError(result.reason || "كود التفعيل غير صالح");
        }`;

code = code.replace(oldHandleActivate, newHandleActivate);

// Hide header on step 3
const oldHeader = `<div className="flex justify-center mb-6">
          <div className="bg-emerald-100 p-4 rounded-full text-emerald-600">
            <ShieldCheck size={48} />
          </div>
        </div>

        <h1 className="text-2xl font-bold text-slate-800 text-center mb-2">
          تفعيل نظام ترحال
        </h1>
        <p className="text-slate-500 text-center mb-8 text-sm">
          هذه النسخة غير مفعلة أو انتهت صلاحيتها. يرجى إكمال إعداد التفعيل.
        </p>`;

code = code.replace(oldHeader, `{step !== 3 && (\n          <>\n            ${oldHeader}\n          </>\n        )}`);

// Add Step 3 UI before the closing div
const step3UI = `
        {step === 3 && (
          <div className="space-y-6 animate-in zoom-in duration-500 text-center py-4">
            <div className="flex justify-center mb-4">
              <div className="bg-emerald-100 p-5 rounded-full text-emerald-600 ring-4 ring-emerald-50">
                <ShieldCheck size={64} />
              </div>
            </div>
            
            <div className="space-y-2">
              <h2 className="text-3xl font-bold text-slate-800">تم التفعيل بنجاح!</h2>
              <p className="text-emerald-600 font-medium">مرحباً بك في نظام ترحال</p>
            </div>
            
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 mt-6 text-right space-y-3">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <span className="text-slate-500 text-sm">اسم العميل</span>
                <span className="font-bold text-slate-800">{activationResult?.adminName}</span>
              </div>
              <div className="flex justify-between items-center pb-1">
                <span className="text-slate-500 text-sm">خطة الاشتراك</span>
                <span className="font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full text-sm">
                  {activationResult?.type === 'lifetime' ? 'مدى الحياة (Lifetime)' : 'اشتراك مؤقت'}
                </span>
              </div>
              {activationResult?.expiry && (
               <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                    <span className="text-slate-500 text-sm">تاريخ الانتهاء</span>
                    <span className="font-semibold text-slate-800" dir="ltr">
                         {new Date(activationResult.expiry).toLocaleDateString('en-GB')}
                    </span>
               </div>
              )}
            </div>

            <Button 
                onClick={onActivated} 
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-14 shadow-md rounded-xl mt-6 text-lg"
            >
                متابعة للنظام
            </Button>
          </div>
        )}
`;

code = code.replace(/      <\/div>\s*<\/div>\s*\);\s*}\s*$/, step3UI + '      </div>\n    </div>\n  );\n}\n');

fs.writeFileSync('src/components/ActivationScreen.tsx', code);
console.log('Patched ActivationScreen.tsx to include Step 3 success screen.');
