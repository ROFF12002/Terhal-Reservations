const fs=require('fs');let p=fs.readFileSync('package.json','utf-8'); p=p.replace('"SystemManager.cjs"', '"SystemManager.cjs",\n        "LicenseManager.cjs"'); fs.writeFileSync('package.json', p);
