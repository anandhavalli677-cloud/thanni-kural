import test from 'node:test';
import assert from 'node:assert/strict';
import { newReport, applyAnswer, complaint } from './flow.mjs';

test('street and mixed-language time produce a complaint only after confirmation', () => {
  let state = applyAnswer(newReport(), 'மேட்டுத் தெரு');
  assert.equal(state.step, 'expected');
  state = applyAnswer(state, 'இன்று morning nine');
  assert.equal(state.step, 'review');
  assert.equal(complaint(state), '');
  state = applyAnswer(state, 'சரி.');
  assert.equal(state.step, 'done');
  assert.match(complaint(state), /மேட்டுத் தெரு/);
  assert.match(complaint(state), /morning nine/);
});

test('a correction preserves the other confirmed field', () => {
  let state = applyAnswer(newReport(), 'மேட்டுத் தெரு');
  state = applyAnswer(state, 'நேற்று மாலை ஆறு மணி');
  state = applyAnswer(state, 'தெருவை மாற்று');
  state = applyAnswer(state, 'பள்ளித் தெரு');
  assert.equal(state.step, 'review');
  assert.equal(state.expected, 'நேற்று மாலை ஆறு மணி');
  assert.equal(state.street, 'பள்ளித் தெரு');
});

test('silence and unknown review commands preserve the current state', () => {
  const empty = newReport();
  assert.equal(applyAnswer(empty, '  '), empty);
  const review = applyAnswer(applyAnswer(empty, 'A Street'), 'today 9 AM');
  assert.equal(applyAnswer(review, 'தண்ணீர்'), review);
});
