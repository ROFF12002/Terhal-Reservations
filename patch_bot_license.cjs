const fs = require('fs');

let content = fs.readFileSync('admin-bot.cjs', 'utf-8');

if (!content.includes('function getActivationCode(hwid, expiry)')) {
  // Add the helper function
  const functionCode = `
function getActivationCode(hwid, expiry) {
  try {
    const cipher = crypto.createCipheriv('aes-256-cbc', SECRET_KEY, Buffer.alloc(16, 0));
    let tokenStr = cipher.update(\`\${hwid}:\${expiry}\`, 'utf8', 'hex');
    tokenStr += cipher.final('hex');
    return tokenStr;
  } catch(e) { return 'Unknown'; }
}
`;

  content = content.replace("let usersData = [];", "let usersData = [];\n" + functionCode);
}

// In /search:
const searchReplaceOld = "if (u.expiry_date && u.expiry_date !== 'lifetime') {\n          const d = new Date(u.expiry_date);";
const searchReplaceNew = "reply += `🔑 <b>رمز التفعيل:</b> <code>${getActivationCode(u.hwid, u.expiry_date)}</code>\\n`;\n      " + searchReplaceOld;

if (content.includes(searchReplaceOld) && !content.includes("🔑 <b>رمز التفعيل:</b>")) {
  content = content.replace(searchReplaceOld, searchReplaceNew);
}

// In cmd_users:
const usersReplaceOld = "reply += `${i+1}. <b>${u.client_name || 'بدون اسم'}</b> - (مدة: ${u.duration})\\n`;";
const usersReplaceNew = "reply += `${i+1}. <b>${u.client_name || 'بدون اسم'}</b> - (مدة: ${u.duration})\\n🔑 الكود: <code>${getActivationCode(u.hwid, u.expiry_date)}</code>\\n`;";

if (content.includes(usersReplaceOld) && !content.includes("🔑 الكود:")) {
  content = content.replace(usersReplaceOld, usersReplaceNew);
}

fs.writeFileSync('admin-bot.cjs', content);
console.log('patched');
