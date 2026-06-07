const fs = require('fs');
let code = fs.readFileSync('admin-bot.cjs', 'utf-8');

// 1. Edit the Inline Keyboards (2 places: /start and /sync usually)
// Let's replace the whole array.
const oldKeyboardStr =           [{ text: '📋 عرض قائمة العملاء', callback_data: 'cmd_users' }],
          [{ text: '✅ فك الحظر عن جهاز', callback_data: 'cmd_unban_list' }],;

const newKeyboardStr =           [{ text: '📋 عرض قائمة العملاء', callback_data: 'cmd_users' }],
          [{ text: '🚫 حظر العملاء', callback_data: 'cmd_ban_clients_list' }],
          [{ text: '🗑️ حذف العملاء', callback_data: 'cmd_delete_clients_list' }],
          [{ text: '✅ فك الحظر عن جهاز', callback_data: 'cmd_unban_list' }],;

code = code.replace(oldKeyboardStr, newKeyboardStr);
// Just in case it occurs multiple times, we replace all:
code = code.split(oldKeyboardStr).join(newKeyboardStr);


// 2. Change cmd_users UI format (Just swap <b> for <code> globally where it prints client_name in cmd_users)
// We replace exactly the line.
const oldUsersLine = "\\. <b>\\</b> - (مدة: \\)\\\\n;";
const newUsersLine = "\\. <code>\\</code> - (مدة: \\)\\\\n\\\\n;";

code = code.replace('reply += ${i+1}. <b></b> - (مدة: )\\n;', 'reply += ${i+1}. <code></code> - (مدة: )\\n\\n;');

// 3. Add Ban and Delete Action Logic inside the callback_query listener

const newLogic = 
  else if (data === 'cmd_ban_clients_list') {
    const activeUsers = usersData.filter(u => !bannedData.hwids.includes(u.hwid));
    if (activeUsers.length === 0) {
      bot.sendMessage(chatId, "لا يوجد عملاء نشطين حالياً لحظرهم.");
    } else {
      const keyboard = activeUsers.map(u => {
        const name = u.client_name ? u.client_name : u.hwid;
        return [{ text: \🚫 حظر: \\, callback_data: \docan_\\ }];
      });
      bot.sendMessage(chatId, "اختر العميل الذي تريد حظره نهائياً:", { reply_markup: { inline_keyboard: keyboard } });
    }
  }
  else if (data.startsWith('docan_')) {
    const hwid = data.replace('docan_', '');
    const user = usersData.find(u => u.hwid === hwid);
    if (!bannedData.hwids.includes(hwid)) {
      bannedData.hwids.push(hwid);
      if (!bannedData.bannedList) bannedData.bannedList = [];
      bannedData.bannedList.push({ 
        hwid: hwid, client_name: user ? user.client_name : '', client_phone: user ? user.client_phone : '' 
      });
      saveBannedData();
      // wait for sync if we wanted: syncBannedMessageToTelegram(GROUP_CHAT_ID);
      try {
        await bot.editMessageText(\🚫 تم حظر العميل بنجاح:\\n\\n<b>الكود:</b> <code>\</code>\\n<b>الاسم:</b> \\, {
          chat_id: chatId, message_id: query.message.message_id, parse_mode: 'HTML'
        });
      } catch(e) { bot.sendMessage(chatId, "🚫 تم حظر العميل بنجاح."); }
    } else {
      bot.sendMessage(chatId, "⚠️ هذا الجهاز محظور بالفعل.");
    }
  }
  else if (data === 'cmd_delete_clients_list') {
    if (usersData.length === 0) {
      bot.sendMessage(chatId, "لا يوجد عملاء حالياً لحذفهم.");
    } else {
      const keyboard = usersData.map(u => {
        const name = u.client_name ? u.client_name : u.hwid;
        return [{ text: \🗑️ حذف: \\, callback_data: \dodel_\\ }];
      });
      bot.sendMessage(chatId, "اختر العميل الذي تريد حذفه نهائياً من قاعدة البيانات:", { reply_markup: { inline_keyboard: keyboard } });
    }
  }
  else if (data.startsWith('dodel_')) {
    const hwid = data.replace('dodel_', '');
    const userIndex = usersData.findIndex(u => u.hwid === hwid);
    if (userIndex !== -1) {
      const userName = usersData[userIndex].client_name;
      usersData.splice(userIndex, 1);
      saveUsersData();
      try {
        await bot.editMessageText(\🗑️ تم حذف العميل بنجاح من النظام:\\n<b>الاسم:</b> \\\n<code>\</code>\, {
          chat_id: chatId, message_id: query.message.message_id, parse_mode: 'HTML'
        });
      } catch(e) { bot.sendMessage(chatId, "🗑️ تم حذف العميل بنجاح."); }
    } else {
      bot.sendMessage(chatId, "⚠️ العميل غير موجود أو تم حذفه مسبقاً.");
    }
  }
;

const insertMarker = "  else if (data === 'cmd_unban_list') {";
if (code.includes(insertMarker)) {
  code = code.replace(insertMarker, newLogic + "\\n" + insertMarker);
  fs.writeFileSync('admin-bot.cjs', code);
  console.log("Successfully patched admin-bot.cjs");
} else {
  console.log("Failed to find insert marker cmd_unban_list inside admin-bot.cjs");
}
