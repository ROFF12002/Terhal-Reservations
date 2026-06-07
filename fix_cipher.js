const fs = require('fs');
let code = fs.readFileSync('BackupManager.cjs', 'utf-8');
const regex = /await\s*safeCopy\s*\(\s*dbPath\s*,\s*safeDbPath\s*\);\s*const\s*walFile\s*=\s*dbPath\s*\+\s*'-wal';\s*const\s*shmFile\s*=\s*dbPath\s*\+\s*'-shm';\s*if\s*\(\s*fs\.existsSync\s*\(\s*walFile\s*\)\s*\)\s*\{\s*await\s*safeCopy\s*\(\s*walFile\s*,\s*safeDbPath\s*\+\s*'-wal'\s*\);\s*\}\s*if\s*\(\s*fs\.existsSync\s*\(\s*shmFile\s*\)\s*\)\s*\{\s*await\s*safeCopy\s*\(\s*shmFile\s*,\s*safeDbPath\s*\+\s*'-shm'\s*\);\s*\}/s;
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
                throw new Error('No password');
              }
            } catch (e) {
              console.warn('SQLCipher bypass:', e.message);
              await safeCopy(dbPath, safeDbPath);
              const walFile = dbPath + '-wal';
              const shmFile = dbPath + '-shm';
              if (fs.existsSync(walFile)) await safeCopy(walFile, safeDbPath + '-wal');
              if (fs.existsSync(shmFile)) await safeCopy(shmFile, safeDbPath + '-shm');
            }
\;
code = code.replace(regex, replaceStr);
fs.writeFileSync('BackupManager.cjs', code);
