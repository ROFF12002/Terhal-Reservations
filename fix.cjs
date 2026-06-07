const fs = require('fs');
const iconv = require('iconv-lite');
const content = fs.readFileSync('src/pages/Index.tsx', 'utf-8');

// The file might contain a mix of ascii and garbled text. 
// Can we just iconv.decode(iconv.encode(content, 'cp1256'), 'utf8')?
// Let's test on the whole file. If it throws, we have to do it selectively.
let result = '';
try {
   const buf = iconv.encode(content, 'cp1256');
   result = iconv.decode(buf, 'utf8');
   fs.writeFileSync('src/pages/Index_fixed.tsx', result, 'utf8');
   console.log('Fixed entire file!');
} catch (e) {
   console.log('Failed:', e);
}
