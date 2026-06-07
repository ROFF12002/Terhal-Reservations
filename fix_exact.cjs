const fs = require('fs');
let code = fs.readFileSync('admin-bot.cjs', 'utf-8');

const regexMap = /bot\.sendMessage\(chatId, `🚫 تم حظر الجهاز: \\n`\$\{hwid\}`\\nالعميل: \$\{clientName \|\| 'غير محدد'\}\\nرقم الهاتف: \$\{clientPhone \|\| 'غير محدد'\}\\n\(سيتم إيقافه تلقائياً عند اتصاله بالإنترنت\)`[^\n]*/;

code = code.replace(regexMap, "bot.sendMessage(chatId, `🚫 تم حظر الجهاز: \\n\\`${hwid}\\`\\nالعميل: ${clientName || 'غير محدد'}\\nرقم الهاتف: ${clientPhone || 'غير محدد'}\\n(سيتم إيقافه تلقائياً عند اتصاله بالإنترنت)`, { parse_mode: 'Markdown' });");
fs.writeFileSync('admin-bot.cjs', code);
console.log('Fixed again');