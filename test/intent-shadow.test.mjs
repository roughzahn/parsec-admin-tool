import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeIntentShadow } from '../public/intent-shadow.mjs';

test('summarizes a successful intent classification', () => {
  assert.deepEqual(summarizeIntentShadow({
    status: 'CLASSIFIED',
    intent: 'SEARCH_AND_PLAY',
    confidence: 0.93,
    requiresClarification: false
  }), {
    status: 'CLASSIFIED',
    intent: 'SEARCH_AND_PLAY',
    confidence: 0.93,
    requiresClarification: false,
    label: 'Klassifiziert'
  });
});

test('marks clarification requests and preserves their predicted intent', () => {
  assert.deepEqual(summarizeIntentShadow({
    status: 'CLARIFICATION',
    intent: 'PLAY_PLAYLIST',
    confidence: 0.68,
    requiresClarification: true
  }), {
    status: 'CLARIFICATION',
    intent: 'PLAY_PLAYLIST',
    confidence: 0.68,
    requiresClarification: true,
    label: 'Rückfrage nötig'
  });
});

test('handles unavailable and missing shadow results safely', () => {
  assert.equal(summarizeIntentShadow({ status: 'UNAVAILABLE' }).label, 'Nicht verfügbar');
  assert.equal(summarizeIntentShadow(null).status, 'NOT_RUN');
});

test('clamps invalid confidence and rejects unknown statuses', () => {
  assert.deepEqual(summarizeIntentShadow({
    status: 'INVENTED',
    intent: ' ',
    confidence: 12,
    requiresClarification: 'true'
  }), {
    status: 'UNAVAILABLE',
    intent: 'UNKNOWN',
    confidence: 1,
    requiresClarification: false,
    label: 'Nicht verfügbar'
  });
});
