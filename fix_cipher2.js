const fs = require('fs');
let code = fs.readFileSync('BackupManager.cjs', 'utf-8');

const snip1 = "await safeCopy(dbPath, safeDbPath);";
const snip2 = "if (fs.existsSync(shmFile)) {";
const snip3 = "await safeCopy(shmFile, safeDbPath + '-shm');";
const snip4 = "}";

let startIndex = code.indexOf(snip1);
let endIndex = code.indexOf(snip4, code.indexOf(snip3)) + snip4.length;

if (startIndex !== -1 && endIndex !== -1) {
  const replaceStr = \
            try {
              let sInfo = appData.terhal_settings ? (typeof appData.terhal_settings === 'string' ? JSON.parse(appData.terhal_settings) : appData.terhal_settings) : {};
              let password = sInfo.adminPassword || sInfo.appPassword || sInfo.managerPassword || '';
              
              if (password) {
                const tempDbPath = require('path').join(this.tempDir, 'enc_db.sqlite');
                const Database = require('better-sqlite3');
                const tempDb = new Database(dbPath);
                tempDb.exec(\\\ATTACH DATABASE '\' AS encrypted KEY '\';\\\);
                tempDb.exec(\\\SELECT sqlcipher_export('encrypted');\\\);
                tempDb.exec(\\\DETACH DATABASE encrypted;\\\);
                tempDb.close();
                await safeCopy(tempDbPath, safeDbPath);
                if (fs.existsSync(tempDbPath)) fs.unlinkSync(tempDbPath);
                console.log('SQLCipher encryption applied to backup database.');
              } else {
                throw new Error('No manager password found for SQLCipher');
              }
            } catch (e) {
              console.warn('SQLCipher fallback to normal copy:', e.message);
              await safeCopy(dbPath, safeDbPath);
              const walFile = dbPath + '-wal';
              const shmFile = dbPath + '-shm';
              if (fs.existsSync(walFile)) await safeCopy(walFile, safeDbPath + '-wal');
              if (fs.existsSync(shmFile)) await safeCopy(shmFile, safeDbPath + '-shm');
            }
  \;
  code = code.substring(0, Math.max(0, startIndex)) + replaceStr + code.substring(endIndex);
  fs.writeFileSync('BackupManager.cjs', code);
  console.log('Patched');
} else {
  console.log('Not found');
}
