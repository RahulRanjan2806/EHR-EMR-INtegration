import { config } from '../../config/env.js';
import { logger } from '../../shared/utils/logger.js';
import { searchAll, readByReference } from '../epic/epic.fhir.service.js';
import { mapPatient } from '../patient/patient.mapper.js';
import { mapAppointment } from '../appointment/appointment.mapper.js';
import { mapProvider } from '../provider/provider.mapper.js';
import { mapLocation } from '../location/location.mapper.js';
import { upsertPatient } from '../patient/patient.repository.js';
import { upsertProvider } from '../provider/provider.repository.js';
import { upsertLocation } from '../location/location.repository.js';
import { upsertAppointment } from '../appointment/appointment.repository.js';

// Epic's sandbox has no "list every patient" search — GET /Patient without a
// demographic filter 400s, and GET /Appointment requires a `patient` param.
// So ingest starts from config.fhir.seedPatientIds (known patient ids) rather
// than an open search.
export async function runIngest() {
  const startedAt = Date.now();
  logger.info('Ingest started');

  const patientResources = [];
  for (const id of config.fhir.seedPatientIds) {
    const resource = await readByReference(`Patient/${id}`);
    if (resource?.id) patientResources.push(resource);
  }
  for (const resource of patientResources) {
    await upsertPatient(mapPatient(resource));
  }

  const appointmentResources = [];
  for (const id of config.fhir.seedPatientIds) {
    const page = await searchAll('Appointment', { patient: id });
    appointmentResources.push(...page);
  }
  const mapped = appointmentResources.map(mapAppointment);

  // collect the unique refs first so a shared doctor/clinic only gets fetched once
  const practitionerRefs = new Set();
  const locationRefs = new Set();
  for (const m of mapped) {
    m.practitionerRefs.forEach((r) => practitionerRefs.add(r));
    m.locationRefs.forEach((r) => locationRefs.add(r));
  }

  let providersWritten = 0;
  for (const ref of practitionerRefs) {
    const resource = await readByReference(ref);
    if (resource?.id) {
      await upsertProvider(mapProvider(resource));
      providersWritten += 1;
    }
  }

  let locationsWritten = 0;
  for (const ref of locationRefs) {
    const resource = await readByReference(ref);
    if (resource?.id) {
      await upsertLocation(mapLocation(resource));
      locationsWritten += 1;
    }
  }

  for (const m of mapped) {
    await upsertAppointment(m.row);
  }

  const counts = {
    patients: patientResources.length,
    appointments: appointmentResources.length,
    providers: providersWritten,
    locations: locationsWritten,
  };

  logger.info({ ...counts, durationMs: Date.now() - startedAt }, 'Ingest completed');

  return counts;
}
