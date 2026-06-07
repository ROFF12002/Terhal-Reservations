const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');

const token = '8669592282:AAFax25j0R3oGaAAFQgb6i--GgUqlGIgjbo';
const bot = new TelegramBot(token);
const GROUP_CHAT_ID = '-1003566957610';

const path = require('path');
const bannedFile = path.join(__dirname, 'banned_hwids.json');
let bannedData = { hwids: [], bannedList: [], sync_message_id: null };

if (fs.existsSync(bannedFile)) {
  bannedData = JSON.parse(fs.readFileSync(bannedFile, 'utf-8'));
}

async function run() {
  try {
    await bot.unpinAllChatMessages(GROUP_CHAT_ID);
    console.log('Unpinned all');

    // Force create new
    bannedData.sync_message_id = null;

    const lines = [];
    if (bannedData.bannedList) {
      bannedData.bannedList.forEach(item => {
        let line = item.hwid;
        if (item.client_name) line += ' - ' + item.client_name;
        if (item.client_phone) line += ' - ' + item.client_phone;
        lines.push(line);
      });
    }

    if (bannedData.hwids) {
      bannedData.hwids.forEach(hwid => {
        const exists = (bannedData.bannedList || []).find(x => x.hwid === hwid);
        if (!exists) lines.push(hwid);
      });
    }

    const textList = lines.length > 0 ? lines.join('\n') : "لا يوجد أجهزة محظورة.";

    const messageText = `⛔️ BANNED_DEVICES ⛔️\n\n${textList}\n\n⚠️ الرجاء عدم حذف أو فك تثبيت هذه الرسالة لأن التطبيقات تعتمد عليها للتحقق من الحظر.`;

    const msg = await bot.sendMessage(GROUP_CHAT_ID, messageText);
    bannedData.sync_message_id = msg.message_id;
    fs.writeFileSync(bannedFile, JSON.stringify(bannedData, null, 2));

    await bot.pinChatMessage(GROUP_CHAT_ID, msg.message_id, { disable_notification: true });
    console.log('Pinned new message ' + msg.message_id);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
