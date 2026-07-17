import { query } from '../../shared/db/pool.js';

export async function upsertAppointment(a) {
  await query(
    `
    INSERT INTO appointments (
      ehr_id, patient_ehr_id, provider_ehr_id, location_ehr_id,
      status, start_time, end_time, description
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    ON CONFLICT (ehr_id) DO UPDATE SET
      patient_ehr_id  = EXCLUDED.patient_ehr_id,
      provider_ehr_id = EXCLUDED.provider_ehr_id,
      location_ehr_id = EXCLUDED.location_ehr_id,
      status          = EXCLUDED.status,
      start_time      = EXCLUDED.start_time,
      end_time        = EXCLUDED.end_time,
      description     = EXCLUDED.description,
      updated_at      = now()
    `,
    [
      a.ehr_id,
      a.patient_ehr_id,
      a.provider_ehr_id,
      a.location_ehr_id,
      a.status,
      a.start_time,
      a.end_time,
      a.description,
    ],
  );
}

// LEFT JOINs so an appointment still shows up even if a referenced
// provider/location hasn't been resolved
export async function listAppointments({ limit, offset }) {
  const { rows } = await query(
    `
    SELECT
      a.ehr_id                         AS appointment_ehr_id,
      a.status,
      a.start_time,
      a.end_time,
      a.description,
      p.ehr_id                         AS patient_ehr_id,
      TRIM(CONCAT_WS(' ', p.given_name, p.family_name)) AS patient_name,
      pr.ehr_id                        AS provider_ehr_id,
      pr.display_name                  AS provider_name,
      l.ehr_id                         AS location_ehr_id,
      l.display_name                   AS location_name
    FROM appointments a
    LEFT JOIN patients  p  ON p.ehr_id  = a.patient_ehr_id
    LEFT JOIN providers pr ON pr.ehr_id = a.provider_ehr_id
    LEFT JOIN locations l  ON l.ehr_id  = a.location_ehr_id
    ORDER BY a.start_time NULLS LAST, a.id
    LIMIT $1 OFFSET $2
    `,
    [limit, offset],
  );

  const { rows: countRows } = await query(
    'SELECT COUNT(*)::int AS total FROM appointments',
  );
  return { data: rows, total: countRows[0].total };
}
