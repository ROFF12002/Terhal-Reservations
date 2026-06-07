const fs = require('fs');
const content = fs.readFileSync('src/components/SettingsSection.tsx', 'utf-8');
const s = '<TabsContent value="subscription"';
const idx1 = content.indexOf(s);
console.log(content.slice(idx1, idx1+2500));
