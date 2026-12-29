'use strict';
const path = require('path');
const crypto = require('crypto');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });
const { createApp } = require('./app');

const production = process.env.NODE_ENV === 'production';
// Preview skips the countdown (password still required). Works only on your own computer.
const preview = process.argv.includes('--preview') && !production;
const passwordHash = process.env.APP_PASSWORD_HASH;
let secret = process.env.SESSION_SECRET;

if (!passwordHash || !passwordHash.startsWith('scrypt:')) {
  console.error('\n❌ No password yet. Run:  npm run set-password\n');
  process.exit(1);
}
if (!secret || secret.length < 32) {
  if (production) { console.error('❌ SESSION_SECRET is missing or too short.'); process.exit(1); }
  secret = crypto.randomBytes(32).toString('hex');
}

const port = Number(process.env.PORT) || 3000;
createApp({ passwordHash, secret, preview, production })
  .listen(port, preview ? '127.0.0.1' : '0.0.0.0', () => {
    console.log(`\n🎄 Running at  http://localhost:${port}`);
    console.log(preview ? '👀 PREVIEW MODE: countdown skipped (only visible on this computer)\n' : '');
  });
