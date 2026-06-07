const fs = require('fs');
const content = fs.readFileSync('src/components/SettingsSection.tsx', 'utf-8');
const s = '<TabsContent value="subscription"';
const idx1 = content.indexOf(s);
let endIdx = content.indexOf('</TabsContent>', idx1);
console.log(content.slice(endIdx - 1500, endIdx + 500));
