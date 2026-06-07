const fs = require('fs');

let code = fs.readFileSync('src/components/SettingsSection.tsx', 'utf-8');

code = code.replace(
  "useState<{valid: boolean, type?: string, expiry?: number, message?: string, reason?: string} | null>(null);",
  "useState<{valid: boolean, type?: string, expiry?: number, message?: string, reason?: string, adminName?: string, clientPhone?: string} | null>(null);"
);

const infoBox = `
                    {(subscriptionInfo.adminName || subscriptionInfo.clientPhone) && (
                      <div className="bg-card p-4 rounded-xl border border-border shadow-sm flex flex-col sm:flex-row gap-4 mt-4 text-right" dir="rtl">
                        <div className="flex-1">
                          <p className="text-xs text-muted-foreground mb-1">اسم العميل ورقم الاشتراك</p>
                          <p className="font-bold text-lg">{subscriptionInfo.adminName || 'غير مسجل'}</p>
                          {subscriptionInfo.clientPhone && <p className="font-mono text-primary text-sm mt-1">{subscriptionInfo.clientPhone}</p>}
                        </div>
                      </div>
                    )}
`;

code = code.replace(
  /\{subscriptionInfo\.valid && subscriptionInfo\.type === 'lifetime'/,
  infoBox + "\n                    {subscriptionInfo.valid && subscriptionInfo.type === 'lifetime'"
);

fs.writeFileSync('src/components/SettingsSection.tsx', code, 'utf-8');
console.log('patched SettingsSection.tsx');