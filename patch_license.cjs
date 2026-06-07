const fs = require('fs');

let code = fs.readFileSync('LicenseManager.cjs', 'utf-8');

// Fix Unicode corruption
let newCode = code.replace(/reason: '\?\? .*?\!'/, "reason: '🚫 تم إيقاف الاشتراك أو حظر هذا الجهاز من الإدارة!'");

// Make currentStatus return meta
newCode = newCode.replace(/return localCheck;/g, `
    if (localCheck.valid) {
      if (fs.existsSync(this.getMetaPath())) {
        try {
          const meta = JSON.parse(fs.readFileSync(this.getMetaPath(), 'utf-8'));
          localCheck.adminName = meta.adminName || '';
          localCheck.clientPhone = meta.clientPhone || '';
        } catch(e) {}
      }
    }
    return localCheck;
`);

fs.writeFileSync('LicenseManager.cjs', newCode, 'utf-8');
console.log('patched LicenseManager');