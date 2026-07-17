import { pathToFileURL } from 'node:url';
import express from 'express';
import pinoHttp from 'pino-http';
import { config } from './config/env.js';
import { logger } from './shared/utils/logger.js';
import { publicRouter, protectedRouter } from './routes.js';
import {
  errorHandler,
  notFoundHandler,
} from './shared/middlewares/errorHandler.js';
import { generalLimiter } from './shared/middlewares/rateLimit.js';
import { runMigrations } from './shared/db/migrate.js';
import { pool } from './shared/db/pool.js';

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use(pinoHttp({ logger }));
  app.use(generalLimiter);

  app.use(publicRouter);
  app.use(protectedRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

async function start() {
  // Run migrations on boot so a fresh container/DB is immediately usable.
  await runMigrations();

  const app = createApp();
  const server = app.listen(config.port, () => {
    logger.info({ port: config.port }, 'Server listening');
  });

  // Graceful shutdown: stop accepting connections, drain the DB pool.
  const shutdown = async (signal) => {
    logger.info({ signal }, 'Shutting down');
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

// Only auto-start when run directly (not when imported by tests).
// Compared as file:// URLs (not raw path strings) so this works on Windows,
// where process.argv[1] uses backslashes and import.meta.url does not.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  start().catch((err) => {
    logger.error({ err: err.message }, 'Failed to start server');
    process.exit(1);
  });
}
