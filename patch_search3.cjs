const fs = require('fs');
let code = fs.readFileSync('admin-bot.cjs', 'utf-8');

const replacement = `      } else if (u.expiry_date === 'lifetime') {
          reply += \`📆 <b>تاريخ الانتهاء:</b> مدى الحياة\\n\`;
      }
      
      reply += \`\\n💻 <b>كود الجهاز (HWID):</b>\\n<code>\${u.hwid}</code>\`;
      reply += \`\\n🔑 <b>رمز التفعيل:</b>\\n<code>\${getActivationCode(u.hwid, u.expiry_date)}</code>\\n\`;
      bot.sendMessage(chatId, reply, { parse_mode: 'HTML' });`;

// Find `bot.sendMessage(chatId, reply, { parse_mode: 'HTML' });` in the `results.forEach(u => {` block
// I'll just use regex
code = code.replace(/\} else if \(u\.expiry\_date \=\=\= \'lifetime\'\) \{\s*reply \+\= \`.*?\\n\`\;\s*\}\s*reply \+\= \`\\n.*?\\n\<code\>\$\{u\.hwid\}\<\/code\>\`\;\s*bot\.sendMessage\(chatId\, reply\, \{ parse\_mode\: \'HTML\' \}\)\;/g, replacement);

fs.writeFileSync('admin-bot.cjs', code);
console.log('patched3');