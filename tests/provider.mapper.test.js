import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractDisplayName, mapProvider } from '../src/modules/provider/provider.mapper.js';

test('extractDisplayName prefers name.text when present', () => {
  const names = [{ use: 'usual', text: 'Nurse Care Manager, RN', family: 'Care Manager', given: ['Nurse'] }];
  assert.equal(extractDisplayName(names), 'Nurse Care Manager, RN');
});

test('extractDisplayName assembles prefix + given + family when no text', () => {
  const names = [{ use: 'official', prefix: ['Dr.'], given: ['Jane'], family: 'Smith' }];
  assert.equal(extractDisplayName(names), 'Dr. Jane Smith');
});

test('extractDisplayName handles missing prefix', () => {
  const names = [{ use: 'official', given: ['Jane'], family: 'Smith' }];
  assert.equal(extractDisplayName(names), 'Jane Smith');
});

test('extractDisplayName handles empty/missing input', () => {
  assert.equal(extractDisplayName(), null);
  assert.equal(extractDisplayName([]), null);
});

test('mapProvider produces a full row', () => {
  const practitioner = {
    id: 'prac1',
    name: [{ use: 'usual', text: 'Family Medicine Physician, MD' }],
  };
  assert.deepEqual(mapProvider(practitioner), {
    ehr_id: 'prac1',
    display_name: 'Family Medicine Physician, MD',
  });
});
