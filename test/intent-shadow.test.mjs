import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { summarizeIntentShadow, summarizeIntentResult } = require('../public/intent-shadow.js');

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

test('summarizes the active Groq execution result', () => {
  assert.deepEqual(summarizeIntentResult({
    status: 'ACCEPTED', intent: 'SEARCH_AND_PLAY', confidence: 0.88,
    clapQuery: 'relaxing instrumental jazz music'
  }), {
    status: 'CLASSIFIED', intent: 'SEARCH_AND_PLAY', confidence: 0.88,
    requiresClarification: false, label: 'Klassifiziert',
    clapQuery: 'relaxing instrumental jazz music'
  });
});

test('summarizes Groq clarification results', () => {
  assert.equal(summarizeIntentResult({
    status: 'CLARIFICATION', intent: 'UNKNOWN', confidence: 0.42
  }).label, 'R\u00fcckfrage n\u00f6tig');
  assert.equal(summarizeIntentResult({ status: 'ACCEPTED', clapQuery: '  dark electronic music  ' }).clapQuery, 'dark electronic music');
});
