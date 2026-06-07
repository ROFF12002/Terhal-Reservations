const fs = require('fs');

const settingsPath = 'src/components/SettingsSection.tsx';
let settingsCode = fs.readFileSync(settingsPath, 'utf8');
settingsCode = settingsCode.split("await supabase.from('encrypted_bookings').update({ data_ciphertext: 'FACTORY_RESET' }).eq('email', email);").join("await supabase.from('encrypted_bookings').delete().eq('email', email);\n            await supabase.from('backup_records').delete().eq('email', email);");
fs.writeFileSync(settingsPath, settingsCode);

const syncPath = 'src/lib/syncEngine.ts';
let syncCode = fs.readFileSync(syncPath, 'utf8');
const oldAnchor = 'if (data && data.data_ciphertext) {\n' +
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
const newAnchor = 'if (!data || !data.data_ciphertext) {\n' +
'      const lastKnown = localStorage.getItem(\\'terhal_last_known_hash\\');\n' +
'      const isPendingSync = localStorage.getItem(\\'terhal_pending_sync\\') === \\'true\\';\n' +
'      if (lastKnown && !isPendingSync) {\n' +
'        const originalRemoveItem = window.localStorage.constructor.prototype.removeItem;\n' +
'        originalRemoveItem.call(localStorage, \\'terhal_last_known_hash\\');\n\n' +
'        if (window.require) {\n' +
'          const { ipcRenderer } = window.require(\\'electron\\');\n' +
'          ipcRenderer.invoke(\\'app-factory-reset\\', { shouldBackup: false }).then(() => {\n' + // Fixed typo here
'            window.location.reload();\n' +
'          }).catch(console.error);\n' +
'        } else {\n' +
'          localStorage.clear();\n' +
'          window.location.reload();\n' +
'        }\n' +
'        return;\n' +
'      }\n' +
'      return;\n' +
'    }\n' +
'\n    if (data && data.data_ciphertext) {';

syncCode = syncCode.split(oldAnchor).join(newAnchor);
fs.writeFileSync(syncPath, syncCode);

console.log('Reverted script with cloud delete.');
