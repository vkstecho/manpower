const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
function scope() {
  const js=fs.readFileSync('js/core/app-core.js','utf8');
  const login=fs.readFileSync('js/auth/app-login.js','utf8');
  const pending=[],timers=new Map(),disposed=[];
  const ctx={window:{_fbAuth:{currentUser:{uid:'fixture'}},_fbAccess:(op,path,fn)=>new Promise(resolve=>pending.push({fn,resolve}))},
    setInterval(fn,ms){timers.set(1,ms);return 1;},clearInterval:id=>timers.delete(id),SESSION:{rosterLinked:true},saveSession(){},L(){},toast(){}};
  vm.runInNewContext('const _fbListenUnsubs={};'+js.slice(js.indexOf('function fbListen('),js.indexOf('function _stopVerifiedRoster('))+
    login.slice(login.indexOf('let _approvalWatchActive'),login.indexOf('function _selectRole')),ctx);
  function finish(i){pending[i].resolve(()=>disposed.push(i));}
  return {ctx,pending,timers,disposed,finish};
}
test('terminal approval watcher disposal survives async listener setup',async()=>{
  const {ctx,pending,timers,disposed,finish}=scope();ctx._watchApprovalStatus('fixture-phone');
  assert.equal(timers.get(1),8000);
  pending[0].fn({exists:()=>true,val:()=>({status:'rejected',accountUid:'fixture'})});
  assert.equal(timers.size,0);finish(0);await new Promise(setImmediate);
  assert.deepEqual(disposed,[0]);
});
test('stale approval cleanup cannot cancel replacement listener on same path',async()=>{
  const {ctx,disposed,finish}=scope();ctx._watchApprovalStatus('fixture-phone');finish(0);await new Promise(setImmediate);
  const stop=ctx.fbListen('mobileUsers/fixture-phone',()=>{});
  ctx._stopApprovalWatch();finish(1);await new Promise(setImmediate);
  assert.deepEqual(disposed,[0]);stop();stop();assert.deepEqual(disposed,[0,1]);
});
