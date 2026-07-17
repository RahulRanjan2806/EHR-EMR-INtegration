import { timingSafeEqual } from 'node:crypto';
import { config } from '../../config/env.js';

function safeEqual(a, b) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  // lengths must match before timingSafeEqual, but that comparison itself
  // is fast and not the thing we're trying to hide
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

// Every route except /health needs `x-api-key` to match API_KEY. Not full
// OAuth — this is a single-tenant ingest service, a shared secret is
// proportionate to what it's protecting.
export function apiKeyAuth(req, res, next) {
  const provided = req.header('x-api-key');
  if (!provided || !safeEqual(provided, config.apiKey)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}
