import { request } from 'undici';
import { config } from '../../config/env.js';
import { logger } from './logger.js';

export class HttpError extends Error {
  constructor(message, { status, body } = {}) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.body = body;
  }
}

const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function backoffDelay(attempt) {
  const base = 250 * 2 ** attempt;
  const jitter = Math.floor(Math.random() * 100);
  return base + jitter;
}

export async function httpRequest(url, options = {}) {
  const { method = 'GET', headers = {}, body } = options;
  const maxRetries = config.http.maxRetries;

  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const res = await request(url, {
        method,
        headers,
        body,
        headersTimeout: config.http.timeoutMs,
        bodyTimeout: config.http.timeoutMs,
      });

      const text = await res.body.text();
      const parsed = text ? safeJsonParse(text) : null;

      if (res.statusCode >= 200 && res.statusCode < 300) {
        return { status: res.statusCode, body: parsed };
      }

      if (RETRYABLE_STATUS.has(res.statusCode) && attempt < maxRetries) {
        const delay = backoffDelay(attempt);
        logger.warn(
          { url, status: res.statusCode, attempt, delay },
          'Retryable HTTP response, backing off',
        );
        await sleep(delay);
        continue;
      }

      throw new HttpError(`HTTP ${res.statusCode} for ${method} ${url}`, {
        status: res.statusCode,
        body: parsed,
      });
    } catch (err) {
      if (err instanceof HttpError) throw err;

      // network-level error (DNS, reset, timeout) — retry if we still can
      lastError = err;
      if (attempt < maxRetries) {
        const delay = backoffDelay(attempt);
        logger.warn(
          { url, err: err.message, attempt, delay },
          'Network error, backing off',
        );
        await sleep(delay);
        continue;
      }
    }
  }

  throw new HttpError(
    `Request to ${url} failed after ${maxRetries + 1} attempts: ${lastError?.message}`,
    { status: 0 },
  );
}

function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
