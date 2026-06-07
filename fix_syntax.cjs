const fs = require('fs');
let code = fs.readFileSync('LicenseManager.cjs', 'utf8');

// There is a missing closing brace `}` out of checkCurrentStatus
if (code.includes('return localCheck;\n\n  // 4.5. Check Banned List on Telegram')) {
  code = code.replace('return localCheck;\n\n  // 4.5. Check Banned List on Telegram', 'return localCheck;\n    }\n\n  // 4.5. Check Banned List on Telegram');
  fs.writeFileSync('LicenseManager.cjs', code);
  console.log('Fixed LicenseManager syntax 1.');
} else if (code.includes('return localCheck;\n  \n      // 4.5. Check Banned List on Telegram')) {
  code = code.replace('return localCheck;\n  \n      // 4.5. Check Banned List on Telegram', 'return localCheck;\n    }\n\n    // 4.5. Check Banned List on Telegram');
  fs.writeFileSync('LicenseManager.cjs', code);
  console.log('Fixed LicenseManager syntax 2.');
} else if (code.includes('return localCheck;\n\n    // 4.5. Check Banned List on Telegram')) {
  code = code.replace('return localCheck;\n\n    // 4.5. Check Banned List on Telegram', 'return localCheck;\n    }\n\n    // 4.5. Check Banned List on Telegram');
  fs.writeFileSync('LicenseManager.cjs', code);
  console.log('Fixed LicenseManager syntax 3.');
} else {
  // Generic approach just in case whitespace is different
  const re = /return localCheck;\s+\/\/\s*4\.5\.\s*Check Banned List/;
  if (re.test(code)) {
    code = code.replace(re, 'return localCheck;\n    }\n\n    // 4.5. Check Banned List');
    fs.writeFileSync('LicenseManager.cjs', code);
    console.log('Fixed LicenseManager syntax via regex.');
  } else {
    console.log('Could not find the exact replace pattern. Dumping surrounding:');
    const idx = code.indexOf('checkBannedStatus');
    console.log(code.substring(idx - 100, idx + 50));
  }
}
