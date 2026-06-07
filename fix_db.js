const fs = require('fs');
let code = fs.readFileSync('BackupManager.cjs', 'utf-8');

const search = \/\\/ ط§ظ„ظ†ط³ط® ط¨ط·ط±ظٹظ‚ط© ظ„ط§ ظ…طھط²ط§ظ…ظ†ط© ظˆط¢ظ…ظ†ط©\\n\\s*await safeCopy\\(dbPath, safeDbPath\\);\\n\\s*\\/\\/ ظ†ط³ط® ظ…ظ„ظپط§طھ WAL ط¥ظ† ظˆط¬ط¯طھ \\(ظ„ظ„ط³ظ„ط§ظ…ط©\\)\\n\\s*const walFile = dbPath \\+ '-wal';\\n\\s*const shmFile = dbPath \\+ '-shm';\\n\\s*if \\(fs.existsSync\\(walFile\\)\\) \\{\\n\\s*await safeCopy\\(walFile, safeDbPath \\+ '-wal'\\);\\n\\s*\\}\\n\\s*if \\(fs.existsSync\\(shmFile\\)\\) \\{\\n\\s*await safeCopy\\(shmFile, safeDbPath \\+ '-shm'\\);\\n\\s*\\}/\;

const replace = \
            try {
              let password = '';
              let sInfo = appData.terhal_settings ? (typeof appData.terhal_settings === 'string' ? JSON.parse(appData.terhal_settings) : appData.terhal_settings) : {};
              password = sInfo.adminPassword || sInfo.appPassword || '';
              if (!password) password = (sInfo.managerPassword || 'terhal123'); // Fallback if no password found
              const tempDbPath = require('path').join(this.tempDir, 'enc_db.db');
              const Database = require('better-sqlite3');
              const tempDb = new Database(dbPath);
              // Encrypt database using SQLCipher syntax
              tempDb.exec(\\\ATTACH DATABASE '\' AS encrypted KEY '\';\\\);
              tempDb.exec(\\\SELECT sqlcipher_export('encrypted');\\\);
              tempDb.exec(\\\DETACH DATABASE encrypted;\\\);
              tempDb.close();
              await safeCopy(tempDbPath, safeDbPath);
              fs.unlinkSync(tempDbPath);
              console.log('✓ Encrypted backup database with SQLCipher using manager password.');
            } catch (e) {
              console.warn('SQLCipher encryption failed or not supported in this better-sqlite3 build, falling back to clear text:', e.message);
              await safeCopy(dbPath, safeDbPath);
              const walFile = dbPath + '-wal';
              const shmFile = dbPath + '-shm';
              if (fs.existsSync(walFile)) {
                await safeCopy(walFile, safeDbPath + '-wal');
              }
              if (fs.existsSync(shmFile)) {
                await safeCopy(shmFile, safeDbPath + '-shm');
              }
            }
\;

code = code.replace(/\/\/\s*ط§ظ„ظ†ط³ط® ط¨ط·ط±ظٹظ‚ط© ظ„ط§ ظ…طھط²ط§ظ…ظ†ط© ظˆط¢ظ…ظ†ط©[\s\S]*?if\s*\(fs\.existsSync\(shmFile\)\)\s*\{[\s\S]*?await safeCopy\(shmFile,\s*safeDbPath \+ '-shm'\);[\s\S]*?\}/, replace);
fs.writeFileSync('BackupManager.cjs', code);
