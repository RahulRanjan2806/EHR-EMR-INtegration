import { query } from '../../shared/db/pool.js';

export async function upsertLocation(l) {
  await query(
    `
    INSERT INTO locations (ehr_id, display_name)
    VALUES ($1, $2)
    ON CONFLICT (ehr_id) DO UPDATE SET
      display_name = EXCLUDED.display_name,
      updated_at   = now()
    `,
    [l.ehr_id, l.display_name],
  );
}
