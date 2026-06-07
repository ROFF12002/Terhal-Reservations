const fs = require('fs');
let code = fs.readFileSync('LicenseManager.cjs', 'utf-8');

const regex = /const baseId = await this\.getBaseHardwareId\(\);\s+let extendedId = baseId;\s+if \(meta && meta\.adminName\) \{\s+extendedId \+= '\|\|' \+ meta\.adminName \+ '\|\|' \+ \(meta\.duration \|\| ''\);\s+\}\s+return crypto\.createHash\('sha256'\)\.update\(extendedId\)\.digest\('hex'\)\.substring\(0, 16\)\.toUpperCase\(\);/;

const newHwidGen = `const baseId = await this.getBaseHardwareId();
    
    // Uses strictly the physical base hardware ID only. No app data allowed.
    return crypto.createHash('sha256').update(baseId).digest('hex').substring(0, 16).toUpperCase();`;

if (regex.test(code)) {
  code = code.replace(regex, newHwidGen);
  fs.writeFileSync('LicenseManager.cjs', code);
  console.log('Regex successfully replaced getHardwareId');
} else {
  console.log('Regex did not match!');
}
