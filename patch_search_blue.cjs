const fs = require('fs');
let code = fs.readFileSync('admin-bot.cjs', 'utf-8');

// Replace the line in cmd_users
// Old: reply += `${i+1}. <b>${u.client_name || 'بدون اسم'}</b> - (مدة: ${u.duration})\\n🔑 الكود: <code>${getActivationCode(u.hwid, u.expiry_date)}</code>\\n`;
// We will replace the inner part using regex to be safe with encoding.

code = code.replace(/reply \+\= \`\$\{i\+1\}\. \<b\>\$\{u\.client_name \|\| .*?\<\/b\> \- \(.*?\:\s*\$\{u\.duration\}\)\\n.*?\n/gm, 
    "reply += `${i+1}. <b>${u.client_name || 'بدون اسم'}</b> - (مدة: ${u.duration})\\n🔍 <code>/search ${u.client_name || 'بدون اسم'}</code>\\n🔑 الكود: <code>${getActivationCode(u.hwid, u.expiry_date)}</code>\\n\\n`;\n");

fs.writeFileSync('admin-bot.cjs', code);
console.log('patched users list');