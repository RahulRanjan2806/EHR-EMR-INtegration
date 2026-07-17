import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  extractName,
  extractPhone,
  mapPatient,
} from '../src/modules/patient/patient.mapper.js';

test('extractName prefers the official name and joins given parts', () => {
  const names = [
    { use: 'nickname', given: ['Bobby'], family: 'Smith' },
    { use: 'official', given: ['Robert', 'J'], family: 'Smith' },
  ];
  assert.deepEqual(extractName(names), { given: 'Robert J', family: 'Smith' });
});

test('extractName falls back to first entry when no official', () => {
  const names = [{ given: ['Jane'], family: 'Doe' }];
  assert.deepEqual(extractName(names), { given: 'Jane', family: 'Doe' });
});

test('extractName handles empty/missing input', () => {
  assert.deepEqual(extractName(), { given: null, family: null });
  assert.deepEqual(extractName([]), { given: null, family: null });
});

test('extractPhone only returns system=phone, never fax/email', () => {
  const telecom = [
    { system: 'fax', value: '111', use: 'work' },
    { system: 'email', value: 'a@b.com' },
    { system: 'phone', value: '555-1234', use: 'home' },
  ];
  assert.equal(extractPhone(telecom), '555-1234');
});

test('extractPhone prefers mobile over home', () => {
  const telecom = [
    { system: 'phone', value: 'home-num', use: 'home' },
    { system: 'phone', value: 'mobile-num', use: 'mobile' },
  ];
  assert.equal(extractPhone(telecom), 'mobile-num');
});

test('extractPhone returns null when no phone present', () => {
  assert.equal(extractPhone([{ system: 'email', value: 'a@b.com' }]), null);
  assert.equal(extractPhone(), null);
});

test('mapPatient produces a full row', () => {
  const patient = {
    id: 'abc123',
    name: [{ use: 'official', given: ['Alice'], family: 'Wong' }],
    telecom: [{ system: 'phone', value: '555-9999', use: 'mobile' }],
  };
  assert.deepEqual(mapPatient(patient), {
    ehr_id: 'abc123',
    given_name: 'Alice',
    family_name: 'Wong',
    phone: '555-9999',
  });
});
