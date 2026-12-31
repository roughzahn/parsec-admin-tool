import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

test('Search Lab player is positioned before and independently of the results list', () => {
  assert.ok(html.indexOf('<audio id="player"') < html.indexOf('<div id="results"'));
  assert.match(html, /<audio id="player" controls preload="none" hidden><\/audio>/);
});

test('starting a result playback does not replace the search results', () => {
  const start = app.indexOf('function renderSearchLabPlayback(data,autoPlay=false){');
  const end = app.indexOf('function renderSearchLabSearch(data){', start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const playback = app.slice(start, end);
  const audioBranch = playback.slice(playback.indexOf(' if(audio){'), playback.indexOf('\n }', playback.indexOf(' if(audio){')) + 3);
  assert.match(audioBranch, /startSearchLabAudio\(audio\.url,true/);
  assert.doesNotMatch(audioBranch, /\$\('results'\)\.(?:innerHTML|textContent)/);
});

test('result play action starts the returned track in the shared player', () => {
  assert.match(app, /renderSearchLabPlayback\(data,true\);setSearchLabStatus\('Wiedergabe in der isolierten Testsitzung gestartet\.'/);
});
