import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapAppointment } from '../src/modules/appointment/appointment.mapper.js';

test('mapAppointment classifies participants by type, not position', () => {
  const appointment = {
    id: 'appt1',
    status: 'booked',
    start: '2026-01-10T09:00:00Z',
    end: '2026-01-10T09:30:00Z',
    description: 'Follow-up',
    participant: [
      { actor: { reference: 'Location/loc1' } },
      { actor: { reference: 'Practitioner/prac1' } },
      { actor: { reference: 'Patient/pat1' } },
    ],
  };

  const { row, patientRef, practitionerRefs, locationRefs } =
    mapAppointment(appointment);

  assert.equal(row.ehr_id, 'appt1');
  assert.equal(row.patient_ehr_id, 'pat1');
  assert.equal(row.provider_ehr_id, 'prac1');
  assert.equal(row.location_ehr_id, 'loc1');
  assert.equal(row.status, 'booked');
  assert.equal(row.start_time, '2026-01-10T09:00:00Z');

  assert.equal(patientRef, 'Patient/pat1');
  assert.deepEqual(practitionerRefs, ['Practitioner/prac1']);
  assert.deepEqual(locationRefs, ['Location/loc1']);
});

test('mapAppointment tolerates missing participants', () => {
  const { row, practitionerRefs, locationRefs } = mapAppointment({
    id: 'appt2',
    status: 'proposed',
  });
  assert.equal(row.ehr_id, 'appt2');
  assert.equal(row.patient_ehr_id, null);
  assert.equal(row.provider_ehr_id, null);
  assert.equal(row.location_ehr_id, null);
  assert.deepEqual(practitionerRefs, []);
  assert.deepEqual(locationRefs, []);
});

test('mapAppointment handles absolute URL references', () => {
  const { row } = mapAppointment({
    id: 'appt3',
    participant: [
      { actor: { reference: 'https://fhir.epic.com/api/FHIR/R4/Patient/patX' } },
    ],
  });
  assert.equal(row.patient_ehr_id, 'patX');
});
