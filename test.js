const fs = require('fs');

const settingsPath = 'src/components/SettingsSection.tsx';
let settingsCode = fs.readFileSync(settingsPath, 'utf8');
settingsCode = settingsCode.replace(/await supabase\.from\('encrypted_bookings'\)\.delete\(\)\.eq\('email', email\);/g, "await supabase.from('encrypted_bookings').update({ data_ciphertext: 'FACTORY_RESET' }).eq('email', email);");
fs.writeFileSync(settingsPath, settingsCode);

const syncPath = 'src/lib/syncEngine.ts';
let syncCode = fs.readFileSync(syncPath, 'utf8');
const anchor = 'if (data && data.data_ciphertext) {';
const replacement = 'if (data && data.data_ciphertext) {\n' +
'      if (data.data_ciphertext === \\'FACTORY_RESET\\') {\n' +
'        const originalSetItem = window.localStorage.constructor.prototype.setItem;\n' +
'        originalSetItem.call(localStorage, \\'terhal_last_known_hash\\', \\'FACTORY_RESET\\');\n' +
'        if (window.require) {\n' +
'          const { ipcRenderer } = window.require(\\'electron\\');\n' +
'          ipcRenderer.invoke(\\'app-factory-reset\\', { shouldBackup: false }).then(() => {\n' +
'            window.location.reload();\n' +
'          }).catch(console.error);\n' +
'        } else {\n' +
'          localStorage.clear();\n' +
'          window.location.reload();\n' +
'        }\n' +
'        return;\n' +
'      }';
syncCode = syncCode.replace(anchor, replacement);
fs.writeFileSync(syncPath, syncCode);

const fmPath = 'FactoryManager.cjs';
let fmCode = fs.readFileSync(fmPath, 'utf8');
fmCode = fmCode.replace(/setTimeout\(\(\) => \{[\s\S]*?app\.relaunch\(\);[\s\S]*?app\.exit\(0\);[\s\S]*?\}, 1000\);/g, "setTimeout(() => { app.relaunch(); app.exit(0); }, 3000);");
fs.writeFileSync(fmPath, fmCode);

console.log('Patched');
