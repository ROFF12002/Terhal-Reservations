import CryptoJS from 'crypto-js';

/**
 * مفتاح التشفير المحفوظ في الذاكرة (Memory) خلال تشغيل التطبيق.
 * سيتم حفظه أيضاً في التخزين المحلي (Local Storage) لكي لا يطلب التطبيق تسجيل الدخول كل مرة.
 */
let currentSessionKey: string | null = localStorage.getItem('terhal_e2ee_key');

/**
 * دالة لإنشاء مفتاح تشفير قوي باستخدام كلمة المرور التي يدخلها المستخدم
 * باستخدام خوارزمية PBKDF2. 
 * الملح (Salt) يفضل أن يكون ثابت لكل مستخدم (مثلاً إيميله أو قيمة ثابتة).
 */
export const deriveKeyFromPassword = (password: string, salt: string = 'app-custom-salt'): string => {
  const key = CryptoJS.PBKDF2(password, salt, {
    keySize: 256 / 32,
    iterations: 1000
  });
  return key.toString(CryptoJS.enc.Hex);
};

/**
 * دالة تُنادى عند تسجيل الدخول لضبط المفتاح المشتق في الذاكرة
 */
export const setSessionKey = (password: string, userEmail: string) => {
  currentSessionKey = deriveKeyFromPassword(password, userEmail);
  localStorage.setItem('terhal_e2ee_key', currentSessionKey); // حفظ المفتاح للتسجيل التلقائي لاحقاً
};

export const restoreSessionKey = () => {
  const savedKey = localStorage.getItem('terhal_e2ee_key');
  if (savedKey) {
    currentSessionKey = savedKey;
  }
};

export const clearSessionKey = () => {
  currentSessionKey = null;
  localStorage.removeItem('terhal_e2ee_key');
};

/**
 * تشفير النص/البيانات وإرجاع نص مشفر
 */
export const encryptData = (data: any): string => {
  if (!currentSessionKey) {
    throw new Error('مفتاح التشفير غير موجود. يجب تسجيل الدخول أولاً.');
  }
  // تحويل الكائن إلى نص إن لم يكن نصاً
  const stringData = typeof data === 'string' ? data : JSON.stringify(data);
  // التشفير باستخدام AES
  const ciphertext = CryptoJS.AES.encrypt(stringData, currentSessionKey).toString();
  return ciphertext;
};

/**
 * فك تشفير النص المشفر
 */
export const decryptData = (ciphertext: string) => {
  if (!currentSessionKey) {
    throw new Error('مفتاح التشفير غير موجود. يجب تسجيل الدخول أولاً.');
  }
  try {
    const bytes = CryptoJS.AES.decrypt(ciphertext, currentSessionKey);
    const decryptedString = bytes.toString(CryptoJS.enc.Utf8);
    
    // محاولة تحويله إلى كائن JSON
    try {
      return JSON.parse(decryptedString);
    } catch {
      return decryptedString;
    }
  } catch (error) {
    console.error('فشل في فك التشفير. قد يكون المفتاح خاطئ أو البيانات تالفة.', error);
    return null;
  }
};
