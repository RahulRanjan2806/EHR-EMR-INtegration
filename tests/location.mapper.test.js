import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapLocation } from '../src/modules/location/location.mapper.js';

test('mapLocation maps id and name', () => {
  const location = { id: 'loc1', name: 'EMC Family Medicine' };
  assert.deepEqual(mapLocation(location), {
    ehr_id: 'loc1',
    display_name: 'EMC Family Medicine',
  });
});

test('mapLocation handles a missing name', () => {
  const location = { id: 'loc2' };
  assert.deepEqual(mapLocation(location), {
    ehr_id: 'loc2',
    display_name: null,
  });
});
