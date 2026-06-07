const fs = require('fs');

let code = fs.readFileSync('src/components/ActivationScreen.tsx', 'utf-8');

const oldButton = `<Button 
              onClick={generateCustomHwid} 
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-12"
              disabled={loading || !adminName.trim()}
            >
              {loading ? "ط¬ط§ط±ظٹ ط§ظ„طھط¬ظ‡ظٹط²..." : "طھظˆظ„ظٹط¯ ظƒظˆط¯ ط§ظ„ط¬ظ‡ط§ط² ط§ظ„ظ…ط®طµطµ"}
            </Button>`;

const newButton = `<Button 
              onClick={generateCustomHwid} 
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-12"
              disabled={loading || !adminName.trim()}
            >
              {loading ? "جاري التجهيز..." : "توليد كود الجهاز المخصص"}
            </Button>
            
            <div className="relative flex items-center py-4">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink-0 mx-4 text-slate-400 text-xs">أو</span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            <Button 
              onClick={() => setStep(2)} 
              variant="outline"
              className="w-full text-slate-600 font-medium h-12 bg-white"
            >
              <Key size={16} className="ml-2" />
              لدي سيريال تفعيل مسبق
            </Button>
`;

code = code.replace(/<Button \s*onClick=\{generateCustomHwid\}[\s\S]*?<\/Button>/, newButton);

fs.writeFileSync('src/components/ActivationScreen.tsx', code);
console.log('Done');