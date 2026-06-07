const fs = require('fs');
let file = fs.readFileSync('src/components/SettingsSection.tsx', 'utf-8');
const codeToInject = `
          const authTemp = {
            terhal_e2ee_key: localStorage.getItem('terhal_e2ee_key'),
            user_email: localStorage.getItem('user_email'),
            offline_auth_token: localStorage.getItem('offline_auth_token')
          };
          localStorage.clear();
          for(let k in authTemp) {
             if(authTemp[k]) localStorage.setItem(k, authTemp[k]);
          }
          clearData();
`;
file = file.replace(/localStorage\.clear\(\);\s*clearData\(\);/, codeToInject);
fs.writeFileSync('src/components/SettingsSection.tsx', file);
console.log('web mode fixed.');