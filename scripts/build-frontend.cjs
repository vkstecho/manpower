'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const publicFiles = [
  '404.html', 'VERSION', 'app.html', 'diary.html', 'index.html', 'instructions.html',
  'leave.html', 'manifest.json', 'myshift.html', 'pending.html', 'privacy.html',
  'reports.html', 'robots.txt', 'schedule.html', 'sitemap.xml', 'sw.js', 'team.html',
  'todo.html', 'vkslogo512.png', '.well-known/assetlinks.json'
];
const groups = { assets: /\.(ico|jpg|png|webp|xlsx|js|txt)$/i, css: /\.css$/i,
  js: /\.js$/i, landing: /\.html$/i };
const configFields = [
  'apiKey', 'authDomain', 'databaseURL', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'
];

function configurationSource() {
  let value;
  try {
    value = JSON.parse(process.env.MP_FIREBASE_WEB_CONFIG || '');
    if (!value || !configFields.every(key => typeof value[key] === 'string' && value[key].trim())) throw Error();
    if (Object.keys(value).some(key => !configFields.includes(key) && key !== 'measurementId')) throw Error();
    if (new URL(value.databaseURL).protocol !== 'https:') throw Error();
    if (value.measurementId !== undefined && typeof value.measurementId !== 'string') throw Error();
  } catch {
    throw new Error('Set MP_FIREBASE_WEB_CONFIG to the approved public Firebase web configuration object.');
  }
  const lines = [`window.MP_FIREBASE_CONFIG = ${JSON.stringify(value)};`];
  // The startup-scope experiment is opt-in on Vercel Preview only.
  if (process.env.VERCEL === '1' && process.env.VERCEL_ENV === 'preview') {
    lines.push("window.MP_STARTUP_SCOPE_PREVIEW = new URLSearchParams(location.search).get('startupPreview') === '1';");
  }
  const vapid = process.env.MP_WEB_PUSH_VAPID_KEY;
  if (vapid) {
    if (!/^[A-Za-z0-9_-]{87}$/.test(vapid)) throw new Error('Use the uncompressed public Web Push VAPID key.');
    lines.push(`window.MP_WEB_PUSH_VAPID_KEY = ${JSON.stringify(vapid)};`);
  }
  const siteKey = process.env.MP_APPCHECK_SITE_KEY;
  if (siteKey) lines.push(`window.MP_APPCHECK_SITE_KEY = ${JSON.stringify(siteKey)};`);
  const regional = process.env.MP_CALLABLE_DEFAULT_REGION;
  if (regional) {
    if (!['us-central1','asia-southeast1'].includes(regional)) throw new Error('Invalid callable default region.');
    lines.push(`window.MP_CALLABLE_REGIONS = {default: ${JSON.stringify(regional)}};`);
  }
  return lines.join('\n') + '\n';
}

function copy(relativePath) {
  const destination = path.join(output, relativePath);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(path.join(root, relativePath), destination);
}

function copyGroup(directory, extension) {
  for (const entry of fs.readdirSync(path.join(root, directory), { withFileTypes: true })) {
    const relative = path.join(directory, entry.name);
    if (entry.name.startsWith('.')) continue;
    if (entry.isDirectory()) copyGroup(relative, extension);
    else if (entry.isFile() && extension.test(entry.name) && !/^firebase\.local\./i.test(entry.name)) copy(relative);
  }
}

const config = configurationSource();
fs.rmSync(output, { recursive: true, force: true });
for (const relative of publicFiles) copy(relative);
for (const [directory, extension] of Object.entries(groups)) copyGroup(directory, extension);
fs.writeFileSync(path.join(output, 'js/config/firebase.local.js'), config, { mode: 0o600 });
console.log('Built ManPower frontend into dist.');
