const crypto = require('crypto');

// SECRET MUST MATCH THE ONE IN LicenseManager.cjs
const SECRET_KEY = crypto.createHash('sha256').update('TERHAL_SUPER_SECRET_KEY_2026_!@#').digest();
const args = process.argv.slice(2);

// Usage: node generate-license.cjs <HardwareID> <Duration>
// Duration can be: "5m", "1h", "1d", "1w", "1mo", "3mo", "6mo", "1y", "lifetime"

if (args.length < 2) {
  console.log(`
كيفية الاستخدام (How to use):
  node generate-license.cjs [HardwareID] [Duration]

المدد المتاحة (Durations):
  5m           - 5 دقائق (تجريبية)
  1h           - ساعة واحدة
  1d           - يوم واحد
  1w           - أسبوع واحد
  1mo          - شهر واحد
  3mo          - 3 أشهر
  6mo          - 6 أشهر
  1y           - سنة واحدة
  lifetime     - مدى الحياة

أمثلة (Examples):
  node generate-license.cjs ABCD1234EFGH 5m
  node generate-license.cjs ABCD1234EFGH lifetime
`);
  process.exit(1);
}

const hwId = args[0];
const duration = args[1];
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
  default:
    console.log('مدة غير معروفة! (Invalid Duration)');
    process.exit(1);
}

// Generate Key
try {
  const cipher = crypto.createCipheriv('aes-256-cbc', SECRET_KEY, Buffer.alloc(16, 0));
  let token = cipher.update(`${hwId}:${expiry}`, 'utf8', 'hex');
  token += cipher.final('hex');

  console.log(`\n✅ تم إنشاء التفعيل بنجاح!`);
  console.log(`📌 كود الجهاز: ${hwId}`);
  console.log(`⏱ مدة الصلاحية: ${duration} (${expiry === 'lifetime' ? 'دائم' : new Date(expiry).toLocaleString()})`);
  console.log(`\n🔑 التفعيل (أرسله للعميل):\n${token}\n`);
} catch (e) {
  console.error("خطأ أثناء الإنشاء:", e);
}
