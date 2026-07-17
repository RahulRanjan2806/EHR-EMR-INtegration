import { config } from '../src/config/env.js';
import { getAccessToken } from '../src/modules/epic/epic.auth.service.js';
import { searchAll, readByReference } from '../src/modules/epic/epic.fhir.service.js';

// sanity check: proves auth + FHIR calls work before running the full
// service. Run this first after registering the app: node scripts/test-token.js
async function main() {
  console.log('Requesting Epic access token...');
  const token = await getAccessToken();
  console.log('Got token (first 24 chars):', token.slice(0, 24), '...');

  const [seedId] = config.fhir.seedPatientIds;
  console.log(`\nReading seeded Patient/${seedId}...`);
  const patient = await readByReference(`Patient/${seedId}`);
  console.log('Patient name:', patient?.name?.[0]?.text ?? '(none)');

  console.log(`\nSearching Appointments for patient ${seedId}...`);
  const appointments = await searchAll('Appointment', { patient: seedId });
  console.log(`Fetched ${appointments.length} appointment resource(s).`);
  if (appointments[0]) {
    console.log('First appointment id:', appointments[0].id);
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Token/FHIR test failed:', err.message);
    if (err.body) {
      console.error('Upstream response body:', JSON.stringify(err.body, null, 2));
    }
    process.exit(1);
  });
