const fs = require('fs');
const crypto = require('crypto');

let code = fs.readFileSync('admin-bot.cjs', 'utf-8');

// 1. Fix the inline keyboards in options object
code = code.replace(
/inline_keyboard:\s*\[[\s\S]*?\](?=\s*\})/g, 
`inline_keyboard: [
        [{ text: '📋 عرض قائمة العملاء', callback_data: 'cmd_users' }],
        [{ text: '🚫 حظر العملاء', callback_data: 'cmd_ban_clients_list' }],
        [{ text: '🗑️ حذف العملاء', callback_data: 'cmd_delete_clients_list' }],
        [{ text: '✅ فك الحظر عن جهاز', callback_data: 'cmd_unban_list' }],
        [{ text: '🔄 تحديث قائمة الحظر في الجروب', callback_data: 'cmd_sync' }]
      ]`
);

// 2. Fix the `/users` command to hide the "search" text and format the list beautifully
const oldCmdUsers = `if (data === 'cmd_users') {
    if (usersData.length === 0) {
      bot.sendMessage(chatId, "لا يوجد عملاء مسجلين ومُفعلين حالياً.");
      } else {
      let reply = "📋 <b>قائمة العملاء المفعلين:</b>\\n\\n";
      usersData.forEach((u, i) => {
        reply += \`\${i+1}. <b>\${u.client_name || 'بدون اسم'}</b> - (مدة: \${u.duration})\\n\`;
        if (u.activation_token) {
          reply += \`   🔑 <code>\${u.activation_token}</code>\\n\\n\`;
        } else {
          reply += \`\\n\`;
        }
      });
      reply += "للبحث التفصيلي عن عميل: <code>/search اسم_العميل</code>";
      bot.sendMessage(chatId, reply, { parse_mode: 'HTML' });
    }
  }`;

const newCmdUsers = `if (data === 'cmd_users') {
    if (usersData.length === 0) {
      bot.sendMessage(chatId, "لا يوجد عملاء مسجلين ومُفعلين حالياً.");
    } else {
      let reply = "📋 <b>قائمة العملاء المفعلين:</b>\\n\\n";
      usersData.forEach((u, i) => {
        reply += \`\${i+1}. <code>\${u.client_name || 'بدون اسم'}</code> - (مدة: \${u.duration})\\n\\n\`;
      });
      bot.sendMessage(chatId, reply, { parse_mode: 'HTML' });
    }
  }`;

code = code.replace(oldCmdUsers, newCmdUsers);

// 3. Fix the `/search` command to show everything exactly as the screenshot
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
    let reply = \`اسم العميل: \${u.client_name || 'غير مسجل'} 👤\\n\`;
    if (u.client_phone) reply += \`رقم الهاتف: \${u.client_phone} 📱\\n\`;
    reply += \`نوع التفعيل: \${u.duration} ⏳\\n\`;
    
    if (u.expiry_date && u.expiry_date !== 'lifetime') {
        const d = new Date(u.expiry_date);
        reply += \`تاريخ الانتهاء: \${d.getDate()}-\${d.getMonth()+1}-\${d.getFullYear()} 📅\\n\`;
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

// 4. Inject the Ban/Delete options into the callback_query listener
const newLogic = `
  else if (data === 'cmd_ban_clients_list') {
    const activeUsers = usersData.filter(u => !bannedData.hwids.includes(u.hwid));
    if (activeUsers.length === 0) {
      bot.sendMessage(chatId, "لا يوجد عملاء نشطين حالياً لحظرهم.");
    } else {
      const keyboard = activeUsers.map(u => {
        const name = u.client_name ? u.client_name : u.hwid;
        return [{ text: \`🚫 حظر: \${name.substring(0, 25)}\`, callback_data: \`docan_\${u.hwid.substring(0, 30)}\` }];
      });
      bot.sendMessage(chatId, "اختر العميل الذي تريد حظره نهائياً:", { reply_markup: { inline_keyboard: keyboard } });
    }
  }
  else if (data.startsWith('docan_')) {
    const hwid = data.replace('docan_', '');
    const user = usersData.find(u => u.hwid.includes(hwid));
    if (user && !bannedData.hwids.includes(user.hwid)) {
      bannedData.hwids.push(user.hwid);
      if (!bannedData.bannedList) bannedData.bannedList = [];
      bannedData.bannedList.push({ 
        hwid: user.hwid, client_name: user.client_name || '', client_phone: user.client_phone || '' 
      });
      saveBannedData();
      try {
        bot.editMessageText(\`🚫 تم حظر العميل بنجاح:\\n\\n<b>الكود:</b> <code>\${user.hwid}</code>\\n<b>الاسم:</b> \${user.client_name || 'غير مسجل'}\`, {
          chat_id: chatId, message_id: query.message.message_id, parse_mode: 'HTML'
        });
      } catch(e) { bot.sendMessage(chatId, "🚫 تم حظر العميل بنجاح."); }
    } else {
      bot.sendMessage(chatId, "⚠️ هذا الجهاز محظور بالفعل، أو غير موجود.");
    }
  }
  else if (data === 'cmd_delete_clients_list') {
    if (usersData.length === 0) {
      bot.sendMessage(chatId, "لا يوجد عملاء حالياً لحذفهم.");
    } else {
      const keyboard = usersData.map(u => {
        const name = u.client_name ? u.client_name : u.hwid;
        return [{ text: \`🗑️ حذف: \${name.substring(0, 25)}\`, callback_data: \`dodel_\${u.hwid.substring(0, 30)}\` }];
      });
      bot.sendMessage(chatId, "اختر العميل الذي تريد حذفه نهائياً من قاعدة البيانات:", { reply_markup: { inline_keyboard: keyboard } });
    }
  }
  else if (data.startsWith('dodel_')) {
    const hwid = data.replace('dodel_', '');
    const userIndex = usersData.findIndex(u => u.hwid.includes(hwid));
    if (userIndex !== -1) {
      const userName = usersData[userIndex].client_name;
      const fullHwid = usersData[userIndex].hwid;
      usersData.splice(userIndex, 1);
      saveUsersData();
      try {
        bot.editMessageText(\`🗑️ تم حذف العميل بنجاح من النظام:\\n<b>الاسم:</b> \${userName || 'غير مسجل'}\\n<code>\${fullHwid}</code>\`, {
          chat_id: chatId, message_id: query.message.message_id, parse_mode: 'HTML'
        });
      } catch(e) { bot.sendMessage(chatId, "🗑️ تم حذف العميل بنجاح."); }
    } else {
      bot.sendMessage(chatId, "⚠️ العميل غير موجود أو تم حذفه مسبقاً.");
    }
  }
`;

const insertMarker = "else if (data === 'cmd_unban_list') {";
if (code.indexOf(insertMarker) !== -1 && !code.includes('cmd_ban_clients_list')) {
  code = code.replace(insertMarker, newLogic + "\n  " + insertMarker);
}

fs.writeFileSync('admin-bot.cjs', code, 'utf-8');
console.log("Updated admin-bot.cjs perfectly!");