import { runIngest } from './ingest.service.js';

export async function postIngest(_req, res, next) {
  try {
    const counts = await runIngest();
    res.status(200).json({ status: 'ok', written: counts });
  } catch (err) {
    next(err);
  }
}
