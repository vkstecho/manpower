'use strict';

const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const adapter = fs.readFileSync(require.resolve('../../js/config/firebase-init.js'),'utf8');
const polling = adapter.slice(adapter.indexOf('const requestCollections ='), adapter.indexOf('// ── SECURITY: Keep Firebase refs'));

test('five foreground ticks re-fetch the schedule root even when the visible roster never changes', async () => {
  const calls = [], emitted = [];
  const auth = {currentUser:{uid:'synthetic'}};
  const document = {hidden:false};
  const month = '2026_12';
  const fixture = {[month]: {employee1:['A','B']}};
  const window = {_fbCall: async (name, request) => {
    assert.equal(name,'readRosterData');
    calls.push(request.path);
    return {value:fixture};
  }};
  let tick, duration, cancelled = false;
  const listen = Function('auth','document','window','setInterval','clearInterval',polling+';return watchRoster;')(
    auth, document, window, (fn,ms)=>{tick=fn;duration=ms;return 1;}, ()=>{cancelled=true;}
  );
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  const stop = listen('synthetic',['schedules'],value=>emitted.push(value.val()));
  await flush();
  for(let i=0;i<5;i++){tick();await flush();}
  assert.equal(duration,15000);
  assert.deepEqual(calls, Array.from({length:6},()=>['schedules']));
  assert.deepEqual(emitted,[fixture]);
  document.hidden=true;
  tick();await flush();
  assert.equal(calls.length,6);
  stop();
  assert.equal(cancelled,true);
});
