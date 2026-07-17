// Appointment.participant[] mixes Patient/Practitioner/Location actors in no
// guaranteed order, so classify by the reference's resource-type prefix
// rather than by position.

const PATIENT = 'Patient';
const PRACTITIONER = 'Practitioner';
const LOCATION = 'Location';

function referenceType(ref) {
  if (!ref) return null;
  const cleaned = ref.split('/').slice(-2);
  return cleaned.length === 2 ? cleaned[0] : null;
}

function referenceId(ref) {
  if (!ref) return null;
  const parts = ref.split('/');
  return parts[parts.length - 1] || null;
}

export function mapAppointment(appointment) {
  const participants = Array.isArray(appointment.participant)
    ? appointment.participant
    : [];

  const refs = participants.map((p) => p.actor?.reference).filter(Boolean);

  const patientRef = refs.find((r) => referenceType(r) === PATIENT) ?? null;
  const practitionerRefs = refs.filter((r) => referenceType(r) === PRACTITIONER);
  const locationRefs = refs.filter((r) => referenceType(r) === LOCATION);

  // flat schema keeps one provider / one location per row; full ref lists are
  // still returned for the ingest layer to resolve
  const row = {
    ehr_id: appointment.id,
    patient_ehr_id: referenceId(patientRef),
    provider_ehr_id: referenceId(practitionerRefs[0] ?? null),
    location_ehr_id: referenceId(locationRefs[0] ?? null),
    status: appointment.status ?? null,
    start_time: appointment.start ?? null,
    end_time: appointment.end ?? null,
    description: appointment.description ?? null,
  };

  return { row, patientRef, practitionerRefs, locationRefs };
}
