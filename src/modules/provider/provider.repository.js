import { query } from '../../shared/db/pool.js';

export async function upsertProvider(p) {
  await query(
    `
    INSERT INTO providers (ehr_id, display_name)
    VALUES ($1, $2)
    ON CONFLICT (ehr_id) DO UPDATE SET
      display_name = EXCLUDED.display_name,
      updated_at   = now()
    `,
    [p.ehr_id, p.display_name],
  );
}
