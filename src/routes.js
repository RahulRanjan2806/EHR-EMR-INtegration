import { Router } from 'express';
import { healthRouter } from './modules/health/health.routes.js';
import { ingestRouter } from './modules/ingest/ingest.routes.js';
import { patientRouter } from './modules/patient/patient.routes.js';
import { appointmentRouter } from './modules/appointment/appointment.routes.js';
import { apiKeyAuth } from './shared/middlewares/apiKeyAuth.js';
import { ingestLimiter } from './shared/middlewares/rateLimit.js';

// /health is unauthenticated (container/orchestrator health checks hit this
// without credentials). Everything else needs the API key.
export const publicRouter = Router();
publicRouter.use(healthRouter);

export const protectedRouter = Router();
protectedRouter.use(apiKeyAuth);
protectedRouter.use('/ingest', ingestLimiter);
protectedRouter.use(ingestRouter);
protectedRouter.use(patientRouter);
protectedRouter.use(appointmentRouter);
