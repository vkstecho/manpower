'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync('js/auth/app-login.js','utf8');
const between=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end));
function form(call,user){
  const fields={mgrName:'Fixture',mgrCompany:'Fixture team',mgrDesignation:'Manager',mgrDepartment:'Sales'};
  const error={classList:{add(){},remove(){}}};
  const document={getElementById:id=>id==='mgrRegErr'?error:fields[id]?{value:fields[id]}:null};
  const launched=[], window={_fbAuth:{currentUser:user},_fbCall:call};
  const code=[between('function _registrationPhone(','function mpSyncLoginCta'),
    between('async function launchVerifiedRosterSession','function _newRegistrationRequestId'),
    between('async function _submitManagerReg','async function _submitMemberReg')].join('\n');
  const submit=Function('window','document','_loginMobile','_launchAsNewUser','SESSION','L','_newRegistrationRequestId','console',
    code+';return _submitManagerReg')(window,document,user.phoneNumber,row=>launched.push(row),{},(hi,en)=>en,()=>'fixture-registration-request',{error(){}});
  return {submit,launched,error,window};
}
const phone='+919876543210';
for(const reason of ['permission-denied','internal']){
  test('registration rejects '+reason+' without an approved Manager identity',async()=>{
    const calls=[];
    const f=form(async name=>{
      calls.push(name);
      if(name==='registerManagerCompany')throw Object.assign(Error(),{code:'functions/'+reason});
      return {uid:'u',manager:false,employeeId:'other'};
    },{uid:'u',phoneNumber:phone});
    await f.submit();
    assert.equal(f.launched.length,0);assert.ok(f.error.textContent);
    assert.deepEqual(calls,reason==='internal'?['registerManagerCompany','getMyRosterIdentity']:['registerManagerCompany']);
    assert.ok(f.window._managerRegistrationRequestId);
  });
}
test('authenticated committed Manager registration recovers after a lost acknowledgement',
  {skip:process.env.MP_RUN_LOCAL_EMULATORS!=='1'},async()=>{
  const auth='http://127.0.0.1:19961/identitytoolkit.googleapis.com/v1/accounts:';
  async function post(url,data,token){
    const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json',...(token&&{authorization:'Bearer '+token})},body:JSON.stringify(data)});
    const json=await r.json();assert.equal(r.status,200,JSON.stringify(json.error));return json;
  }
  const session=await post(auth+'sendVerificationCode?key=demo',{phoneNumber:phone});
  const codes=await(await fetch('http://127.0.0.1:19961/emulator/v1/projects/demo-manpower-612/verificationCodes')).json();
  const code=codes.verificationCodes.findLast(c=>c.sessionInfo===session.sessionInfo).code;
  const actor=await post(auth+'signInWithPhoneNumber?key=demo',{sessionInfo:session.sessionInfo,code});
  const calls=[];
  const f=form(async(name,data)=>{
    calls.push(name);
    const {result}=await post('http://127.0.0.1:19962/demo-manpower-612/'+(name==='registerManagerCompany'?'us-central1':'asia-southeast1')+'/'+name,{data},actor.idToken);
    if(name==='registerManagerCompany'){
      assert.ok(result.employeeId);
      throw Object.assign(Error('Lost acknowledgement'),{code:'functions/internal'});
    }
    return result;
  },{uid:actor.localId,phoneNumber:phone});
  await f.submit();
  assert.deepEqual(calls,['registerManagerCompany','getMyRosterIdentity']);
  assert.equal(f.launched[0]?.role,'manager');assert.equal(f.launched[0].authUid,actor.localId);
  assert.equal(f.window._managerRegistrationRequestId,null);
});
