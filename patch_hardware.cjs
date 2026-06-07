const fs = require('fs');

let code = fs.readFileSync('LicenseManager.cjs', 'utf-8');

// Fix HWID generation to be purely physical
const oldHwidGen = `    const baseId = await this.getBaseHardwareId();
    let extendedId = baseId;
    if (meta && meta.adminName) {
       extendedId += '||' + meta.adminName + '||' + (meta.duration || '');
    }
    
    return crypto.createHash('sha256').update(extendedId).digest('hex').substring(0, 16).toUpperCase();`;

const newHwidGen = `    const baseId = await this.getBaseHardwareId();
    
    return crypto.createHash('sha256').update(baseId).digest('hex').substring(0, 16).toUpperCase();`;

if (code.includes(oldHwidGen)) {
  code = code.replace(oldHwidGen, newHwidGen);
} else {
  console.log('Error: Could not find exact old hwid generation to replace.');
}

// Ensure `adminName` is returned in checkCurrentStatus
const checkSectionStart = code.indexOf(`  async checkCurrentStatus() {`);
const checkSectionEnd = code.indexOf(`  // 4.5. Check Banned List on Telegram`);

if (checkSectionStart !== -1 && checkSectionEnd !== -1) {
  const originalCheckCode = code.substring(checkSectionStart, checkSectionEnd);
  const newCheckCode = `  async checkCurrentStatus() {
    const key = this.getSavedLicense();
    if (!key) return { valid: false, reason: 'بدون كود تفعيل' };
    
    // محلياً، تأكد من صحة التشفير وتاريخ الانتهاء وتوافق الجهاز
    const localCheck = await this.verifyLicense(key);
    if (!localCheck.valid) return localCheck;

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
    return localCheck;
  }

`;
  code = code.replace(originalCheckCode, newCheckCode);
} else {
  console.log('Error: Could not find exact checkCurrentStatus to replace.');
}

fs.writeFileSync('LicenseManager.cjs', code);
console.log('Patched LicenseManager.cjs safely!');