const fs = require('fs');
const path = require('path');

let file = fs.readFileSync('FactoryManager.cjs', 'utf-8');

const regexClearStorage = /async clearRendererStorage\(\)\s*\{\s*try\s*\{\s*console\.log\('Clearing renderer storage\.\.\.'\);([\s\S]*?)console\.log\('✓ Renderer storage cleared successfully'\);\s*return \{ success: true \};\s*\}\s*catch/g;

file = file.replace(regexClearStorage, (match, body) => {
    return `async clearRendererStorage(preserveKeys = []) {
    try {
      console.log('Clearing renderer storage...');
      let backup = {};
      const windows = BrowserWindow.getAllWindows();
      if (preserveKeys && preserveKeys.length > 0 && windows.length > 0) {
        try {
          backup = await windows[0].webContents.executeJavaScript(\`(() => {
            const res = {};
            \${JSON.stringify(preserveKeys)}.forEach(k => {
              const v = localStorage.getItem(k);
              if (v) res[k] = v;
            });
            return res;
          })()\`);
        } catch(e) { console.warn(e); }
      }
      
${body}
      
      if (Object.keys(backup).length > 0 && windows.length > 0) {
        try {
          await windows[0].webContents.executeJavaScript(\`(() => {
            const data = \${JSON.stringify(backup)};
            for(let k in data) localStorage.setItem(k, data[k]);
          })()\`);
          await new Promise(r => setTimeout(r, 200));
        } catch(e) { console.warn(e); }
      }

      console.log('✓ Renderer storage cleared successfully');
      return { success: true };
    } catch`;
});

const regexReset = /const storageResult = await this\.clearRendererStorage\(\);/g;
file = file.replace(regexReset, 'const storageResult = await this.clearRendererStorage(options.preserveKeys || []);');

fs.writeFileSync('FactoryManager.cjs', file);
console.log('Modified FactoryManager.cjs successfully.');
