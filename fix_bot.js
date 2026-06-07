const fs = require('fs');

let code = fs.readFileSync('admin-bot.cjs', 'utf-8');

const regex = /bot\.sendMessage\(chatId,[^;]+\;/g;

const matches = code.match(regex);
if (matches) {
    for (const match of matches) {
        if (match.includes('طھظ… طط¸ط±')) {
            const replaceStr = "bot.sendMessage(chatId, `🚫 تم حظر الجهاز: \\n\\`${hwid}\\`\\nالعميل: ${clientName || 'غير محدد'}\\nرقم الهاتف: ${clientPhone || 'غير محدد'}\\n(سيتم إيقافه تلقائياً عند اتصاله بالإنترنت)`, { parse_mode: 'Markdown' });";
            code = code.replace(match, replaceStr);
        }
    }
}
fs.writeFileSync('admin-bot.cjs', code);

console.log('fixed');