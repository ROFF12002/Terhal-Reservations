const fs = require('fs');
let code = fs.readFileSync('admin-bot.cjs', 'utf-8');

// The file might contain \r\n or \n. Let's use regex to find the `else if (data === 'cmd_unban_list') {` block 

const rxUnbanList = /else\s+if\s*\(data\s*\=\=\=\s*[\'\"]cmd\_unban\_list[\'\"]\)\s*\{/;

const banLogic = `    else if (data === 'cmd_ban_clients_list') {
      const activeUsers = usersData.filter(u => !bannedData.hwids.includes(u.hwid));
      if (activeUsers.length === 0) {
        bot.sendMessage(chatId, "لا يوجد عملاء نشطين حالياً لحظرهم.");
      } else {
        const keyboard = activeUsers.map(u => {
          const name = u.client_name ? u.client_name : u.hwid;
          return [{ text: \`🚫 حظر: \${name.substring(0, 25)}\`, callback_data: \`docan_\${u.hwid.substring(0, 50)}\` }]; // Shorten hwid in data if needed but telegram limits callback payload to 64 bytes 'docan_'+hwid is ~22 bytes
        });
        
        bot.sendMessage(chatId, "اختر العميل الذي تريد حظره نهائياً:", {
          reply_markup: { inline_keyboard: keyboard }
        });
      }
    }
    else if (data.startsWith('docan_')) {
      const hwid = data.replace('docan_', '');
      const user = usersData.find(u => u.hwid === hwid);
      
      if (!bannedData.hwids.includes(hwid)) {
        bannedData.hwids.push(hwid);
        if (!bannedData.bannedList) bannedData.bannedList = [];
        
        bannedData.bannedList.push({ 
          hwid: hwid, 
          client_name: user ? user.client_name : '', 
          client_phone: user ? user.client_phone : '' 
        });
        saveBannedData();
        syncBannedMessageToTelegram();
        
        try {
          await bot.editMessageText(\`🚫 تم حظر العميل بنجاح\\n\\n<b>الكود:</b> <code>\${hwid}</code>\\n<b>الاسم:</b> \${user ? user.client_name : 'غير مسجل'}\`, {
            chat_id: chatId,
            message_id: query.message.message_id,
            parse_mode: 'HTML'
          });
        } catch(e) {
          bot.sendMessage(chatId, "🚫 تم حظر العميل بنجاح.");
        }
      } else {
        bot.sendMessage(chatId, "⚠️ هذا الجهاز محظور بالفعل.");
      }
    }\n    `;

if (rxUnbanList.test(code)) {
  code = code.replace(rxUnbanList, match => banLogic + match);
  
  // also add button
  code = code.replace(/\[\s*\{\s*text:\s*\'(?:[^']+)?\',\s*callback_data:\s*\'cmd_users\'\s*\}\s*\]\,/g, 
  "[{ text: '📋 عرض قائمة العملاء', callback_data: 'cmd_users' }],\n          [{ text: '🚫 حظر العملاء', callback_data: 'cmd_ban_clients_list' }],");

  fs.writeFileSync('admin-bot.cjs', code);
  console.log('patched ban menu using regex');
} else {
  console.log('could not find unban list via regex');
}