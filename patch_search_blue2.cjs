const fs = require('fs');
let code = fs.readFileSync('admin-bot.cjs', 'utf-8');

const regex = /reply \+\= \`\$\{i\+1\}\. \<b\>\$\{u\.client_name \|\| .*?\<\/b\> \- \(.*?\:\s*\$\{u\.duration\}\)\\n.*?\$\{getActivationCode\(.*?u\.expiry_date\)\}\<\/code\>\\n\`;/gm;

let newText = 'reply += `${i+1}. <b>${u.client_name || \\'بدون اسم\\'}</b>  <code>/search ${u.client_name || u.hwid}</code> - (مدة: ${u.duration})\\n🔑 الكود: <code>${getActivationCode(u.hwid, u.expiry_date)}</code>\\n\\n`;';

if (regex.test(code)) {
  code = code.replace(regex, newText);
  fs.writeFileSync('admin-bot.cjs', code);
  console.log('Replaced successfully.');
} else {
  console.log('Regex did not match.');
}
