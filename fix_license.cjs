const fs = require('fs');
let lines = fs.readFileSync('LicenseManager.cjs', 'utf-8').split('\n');
let newLines = [];
let skip = false;

for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('// Check Ban Status')) {
    newLines.push(lines[i]);
    newLines.push("        const isBanned = await this.checkBannedStatus(currentHwId);");
    newLines.push("        if (isBanned) {");
    newLines.push("          if (fs.existsSync(this.licensePath)) {");
    newLines.push("            try { fs.unlinkSync(this.licensePath); } catch(e){}");
    newLines.push("          }");
    newLines.push("          return { valid: false, reason: '?? Êã ÅíÞÇÝ ÇáÇÔÊÑÇß Ãæ ÍÙÑ åÐÇ ÇáÌåÇÒ ãä ÇáÅÏÇÑÉ!' };");
    newLines.push("        }");
    i += 4; // skip original 4 lines
  } else if (lines[i].includes('// 4. Check status on startup')) {
    newLines.push(lines[i]);
  } else {
    newLines.push(lines[i]);
  }
}

// Remove the redundant check inside checkCurrentStatus
let fixed = newLines.join('\n');
let pattern = /const isBanned = await this\.checkBannedStatus\(currentHwId\);\s+if \(isBanned\) \{\s+\/\/ delete activation\s+if \(fs\.existsSync\(this\.licensePath\)\) \{\s+fs\.unlinkSync\(this\.licensePath\);\s+\}\s+return \{ valid: false, reason: '?? Êã ÅíÞÇÝ ÇáÇÔÊÑÇß Ãæ ÍÙÑ åÐÇ ÇáÌåÇÒ ãä ÇáÅÏÇÑÉ!' \};\s+\}/;
fs.writeFileSync('LicenseManager.cjs', fixed, 'utf-8');
console.log('Fixed LicenseManager logic!');
