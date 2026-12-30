// Usage: npm run reset-password -- "MyNewStrongPassword"
import fs from 'node:fs';
import { loadDB, saveDB, hashPassword, newSecret, PW_FILE } from '../lib/store.js';

const pw = process.argv[2];
if (!pw || pw.length < 8) {
  console.error('Usage: npm run reset-password -- "NewPassword"  (min 8 characters)');
  process.exit(1);
}
const { db } = loadDB();
db.auth = { ...hashPassword(pw), secret: newSecret() };
saveDB(db);
if (fs.existsSync(PW_FILE)) fs.unlinkSync(PW_FILE);
console.log('Admin password updated. Restart the server if it is running.');
