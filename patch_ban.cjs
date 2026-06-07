const fs = require('fs');
let code = fs.readFileSync('admin-bot.cjs', 'utf-8');

// 1. Add "Ban Clients" button
const oldButtons = `        inline_keyboard: [
          [{ text: '📋 عرض قائمة العملاء', callback_data: 'cmd_users' }],
          [{ text: '✅ فك الحظر عن جهاز', callback_data: 'cmd_unban_list' }],
          [{ text: '🔄 تحديث قائمة الحظر في الجروب', callback_data: 'cmd_sync' }]`;

// We inject the new button before "فك الحظر"
code = code.replace(/inline\_keyboard\:\s*\[[\s]+\[\{\s*text\:\s*\'[^\']+\'\,\s*callback\_data\s*\:\s*\'cmd\_users\'\s*\}\]\]\,[\s]+\[\{\s*text\:\s*\'[^\']+\'\,\s*callback\_data\s*\:\s*\'cmd\_unban\_list\'\s*\}\]\]/g, 
  `inline_keyboard: [\n          [{ text: '📋 عرض قائمة العملاء', callback_data: 'cmd_users' }],\n          [{ text: '🚫 حظر العملاء', callback_data: 'cmd_ban_clients_list' }],\n          [{ text: '✅ فك الحظر عن جهاز', callback_data: 'cmd_unban_list' }]`);

// 2. Add callback query handling for 'cmd_ban_clients_list' and 'docmd_ban_{hwid}'
const banLogic = `    else if (data === 'cmd_ban_clients_list') {
      const activeUsers = usersData.filter(u => !bannedData.hwids.includes(u.hwid));
      if (activeUsers.length === 0) {
        bot.sendMessage(chatId, "لا يوجد عملاء نشطين حالياً لحظرهم.");
      } else {
        const keyboard = activeUsers.map(u => {
          const name = u.client_name ? u.client_name : u.hwid;
          return [{ text: \`🚫 حظر: \${name.substring(0, 25)}\`, callback_data: \`docmd_ban_\${u.hwid}\` }];
        });
        
        bot.sendMessage(chatId, "اختر العميل الذي تريد حظره نهائياً:", {
          reply_markup: { inline_keyboard: keyboard }
        });
      }
    }
    else if (data.startsWith('docmd_ban_')) {
      const hwid = data.replace('docmd_ban_', '');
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
        
        try {
          await bot.editMessageText(\`🚫 تم حظر العميل بنجاح: \n<b>hwid:</b> <code>\${hwid}</code>\n<b>الاسم:</b> \${user ? user.client_name : 'غير مسجل'}\`, {
            chat_id: chatId,
            message_id: query.message.message_id,
            parse_mode: 'HTML'
          });
        } catch(e) {}
        
        await syncBannedMessageToTelegram();
      } else {
        bot.sendMessage(chatId, "⚠️ هذا الجهاز محظور بالفعل.");
      }
    }`;

// Inject into callback query handling
const targetPoint = "    else if (data === 'cmd_unban_list') {";
if (code.includes(targetPoint)) {
  code = code.replace(targetPoint, banLogic + "\n" + targetPoint);
  fs.writeFileSync('admin-bot.cjs', code);
  console.log('patched ban menu');
} else {
    console.log('could not find target point');
}
