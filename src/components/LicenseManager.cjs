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

  // 1. Generate strong hardware fingerprint
  async getHardwareId() {
    try {
      const cpu = await si.cpu();
      const baseboard = await si.baseboard();
      const disk = await si.diskLayout();
      const net = await si.networkInterfaces();
      const uuid = machineIdSync();

      const rawId = [
        cpu.serial || cpu.brand || 'CPU',
        baseboard.serial || baseboard.manufacturer || 'BD',
        disk[0]?.serialNum || disk[0]?.name || 'DSK',
        net[0]?.mac || 'MAC',
        uuid
      ].join('||');

      // Hash to make it short and secure
      return crypto.createHash('sha256').update(rawId).digest('hex').substring(0, 16).toUpperCase();
    } catch (error) {
      console.error('Error generating HWID:', error);
      // Fallback
      return crypto.createHash('sha256').update(machineIdSync()).digest('hex').substring(0, 16).toUpperCase();
    }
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

      // Compare Expiry
      if (expiryStr === 'lifetime') {
        return { valid: true, type: 'lifetime', message: 'مفعل مدى الحياة' };
      }

      const expiryDate = parseInt(expiryStr, 10);
      if (isNaN(expiryDate) || Date.now() > expiryDate) {
        return { valid: false, reason: 'انتهت صلاحية النسخة' };
      }

      return { valid: true, type: 'temporary', expiry: expiryDate, message: 'مفعل مؤقتاً' };

    } catch (e) {
      console.error('License decryption failed:', e);
      return { valid: false, reason: 'كود التفعيل غير صحيح' };
    }
  }

  // 4. Check status on startup
  async checkCurrentStatus() {
    const key = this.getSavedLicense();
    return await this.verifyLicense(key);
  }

  // 5. Save License after active
  saveLicense(licenseKey) {
    fs.writeFileSync(this.licensePath, licenseKey, 'utf-8');
  }

  // 6. Send activation request via Telegram Bot
  async sendActivationRequestToTelegram(hwid) {
    const TELEGRAM_BOT_TOKEN = '8669592282:AAFax25j0R3oGaAAFQgb6i--GgUqlGIgjbo';
    const TELEGRAM_CHAT_ID = '1003566957610';
    const message = `🔔 <b>طلب تفعيل جديد للنظام!</b>\n\n💻 <b>كود الجهاز المطلوب تفعيله:</b>\n<code>${hwid}</code>\n\n⏳ يرجى توليد كود التفعيل وإرساله للعميل ليتمكن من الدخول للبرنامج.`;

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
