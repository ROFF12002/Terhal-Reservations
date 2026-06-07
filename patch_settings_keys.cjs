const fs = require('fs');

let file = fs.readFileSync('src/components/SettingsSection.tsx', 'utf-8');

// 1. imports
file = file.replace(/import \{ PlusCircle, Trash2, /, "import { PlusCircle, Trash2, Eye, EyeOff, Copy, ");

// 2. add to state type
file = file.replace(
  /const \[subscriptionInfo, setSubscriptionInfo\] = useState<\{valid: boolean, type\?: string, expiry\?: number, message\?: string, reason\?: string, adminName\?: string, clientPhone\?: string\} \| null>\(null\);/,
  "const [subscriptionInfo, setSubscriptionInfo] = useState<{valid: boolean, type?: string, expiry?: number, message?: string, reason?: string, adminName?: string, clientPhone?: string, hwid?: string, licenseKey?: string} | null>(null);\n  const [showSensitive, setShowSensitive] = useState(false);"
);

// 3. inject to UI in the subscription block
const injectionTarget = /\{subscriptionInfo\.clientPhone && <p className="font-mono text-primary text-sm mt-1">\{subscriptionInfo\.clientPhone\}<\/p>\}\n\s*<\/div>\n\s*<\/div>\n\s*\)\}/;

const injectPayload = `{subscriptionInfo.clientPhone && <p className="font-mono text-primary text-sm mt-1">{subscriptionInfo.clientPhone}</p>}
                        </div>
                      </div>
                    )}
                    
                    {/* Device & License keys section */}
                    {(subscriptionInfo.hwid || subscriptionInfo.licenseKey) && (
                      <div className="bg-card p-4 rounded-xl border border-border shadow-sm mt-4 text-right" dir="rtl">
                        <div className="flex justify-between items-center mb-3">
                          <p className="text-sm font-bold text-muted-foreground flex items-center gap-2">
                            معلومات الترخيص الفنية (سرية)
                          </p>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => setShowSensitive(!showSensitive)}
                            className="h-8 text-xs gap-1"
                          >
                            {showSensitive ? <><EyeOff size={14}/> إخفاء</> : <><Eye size={14}/> إظهار</>}
                          </Button>
                        </div>
                        
                        <div className={\`space-y-3 transition-all duration-300 \${showSensitive ? 'opacity-100 h-auto' : 'opacity-0 h-0 overflow-hidden m-0'}\`}>
                          {subscriptionInfo.hwid && (
                            <div className="bg-background p-3 rounded-lg border border-border">
                               <div className="flex justify-between items-center">
                                 <span className="text-xs text-muted-foreground">كود الجهاز (Hardware ID):</span>
                                 <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-6 w-6" 
                                    onClick={() => {
                                      navigator.clipboard.writeText(subscriptionInfo.hwid!);
                                      toast.success('تم نسخ كود الجهاز');
                                    }}
                                  >
                                    <Copy size={12} />
                                  </Button>
                               </div>
                               <p className="font-mono text-sm mt-1 text-left" dir="ltr">{subscriptionInfo.hwid}</p>
                            </div>
                          )}
                          
                          {subscriptionInfo.licenseKey && (
                            <div className="bg-background p-3 rounded-lg border border-border">
                               <div className="flex justify-between items-center">
                                 <span className="text-xs text-muted-foreground">مفتاح الترخيص (License Key):</span>
                                 <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-6 w-6" 
                                    onClick={() => {
                                      navigator.clipboard.writeText(subscriptionInfo.licenseKey!);
                                      toast.success('تم نسخ مفتاح الترخيص');
                                    }}
                                  >
                                    <Copy size={12} />
                                  </Button>
                               </div>
                               <p className="font-mono text-sm mt-1 text-left break-all" dir="ltr">{subscriptionInfo.licenseKey}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}`;

if (file.match(injectionTarget)) {
  file = file.replace(injectionTarget, injectPayload);
  fs.writeFileSync('src/components/SettingsSection.tsx', file, 'utf-8');
  console.log('Settings patch successful');
} else {
  console.log('Could not find injection target');
}
