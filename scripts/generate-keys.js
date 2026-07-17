import { generateKeyPairSync } from 'node:crypto';
import fs from 'node:fs';

// run once: npm run keys:generate
const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

fs.writeFileSync('privatekey.pem', privateKey);
fs.writeFileSync('publickey.pem', publicKey);

console.log('Generated key pair:');
console.log('  privatekey.pem  (SECRET — do not commit)');
console.log('  publickey.pem   (used to build jwks.json)');
