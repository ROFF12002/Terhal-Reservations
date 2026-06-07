const fs = require('fs');
let code = fs.readFileSync('BackupManager.cjs', 'utf-8');

const snip = \      this.cleanupOldBackups(10, customSavePath ? zipDir : this.backupsDir);\;
const insert = \      
      // ========================================
      // ي) الرفع التلقائي إلى تيليجرام
      // ========================================
      // ضع التوكن ورقم القناة هنا
      const TELEGRAM_BOT_TOKEN = ''; // <-- ضع التوكن هنا (مثال: '123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11')
      const TELEGRAM_CHAT_ID = ''; // <-- ضع معرف القناة هنا (مثال: '-1001234567890')
      
      if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
        try {
          console.log('جاري رفع النسخة إلى تيليجرام...');
          // استخدام fetch المدمج في Node.js 18+
          const formData = new FormData();
          formData.append('chat_id', TELEGRAM_CHAT_ID);
          const fileBuffer = fs.readFileSync(zipPath);
          formData.append('document', new Blob([fileBuffer]), zipFileName);
          
          fetch(\\\'https://api.telegram.org/bot\/sendDocument\\\', {
            method: 'POST',
            body: formData
          })
          .then(res => res.json())
          .then(data => {
            if (data.ok) {
              console.log('✓ تم رفع النسخة بنجاح إلى تيلجرام');
            } else {
              console.warn(' فشل رفع النسخة إلى تيليجرام:', data.description);
            }
          })
          .catch(err => console.error('خطأ أرسال النسخة إلى تيليجرام:', err));
        } catch(uploadErr) {
          console.warn('خطأ في إعداد ملف تيليجرام:', uploadErr.message);
        }
      }
\;

code = code.replace(snip, snip + '\\n' + insert);
fs.writeFileSync('BackupManager.cjs', code);
console.log('Injected Telegram uploader');
