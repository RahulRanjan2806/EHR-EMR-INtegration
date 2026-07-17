import rateLimit from 'express-rate-limit';
import { config } from '../../config/env.js';

export const generalLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests' },
});

// /ingest calls out to Epic and writes to the DB, so it gets its own,
// tighter limit rather than sharing the general one
export const ingestLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.ingestMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many ingest requests, slow down' },
});
