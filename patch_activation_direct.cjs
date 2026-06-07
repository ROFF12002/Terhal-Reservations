const fs = require('fs');

let code = fs.readFileSync('src/components/ActivationScreen.tsx', 'utf-8');

const regex = /<div className="relative flex items-center py-4">[\s\S]*?ظ„ط¯ظٹ ط³ظٹط±ظٹط§ظ„ طھظپط¹ظٹظ„ ظ…ط³ط¨ظ‚\s*<\/Button>/;

const newSerialInput = `<div className="relative flex items-center py-4">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink-0 mx-4 text-slate-400 text-xs">أو التفعيل المباشر</span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <label className="block text-sm font-medium text-slate-700 flex items-center gap-2 text-emerald-800">
                <Key size={16} />
                أدخل مفتاح التفعيل (Serial)
              </label>
              <div className="flex gap-2">
                <Input 
                  value={licenseKey}
                  onChange={(e) => setLicenseKey(e.target.value)}
                  placeholder="إذا كان السريال معك ضعه هنا..."
                  className="font-mono text-center tracking-wider bg-white flex-grow"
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
                <p className="text-red-600 text-xs text-center mt-2">{error}</p>
              )}
            </div>`;

code = code.replace(regex, newSerialInput);
fs.writeFileSync('src/components/ActivationScreen.tsx', code);
console.log('Modified');
