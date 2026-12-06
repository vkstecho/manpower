const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');

test('public setup guides use business product terminology in English and Hindi', () => {
  const help = source('js/commercial/customer-care.js');
  const video = source('js/commercial/demo-videos.js');
  assert.match(help, /ManPower उपयोगकर्ता गाइड/);
  assert.match(help, /ManPower User Guide/);
  assert.match(video, /Getting Started Guide/);
  assert.match(video, /शुरुआती गाइड/);
  assert.doesNotMatch(help + video, /Learn How to Use ManPower|Complete Tutorial/i);
  assert.match(source('index.html'), /BusinessApplication/);
});

test('pending-member guidance lists Diary in both languages', () => {
  for (const name of ['js/session/app-session-home.js','js/session/app-session-settings.js','js/i18n/i18n_dict.js']) {
    const text = source(name);
    assert.match(text, /डायरी/);
    assert.match(text, /Diary/);
    assert.doesNotMatch(text, /Learn &amp; Grow|To-Do \/ Learn/);
  }
});
