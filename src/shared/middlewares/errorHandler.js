import { logger } from '../utils/logger.js';
import { HttpError } from '../utils/httpClient.js';

export function notFoundHandler(_req, res) {
  res.status(404).json({ error: 'Not Found' });
}

// 4-arg signature required — this is how Express recognizes an error handler
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  const upstreamStatus = err instanceof HttpError ? err.status : undefined;
  const status = upstreamStatus && upstreamStatus >= 400 ? 502 : 500;

  logger.error({ err: err.message, upstreamStatus, path: req.path }, 'Request failed');

  res.status(status).json({
    error: status === 502 ? 'Upstream (Epic) request failed' : 'Internal Server Error',
    message: err.message,
  });
}
