const fs = require('fs');
let code = fs.readFileSync('admin-bot.cjs', 'utf-8');

code = code.replace(
  "reply += `${i+1}. <code>${u.client_name || 'بدون اسم'}</code> - (مدة: ${u.duration})\\n`;", 
  "reply += `${i+1}. <code>${u.client_name || 'بدون اسم'}</code> - (مدة: ${u.duration})\\n\\n`;"
);

fs.writeFileSync('admin-bot.cjs', code);
console.log("Spacing added!");