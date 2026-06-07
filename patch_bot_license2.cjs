const fs = require('fs');
let content = fs.readFileSync('admin-bot.cjs', 'utf-8');

const t2 = "      reply += `⏳ <b>نوع التفعيل:</b> ${u.duration}\\n`;\n      \n      if (u.expiry_date && u.expiry_date !== 'lifetime') {";
const t2New = "      reply += `⏳ <b>نوع التفعيل:</b> ${u.duration}\\n`;\n      reply += `🔑 <b>رمز التفعيل:</b> <code>${getActivationCode(u.hwid, u.expiry_date)}</code>\\n`;\n      \n      if (u.expiry_date && u.expiry_date !== 'lifetime') {";

if (content.includes(t2)) {
  content = content.replace(t2, t2New);
} else {
    // maybe encoded
    content = content.replace(/reply \+\= \`\u23F3 \<\b\>ن\u0648ع الا\u0646تها\u0621(\s|\S)*?if \(u\.expiry\_date \&\& u\.expiry\_date \!\=\= \'lifetime\'\) \{/, 
`      reply += \`⏳ <b>نوع التفعيل:</b> \${u.duration}\\n\`;
      reply += \`🔑 <b>رمز التفعيل:</b> <code>\${getActivationCode(u.hwid, u.expiry_date)}</code>\\n\`;
      
      if (u.expiry_date && u.expiry_date !== 'lifetime') {`);

  // try plain replace with index 
  // Let me just replace `if (u.expiry_date && u.expiry_date !== 'lifetime') {` directly for search
}

fs.writeFileSync('admin-bot.cjs', content);
console.log('patched2');