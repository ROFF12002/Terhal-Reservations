const fetch = require('node-fetch');
async function test() {
  const TELEGRAM_BOT_TOKEN = '8669592282:AAFax25j0R3oGaAAFQgb6i--GgUqlGIgjbo';
  const TELEGRAM_CHAT_ID = '-1003566957610';
  const response = await fetch('https://api.telegram.org/bot' + TELEGRAM_BOT_TOKEN + '/getChat?chat_id=' + TELEGRAM_CHAT_ID);
  const data = await response.json();
  console.log(JSON.stringify(data, null, 2));
}
test();
