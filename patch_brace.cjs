const fs = require('fs');
let code = fs.readFileSync('admin-bot.cjs', 'utf-8');

// The issue was:
// bot.sendMessage(chatId, "⚠️ هذا الجهاز محظور بالفعل.");
// } // this closing brace wasn't included properly before else if.

// Find exactly:
// else if (data === 'cmd_delete_clients_list') {

// Replace with:
// } else if (data === 'cmd_delete_clients_list') {
code = code.replace(/else if \(data \=\=\= \'cmd\_delete\_clients\_list\'\)/, "} else if (data === 'cmd_delete_clients_list')");

fs.writeFileSync('admin-bot.cjs', code);
console.log('Fixed brace');