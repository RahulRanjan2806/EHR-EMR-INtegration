import { query } from '../../shared/db/pool.js';

export async function upsertPatient(p) {
  await query(
    `
    INSERT INTO patients (ehr_id, given_name, family_name, phone)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (ehr_id) DO UPDATE SET
      given_name  = EXCLUDED.given_name,
      family_name = EXCLUDED.family_name,
      phone       = EXCLUDED.phone,
      updated_at  = now()
    `,
    [p.ehr_id, p.given_name, p.family_name, p.phone],
  );
}

export async function listPatients({ limit, offset }) {
  const { rows } = await query(
    `
    SELECT ehr_id, given_name, family_name, phone, created_at, updated_at
    FROM patients
    ORDER BY id
    LIMIT $1 OFFSET $2
    `,
    [limit, offset],
  );

  const { rows: countRows } = await query('SELECT COUNT(*)::int AS total FROM patients');
  return { data: rows, total: countRows[0].total };
}
