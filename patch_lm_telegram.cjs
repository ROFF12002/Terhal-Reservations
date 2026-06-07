const fs = require('fs');
let code = fs.readFileSync('LicenseManager.cjs', 'utf-8');

const regex = /metaText = `\\nًں‘¤ <b>ط§ط³ظ… ط§ظ„ظ…ط¯ظٹط±:<\/b> \$\{meta\.adminName\}\\nâŒ› <b>ط§ظ„ظ…ط¯ط© ط§ظ„ظ…ط·ظ„ظˆط¨ط©:<\/b> \$\{meta\.duration \|\| 'ط؛ظٹط± ظ…طط¯ط¯'\}\\n`;/;

const newLine = "`\\n👤 <b>اسم العميل:</b> ${meta.adminName}\\n📱 <b>رقم الهاتف:</b> ${meta.clientPhone || '-'}\\n⏳ <b>المدة المطلوبة:</b> ${meta.duration || 'غير محدد'}\\n`;";

code = code.replace(regex, "metaText = " + newLine);
fs.writeFileSync('LicenseManager.cjs', code);
console.log('patched LicenseManager sendActivationRequestToTelegram');