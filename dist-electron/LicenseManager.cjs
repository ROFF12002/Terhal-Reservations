const si = require('systeminformation');
const { machineIdSync } = require('node-machine-id');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

class LicenseManager {
  constructor() {
    this.licensePath = path.join(app.getPath('userData'), 'license.key');
    // Secret key for AES (must match generator exactly!)
    // For production, obfuscate this in the final build.
    this.SECRET_KEY = crypto.createHash('sha256').update('TERHAL_SUPER_SECRET_KEY_2026_!@#').digest();
  }

  getMetaPath() {
    return path.join(app.getPath('userData'), 'license_meta.json');
  }

    async getBaseHardwareId() {
    try {
      const cpu = await si.cpu();
      const baseboard = await si.baseboard();
      const disk = await si.diskLayout();

      // إنشاء كود ثابت وموثوق يعتمد على القطع الأساسية فقط للوحة الأم، المعالج والهارد الأساسي
      const components = [
        (baseboard.serial && baseboard.serial !== '-' && baseboard.serial !== 'Default string') ? baseboard.serial : (baseboard.manufacturer || 'MB'),
        (cpu.serial && cpu.serial !== '-' && cpu.serial !== 'To Be Filled By O.E.M.') ? cpu.serial : (cpu.brand || 'CPU'),
        (disk[0] && disk[0].serialNum && disk[0].serialNum !== '-') ? disk[0].serialNum : 'DSK'
      ];

      return components.join('||');
    } catch (error) {
      console.error('Error generating base HWID:', error);
      // كود احتياطي في حال فشل جلب القطع، للحفاظ على النظام
      return 'STABLE_FALLBACK_HWID_2026';
    }
  }

  // 1. Generate strong hardware fingerprint
  async getHardwareId(meta = null) {
    if (meta) {
      fs.writeFileSync(this.getMetaPath(), JSON.stringify(meta), 'utf-8');
    } else if (fs.existsSync(this.getMetaPath())) {
      try {
        meta = JSON.parse(fs.readFileSync(this.getMetaPath(), 'utf-8'));
      } catch(e) {}
    }

    const baseId = await this.getBaseHardwareId();
    
    // Uses strictly the physical base hardware ID only. No app data allowed.
    return crypto.createHash('sha256').update(baseId).digest('hex').substring(0, 16).toUpperCase();
  }

  // 2. Read saved license
  getSavedLicense() {
    if (fs.existsSync(this.licensePath)) {
      return fs.readFileSync(this.licensePath, 'utf-8');
    }
    return null;
  }

    // 3. Decrypt and check
  async verifyLicense(licenseKey) {
    if (!licenseKey) return { valid: false, reason: 'بدون كود تفعيل' };

    try {
      // Decrypt AES (the code format is hex string)
      const decipher = crypto.createDecipheriv('aes-256-cbc', this.SECRET_KEY, Buffer.alloc(16, 0));
      let decrypted = decipher.update(licenseKey, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      // Expected format inside decrypted: "HWID:EXPIRY_TIMESTAMP"
      const [tokenHwId, expiryStr] = decrypted.split(':');
      
      // Compare HWID
      const currentHwId = await this.getHardwareId();
      if (tokenHwId !== currentHwId) {
        return { valid: false, reason: 'الكود غير صالح لهذا الجهاز' };
      }

      // Check Ban Status
        const isBanned = await this.checkBannedStatus(currentHwId);
        if (isBanned) {
          if (fs.existsSync(this.licensePath)) {
            try { fs.unlinkSync(this.licensePath); } catch(e){}
          }
          return { valid: false, reason: '🚫 تم إيقاف الاشتراك أو حظر هذا الجهاز من الإدارة!' };
        }

      // Compare Expiry
      if (expiryStr === 'lifetime') {
        return { valid: true, type: 'lifetime', message: 'مفعل مدى الحياة' };
      }

      const expiryDate = parseInt(expiryStr, 10);
      if (isNaN(expiryDate) || Date.now() > expiryDate) {
        return { valid: false, reason: 'انتهت صلاحية النسخة' };
      }

      // تحويل تاريخ الانتهاء لنص مقروء
      const d = new Date(expiryDate);
      const dateString = `${d.getDate()}-${d.getMonth() + 1}-${d.getFullYear()}`;

      return { valid: true, type: 'temporary', expiry: expiryDate, message: `مفعل (تنتهي في: ${dateString})` };

    } catch (e) {
      console.error('License decryption failed:', e);
      return { valid: false, reason: 'كود التفعيل غير صحيح' };
    }
  }

  // 4. Check status on startup
  async checkCurrentStatus() {
    const key = this.getSavedLicense();
    if (!key) return { valid: false, reason: 'بدون كود تفعيل' };
    
    // محلياً، تأكد من صحة التشفير وتاريخ الانتهاء وتوافق الجهاز
    const localCheck = await this.verifyLicense(key);
    if (!localCheck.valid) 
    if (localCheck.valid) {
      if (fs.existsSync(this.getMetaPath())) {
        try {
          const meta = JSON.parse(fs.readFileSync(this.getMetaPath(), 'utf-8'));
          localCheck.adminName = meta.adminName || '';
          localCheck.clientPhone = meta.clientPhone || '';
        } catch(e) {}
      }
    }
    return localCheck;


    // فحص المحظورين عبر تيليجرام (إذا كان متصلاً بالانترنت)
    try {
      const currentHwId = await this.getHardwareId();
      const isBanned = await this.checkBannedStatus(currentHwId);
      if (isBanned) {
        // حذف التفعيل فوراً
        if (fs.existsSync(this.licensePath)) {
          fs.unlinkSync(this.licensePath);
        }
        return { valid: false, reason: '🚫 تم إيقاف الاشتراك أو حظر هذا الجهاز من الإدارة!' };
      }
    } catch (e) {
      // تجاهل إذا لم يكن هناك انترنت (تخطي الفحص ويعمل الأوفلاين)
    }

    if (fs.existsSync(this.getMetaPath())) {
      try {
        const meta = JSON.parse(fs.readFileSync(this.getMetaPath(), 'utf-8'));
        localCheck.adminName = meta.adminName || '';
        localCheck.clientPhone = meta.clientPhone || '';
        localCheck.duration = meta.duration || '';
      } catch(e) {}
    }
    
    try {
      localCheck.hwid = await this.getHardwareId();
      localCheck.licenseKey = key;
    } catch(e) {}

    
    if (localCheck.valid) {
      if (fs.existsSync(this.getMetaPath())) {
        try {
          const meta = JSON.parse(fs.readFileSync(this.getMetaPath(), 'utf-8'));
          localCheck.adminName = meta.adminName || '';
          localCheck.clientPhone = meta.clientPhone || '';
        } catch(e) {}
      }
    }
    return localCheck;

  }

  // 4.5. Check Banned List on Telegram
  async checkBannedStatus(hwid) {
    try {
      const TELEGRAM_BOT_TOKEN = '8669592282:AAFax25j0R3oGaAAFQgb6i--GgUqlGIgjbo';
      const TELEGRAM_CHAT_ID = '-1003566957610';
      const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getChat?chat_id=${TELEGRAM_CHAT_ID}`);
      const data = await response.json();
      
      if (data.ok && data.result && data.result.pinned_message && data.result.pinned_message.text) {
        const text = data.result.pinned_message.text;
        // الرسالة المثبتة الخاصة بالمحظورين تحتوي على العلامة التالية ومجموعة الأكواد
        if (text.includes('⛔️ BANNED_DEVICES ⛔️') && text.includes(hwid)) {
           return true; 
        }
      }
    } catch(e) {
      console.log('Offline: Could not check banned status');
    }
    return false;
  }

  // 5. Save License after active
  saveLicense(licenseKey) {
    fs.writeFileSync(this.licensePath, licenseKey, 'utf-8');
  }

  // 6. Send activation request via Telegram Bot
  async sendActivationRequestToTelegram(hwid) {
    let metaText = '';
    if (fs.existsSync(this.getMetaPath())) {
      try {
        const meta = JSON.parse(fs.readFileSync(this.getMetaPath(), 'utf-8'));
        if (meta.adminName) {
           metaText = `\n👤 <b>اسم العميل:</b> ${meta.adminName}`;
           if (meta.clientPhone) metaText += `\n📱 <b>رقم الهاتف:</b> ${meta.clientPhone}`;
           metaText += `\n⌛ <b>المدة المطلوبة:</b> ${meta.duration || 'غير محدد'}\n`;
        }
      } catch(e) {}
    }

    const TELEGRAM_BOT_TOKEN = '8669592282:AAFax25j0R3oGaAAFQgb6i--GgUqlGIgjbo';
    const TELEGRAM_CHAT_ID = '-1003566957610';
    const message = `🔔 <b>طلب تفعيل جديد للنظام!</b>\n${metaText}\n💻 <b>كود الجهاز المطلوب تفعيله (HWID):</b>\n<code>${hwid}</code>\n\n⏳ <i>يرجى الرد على هذه الرسالة بمدة التفعيل (مثل: 1y)\nأو الرد بـ /ban لحظره مباشرة.</i>`;

    try {
      const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text: message,
          parse_mode: 'HTML'
        })
      });
      
      if (!response.ok) throw new Error('Telegram API responded with an error');
      return { success: true };
    } catch (error) {
      console.error('Error sending request to Telegram:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new LicenseManager();
