-- ehr_id is the natural key (unique, upserted on). id is just a surrogate PK
-- for joins. Appointments reference patient/provider/location by ehr_id, not
-- surrogate id, with no FK constraint — providers/locations can be ingested
-- in any order and an appointment may reference one we haven't fetched yet.

CREATE TABLE IF NOT EXISTS patients (
    id           BIGSERIAL PRIMARY KEY,
    ehr_id       TEXT NOT NULL UNIQUE,
    given_name   TEXT,
    family_name  TEXT,
    phone        TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS providers (
    id           BIGSERIAL PRIMARY KEY,
    ehr_id       TEXT NOT NULL UNIQUE,
    display_name TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS locations (
    id           BIGSERIAL PRIMARY KEY,
    ehr_id       TEXT NOT NULL UNIQUE,
    display_name TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS appointments (
    id               BIGSERIAL PRIMARY KEY,
    ehr_id           TEXT NOT NULL UNIQUE,
    patient_ehr_id   TEXT,
    provider_ehr_id  TEXT,
    location_ehr_id  TEXT,
    status           TEXT,
    start_time       TIMESTAMPTZ,
    end_time         TIMESTAMPTZ,
    description      TEXT,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes to keep the /appointments join and lookups fast.
CREATE INDEX IF NOT EXISTS idx_appointments_patient  ON appointments (patient_ehr_id);
CREATE INDEX IF NOT EXISTS idx_appointments_provider ON appointments (provider_ehr_id);
CREATE INDEX IF NOT EXISTS idx_appointments_location ON appointments (location_ehr_id);
CREATE INDEX IF NOT EXISTS idx_appointments_start    ON appointments (start_time);
