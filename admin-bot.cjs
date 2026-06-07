const TelegramBot = require('node-telegram-bot-api');
const crypto = require('crypto');
const fs = require('fs');

// التوكن الخاص بالبوت
const token = '8669592282:AAFax25j0R3oGaAAFQgb6i--GgUqlGIgjbo';
const GROUP_CHAT_ID = '-1003566957610'; // آيدي الجروب الذي تصله الطلبات
const SECRET_KEY = crypto.createHash('sha256').update('TERHAL_SUPER_SECRET_KEY_2026_!@#').digest();
const bot = new TelegramBot(token, { polling: true });

// ضبط قائمة الأوامر في التليجرام
bot.setMyCommands([
  { command: 'start', description: 'عرض قائمة الأوامر السريعة ولوحة التحكم' },
  { command: 'search', description: 'البحث عن المشتركين ومعلوماتهم (مثال: /search 1y)' },
  { command: 'ban', description: 'حظر جهاز معين بالرد على رسالته' }
]).catch(err => console.error('Error setting commands:', err));

const validDurations = ['5m', '1h', '1d', '1w', '1mo', '3mo', '6mo', '1y', 'lifetime'];

const BANNED_FILE = './banned_hwids.json';
const USERS_FILE = './users.json'; // ملف حفظ بيانات العملاء

let bannedData = { hwids: [], bannedList: [], sync_message_id: null };
let usersData = [];

if (fs.existsSync(BANNED_FILE)) {
  try {
    bannedData = JSON.parse(fs.readFileSync(BANNED_FILE, 'utf-8'));
  } catch(e) {}
}
if (fs.existsSync(USERS_FILE)) {
  try {
    usersData = JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8'));
  } catch(e) {}
}

function saveBannedData() {
  fs.writeFileSync(BANNED_FILE, JSON.stringify(bannedData, null, 2), 'utf-8');
}
function saveUsersData() {
  fs.writeFileSync(USERS_FILE, JSON.stringify(usersData, null, 2), 'utf-8');
}

// التزامن دائمًا مع رسالة الجروب (GROUP_CHAT_ID) حتى لو تم الضغط من الخاص
async function syncBannedMessageToTelegram() {
  const chatId = GROUP_CHAT_ID;
  const lines = (bannedData.bannedList || []).map(item => {
    let line = item.hwid;
    if (item.client_name) line += ' - ' + item.client_name;
    if (item.client_phone) line += ' - ' + item.client_phone;
    return line;
  });
  
  if (bannedData.hwids) {
    bannedData.hwids.forEach(hwid => {
      const exists = (bannedData.bannedList || []).find(x => x.hwid === hwid);
      if (!exists) lines.push(hwid);
    });
  }

  const text = `⛔️ BANNED_DEVICES ⛔️\n\n${lines.length > 0 ? lines.join('\n') : 'لا يوجد أجهزة محظورة.'}\n\n⚠️ الرجاء عدم حذف أو فك تثبيت هذه الرسالة لأن التطبيقات تعتمد عليها للتحقق من الحظر.`;
  
  if (bannedData.sync_message_id) {
    try {
      await bot.editMessageText(text, {
        chat_id: chatId,
        message_id: bannedData.sync_message_id
      });
      return;
    } catch (e) {
      // Message might have been deleted, proceed to create a new one
    }
  }

  try {
    const msg = await bot.sendMessage(chatId, text);
    bannedData.sync_message_id = msg.message_id;
    saveBannedData();
    await bot.pinChatMessage(chatId, msg.message_id, { disable_notification: true });
  } catch (e) {
    console.error("خطأ أثناء تحديث رسالة الحظر للمجموعة:", e.message);
  }
}

console.log('================================================================');
console.log('🚀 بوت الإدارة جاهز للعمل!');
console.log('================================================================');

// فتح القائمة عند كتابة /start أو /admin في الجروب أو في الخاص
bot.onText(/\/(start|admin|menu)/, (msg) => {
  const chatId = msg.chat.id;
  const reply = `أهلاً بك يا مدير! 🛡️\n\n🔑 <b>لتوليد تفعيل:</b> قم بعمل Reply بمدة الاشتراك (مثل 1y أو 1mo)\n🚫 <b>لحظر جهاز:</b> اعمل Reply على رسالة التفعيل بكلمة /ban\n\nإليك أزرار التحكم السريعة:`;
  
  const options = {
    parse_mode: 'HTML',
    reply_markup: {
      inline_keyboard: [
        [{ text: '📋 عرض قائمة العملاء', callback_data: 'cmd_users' }],
        [{ text: '🚫 حظر العملاء', callback_data: 'cmd_ban_clients_list' }],
        [{ text: '🗑️ حذف العملاء', callback_data: 'cmd_delete_clients_list' }],
        [{ text: '✅ فك الحظر عن جهاز', callback_data: 'cmd_unban_list' }],
        [{ text: '🔄 تحديث قائمة الحظر في الجروب', callback_data: 'cmd_sync' }]
      ]
    }
  };
  
  bot.sendMessage(chatId, reply, options);
});

bot.onText(/\/search (.+)/, (msg, match) => {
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
    let reply = `<b>تفعيل نظام ترحال</b>\n`;
    const isBannedStr = bannedData.hwids.includes(u.hwid) ? ' <b>[محظور 🚫]</b>' : '';
    reply += `اسم العميل: ${u.client_name || 'غير مسجل'} ${isBannedStr} 👤\n`;
    if (u.client_phone) reply += `رقم الهاتف: ${u.client_phone} 📱\n`;
    reply += `نوع التفعيل: ${u.duration} ⏳\n`;
    
    if (u.expiry_date && u.expiry_date !== 'lifetime') {
        const d = new Date(u.expiry_date);
        reply += `تاريخ الانتهاء: ${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()} 📅\n`;
    } else if (u.expiry_date === 'lifetime') {
        reply += `تاريخ الانتهاء: مدى الحياة 📅\n`;
    }
    
    reply += `\nكود الجهاز (HWID): 💻\n<code>${u.hwid}</code>\n`;
    
    let tokenStr = u.activation_token;
    if (!tokenStr && u.expiry_date) {
        const SECRET_KEY = crypto.createHash('sha256').update('TERHAL_SUPER_SECRET_KEY_2026_!@#').digest();
        const cipher = crypto.createCipheriv('aes-256-cbc', SECRET_KEY, Buffer.alloc(16, 0));
        tokenStr = cipher.update(`${u.hwid}:${u.expiry_date}`, 'utf8', 'hex');
        tokenStr += cipher.final('hex');
    }

    if (tokenStr) {
        reply += `\nرمز التفعيل: 🔑\n<code>${tokenStr}</code>`;
    }
    
    bot.sendMessage(chatId, reply, { parse_mode: 'HTML' });
  });
});

  bot.on('callback_query', async (query) => {
  const chatId = query.message.chat.id;
  const data = query.data;

  if (data === 'cmd_users') {
    const activeUsers = usersData.filter(u => !bannedData.hwids.includes(u.hwid));
    if (activeUsers.length === 0) {
      bot.sendMessage(chatId, "لا يوجد عملاء مسجلين ومُفعلين حالياً.");
    } else {
      let reply = "📝 <b>قائمة العملاء المفعلين:</b>\n\n";
      activeUsers.forEach((u, i) => {
        reply += `${i+1}. <code>/search ${u.client_name || 'بدون اسم'}</code> - (مدة: ${u.duration})\n\n`;
      });
      bot.sendMessage(chatId, reply, { parse_mode: 'HTML' });
    }
  } 
  else if (data === 'cmd_ban_clients_list') {
    const activeUsers = usersData.filter(u => !bannedData.hwids.includes(u.hwid));
    if (activeUsers.length === 0) {
      bot.sendMessage(chatId, "لا يوجد عملاء نشطين حالياً لحظرهم.");
    } else {
      const keyboard = activeUsers.map(u => {
        const name = u.client_name ? u.client_name : u.hwid;
        return [{ text: `🚫 حظر: ${name.substring(0, 25)}`, callback_data: `docan_${u.hwid.substring(0, 30)}` }];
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
      syncBannedMessageToTelegram();
      try {
        bot.editMessageText(`🚫 تم حظر العميل بنجاح:\n\n<b>الكود:</b> <code>${user.hwid}</code>\n<b>الاسم:</b> ${user.client_name || 'غير مسجل'}`, {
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
        return [{ text: `🗑️ حذف: ${name.substring(0, 25)}`, callback_data: `dodel_${u.hwid.substring(0, 30)}` }];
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
        bot.editMessageText(`🗑️ تم حذف العميل بنجاح من النظام:\n<b>الاسم:</b> ${userName || 'غير مسجل'}\n<code>${fullHwid}</code>`, {
          chat_id: chatId, message_id: query.message.message_id, parse_mode: 'HTML'
        });
      } catch(e) { bot.sendMessage(chatId, "🗑️ تم حذف العميل بنجاح."); }
    } else {
      bot.sendMessage(chatId, "⚠️ العميل غير موجود أو تم حذفه مسبقاً.");
    }
  }
  else if (data === 'cmd_unban_list') {
    if (bannedData.hwids.length === 0) {
      bot.sendMessage(chatId, "✅ لا يوجد أجهزة محظورة حالياً لفك الحظر عنها.");
    } else {
      const keyboard = bannedData.hwids.map(hwid => {
        const client = (bannedData.bannedList || []).find(x => x.hwid === hwid);
        const name = client && client.client_name ? client.client_name : hwid;
        return [{ text: `فك الحظر: ${name.substring(0, 20)}`, callback_data: `unban_${hwid}` }];
      });
      
      bot.sendMessage(chatId, "اختر الجهاز الذي تريد فك الحظر عنه:", {
        reply_markup: { inline_keyboard: keyboard }
      });
    }
  }
  else if (data === 'cmd_sync') {
    bannedData.sync_message_id = null;
    await syncBannedMessageToTelegram();
    bot.sendMessage(chatId, "🔄 تم إعادة إرسال وتثبيت رسالة الحظر في الجروب بنجاح.");
  }
  else if (data.startsWith('unban_')) {
    const hwid = data.replace('unban_', '');
    const idx = bannedData.hwids.indexOf(hwid);
    if (idx !== -1) {
      bannedData.hwids.splice(idx, 1);
      if (bannedData.bannedList) {
        const listIdx = bannedData.bannedList.findIndex(x => x.hwid === hwid);
        if (listIdx !== -1) bannedData.bannedList.splice(listIdx, 1);
      }
      saveBannedData();
      await syncBannedMessageToTelegram();
      
      try {
        await bot.editMessageText(`✅ تم فك الحظر عن الجهاز: <code>${hwid}</code>`, {
          chat_id: chatId,
          message_id: query.message.message_id,
          parse_mode: 'HTML'
        });
      } catch (e) {
        bot.sendMessage(chatId, `✅ تم فك الحظر عن الجهاز: \`${hwid}\``, { parse_mode: 'Markdown' });
      }
    } else {
      bot.sendMessage(chatId, "⚠️ هذا الجهاز أُزيل من قائمة الحظر بالفعل.");
    }
  }
  
  bot.answerCallbackQuery(query.id);
});

bot.on('message', async (msg) => {
  const chatId = msg.chat.id;

  // الحظر
  if (msg.text && msg.text.startsWith('/ban')) {
    let hwid = '';
    let clientName = '';
    let clientPhone = '';

    if (msg.reply_to_message && msg.reply_to_message.text) {
       const hwidMatch = msg.reply_to_message.text.match(/كود الجهاز.*:\s*([A-Z0-9]+)/i);
       if (hwidMatch && hwidMatch[1]) hwid = hwidMatch[1].toUpperCase();
         
       const nameMatch = msg.reply_to_message.text.match(/اسم العميل:\s*([^\n]+)/);
       if (nameMatch) clientName = nameMatch[1].trim();

       const phoneMatch = msg.reply_to_message.text.match(/رقم الهاتف:\s*([^\n]+)/);
       if (phoneMatch) clientPhone = phoneMatch[1].trim();
    } else {
      const parts = msg.text.trim().split(' ').filter(p => p !== '');
      if (parts.length > 1) hwid = parts[1].toUpperCase();
    }

    if (!hwid) {
      return bot.sendMessage(chatId, "⚠️ يرجى الرد بكلمة /ban على رسالة طلب التفعيل للحظر.");
    }

    if (!bannedData.hwids.includes(hwid)) {
      bannedData.hwids.push(hwid);
      if (!bannedData.bannedList) bannedData.bannedList = [];
      bannedData.bannedList.push({ hwid, client_name: clientName, client_phone: clientPhone });
      saveBannedData();
      await syncBannedMessageToTelegram();
      bot.sendMessage(chatId, `🚫 تم حظر الجهاز بنجاح: \n\`${hwid}\`\n👤 العميل: ${clientName || 'غير محدد'}\n(سيتم إيقافه فور اتصاله بالإنترنت)`, { parse_mode: 'Markdown' });
    } else {
      await syncBannedMessageToTelegram();
      bot.sendMessage(chatId, "⚠️ هذا الجهاز محظور بالفعل مسبقاً، وتم تحديث القائمة.");
    }
    return;
  }

  // التفعيل
  if (msg.reply_to_message && msg.text && !msg.text.startsWith('/')) {
    const text = msg.text.trim().toLowerCase();

    if (validDurations.includes(text)) {
      const originalText = msg.reply_to_message.text;
      
      const hwidMatch = originalText ? originalText.match(/كود الجهاز.*:\s*([A-Z0-9]+)/i) : null;
      const nameMatch = originalText ? originalText.match(/اسم العميل:\s*([^\n]+)/) : null;
      const phoneMatch = originalText ? originalText.match(/رقم الهاتف:\s*([^\n]+)/) : null;

      if (hwidMatch && hwidMatch[1]) {
        const hwid = hwidMatch[1].toUpperCase();
        const duration = text;
        const now = Date.now();
        let expiry = 0;

        switch (duration) {
          case '5m': expiry = now + (5 * 60 * 1000); break;
          case '1h': expiry = now + (60 * 60 * 1000); break;
          case '1d': expiry = now + (24 * 60 * 60 * 1000); break;
          case '1w': expiry = now + (7 * 24 * 60 * 60 * 1000); break;
          case '1mo': expiry = now + (30 * 24 * 60 * 60 * 1000); break;
          case '3mo': expiry = now + (90 * 24 * 60 * 60 * 1000); break;
          case '6mo': expiry = now + (180 * 24 * 60 * 60 * 1000); break;
          case '1y': expiry = now + (365 * 24 * 60 * 60 * 1000); break;
          case 'lifetime': expiry = 'lifetime'; break;
        }

        try {
          const cipher = crypto.createCipheriv('aes-256-cbc', SECRET_KEY, Buffer.alloc(16, 0));
          let tokenStr = cipher.update(`${hwid}:${expiry}`, 'utf8', 'hex');
          tokenStr += cipher.final('hex');

          const clientName = nameMatch ? nameMatch[1].trim() : 'غير مسجل';
          const clientPhone = phoneMatch ? phoneMatch[1].trim() : '';

          const existingUserIndex = usersData.findIndex(u => u.hwid === hwid);
          const userDataObj = {
            hwid: hwid,
            client_name: clientName,
            client_phone: clientPhone,
            duration: duration,
            expiry_date: expiry,
            activation_date: new Date().toISOString(),
            activation_token: tokenStr
          };

          if (existingUserIndex > -1) {
            usersData[existingUserIndex] = userDataObj;
          } else {
            usersData.push(userDataObj);
          }
          saveUsersData();

          const finalReply = `✅ <b>تم توليد التفعيل المتصل بنجاح.</b>\n⌛ <b>المدة:</b> ${duration}\n👤 <b>العميل:</b> ${clientName}\n\n🔑 <b>رمز التفعيل:</b>\n<code>${tokenStr}</code>\n\n<i>(اضغط على الرمز لنسخه وأرسله للعميل)</i>`;
          bot.sendMessage(chatId, finalReply, { reply_to_message_id: msg.message_id, parse_mode: 'HTML' });
          console.log(`[+] تم توليد تفعيل للكود وتم حفظ العميل: ${hwid}`);

        } catch (e) {
          bot.sendMessage(chatId, "❌ عذراً، حدث خطأ داخلي أثناء توليد الترخيص.");
        }
      }
    }
  }
});