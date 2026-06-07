const fs = require('fs');
const content = fs.readFileSync('src/components/SettingsSection.tsx', 'utf-8');
const s = 'value="subscription"';
const idx1 = content.indexOf(s);
let idx2 = content.indexOf('value="system"', idx1);
if (idx2 === -1) idx2 = content.indexOf('value="appearance"', Math.max(0, idx1));
if (idx2 === -1) idx2 = content.indexOf('value="', idx1 + s.length);
console.log(content.slice(idx1, idx1+2000));
