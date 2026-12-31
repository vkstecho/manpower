'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const project='demo-manpower-612';
const adapter=fs.readFileSync('js/config/firebase-init.js','utf8');
const monthScript=fs.readFileSync('js/session/app-session-settings.js','utf8');
function reader(uid,call){
  const auth={currentUser:{uid}};
  const code=adapter.slice(adapter.indexOf('const requestCollections ='),adapter.indexOf('async function poll(entry)'));
  return Function('auth','window',code+';return path=>rosterRead(auth.currentUser.uid,path)')(auth,{_fbCall:call});
}
test('incomplete or malformed batches reject and failed reads can be retried',async()=>{
  let response={values:'xx'};
  const read=reader('synthetic',async()=>response);
  const paths=[['reports'],['leaves']];
  assert.ok((await Promise.allSettled(paths.map(read))).every(row=>row.status==='rejected'));
  response={values:[null,{x:1}]};
  assert.deepEqual((await Promise.all(paths.map(read))).map(v=>v.val()),response.values);
  await assert.rejects(read(['historicalLeaveLinks']));
  await assert.rejects(read(['overrides','bad.key']));
});
test('authenticated exact reads, history and account isolation in both regions',
  {skip:process.env.MP_RUN_LOCAL_EMULATORS!=='1'},async()=>{
  async function account(){
    const response=await fetch('http://127.0.0.1:19961/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo',
      {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({returnSecureToken:true})});
    assert.equal(response.status,200);return response.json();
  }
  const manager=await account(),member=await account();
  const patch={['managers/'+manager.localId]:true,['identities/'+manager.localId]:{employeeId:'m11'},
    ['identities/'+member.localId]:{employeeId:'e11'},'employees/m11':{companyId:'c11',managerUid:manager.localId},
    'employees/e11':{companyId:'c11',managerUid:manager.localId},'employees/x11':{companyId:'other'},
    'schedules/2025_11':{m11:['A'],e11:['B'],x11:['C']},'schedules/2025_12':{e11:['D']},
    'leaves/l11':{empId:'e11'},'reports/r11':{aboutId:'e11'},'mobileUsers/p11':{accountUid:member.localId,empObjId:'e11'},
    'overrides/old11_2025-11-01':'N','historicalOverrideLinks/old11_2025-11-01':{employeeId:'e11',companyId:'c11',shift:'N'}};
  const seed=await fetch('http://127.0.0.1:19960/.json?ns='+project+'-default-rtdb',
    {method:'PATCH',headers:{authorization:'Bearer owner'},body:JSON.stringify(patch)});
  assert.equal(seed.status,200);
  for(const region of ['asia-southeast1','us-central1']){
    for(const actor of [manager,member]){
      const sizes=[];
      const read=reader(actor.localId,async(name,data)=>{
        sizes.push(data.paths?.length||1);
        const r=await fetch('http://127.0.0.1:19962/'+project+'/'+region+'/'+name,{method:'POST',
          headers:{authorization:'Bearer '+actor.idToken,'content-type':'application/json'},body:JSON.stringify({data})});
        assert.equal(r.status,200);return (await r.json()).result;
      });
      const paths=[['schedules','2025_11'],['schedules'],['reports','r11'],['leaves','l11'],['mobileUsers','p11'],
        ['overrides','e11_2025-11-01'],['employees','x11'],...Array.from({length:10},(_,i)=>['reports','absent'+i])];
      const [month,history,report,leave,profile,shift,other]=await Promise.all(paths.map(read));
      assert.deepEqual(sizes,[16,1]);assert.deepEqual(month.val(),history.val()['2025_11']);
      assert.ok(history.val()['2025_12']);assert.equal(month.val().x11,undefined);
      assert.equal(Boolean(month.val().m11),actor===manager);assert.equal(other.val(),null);
      assert.equal(report.val().aboutId,'e11');assert.equal(leave.val().empId,'e11');
      assert.equal(profile.val().empObjId,'e11');assert.equal(shift.val(),'N');
    }
  }
});
test('an authorized empty month withdraws cached rows and preserves other history',async()=>{
  const cache={schedules:{'2025_11':{stale:['A']},'2025_10':{older:['N']}}};
  const code=monthScript.slice(monthScript.indexOf('async function mpEnsureScheduleMonth'),monthScript.indexOf('try{ window.mpEnsureScheduleMonth'));
  const fn=Function('_cache','window','fbGet',code+';return mpEnsureScheduleMonth')(cache,{_fbAuth:{currentUser:{uid:'m'}}},async path=>{
    assert.equal(path,'schedules/2025_11');return null;
  });
  assert.deepEqual(await fn('2025_11'),{});assert.deepEqual(cache.schedules['2025_10'],{older:['N']});
});
test('approval looks up known keys before legacy discovery and stops on read failure',async()=>{
  const code=fs.readFileSync('js/schedule/sched-admin-teams.js','utf8');
  const prefix=code.slice(code.indexOf('async function openApproveMemberModal'),code.indexOf('// v6.0.60: prefer real name'));
  for(const denied of [false,true]){
    const requests=[];
    const lookup=Function('_registrationPhoneKey','fbGet','toast','L',prefix+'return u;};return openApproveMemberModal')(
      ()=> '9876543210',async path=>{
        requests.push(path);
        if(denied)throw Error('denied');
        return path.endsWith('+919876543210')?{name:'Fixture'}:null;
      },()=>{},(h,e)=>e);
    const result=await lookup('+919876543210');
    assert.deepEqual(requests,denied?['mobileUsers/9876543210']:['mobileUsers/9876543210','mobileUsers/+919876543210']);
    assert.equal(result?.name,denied?undefined:'Fixture');
  }
});

test('a size-limited history batch retries smaller canonical reads in original order', async () => {
  const sizes = [];
  const read = reader('synthetic', async (name, request) => {
    assert.equal(name, 'readRosterData');
    const paths = request.paths || [request.path];
    sizes.push(paths.length);
    if (paths.length > 2) {
      throw Object.assign(new Error('fixture size limit'), {code:'functions/resource-exhausted'});
    }
    const values = paths.map(path => path.join('/'));
    return request.paths ? {values} : {value:values[0]};
  });
  const paths = ['shiftHistory','schedules','overrides','shiftCellMeta','leaves'].map(key => [key]);
  const results = await Promise.all(paths.map(read));
  assert.deepEqual(results.map(row => row.val()), paths.map(path => path[0]));
  assert.deepEqual(sizes, [5,3,2,1,2]);
});

test('an unchanged-only response cannot replace canonical data on an uncertified scope', async () => {
  let response = {unchanged:true};
  const read = reader('synthetic', async () => response);
  await assert.rejects(read(['schedules','2025_12']), /Incomplete roster response/);
  response = {value:{employee:['N']}};
  assert.deepEqual((await read(['schedules','2025_12'])).val(), response.value);
});

test('canonical month preserves actual IDs, explicit blanks and unique old codes without overwriting source aliases',async()=>{
  const cache={schedules:{'2025_11':{},'2025_10':{older:['N']}}};
  const month={eid:['B'], '017':['A'], blank:{}, '018':['C'], '19':['D'], '020':['L']};
  const people=[{id:'eid',empId:'017'},{id:'blank',empId:'018'},{id:'legacy',empId:'019'},
    {id:'collision1',empId:'020'},{id:'collision2',empId:'020'}];
  const code=monthScript.slice(monthScript.indexOf('async function mpEnsureScheduleMonth'),monthScript.indexOf('try{ window.mpEnsureScheduleMonth'));
  const fn=Function('_cache','window','fbGet','getEmps',code+';return mpEnsureScheduleMonth')(
    cache,{_fbAuth:{currentUser:{uid:'m'}}},async()=>structuredClone(month),()=>people);
  const result=await fn('2025_11');
  assert.equal(result.eid[0],'B');
  assert.deepEqual(result.blank,{});
  assert.equal(result['017'][0],'A');
  assert.equal(result.legacy[0],'D');
  assert.equal(result.collision1,undefined);
  assert.equal(result.collision2,undefined);
  assert.deepEqual(cache.schedules['2025_10'],{older:['N']});
});
