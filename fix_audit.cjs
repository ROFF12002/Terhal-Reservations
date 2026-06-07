const fs = require('fs');
let file = fs.readFileSync('src/lib/storage.ts', 'utf8');

// There's a line like: addAuditLog({ action: "", entityType: "", entityId: booking.systemNumber, details });
// We'll locate it via the variables around it.

file = file.replace(/addAuditLog\([^)]+entityId:\s*booking\.systemNumber,\s*details\s*}\);/g, 'addAuditLog({ action: "تعديل حجز", entityType: "حجز جديد", entityId: booking.systemNumber, details });');

fs.writeFileSync('src/lib/storage.ts', file, 'utf8');
console.log('Fixed storage.ts log action');
