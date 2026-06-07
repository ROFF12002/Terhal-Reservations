const fs = require('fs');
let code = fs.readFileSync('admin-bot.cjs', 'utf-8');

// 1. Fix the cmd_users layout to just show exactly like before but with code tags around name
const regexUsers = /reply \+\= \`\$\{i\+1\}\.\s*\<b\>.*?\<\/b\>\s*\<code\>\/search.+?\}?\<\/code\>\s*\-\s*\(.*?\:\\s*\$\{u\.duration\}\)\\n.*?\n\\n\`;/gm;
const regexUsersAlt = /reply \+\= \`\$\{i\+1\}\.\s+\<b\>.+?\<\/b\>.+?\\n\`;/gm;

let newUsersLayout = "reply += `${i+1}. <code>${u.client_name || 'بدون اسم'}</code> - (مدة: ${u.duration})\\n🔑 رمز التفعيل: <code>${getActivationCode(u.hwid, u.expiry_date)}</code>\\n\\n`;";

// Using substring replacement to be totally safe
let idx1 = code.indexOf('usersData.forEach((u, i) => {');
let idx2 = code.indexOf('});', idx1);

if (idx1 > -1 && idx2 > -1) {
  let chunk = code.substring(idx1, idx2);
  let modifiedChunk = chunk.replace(/reply \+\= \`\$\{i\+1\}.+?\\n\\n\`\;/, newUsersLayout);
  code = code.replace(chunk, modifiedChunk);
}

// 2. Add Delete feature
// Add button "🗑️ حذف العملاء"
code = code.replace(/\{ text\: \'🚫 حظر العملاء\'\, callback\_data\: \'cmd\_ban\_clients\_list\' \}\]\,/g,
  `{ text: '🚫 حظر العملاء', callback_data: 'cmd_ban_clients_list' }],\n          [{ text: '🗑️ حذف العملاء', callback_data: 'cmd_delete_clients_list' }],`);

const deleteLogic = `
    else if (data === 'cmd_delete_clients_list') {
      if (usersData.length === 0) {
        bot.sendMessage(chatId, "لا يوجد عملاء حالياً لحذفهم.");
      } else {
        const keyboard = usersData.map(u => {
          const name = u.client_name ? u.client_name : u.hwid;
          return [{ text: \`🗑️ حذف: \${name.substring(0, 25)}\`, callback_data: \`dodel_\${u.hwid.substring(0, 50)}\` }];
        });
        
        bot.sendMessage(chatId, "اختر العميل الذي تريد حذفه نهائياً من قاعدة البيانات:", {
          reply_markup: { inline_keyboard: keyboard }
        });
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
          await bot.editMessageText(\`🗑️ تم حذف العميل بنجاح من النظام:\\n<b>الاسم:</b> \${userName || 'غير مسجل'}\\n<code>\${hwid}</code>\`, {
            chat_id: chatId,
            message_id: query.message.message_id,
            parse_mode: 'HTML'
          });
        } catch(e) {
          bot.sendMessage(chatId, "🗑️ تم حذف العميل بنجاح.");
        }
      } else {
        bot.sendMessage(chatId, "⚠️ العميل غير موجود أو تم حذفه مسبقاً.");
      }
    }
`;

// Insert deleteLogic after ban logic
const banEndIndex = code.indexOf(`bot.sendMessage(chatId, "⚠️ هذا الجهاز محظور بالفعل.");`);
if (banEndIndex > -1) {
  const insertIndex = code.indexOf('}', banEndIndex) + 1;
  code = code.substring(0, insertIndex) + deleteLogic + code.substring(insertIndex);
}

fs.writeFileSync('admin-bot.cjs', code);
console.log("Patched format and added delete feature.");
