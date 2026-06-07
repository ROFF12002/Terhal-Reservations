const fs = require('fs');

let code = fs.readFileSync('src/components/ActivationScreen.tsx', 'utf-8');

if (!code.includes('clientPhone')) {
  code = code.replace(
    'const [adminName, setAdminName] = useState<string>("");',
    'const [adminName, setAdminName] = useState<string>("");\n  const [clientPhone, setClientPhone] = useState<string>("");'
  );

  code = code.replace(
    'const id = await ipcRenderer.invoke("license:get-device-id", { adminName: adminName.trim(), duration });',
    'const id = await ipcRenderer.invoke("license:get-device-id", { adminName: adminName.trim(), clientPhone: clientPhone.trim(), duration });'
  );

  const phoneBlock = `
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <User size={16} /> رقم هاتف العميل (اختياري)
                </label>
                <Input 
                  placeholder="05xxxxxxx"
                  value={clientPhone}
                  onChange={e => setClientPhone(e.target.value)}
                  className="bg-slate-50 border-slate-200"
                />
              </div>
  `;

  code = code.replace(
    /(<div className="space-y-2">\s*<label className="text-sm font-medium text-slate-700 flex items-center gap-2">\s*<CalendarDays size=\{16\} \/>)/,
    phoneBlock + '\n$1'
  );

  fs.writeFileSync('src/components/ActivationScreen.tsx', code, 'utf-8');
  console.log('patched ActivationScreen.tsx');
}