'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');
const { hashPassword } = require('../server/core');

const envFile = path.join(__dirname, '..', '.env');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: Boolean(process.stdin.isTTY) });
let hide = false;
rl._writeToOutput = s => { if (!hide) process.stdout.write(s); };
const lines = rl[Symbol.asyncIterator]();
async function ask(question) {
  process.stdout.write(question);
  hide = true;
  const { value = '' } = await lines.next();
  hide = false;
  process.stdout.write('\n');
  return value.trim();
}

(async () => {
  const first = await ask('Choose the password (typing is hidden): ');
  if (first.length < 6) { console.error('Please use at least 6 characters.'); process.exit(1); }
  if (first !== await ask('Type it again: ')) { console.error('The two did not match. Try again.'); process.exit(1); }
  rl.close();

  let env = fs.existsSync(envFile) ? fs.readFileSync(envFile, 'utf8') : '';
  const set = (key, value) => {
    const re = new RegExp(`^${key}=.*$`, 'm');
    env = re.test(env) ? env.replace(re, () => `${key}=${value}`) : `${env.replace(/\n*$/, '\n')}${key}=${value}\n`;
  };
  const hash = hashPassword(first);
  const existing = env.match(/^SESSION_SECRET=(.{32,})$/m);
  const secret = existing ? existing[1] : crypto.randomBytes(32).toString('hex');
  set('APP_PASSWORD_HASH', hash);
  set('SESSION_SECRET', secret);
  fs.writeFileSync(envFile, env.replace(/^\n+/, ''));

  console.log('\n✅ Saved in the .env file (never share or upload that file).');
  console.log('\nWhen you publish online, copy these two values into your host\'s "Environment" page:\n');
  console.log(`APP_PASSWORD_HASH=${hash}`);
  console.log(`SESSION_SECRET=${secret}\n`);
})();
