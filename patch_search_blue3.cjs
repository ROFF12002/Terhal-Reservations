const fs = require('fs');
let code = fs.readFileSync('admin-bot.cjs', 'utf-8');

const oldRegex = /reply \+\= \`\$\{i\+1\}\. \<b\>\$\{u\.client_name \|\| [^]+\}\<\/code\>\\n\`;/g;

// Find manually
let idx1 = code.indexOf('usersData.forEach((u, i) => {');
if (idx1 > -1) {
  let idx2 = code.indexOf('});', idx1);
  let chunk = code.substring(idx1, idx2);
  let modified = chunk.replace(/reply \+\= \`\$\{i\+1\}.+?\\n\`;/, 
    "reply += `${i+1}. <b>${u.client_name || 'بدون اسم'}</b> <code>/search ${u.client_name || u.hwid}</code> - (مدة: ${u.duration})\\n🔑 الكود: <code>${getActivationCode(u.hwid, u.expiry_date)}</code>\\n\\n`;");
  code = code.replace(chunk, modified);
  fs.writeFileSync('admin-bot.cjs', code);
  console.log("Patched successfully.");
} else {
  console.log("Could not find usersData loop.");
}
