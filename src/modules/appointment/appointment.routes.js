import { Router } from 'express';
import { getAppointments } from './appointment.controller.js';

export const appointmentRouter = Router();

appointmentRouter.get('/appointments', getAppointments);
