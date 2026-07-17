import { randomUUID } from 'node:crypto';
import { importPKCS8, SignJWT } from 'jose';
import { config } from '../../config/env.js';
import { logger } from '../../shared/utils/logger.js';
import { httpRequest } from '../../shared/utils/httpClient.js';

// SMART Backend Services: sign a short-lived JWT with our private key, trade
// it for an access token via client_credentials. No user in this flow.

let cachedKey;
let tokenCache = { accessToken: null, expiresAt: 0 };

async function getSigningKey() {
  if (!cachedKey) {
    cachedKey = await importPKCS8(config.epic.privateKeyPem, 'RS384');
  }
  return cachedKey;
}

async function buildClientAssertion() {
  const key = await getSigningKey();
  const now = Math.floor(Date.now() / 1000);

  return new SignJWT({})
    .setProtectedHeader({ alg: 'RS384', kid: config.epic.keyId, typ: 'JWT' })
    .setIssuer(config.epic.clientId)
    .setSubject(config.epic.clientId)
    .setAudience(config.epic.tokenUrl)
    .setJti(randomUUID())
    .setIssuedAt(now)
    .setExpirationTime(now + 240) // 4 min, Epic wants short-lived assertions
    .sign(key);
}

export async function getAccessToken() {
  const now = Date.now();
  if (tokenCache.accessToken && now < tokenCache.expiresAt - 60_000) {
    return tokenCache.accessToken;
  }

  const assertion = await buildClientAssertion();

  const form = new URLSearchParams({
    grant_type: 'client_credentials',
    client_assertion_type:
      'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',
    client_assertion: assertion,
    scope:
      'system/Patient.read system/Appointment.read system/Practitioner.read system/Location.read',
  });

  logger.debug('Requesting new Epic access token');

  const { body } = await httpRequest(config.epic.tokenUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });

  if (!body?.access_token) {
    throw new Error('Epic token response did not contain an access_token');
  }

  const expiresInMs = (body.expires_in ?? 3600) * 1000;
  tokenCache = {
    accessToken: body.access_token,
    expiresAt: Date.now() + expiresInMs,
  };

  logger.info({ expiresIn: body.expires_in }, 'Obtained Epic access token');

  return tokenCache.accessToken;
}

export function _resetTokenCache() {
  tokenCache = { accessToken: null, expiresAt: 0 };
  cachedKey = undefined;
}
