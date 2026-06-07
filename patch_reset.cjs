const fs = require('fs');
const settingsPath = 'src/components/SettingsSection.tsx';
let settingsCode = fs.readFileSync(settingsPath, 'utf8');

settingsCode = settingsCode.replace(/await supabase\\.from\\('encrypted_bookings'\\)\\.delete\\(\\)\\.eq\\('email', email\\);/g, 
  wait supabase.from('encrypted_bookings').update({ data_ciphertext: 'FACTORY_RESET', updated_at: new Date().toISOString() }).eq('email', email););

fs.writeFileSync(settingsPath, settingsCode);

const syncPath = 'src/lib/syncEngine.ts';
let syncCode = fs.readFileSync(syncPath, 'utf8');
const anchor = 'if (data && data.data_ciphertext) {';
const replacement = \if (data && data.data_ciphertext) {
      if (data.data_ciphertext === 'FACTORY_RESET') {
        const originalSetItem = window.localStorage.constructor.prototype.setItem;
        originalSetItem.call(localStorage, 'terhal_last_known_hash', 'FACTORY_RESET');
        if (window.require) {
          const { ipcRenderer } = window.require('electron');
          ipcRenderer.invoke('app-factory-reset', { shouldBackup: false }).then(() => {
            window.location.reload();
          }).catch(console.error);
        } else {
          localStorage.clear();
          window.location.reload();
        }
        return;
      }\;
syncCode = syncCode.replace(anchor, replacement);
fs.writeFileSync(syncPath, syncCode);

const fmPath = 'FactoryManager.cjs';
let fmCode = fs.readFileSync(fmPath, 'utf8');
fmCode = fmCode.replace(/setTimeout\\(\\(\\) => \\{\\s*app\\.relaunch\\(\\);\\s*app\\.exit\\(0\\);\\s*\\},\\s*1000\\);/g, 
  'setTimeout(() => { app.relaunch(); app.exit(0); }, 3000);');
fs.writeFileSync(fmPath, fmCode);

console.log('Patched');