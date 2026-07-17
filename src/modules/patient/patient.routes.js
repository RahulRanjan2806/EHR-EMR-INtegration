import { Router } from 'express';
import { getPatients } from './patient.controller.js';

export const patientRouter = Router();

patientRouter.get('/patients', getPatients);
