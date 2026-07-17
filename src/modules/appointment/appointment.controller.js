import { listAppointments } from './appointment.repository.js';
import {
  parsePagination,
  paginatedResponse,
} from '../../shared/utils/pagination.js';

export async function getAppointments(req, res, next) {
  try {
    const { page, pageSize, limit, offset } = parsePagination(req.query);
    const { data, total } = await listAppointments({ limit, offset });
    res.json(paginatedResponse({ data, total, page, pageSize }));
  } catch (err) {
    next(err);
  }
}
