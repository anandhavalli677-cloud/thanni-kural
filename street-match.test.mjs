import test from 'node:test';
import assert from 'node:assert/strict';
import { matchStreets } from './street-match.mjs';

// Simulated street names for matching tests. They are not an address directory.
const emerald = { name: 'மரகதப் பாதை', aliases: ['Maragatha Pathai'] };
const sun = { name: 'கதிரவன் சாலை', aliases: ['Kathiravan Salai'] };
const streets = [emerald, sun];

test('normalizes punctuation, spacing and case in an exact alias', () => {
  assert.deepEqual(matchStreets('  MARAGATHA—PATHAI!  ', streets), [emerald]);
});

test('an exact normalized name takes precedence over a near match', () => {
  const near = { name: 'மரகதப பாதை' };
  assert.deepEqual(matchStreets('மரகதப்  பாதை.', [near, emerald]), [emerald]);
});

test('suggests a canonical street after one Tamil grapheme substitution', () => {
  assert.deepEqual(matchStreets('மரகதப் பாதெ', streets), [emerald]);
});

test('keeps ambiguous suggestions and shared exact aliases up to three', () => {
  const candidates = ['கதிரவள் சாலை', 'கதிரவம் சாலை', 'கதிரவற் சாலை', 'கதிரவச் சாலை']
    .map((name) => ({ name, aliases: ['Test Road'] }));
  assert.deepEqual(matchStreets('கதிரவன் சாலை', candidates), candidates.slice(0, 3));
  assert.deepEqual(matchStreets('Test Road', candidates), candidates.slice(0, 3));
});

test('leaves empty, short and unrelated inputs for manual entry', () => {
  assert.deepEqual(matchStreets('   ?! ', streets), []);
  assert.deepEqual(matchStreets('மரக', streets), []);
  assert.deepEqual(matchStreets('யானைத் தோட்டம்', streets), []);
});
