import 'dotenv/config';
import fs from 'node:fs';
import { z } from 'zod';

// validate env once at boot so we fail fast with a clear message instead of
// blowing up deep in a request later
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),

  EPIC_CLIENT_ID: z.string().min(1, 'EPIC_CLIENT_ID is required'),
  EPIC_TOKEN_URL: z
    .string()
    .url()
    .default('https://fhir.epic.com/interconnect-fhir-oauth/oauth2/token'),
  EPIC_FHIR_BASE_URL: z
    .string()
    .url()
    .default('https://fhir.epic.com/interconnect-fhir-oauth/api/FHIR/R4'),

  EPIC_PRIVATE_KEY_PATH: z.string().min(1, 'EPIC_PRIVATE_KEY_PATH is required'),
  EPIC_KEY_ID: z.string().min(1, 'EPIC_KEY_ID is required'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  HTTP_TIMEOUT_MS: z.coerce.number().default(15000),
  HTTP_MAX_RETRIES: z.coerce.number().default(3),
  FHIR_PAGE_SIZE: z.coerce.number().default(50),

  // Epic's sandbox has no bulk "list every patient" search — comma-separated
  // list of patient FHIR ids to seed ingest from. Defaults to Epic's own
  // published sandbox test patient (Camila Lopez).
  EPIC_SEED_PATIENT_IDS: z.string().min(1).default('erXuFYUfucBZaryVksYEcMg3'),

  // Shared secret required on every route except /health. Required, not
  // optional — /patients and /appointments serve patient data.
  API_KEY: z.string().min(1, 'API_KEY is required'),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().default(100),
  INGEST_RATE_LIMIT_MAX: z.coerce.number().default(5),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
    .join('\n');
  // eslint-disable-next-line no-console
  console.error(`Invalid environment configuration:\n${issues}`);
  process.exit(1);
}

const env = parsed.data;

let epicPrivateKeyPem;
try {
  epicPrivateKeyPem = fs.readFileSync(env.EPIC_PRIVATE_KEY_PATH, 'utf8');
} catch (err) {
  // eslint-disable-next-line no-console
  console.error(
    `Could not read EPIC_PRIVATE_KEY_PATH (${env.EPIC_PRIVATE_KEY_PATH}): ${err.message}`,
  );
  process.exit(1);
}

export const config = {
  nodeEnv: env.NODE_ENV,
  port: env.PORT,
  isProduction: env.NODE_ENV === 'production',

  epic: {
    clientId: env.EPIC_CLIENT_ID,
    tokenUrl: env.EPIC_TOKEN_URL,
    fhirBaseUrl: env.EPIC_FHIR_BASE_URL,
    privateKeyPem: epicPrivateKeyPem,
    keyId: env.EPIC_KEY_ID,
  },

  db: {
    connectionString: env.DATABASE_URL,
  },

  http: {
    timeoutMs: env.HTTP_TIMEOUT_MS,
    maxRetries: env.HTTP_MAX_RETRIES,
  },

  fhir: {
    pageSize: env.FHIR_PAGE_SIZE,
    seedPatientIds: env.EPIC_SEED_PATIENT_IDS.split(',').map((s) => s.trim()).filter(Boolean),
  },

  apiKey: env.API_KEY,

  rateLimit: {
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.RATE_LIMIT_MAX,
    ingestMax: env.INGEST_RATE_LIMIT_MAX,
  },
};
