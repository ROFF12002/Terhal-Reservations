const fs = require('fs');

let code = fs.readFileSync('admin-bot.cjs', 'utf-8');

// 1. Fix the users list (`/users` or `cmd_users`) to perfectly match Image 1 (without the word search)
const usersListRegex = /if\s*\(data === 'cmd_users'\) \{[\s\S]*?bot\.sendMessage\(chatId, reply, \{ parse_mode: 'HTML' \}\);\s*\}/;

const newCmdUsers = `if (data === 'cmd_users') {
    if (usersData.length === 0) {
      bot.sendMessage(chatId, "لا يوجد عملاء مسجلين ومُفعلين حالياً.");
    } else {
      let reply = "📋 <b>قائمة العملاء المفعلين:</b>\\n\\n";
      usersData.forEach((u, i) => {
        // Name is copyable instead of search command
        reply += \`\${i+1}. <code>\${u.client_name || 'بدون اسم'}</code> - (مدة: \${u.duration})\\n\`;
        reply += \`الكود: 🔑\\n<code>\${u.hwid}</code>\\n\\n\`;
      });
      bot.sendMessage(chatId, reply, { parse_mode: 'HTML' });
    }
  }`;

code = code.replace(usersListRegex, newCmdUsers);


// 2. Fix the `/search` command to completely match Image 2
const searchStart = code.indexOf('bot.onText(/\\/search');
let searchEnd = code.indexOf("bot.on('callback_query'");
if (searchEnd === -1) searchEnd = code.lastIndexOf('});') + 3;

if (searchStart !== -1 && searchEnd !== -1) {
  const newSearchCmd = `bot.onText(/\\/search (.+)/, (msg, match) => {
  const chatId = msg.chat.id;
  const keyword = match[1].trim().toLowerCase();
  
  const results = usersData.filter(u => 
    (u.client_name && u.client_name.toLowerCase().includes(keyword)) ||
    (u.client_phone && u.client_phone.includes(keyword)) ||
    (u.hwid && u.hwid.toLowerCase().includes(keyword))
  );

  if (results.length === 0) {
    return bot.sendMessage(chatId, "⚠️ لم يتم العثور على أي عميل يطابق بحثك.");
  }

  results.forEach(u => {
    let reply = \`<b>تفعيل نظام ترحال</b>\\n\`;
    reply += \`اسم العميل: \${u.client_name || 'غير مسجل'} 👤\\n\`;
    if (u.client_phone) reply += \`رقم الهاتف: \${u.client_phone} 📱\\n\`;
    reply += \`نوع التفعيل: \${u.duration} ⏳\\n\`;
    
    if (u.expiry_date && u.expiry_date !== 'lifetime') {
        const d = new Date(u.expiry_date);
        reply += \`تاريخ الانتهاء: \${d.getFullYear()}-\${d.getMonth()+1}-\${d.getDate()} 📅\\n\`;
    } else if (u.expiry_date === 'lifetime') {
        reply += \`تاريخ الانتهاء: مدى الحياة 📅\\n\`;
    }
    
    reply += \`\\nكود الجهاز (HWID): 💻\\n<code>\${u.hwid}</code>\\n\`;
    
    let tokenStr = u.activation_token;
    if (!tokenStr && u.expiry_date) {
        const SECRET_KEY = crypto.createHash('sha256').update('TERHAL_SUPER_SECRET_KEY_2026_!@#').digest();
        const cipher = crypto.createCipheriv('aes-256-cbc', SECRET_KEY, Buffer.alloc(16, 0));
        tokenStr = cipher.update(\`\${u.hwid}:\${u.expiry_date}\`, 'utf8', 'hex');
        tokenStr += cipher.final('hex');
    }

    if (tokenStr) {
        reply += \`\\nرمز التفعيل: 🔑\\n<code>\${tokenStr}</code>\`;
    }
    
    bot.sendMessage(chatId, reply, { parse_mode: 'HTML' });
  });
});

  `;
  code = code.substring(0, searchStart) + newSearchCmd + code.substring(searchEnd);
}

fs.writeFileSync('admin-bot.cjs', code, 'utf-8');
console.log("Updated both cmd_users layout and search layout perfectly.");