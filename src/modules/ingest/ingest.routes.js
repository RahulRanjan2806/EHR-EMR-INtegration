import { Router } from 'express';
import { postIngest } from './ingest.controller.js';

export const ingestRouter = Router();

ingestRouter.post('/ingest', postIngest);
