// Run with node --test tests/reminders/shift-reminders.cjs against the approved backend source.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const functionsDir = process.env.MP_BACKEND_FUNCTIONS || path.resolve(__dirname,'../../../backend/functions');
const {makeShiftReminderWorker} = require(path.join(functionsDir,'shift-reminders'));
const {createPushService,reminderPreferencePatch} = require(path.join(functionsDir,'push'));
const time = value => Date.parse(value + '+05:30');
function fixture(){
  const data = {
    settings:{pushDelivery:{enabled:true,shiftReminders:true}},
    managers:{owner:true},identities:{user:{employeeId:'worker'},owner:{employeeId:'manager'}},
    employees:{worker:{managerUid:'owner',companyId:'company'},manager:{companyId:'company'}},
    shiftConfigs:{mgruid_owner:{shifts:[{code:'N',start:'00:15',end:'08:15'}]}},
    overrides:{'worker_2027-01-01':'N'}, shiftReminderQueue:{},
    pushDevices:{device:{uid:'user',token:'synthetic-registration-token-12345',binding:'a'.repeat(32),authTime:1,expires:time('2027-01-02T00:00'),
      prefs:reminderPreferencePatch({reminder1Enabled:true,reminder1Minutes:30,reminder2Enabled:false})}}
  };
  function read(path){return path.split('/').reduce((row,key)=>row?.[key],data);}
  function write(path,value){
    const parts=path.split('/'), key=parts.pop();
    const parent=parts.reduce((row,part)=>row[part] ||= {},data);
    if(value===null)delete parent[key];else parent[key]=value;
  }
  const snapshot=value=>({
    val:()=>value??null,numChildren:()=>Object.keys(value??{}).length,
    forEach:fn=>Object.entries(value??{}).forEach(([key,row])=>fn({key,val:()=>row}))
  });
  function ref(path,query={}){
    const change=delta=>ref(path,{...query,...delta});
    return {
      orderByChild:field=>change({field}),equalTo:equals=>change({equals}),
      startAt:start=>change({start}),startAfter:(after,key)=>change({after,key}),
      endAt:end=>change({end}),limitToFirst:limit=>change({limit}),
      async get(){
        const value=read(path);
        if(!query.field)return snapshot(value);
        const compare=(a,b)=>a===b?0:a>b?1:-1;
        const rows=Object.entries(value || {}).sort(([key,a],[other,b])=>
          compare(a[query.field],b[query.field]) || compare(key,other));
        return snapshot(Object.fromEntries(rows.filter(([key,row])=>{
          const item=row[query.field];
          return (!Object.hasOwn(query,'equals') || item===query.equals) &&
            (query.start===undefined || item>=query.start) &&
            (query.after===undefined || item>query.after || (item===query.after && key>query.key)) &&
            (query.end===undefined || item<=query.end);
        }).slice(0,query.limit)));
      },
      async transaction(change){
        const next=change(read(path)??null);
        if(next!==undefined)write(path,next);
        return {committed:next!==undefined,snapshot:snapshot(next)};
      },
      async update(patch){Object.entries(patch).forEach(([key,row])=>write(path+'/'+key,row));}
    };
  }

  let now = time('2026-12-31T23:40');
  const delivered = [];
  const db={ref};
  const push=createPushService({db,now:()=>now,auth:{getUser:async()=>({disabled:false})},
    send:async message=>{delivered.push(message);}});
  const worker=makeShiftReminderWorker({db,now:()=>now,notify:push.reminder});
  return {worker,push,data,delivered,clock:v=>{now=time(v);}};

}

test('persisted 30-minute preference dispatches once across the IST year boundary without a web client', async()=>{
  const f=fixture();
  await f.worker.refreshAccount('user');
  const [row]=Object.values(f.data.shiftReminderQueue);
  assert.equal(row.due,time('2026-12-31T23:45'));
  f.clock('2026-12-31T23:46:59');
  assert.equal((await f.worker.run()).sent,1);
  assert.equal((await f.worker.run()).sent,0);
  assert.equal(row.shiftStart,time('2027-01-01T00:15'));
  assert.equal(f.delivered.length,1);
  assert.equal(f.delivered[0].token,f.data.pushDevices.device.token);
});

test('dispatcher drops a queued reminder exactly at the end of the grace window',async()=>{
  const f=fixture();
  await f.worker.refreshAccount('user');
  f.clock('2026-12-31T23:47');
  assert.equal((await f.worker.run()).sent,0);
  assert.deepEqual(f.data.shiftReminderQueue,{});
});

for(const [label,change] of [
  ['wrong pilot',d=>{d.settings.pushDelivery={enabled:true,shiftReminderPilotUid:'other'};}],
  ['company mismatch',d=>{d.employees.manager.companyId='other';}],
  ['different token owner',d=>{d.pushDevices.device.uid='other';}],
  ['30 minute preference disabled',d=>{d.pushDevices.device.prefs.reminder1Enabled=false;}],
  ['no persisted shift configuration',d=>{delete d.shiftConfigs.mgruid_owner;}],
  ['only legacy manager configuration',d=>{d.shiftConfigs.mgr_919999999999=d.shiftConfigs.mgruid_owner; delete d.shiftConfigs.mgruid_owner;}]
]){
  test(label+' yields no queue entry',async()=>{
    const f=fixture();change(f.data);await f.worker.refreshAccount('user');
    assert.deepEqual(f.data.shiftReminderQueue,{});
  });
}

test('Test succeeds on the registered device even when automatic reminders have no configured start',async()=>{
  const f=fixture();
  const {token,binding,prefs}=f.data.pushDevices.device;
  delete f.data.pushDevices.device;
  delete f.data.shiftConfigs.mgruid_owner;
  const credentials={token,binding,secret:'b'.repeat(32)};
  const registration=await f.push.device('user',1,{...credentials,action:'register',prefs});
  assert.equal(registration.ok,true);
  assert.equal(Object.values(f.data.pushDevices)[0].prefs.reminder1Minutes,30);
  assert.deepEqual(await f.push.device('user',1,{...credentials,action:'test'}),{ok:true});
  await f.worker.refreshAccount('user');
  assert.deepEqual(f.data.shiftReminderQueue,{});
});

for (const lang of ['en','hi']) for (const privacy of [true,false]) {
  test(lang+' reminder respects device detail preference '+privacy,async()=>{
    const f=fixture(), device=f.data.pushDevices.device;
    Object.assign(device,{lang,privacy});
    device.prefs.reminder1Minutes=15;
    await f.worker.refreshAccount('user');
    f.clock('2027-01-01T00:00');
    await f.worker.run();
    await f.worker.run();
    assert.equal(f.delivered.length,1);
    const {title,body,route}=f.delivered[0].data;
    assert.equal(route,'myshift');
    if(privacy){
      assert.equal(title,'ManPower');
      assert.equal(body,lang==='hi'?'नई सूचना देखने के लिए खोलें।':'Open to see a new notification.');
    }else{
      assert.match(title,/15/);
      assert.match(body,lang==='hi'?/N शिफ्ट 15 मिनट में रात 12:15/:/N shift begins in 15 minutes at 12:15 AM/);
    }
  });
}
