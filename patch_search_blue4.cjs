const fs = require('fs');
let code = fs.readFileSync('admin-bot.cjs', 'utf-8');

const strToFind = "reply += \`اسم العميل: \${u.client_name || 'غير مسجل'} 👤\\n\`;";
const replacement = "const isBannedStr = bannedData.hwids.includes(u.hwid) ? ' <b>[محظور 🚫]</b>' : '';\\n      reply += \`اسم العميل: \${u.client_name || 'غير مسجل'} \${isBannedStr} 👤\\n\`;";

code = code.replace(strToFind, replacement);
fs.writeFileSync('admin-bot.cjs', code, 'utf-8');
console.log('patched');