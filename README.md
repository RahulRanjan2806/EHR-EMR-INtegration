# Epic FHIR Ingest Service

Node.js service that pulls Patient and Appointment data out of Epic's FHIR R4
sandbox and loads it into Postgres. Auth is SMART Backend Services (JWT
client-credentials, no user in the loop). Appointment participants
(Practitioner, Location) get resolved and stored alongside the appointment.

REST API:

| Method | Route | What it does |
|---|---|---|
| GET | `/health` | `{ "status": "ok" }` — open, no key |
| POST | `/ingest` | pulls from Epic, upserts into Postgres, returns counts — needs `x-api-key` |
| GET | `/patients` | paginated patients — needs `x-api-key` |
| GET | `/appointments` | paginated appointments, joined to patient/provider/location names — needs `x-api-key` |

## Layout

```
src/
├── config/            env loading + validation (zod)
├── modules/
│   ├── epic/           auth (JWT signing) + FHIR client
│   ├── patient/         controller / repository / mapper
│   ├── appointment/     controller / repository / mapper
│   ├── provider/        repository / mapper (Practitioner)
│   ├── location/        repository / mapper
│   ├── ingest/          orchestrates the whole pipeline
│   └── health/
├── shared/
│   ├── db/              pg pool, migration runner
│   ├── middlewares/      error handler
│   └── utils/            logger, http client (retries/timeouts), pagination
├── routes.js
└── server.js
```

Request flow for `/ingest`: controller calls `ingest.service`, which pulls
from Epic (`epic.fhir.service`), maps each resource into a flat row
(`*.mapper`), and upserts (`*.repository`). Nothing outside `epic/` knows
what FHIR looks like, and nothing outside the repositories knows SQL.

## Setting up the Epic side

1. Generate a key pair:
   ```bash
   npm run keys:generate
   ```
   gives you `privatekey.pem` (keep secret) and `publickey.pem`.

2. Build the JWKS file:
   ```bash
   npm run keys:jwks
   ```
   writes `jwks.json`, prints a `kid` — put that in `.env` as `EPIC_KEY_ID`.

3. Host `jwks.json` somewhere public and register that URL as the
   Non-Production JWK Set URL on the app. If you're using GitHub for this,
   use the raw.githubusercontent.com link, not the github.com/blob one — the
   blob link serves an HTML page and Epic can't read a key out of that (it'll
   fail with `invalid_client`).

4. App type: Backend Systems. For Incoming APIs, I ended up needing more
   than I expected — Epic treats Read and Search as separate permissions per
   resource, and for Practitioner/Location it further splits by whether the
   record is "Organizational Directory" (internal staff) or "Outside Record"
   (external/referring). Missing one of these gives a 403 that looks like an
   auth problem but isn't — the token is fine, it's just not scoped for that
   specific sub-type. Selected in the end:

   - Patient.Read, Patient.Search (Demographics)
   - Appointment.Read, Appointment.Search (Appointments)
   - Practitioner.Read/Search — both Organizational Directory and Outside Record
   - Location.Read/Search — both Organizational Directory and Outside Record

   Put the Non-Production Client ID in `.env` as `EPIC_CLIENT_ID`.

   Changes here take a while to actually go live — sometimes ~1hr like Epic's
   docs say, sometimes longer. Worth double-checking the change actually
   saved (reopen the app and check the Selected list) before assuming it's
   just a sync delay.

## Running it

```bash
npm install
cp .env.example .env   # fill in EPIC_CLIENT_ID, EPIC_KEY_ID, DATABASE_URL

# sanity-check Epic auth before touching the rest of the app
node scripts/test-token.js

npm start
```

```bash
curl localhost:3000/health
curl -X POST localhost:3000/ingest -H "x-api-key: $API_KEY"
curl "localhost:3000/patients?page=1&pageSize=10" -H "x-api-key: $API_KEY"
curl "localhost:3000/appointments?page=1&pageSize=10" -H "x-api-key: $API_KEY"
```

### Docker

```bash
npm run keys:generate
export EPIC_CLIENT_ID=...
export EPIC_KEY_ID=...
export API_KEY=...
docker compose up --build
```

Postgres is on host port 5433, not 5432 — I had a local Postgres already
sitting on 5432 and didn't want to fight with it. Migrations run
automatically when the container starts.

## What this actually pulled from the sandbox

```
$ curl -X POST localhost:3000/ingest
{"status":"ok","written":{"patients":1,"appointments":175,"providers":3,"locations":4}}

$ curl "localhost:3000/appointments?pageSize=3"
{
  "data": [{
    "appointment_ehr_id": "eGFFFp0KKaZdjgF36sTfrjXaLjBH89aU3nWCXNCrJ4x03",
    "status": "booked",
    "start_time": "2017-10-06T20:45:00.000Z",
    "patient_name": "Camila Maria Lopez",
    "provider_name": "Nurse Care Manager, RN",
    "location_name": "EMC Family Medicine"
  }, ...],
  "pagination": { "page": 1, "pageSize": 3, "total": 175, "totalPages": 59 }
}
```

Running `/ingest` again gives the same counts back — no duplicates.

## API security

Every route except `/health` requires an `x-api-key` header matching `API_KEY`
in `.env` — a request without it, or with the wrong value, gets `401`. This
isn't full OAuth for the API itself; it's a single-tenant ingest service, so a
shared secret compared with `crypto.timingSafeEqual` (not `===`, to avoid
leaking key length/content through response timing) is proportionate to what
it's protecting. `/health` stays open since container orchestrators hit it
without credentials.

There's also rate limiting (`express-rate-limit`): a general limit across all
routes, and a tighter one specifically on `/ingest` since that one calls out
to Epic and writes to the DB on every hit — nothing stops a client (or a
retry loop gone wrong) from hammering it otherwise. Both are configurable via
`RATE_LIMIT_MAX` / `INGEST_RATE_LIMIT_MAX` in `.env`.

## Tests

```bash
npm test
```

Covers the mappers (patient phone extraction, name preference, appointment
participant classification) since that's where the actual FHIR-parsing logic
lives and where bugs would hide. They're pure functions, no DB or network
needed to run them.

## Notes on some of the choices made here

**Backend Services over Authorization Code** — there's no user in this flow,
it's a scheduled/triggered ingest, so a browser redirect doesn't make sense.
Sign a short JWT with the private key, trade it for a token via
client_credentials.

**No "fetch all patients."** Epic's sandbox doesn't have a bulk patient
listing endpoint — `GET /Patient` without a demographic filter or `_id`
just 400s, and `GET /Appointment` requires a `patient` param. Makes sense for
a real EHR (you wouldn't want any app able to enumerate the whole patient
population), but it does mean ingest has to start from a known list of
patient ids rather than "give me everyone." `EPIC_SEED_PATIENT_IDS` in
`.env` holds that list, defaulting to Epic's own published sandbox test
patient. For each id: read the Patient directly, search their Appointments,
resolve whatever Practitioner/Location shows up.

**ehr_id is the real key.** Every table has a unique `ehr_id`, writes go
through `ON CONFLICT ... DO UPDATE`, so re-running ingest is safe.

**No FK between appointments and provider/location.** An appointment can
reference a provider that hasn't been fetched yet (or never gets fetched, if
resolving it fails). Keeping it as a plain column + LEFT JOIN means the
appointment still shows up either way, just with a null name.

**Practitioner/location resolution is deduped** — appointments repeat the
same doctor/clinic a lot, so the unique set of references gets collected
first and each one's fetched once, not once per appointment.

**Phone number** — `Patient.telecom` filtered to `system=phone`, preferring
`mobile`, then `home`, then whatever's left, so a fax number never
accidentally ends up as the phone.

**HTTP client retries** 429/5xx/network errors with backoff, doesn't retry
other 4xx. A single failed reference lookup gets logged and skipped rather
than failing the whole ingest run.

## If I had more time

- join table for appointment participants instead of one provider/one location per row
- integration tests against a real (dockerized) Postgres
- incremental ingest via `_lastUpdated` instead of refetching everything
