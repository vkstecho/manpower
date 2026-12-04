/**
 * Man Power — lightweight Node smoke tests (v5.1.0)
 * Run: node tests/smoke.js
 * No browser / Firebase required.
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const root = path.join(__dirname, '..');
let passed = 0;
function ok(name, cond) {
  assert.ok(cond, name);
  passed++;
  console.log('  ✓', name);
}

console.log('1) Split modules exist + parse');
const files = [
  'js/i18n/i18n_dict.js',
  'js/schedule/sched-shift-edit.js',
  'js/schedule/sched-auto-coverage.js',
  'js/session/app-session-settings-shift.js',
  'js/session/app-session-settings-profile.js',
  'js/session/app-session-settings-security.js',
  'js/team/app-team-excel-ops.js',
  'js/schedule/app-sched-builder.js',
  'js/session/app-session-settings.js',
];
for (const f of files) {
  const full = path.join(root, f);
  ok(f + ' exists', fs.existsSync(full));
  const src = fs.readFileSync(full, 'utf8');
  ok(f + ' non-empty', src.length > 100);
  // crude balance check
  const opens = (src.match(/\{/g) || []).length;
  const closes = (src.match(/\}/g) || []).length;
  ok(f + ' brace balance', Math.abs(opens - closes) <= 2);
}

console.log('2) Candidate RTDB Rules require scoped access');
const rulesPath = process.env.MP_DATABASE_RULES || path.join(root, '..', 'backend', 'database.rules.json');
const rulesText = fs.readFileSync(rulesPath, 'utf8');
const { rules } = JSON.parse(rulesText);
ok('unauthenticated root access denied', rules['.read'] === false && rules['.write'] === false);
ok('rules contain no hard-coded mobile identifier', !/['"][6-9][0-9]{9}['"]/.test(rulesText));
ok('employee access checks account session and stored roles', ['accountSecurity', 'admins', 'managers'].every(role => JSON.stringify(rules.employees).includes(role)));
ok('employee writes are not granted collection-wide', rules.employees['.write'] === false);
ok('manager roster lookup is indexed', rules.employees['.indexOn'].includes('managerUid'));
ok('payment verification receipts reject collection-wide writes', rules.verifiedPaymentReceipts['.write'] === false);

console.log('3) Version alignment');
const version = fs.readFileSync(path.join(root, 'VERSION'), 'utf8').trim();
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const cfg = fs.readFileSync(path.join(root, 'js/config/config.js'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
ok('frontend config matches VERSION', cfg.includes(`APP_VERSION:"${version}"`));
ok('worker matches VERSION', sw.includes(`SW_VERSION = '${version}'`));
ok('manifest matches VERSION and opens the app route', manifest.version === version && manifest.start_url === '/app.html');

console.log('4) app.html loads new modules');
const html = fs.readFileSync(path.join(root, 'app.html'), 'utf8');
for (const s of [
  'i18n_dict.js',
  'sched-shift-edit.js',
  'sched-auto-coverage.js',
  'app-session-settings-shift.js',
  'app-session-settings-profile.js',
  'app-session-settings-security.js',
]) {
  ok('html includes ' + s, html.includes(s));
}

console.log('\\nAll passed:', passed);
