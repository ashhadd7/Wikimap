import test from 'node:test';
import assert from 'node:assert/strict';
import * as data from '../pipeline/issues/dieselgate/issue.mjs';
import { validate, timeline } from '../pipeline/validate.mjs';
import { searchEntities, getDirectConnections, getEntityDetails } from '../src/data/dataProvider.js';

test('dataset passes validation', () => assert.deepEqual(validate(data), []));
test('duplicate aliases are caught', () => {
  const copy = { ...data.entities[0], id: 'vw2', name: 'VW', aliases: [] };
  assert.ok(validate({ ...data, entities: [...data.entities, copy] }).some((e) => e.includes('"vw"')));
});
test('distinct organisations stay distinct', () => assert.ok(searchEntities('audi').some((e) => e.id === 'audi') && searchEntities('VW').some((e) => e.id === 'vw')));
test('every relationship has a working citation record', async () => {
  for (const e of data.entities) for (const r of (await getEntityDetails(e.id)).relationships) assert.match(r.source.url, /^https:\/\//);
});
test('bad claim status is rejected', () => assert.ok(validate({ ...data, claims: [{ ...data.claims[0], status: 'guilty' }] }).some((e) => e.includes('bad status'))));
test('timeline is in date order', () => { const d = timeline(data.claims).map((c) => c.date); assert.deepEqual(d, [...d].sort()); });
test('navigation is two-way', () => assert.ok(getDirectConnections('epa').neighborIds.has('vw') && getDirectConnections('vw').neighborIds.has('epa')));
test('charges are not shown as guilt', () => assert.equal(data.claims.find((c) => c.id === 'wk-charge').status, 'allegation'));
