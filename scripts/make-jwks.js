import { createPublicKey, createHash } from 'node:crypto';
import fs from 'node:fs';

// builds jwks.json from publickey.pem for the Non-Production JWK Set URL.
// kid is a SHA-256 thumbprint of the key, not random — re-running this for
// the same key pair has to produce the same kid, otherwise a re-run after
// registering with Epic would silently invalidate it.
const pem = fs.readFileSync('publickey.pem', 'utf8');
const jwk = createPublicKey(pem).export({ format: 'jwk' });

jwk.kid = createHash('sha256').update(jwk.n).digest('hex').slice(0, 16);
jwk.alg = 'RS384';
jwk.use = 'sig';

const jwks = { keys: [jwk] };
fs.writeFileSync('jwks.json', JSON.stringify(jwks, null, 2));

console.log('Wrote jwks.json');
console.log(`kid = ${jwk.kid}`);
console.log('-> set EPIC_KEY_ID in your .env to this kid');
