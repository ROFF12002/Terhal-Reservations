const fs = require('fs');

// Path to our backup source that has no syntax errors and pure Arabic text.
// We are reading from uwzY.cjs which we restored
let code = fs.readFileSync('C:/Users/m/AppData/Roaming/Code/User/History/-23cd5c9c/uwzY.cjs', 'utf-8');

// 1. Fix the inline keyboard to add Ban and Delete
const oldKeyboardStr = `        [{ text: '📋 عرض قائمة العملاء', callback_data: 'cmd_users' }],
        [{ text: '✅ فك الحظر عن جهاز', callback_data: 'cmd_unban_list' }],
        [{ text: '🔄 تحديث قائمة الحظر في الجروب', callback_data: 'cmd_sync' }]`;

const newKeyboardStr = `        [{ text: '📋 عرض قائمة العملاء', callback_data: 'cmd_users' }],
        [{ text: '🚫 حظر العملاء', callback_data: 'cmd_ban_clients_list' }],
        [{ text: '🗑️ حذف العملاء', callback_data: 'cmd_delete_clients_list' }],
        [{ text: '✅ فك الحظر عن جهاز', callback_data: 'cmd_unban_list' }],
        [{ text: '🔄 تحديث قائمة الحظر في الجروب', callback_data: 'cmd_sync' }]`;

code = code.replace(oldKeyboardStr, newKeyboardStr);


// 2. Fix the cmd_users logic
const oldCmdUsers = `    } else {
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
    }`;

const newCmdUsers = `    } else {
      let reply = "📋 <b>قائمة العملاء المفعلين:</b>\\n\\n";
      usersData.forEach((u, i) => {
        reply += \`\${i+1}. \${u.client_name || 'بدون اسم'} - (مدة: \${u.duration})\\n\`;
        const codeToShow = u.activation_token ? u.activation_token : u.hwid;
        reply += \`الكود: 🔑 <code>\${codeToShow}</code>\\n\\n\`;
      });
      bot.sendMessage(chatId, reply, { parse_mode: 'HTML' });
    }`;

code = code.replace(oldCmdUsers, newCmdUsers);


// 3. Add Ban and Delete Action Logic inside the callback_query listener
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
    const user = usersData.find(u => u.hwid.includes(hwid)); // Find substring match since docan limits length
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
  }`;

const insertMarker = "  else if (data === 'cmd_unban_list') {";
if (code.includes(insertMarker) && !code.includes('cmd_ban_clients_list')) {
  code = code.replace(insertMarker, newLogic + "\n" + insertMarker);
} else if (code.includes('cmd_ban_clients_list')) {
  console.log("Ban logic is already present. Updating only keyboards and format.");
}

// 4. Overwrite admin-bot.cjs safely using standard Node fs
fs.writeFileSync('admin-bot.cjs', code, 'utf-8');
console.log("Successfully rebuilt admin-bot.cjs from clean backup!");
