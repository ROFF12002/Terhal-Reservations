const Database = require('better-sqlite3');
const db = new Database('C:\\Users\\m\\AppData\\Roaming\\vite_react_shadcn_ts\\reservations.db');
const bookings = db.prepare("SELECT * FROM bookings WHERE hotelName IS NOT NULL AND status != 'cancelled'").all();
console.log('Bookings with hotelName:', bookings.slice(0, 5).map(b => b.hotelName));
