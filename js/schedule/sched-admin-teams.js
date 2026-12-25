/**
 * Man Power — Admin teams / mobileUsers hierarchy / approve / payment / delete
 * Extracted from app-schedule.js (v6.0.53) for AI navigability.
 * Globals unchanged — load after app-schedule core helpers, before Min Manpower UI.
 */
async function openApproveMemberModal(mobile){
const key=_registrationPhoneKey(mobile);
if (!key) return void toast(L('❌ मोबाइल नंबर अमान्य है','❌ Invalid mobile number'));
let u;
try {
  // The approval list supplies the actual profile key, including legacy phone formats.
  u = await fbGet('mobileUsers/'+key);
  if (!u && mobile !== key) u = await fbGet('mobileUsers/'+mobile);
  if (!u) {
    const all = await fbGet('mobileUsers');
    const hit = Object.entries(all || {}).find(([stored])=>(typeof _normMobileKey==='function' ?
      _normMobileKey(stored) : String(stored).replace(/\D/g,'').slice(-10))===key);
    u = hit?.[1];
  }
} catch (error) {
  return void toast(L('सदस्य की जानकारी लोड नहीं हुई। दोबारा कोशिश करें।','Member details could not be loaded. Please retry.'));
}
if(!u)return void toast(L('❌ सदस्य डेटा नहीं मिला','❌ Member data not found'));
// v6.0.60: prefer real name — never prefill phone digits as "Name"
function _apprPickName(rec, fallbackKey){
  if(!rec) return '';
  const cands=[rec.name,rec.displayName,rec.fullName,rec.memberName,rec.userName];
  for(const c of cands){
    const s=String(c||'').trim();
    if(!s) continue;
    const digits=s.replace(/\D/g,'');
    // skip if value is basically the mobile number
    if(digits.length>=10 && digits.slice(-10)===(fallbackKey||'').slice(-10)) continue;
    if(/^\+?91?\d{10}$/.test(s.replace(/\s/g,''))) continue;
    return s.replace(/</g,'');
  }
  return '';
}
function _apprPickCode(rec){
  if(!rec) return '';
  const cands=[rec.empCode,rec.empId,rec.code,rec.employeeCode,rec.emp_code,rec.EmpCode,rec.EMP_ID];
  for(const c of cands){
    const s=String(c||'').trim();
    if(!s) continue;
    // skip pure phone-looking values
    const digits=s.replace(/\D/g,'');
    if(digits.length>=10 && digits.slice(-10)===String(key||'').slice(-10)) continue;
    return s.replace(/</g,'');
  }
  return '';
}
let name=_apprPickName(u,key);
let preCode=_apprPickCode(u);
// Fallback 1: employees roster by this phone
if(!preCode || !name){
  try{
    const all=(window._cache&&Array.isArray(_cache.employees)?_cache.employees:null)
      || (typeof getEmps==='function'?getEmps():null) || [];
    const hit=(all||[]).find(function(e){
      if(!e) return false;
      const ph=(typeof _normMobileKey==='function'?_normMobileKey(e.phone||e.mobile||''):String(e.phone||e.mobile||'').replace(/\D/g,'').slice(-10));
      return ph===key;
    });
    if(hit){
      if(!preCode) preCode=_apprPickCode(hit)||String(hit.empId||hit.empCode||'').trim();
      if(!name) name=_apprPickName(hit,key)||String(hit.name||'').trim();
    }
  }catch(_e){}
}
// Fallback 2: manager notifications (join / pending)
if(!name || !preCode){
  try{
    const mgrKey=(typeof _normMobileKey==='function'?_normMobileKey(SESSION.mobile||SESSION.uid||''):String(SESSION.mobile||'').replace(/\D/g,'').slice(-10));
    if(mgrKey){
      const notifs=await fbGet('userNotifications/'+mgrKey)||{};
      const list=Object.values(notifs||{}).filter(Boolean);
      list.sort((a,b)=>String(b.at||b.createdAt||'').localeCompare(String(a.at||a.createdAt||'')));
      for(const n of list.slice(0,40)){
        const nmob=(typeof _normMobileKey==='function'?_normMobileKey(n.fromMobile||n.memberMobile||n.mobile||''):String(n.fromMobile||n.memberMobile||n.mobile||'').replace(/\D/g,'').slice(-10));
        if(nmob!==key) continue;
        if(!name) name=_apprPickName(n,key)||String(n.name||'').trim();
        if(!preCode) preCode=_apprPickCode(n);
        if(name && preCode) break;
      }
    }
  }catch(_n){}
}
// Fallback 3: adminNotifications (member_registration)
if(!preCode || !name){
  try{
    const an=await fbGet('adminNotifications')||{};
    const list=Object.values(an||{}).filter(Boolean);
    list.sort((a,b)=>String(b.at||b.registeredAt||'').localeCompare(String(a.at||a.registeredAt||'')));
    for(const n of list.slice(0,50)){
      const nmob=(typeof _normMobileKey==='function'?_normMobileKey(n.mobile||n.memberMobile||n.phone||''):String(n.mobile||n.memberMobile||n.phone||'').replace(/\D/g,'').slice(-10));
      if(nmob!==key && nmob!==('91'+key) && String(n.mobile||'').replace(/\D/g,'').slice(-10)!==key) continue;
      if(!name) name=_apprPickName(n,key)||String(n.name||'').trim();
      if(!preCode) preCode=_apprPickCode(n);
      if(name && preCode) break;
    }
  }catch(_a){}
}
// Fallback 4: parse "CODE" from body text if member wrote it in message (rare)
if(!preCode){
  try{
    const blob=String((u&& (u.notes||u.message||u.body))||'');
    const m=blob.match(/\b([A-Za-z0-9]{3,16})\b/);
  }catch(_b){}
}
if(!name) name=''; // leave blank for manager to type — do NOT put phone in Name field
if(!preCode) preCode='';
// If we recovered empCode from fallbacks, persist back onto mobileUsers so next open is instant
if(preCode && u && !String(u.empCode||u.empId||'').trim()){
  try{
    if(typeof fbUpdate==='function'){
      fbUpdate('mobileUsers/'+key, { empCode: preCode, empId: preCode }).catch(function(){});
    }
  }catch(_w){}
}
const phone=String(u.mobile||u.phone||key).replace(/</g,"");
const secs=("function"==typeof _teamFieldValues?_teamFieldValues("section"):[])||[];
const mcs=("function"==typeof _teamFieldValues?_teamFieldValues("machine"):[])||[];
const resps=("function"==typeof _teamFieldValues?_teamFieldValues("responsibility"):[])||[];
const desigs=("function"==typeof _teamFieldValues?_teamFieldValues("designation"):[])||[];
const opt=(arr,ph)=>'<option value="">'+ph+"</option>"+arr.map(v=>'<option value="'+String(v).replace(/"/g,"&quot;")+'">'+String(v).replace(/</g,"")+"</option>").join("")+'<option value="__other__">Other…</option>';
const html=`<div class="modal-handle"></div>\n    <div class="modal-title">✅ ${L("Member Approve + Roster","Approve Member + Add to roster")}</div>\n    <div style="font-size:13px;color:var(--muted2);margin-bottom:12px;line-height:1.5">\n      <b style="color:var(--text)">${name}</b> · ${phone}<br>\n      ${L("Schedule में दिखने के लिए विभाग / Machine आदि भरें — Teams में अलग से add करने की जरूरत नहीं।","Fill Department / Machine etc. so they appear on Schedule — no need to add again under Team.")}\n    </div>\n    <div class="field"><label>Name *</label>\n      <input class="inp-field" id="appr_name" value="${name}" placeholder="Full name"></div>\n    <div class="field"><label>Employee Code / Emp ID *</label>\n      <input class="inp-field" id="appr_empCode" value="${preCode}" placeholder="e.g. 30000422"></div>\n    <div class="field"><label>Department *</label>\n      <select class="inp-field" id="appr_section" onchange="_apprToggleOther('appr_section','appr_section_other')">${opt(secs,"— Select Department —")}</select>\n      <input class="inp-field" id="appr_section_other" placeholder="Department name" style="display:none;margin-top:6px"></div>\n    <div class="field"><label>Machine *</label>\n      <select class="inp-field" id="appr_machine" onchange="_apprToggleOther('appr_machine','appr_machine_other')">${opt(mcs,"— Select Machine —")}</select>\n      <input class="inp-field" id="appr_machine_other" placeholder="Machine name" style="display:none;margin-top:6px"></div>\n    <div class="field"><label>Responsibility</label>\n      <select class="inp-field" id="appr_resp" onchange="_apprToggleOther('appr_resp','appr_resp_other')">${opt(resps,"— Select —")}</select>\n      <input class="inp-field" id="appr_resp_other" placeholder="Responsibility" style="display:none;margin-top:6px"></div>\n    <div class="field"><label>Designation</label>\n      <select class="inp-field" id="appr_desig" onchange="_apprToggleOther('appr_desig','appr_desig_other')">${opt(desigs,"— Select —")}</select>\n      <input class="inp-field" id="appr_desig_other" placeholder="Designation" style="display:none;margin-top:6px"></div>\n    <div class="field"><label>Weekly Off</label>\n      <select class="inp-field" id="appr_woff">\n        <option value="SUN">SUN</option><option value="MON">MON</option><option value="TUE">TUE</option>\n        <option value="WED">WED</option><option value="THU">THU</option><option value="FRI">FRI</option><option value="SAT">SAT</option>\n      </select></div>\n    <div id="appr_err" style="display:none;color:#f87171;font-size:12px;font-weight:700;margin-bottom:8px"></div>\n    <button class="submit-btn" onclick="confirmApproveMember('${key}','${escHtml(u.requestVersion || '')}')">${L("✅ Approve + Schedule में जोड़ें","✅ Approve + Add to Schedule")}</button>\n    <button class="cancel-btn" onclick="closeModal()">${L("रद्द","Cancel")}</button>`;openModal(html)}function _apprToggleOther(selId,otherId){const sel=document.getElementById(selId),o=document.getElementById(otherId);sel&&o&&(o.style.display="__other__"===sel.value?"block":"none","__other__"===sel.value&&o.focus())}function _apprResolve(selId,otherId){const sel=document.getElementById(selId);return sel?"__other__"===sel.value?(document.getElementById(otherId)?.value||"").trim():(sel.value||"").trim():""}async function confirmApproveMember(mobile,requestVersion){
  const err=document.getElementById('appr_err');
  const value=id=>document.getElementById(id)?.value.trim()||'';
  const employee={
    name:value('appr_name'), empId:value('appr_empCode'),
    section:_apprResolve('appr_section','appr_section_other'),
    machine:_apprResolve('appr_machine','appr_machine_other'),
    responsibility:_apprResolve('appr_resp','appr_resp_other'),
    designation:_apprResolve('appr_desig','appr_desig_other'),
    woff:value('appr_woff')
  };
  try {
    if (!await _ensureWriteAuth()) return;
    await window._fbCall('manageTeamMembership', {action:'review',mobile,status:'approved',employee,requestVersion});
    closeModal();
    toast(L('स्वीकृत और टीम अनुसूची में जोड़ा गया','Approved and added to the team roster'));
    await Promise.allSettled([renderMyTeamApprovals(),renderManagerApprovals(),renderTeam(),renderSchedule()]);
  } catch (error) {
    if (err) { err.style.display='block'; err.textContent=error.message; }
    else toast(error.message);
  }
}
async function approveMobileUser(mobile){return openApproveMemberModal(mobile)}
async function rejectMobileUser(mobile,name,requestVersion){
  if (!await confirmModal(L('पंजीकरण अस्वीकार करें?','Reject registration?'),escHtml(name),L('अस्वीकार करें','Reject'),L('रद्द करें','Cancel'))) return;
  try {
    await window._fbCall('manageTeamMembership', {action:'review',mobile,status:'rejected',requestVersion});
    renderManagerApprovals();
    renderMyTeamApprovals();
  } catch (error) { toast(error.message); }
}

const managerRemovalKey='mp_pending_manager_removal_627';

function confirmDeleteManagerWithTeam(uid,name){
  if(!isAdmin()) return;
  openModal('<h2 class="modal-title">'+L('मैनेजर खाता हटाएँ','Remove Manager account')+'</h2>'+
    '<p>'+escHtml(name)+' · '+L('हटाने का दायरा चुनें। शिफ्ट और भुगतान का इतिहास सुरक्षित रहेगा।',
      'Choose a scope. Shift and payment history is retained.')+'</p>'+
    '<button type="button" id="mp-remove-manager-only" class="submit-btn">'+L('केवल मैनेजर हटाएँ','Remove Manager only')+'</button>'+
    '<p>'+L('सत्यापित सदस्य स्वतंत्र उपयोगकर्ता बनेंगे।','Verified members become independent users.')+'</p>'+
    '<button type="button" id="mp-remove-full-team" class="cancel-btn">'+L('मैनेजर और पूरी टीम हटाएँ','Remove Manager and team')+'</button>'+
    '<button type="button" class="cancel-btn" onclick="closeModal()">'+L('रद्द करें','Cancel')+'</button>');
  for(const [id,scope] of [['mp-remove-manager-only','manager_only'],['mp-remove-full-team','full_team']]){
    document.getElementById(id).onclick=event=>{
      event.currentTarget.disabled=true;
      void deleteManagerWithTeam(uid,name,scope).finally(()=>{if(event.target.isConnected)event.target.disabled=false;});
    };
  }
}

async function routeProtectedManagerRemoval(phone,name){
  const normalize=value=>String(value || '').replace(/[^0-9]/g,'').replace(/^91(?=[0-9]{10}$)/,'');
  const profiles=await fbGet('mobileUsers') || {};
  const matching=Object.entries(profiles).filter(([key,row])=>normalize(key)===normalize(phone) ||
    normalize(row?.mobile)===normalize(phone));
  const result=await window._fbCall('readRosterData',{adminRoster:true});
  const teams=result.teams.filter(team=>normalize(team.mobile)===normalize(phone) ||
    matching.some(([,row])=>row.accountUid===team.uid || row.empObjId===team.id || row.employeeId===team.id));
  if(teams.length===1){
    confirmDeleteManagerWithTeam(teams[0].uid,name || teams[0].name);
    return true;
  }
  if(teams.length>1 || matching.some(([,row])=>String(row?.role).toLowerCase()==='manager')){
    toast(L('मैनेजर की पहचान पहले सत्यापित करें।','Review the Manager identity from Admin Roster first.'));
    return true;
  }
  return false;
}

const adminMemberRemovalKey='mp_pending_admin_member_removal_636';
async function routeProtectedMemberRemoval(mobileKey,name){
  if(!isAdmin()) return true;
  try{
    const pending=JSON.parse(localStorage.getItem(adminMemberRemovalKey)||'null');
    if(pending){
      toast(pending.adminUid===SESSION.authUid
        ? L('An earlier Member removal is pending. Retry it from the Admin Roster first.',
            'An earlier Member removal is pending. Retry it from the Admin Roster first.')
        : L('A Member removal is pending under another Admin session. Resume it with that account first.',
            'A Member removal is pending under another Admin session. Resume it with that account first.'));
      return true;
    }
  }catch(error){
    toast(L('Could not read safe removal recovery state. No records were changed.',
      'Could not read safe removal recovery state. No records were changed.'));
    return true;
  }
  const normalize=value=>String(value||'').replace(/[^0-9]/g,'').replace(/^91(?=[0-9]{10}$)/,'');
  const phone=normalize(mobileKey), profiles=await fbGet('mobileUsers') || {};
  if(phone.length!==10){
    toast(L('The mobile number could not be verified. No records were changed.',
      'The mobile number could not be verified. No records were changed.'));
    return true;
  }
  const matching=Object.entries(profiles).filter(([key,row])=>normalize(key)===phone || normalize(row?.mobile)===phone);
  const linked=matching.filter(([,row])=>row?.accountUid || row?.empObjId || row?.employeeId);
  if(linked.length){
    const uids=[...new Set(linked.map(([,row])=>row.accountUid).filter(Boolean))];
    const valid=linked.filter(([,row])=>typeof row.accountUid==='string' && row.accountUid &&
      String(row.role||'').toLowerCase()==='member');
    if(uids.length!==1 || valid.length!==linked.length){
      toast(L('Review this account in Admin Roster before deletion.','Review this account in Admin Roster before deletion.'));
      return true;
    }
    const uid=uids[0];
    try{
      const plan=await window._fbCall('removeAdminMemberAccount',{action:'preview',uid});
      const label=name || valid[0][1].name || uid;
      const confirmed=await confirmModal(L('Remove Member account','Remove Member account'),
        escHtml(label)+' · '+L('employee identity and historical schedule data will be retained.',
          'employee identity and historical schedule data will be retained.'),
        L('Remove Member','Remove Member'),L('Cancel','Cancel'));
      if(!confirmed) return true;
      const request={action:'execute',uid,fingerprint:plan.fingerprint,
        operation:crypto.randomUUID().replace(/-/g,''),adminUid:SESSION.authUid};
      try{localStorage.setItem(adminMemberRemovalKey,JSON.stringify(request));}
      catch(error){toast(L('Could not save recovery state. Nothing was removed.','Could not save recovery state. Nothing was removed.'));return true;}
      await reconcileAdminMemberRemoval(request,label);
    }catch(error){toast(error?.message||L('Member removal could not be verified.','Member removal could not be verified.'));}
    return true;
  }
  const employees=await fbGet('employees');
  const matches=Object.entries(employees||{}).filter(([,row])=>row && normalize(row.phone||row.mobile)===phone &&
    !['removed','left_team','left','resigned','archived'].includes(row.status));
  if(matches.length){
    toast(L('An employee identity exists without a verified mobile profile. Review Admin Roster; no records were changed.',
      'An employee identity exists without a verified mobile profile. Review Admin Roster; no records were changed.'));
    return true;
  }
  return false;
}

async function reconcileAdminMemberRemoval(request,label){
  if(!isAdmin() || (request?.adminUid && request.adminUid!==SESSION.authUid)) return;
  try{
    const result=await window._fbCall('removeAdminMemberAccount',request);
    if(result.status==='complete'){
      const pending=JSON.parse(localStorage.getItem(adminMemberRemovalKey)||'null');
      if(pending?.operation===request.operation) localStorage.removeItem(adminMemberRemovalKey);
      toast(L('Member removed. Historical records and identity were retained.',
        'Member removed. Historical records and identity were retained.'));
      await renderAdminTeamHierarchy();
    }else{
      toast(L('Removal is recorded but session revocation is pending. Retry this operation.',
        'Removal is recorded but session revocation is pending. Retry this operation.'));
      void renderAdminTeamHierarchy();
    }
  }catch(error){
    toast((label?label+': ':'')+(error?.message||L('Removal is pending. Retry the same operation.',
      'Removal is pending. Retry the same operation.')));
  }
}

async function deleteManagerWithTeam(uid,name,scope){
  if(!isAdmin()) return;
  try{
    const plan=await window._fbCall('removeManagerAccount',{action:'preview',uid,scope});
    const label=scope==='full_team'?L('मैनेजर और पूरी टीम हटाएँ','Remove Manager and team'):
      L('केवल मैनेजर हटाएँ','Remove Manager only');
    if(!await confirmModal(label,name+' · '+plan.memberCount+' '+L('रोस्टर रिकॉर्ड','roster records')+' · '+
        plan.accounts+' '+L('सत्र रद्द होंगे','accounts to sign out'),label,L('रद्द करें','Cancel'))) return;
    const request={action:'execute',uid,scope,fingerprint:plan.fingerprint,operation:crypto.randomUUID().replace(/-/g,'')};
    sessionStorage.setItem(managerRemovalKey,JSON.stringify(request));
    await reconcileManagerRemoval(request);
  }catch(error){toast(error.message);}
}

async function reconcileManagerRemoval(request){
  if(!isAdmin()) return;
  try{
    const result=await window._fbCall('removeManagerAccount',request);
    if(result.status!=='complete'){
      toast(L('हटाने की प्रक्रिया दर्ज हुई है। सत्र रद्द करने के लिए फिर कोशिश करें।',
        'Removal was recorded. Use Retry session removal to finish revocation.'));
    }else{
      sessionStorage.removeItem(managerRemovalKey);
      closeModal();
      toast(L('खाता हटाया गया और पुराने सत्र रद्द हुए।','Account removed and old sessions revoked.'));
      await loadVerifiedRoster(SESSION.authUid).catch(()=>{});
    }
  }catch(error){toast(error.message);}
  void renderAdminTeamHierarchy();
}

function managerEntitlementUid(profile, profileKey){
  const uid=profile?.accountUid;
  if(String(profile?.role || '').toLowerCase()!=='manager' || profile.status!=='approved' ||
      typeof uid!=='string' || !/^[A-Za-z0-9_-]{1,128}$/.test(uid) ||
      uid===profileKey || uid===_normMobileKey(profileKey)) return '';
  return uid;
}

let adminRosterRequest=0;
async function renderAdminTeamHierarchy(){
  const block=document.getElementById('adminTeamHierarchyBlock');
  const host=document.getElementById('adminTeamHierarchySection');
  if(!block || !host) return;
  block.style.display=isAdmin()?'block':'none';
  if(!isAdmin()) return;
  const request=++adminRosterRequest, uid=SESSION.authUid;
  const scope=SESSION.viewCompanyId || 'ALL';
  const openTeams=new Set([...host.querySelectorAll('details[open]')].map(el=>el.dataset.team));
  try{
    const result=await window._fbCall('readRosterData',{adminRoster:true});
    const profiles=await fbGet('mobileUsers').catch(()=>null);
    const managerUids=new Set(Object.entries(profiles || {}).map(([key,profile])=>managerEntitlementUid(profile,key)).filter(Boolean));
    if(request!==adminRosterRequest || !isAdmin() || uid!==SESSION.authUid) return;
    const current=company=>scope==='ALL' || company===scope;
    const rosterRow=row=>{
      const status={registered:L('पंजीकृत','Registered'),pending:L('पंजीकरण लंबित','Registration pending'),inactive:L('निष्क्रिय','Inactive')}[row.registration];
      return '<div class="adm-mem-row mp-admin-roster-row" data-roster-id="'+escHtml(row.id)+'"><div>'+
        '<strong>'+escHtml(row.name || row.code)+'</strong><div>'+escHtml(row.code)+' · '+escHtml(row.mobile || '—')+
        '</div></div><span>'+status+'</span><button type="button" data-roster-op="edit">'+L('संपादित करें','Edit')+'</button>'+
        (row.registration!=='inactive'?'<button type="button" data-roster-op="remove" data-name="'+escHtml(row.name)+'">'+L('हटाएँ','Remove')+'</button>':'')+'</div>';
    };
    const teams=result.teams.filter(team=>current(team.companyId)).sort((a,b)=>a.name.localeCompare(b.name));
    const groups=teams.map(team=>{
      const active=team.members.filter(row=>row.registration!=='inactive').length;
      return '<details class="card adm-mgr-card mp-admin-roster-team" data-team="'+escHtml(team.uid)+'"'+
        (openTeams.has(team.uid)?' open':'')+'><summary><strong>'+escHtml(team.name)+'</strong> · '+
        '<span data-roster-count>'+active+'</span> '+L('सक्रिय सदस्य','active members')+
        ' · '+escHtml(team.mobile || '—')+'</summary>'+
        '<div class="mp-admin-roster-row">'+
        (team.mobile?'<button type="button" data-roster-op="pay" data-phone="'+escHtml(team.mobile)+'">'+L('भुगतान वैधता','Payment review')+'</button>':'')+
        (managerUids.has(team.uid)?'<button type="button" data-roster-op="entitlement">'+L('टीम आकार / Valid Upto','Team Size / Valid Upto')+'</button>':'')+
        '<button type="button" data-roster-op="delete-manager" data-name="'+escHtml(team.name)+'">'+L('मैनेजर हटाएँ','Remove Manager')+'</button></div>'+
        team.members.sort((a,b)=>a.name.localeCompare(b.name)).map(rosterRow).join('')+
        team.pending.map(row=>'<div class="mp-admin-roster-row">'+escHtml(row.name)+' · '+escHtml(row.mobile)+' · '+
          L('पंजीकरण अनुरोध लंबित','Pending registration request')+
          '<button data-roster-op="approve" data-phone="'+escHtml(row.key)+'">'+L('समीक्षा करें','Review')+'</button></div>').join('')+'</details>';
    }).join('');
    const others=result.unassigned.filter(row=>current(row.companyId));
    const pendingRemovals=new Map((result.pendingRemovals || []).map(entry=>[entry.operation,{action:'execute',...entry}]));
    const localRequest=JSON.parse(sessionStorage.getItem(managerRemovalKey) || 'null');
    if(localRequest) pendingRemovals.set(localRequest.operation,localRequest);
    let pendingMemberRequest=null;
    try{pendingMemberRequest=JSON.parse(localStorage.getItem(adminMemberRemovalKey)||'null');}catch(e){}
    host.innerHTML='<p><button type="button" data-roster-op="refresh">'+L('रोस्टर रीफ़्रेश करें','Refresh roster')+'</button>'+
      [...pendingRemovals.keys()].map(operation=>' <button type="button" data-roster-op="retry" data-removal="'+escHtml(operation)+'">'+
        L('सत्र हटाना फिर आज़माएँ','Retry session removal')+' · '+escHtml(operation.slice(0,8))+'</button>').join('')+'</p>'+
      (groups || '<p>'+L('कोई सत्यापित मैनेजर नहीं','No verified Managers')+'</p>')+
      (others.length?'<details class="card"><summary>'+L('स्वतंत्र / असत्यापित टीम लिंक','Independent / unverified team links')+
        ' · '+others.length+'</summary>'+others.map(rosterRow).join('')+'</details>':'');
    if(pendingMemberRequest && pendingMemberRequest.adminUid===SESSION.authUid){
      const retryMember=document.createElement('button');
      retryMember.type='button';retryMember.dataset.rosterOp='retry-member-removal';
      retryMember.textContent=L('Retry Member removal','Retry Member removal');
      host.insertBefore(retryMember,host.firstChild);
    }
    host.onclick=event=>{
      if(!isAdmin() || SESSION.authUid!==uid) return;
      const button=event.target.closest('[data-roster-op]');
      if(!button) return;
      const id=button.closest('[data-roster-id]')?.dataset.rosterId;
      const team=button.closest('[data-team]')?.dataset.team;
      const phone=button.dataset.phone;
      if(button.dataset.rosterOp==='refresh') void renderAdminTeamHierarchy();
      if(button.dataset.rosterOp==='edit') void adminOpenEditRosterEmp(id);
      if(button.dataset.rosterOp==='remove') void adminRemoveRosterEmp(id,button.dataset.name);
      if(button.dataset.rosterOp==='delete-manager') confirmDeleteManagerWithTeam(team,button.dataset.name);
      if(button.dataset.rosterOp==='approve') void openApproveMemberModal(phone);
      if(button.dataset.rosterOp==='pay') void openAdminSetPaymentModal(_normMobileKey(phone),'',true);
      if(button.dataset.rosterOp==='entitlement' && managerUids.has(team)) void openAdminEntitlementModal(team,button.closest('details')?.querySelector('summary strong')?.textContent||'Manager');
      if(button.dataset.rosterOp==='retry'){
        const pending=pendingRemovals.get(button.dataset.removal);
        if(pending) void reconcileManagerRemoval(pending);
      }
      if(button.dataset.rosterOp==='retry-member-removal' && pendingMemberRequest){
        void reconcileAdminMemberRemoval(pendingMemberRequest);
      }
    };
  }catch(error){
    if(request!==adminRosterRequest || uid!==SESSION.authUid) return;
    host.replaceChildren();
    const text=document.createElement('p'),retry=document.createElement('button');
    text.textContent=L('रोस्टर नहीं मिला।','Roster could not load.')+' '+error.message;
    retry.textContent=L('फिर कोशिश करें','Retry');retry.onclick=()=>void renderAdminTeamHierarchy();
    host.append(text,retry);
  }
}

/** Single source of truth for plan end date (Admin badge + Manager pay card). */
function _resolvePaidUntilMs(u){
  if(!u || typeof u !== 'object') return 0;
  const parse = (v)=>{
    if(!v) return 0;
    // YYYY-MM-DD → end of that day local
    const s = String(v).trim();
    if(/^\d{4}-\d{2}-\d{2}$/.test(s)){
      const t = new Date(s+'T23:59:59').getTime();
      return isNaN(t)?0:t;
    }
    const t = new Date(s).getTime();
    return isNaN(t)?0:t;
  };
  const candidates = [
    u.paymentPaidUntil, u.paidUntil, u.paymentPaidUntilDate,
    u.validTill, u.validUntil, u.expiry, u.expiresAt
  ].map(parse).filter(x=>x>0);
  if(!candidates.length) return 0;
  // Strictest = earliest end date (expired wins over stale long validTill)
  return Math.min.apply(null, candidates);
}
try{ window._resolvePaidUntilMs = _resolvePaidUntilMs; }catch(e){}
function _mobileStatusBadge(u){u=u||{};let[color,label]={approved:["#22c55e","Active"],revoked:["#f43f5e","Revoked"],pending:["#f97316","Pending"]}[u.status]||["#64748b",u.status||"—"];
let planBit="";
try{
  // Always prefer explicit teamSize / maxMembers on the manager record
  const ts=parseInt(u.teamSize!=null?u.teamSize:(u.maxMembers!=null?u.maxMembers:u.planMaxMembers),10)||0;
  const amt=parseInt(u.paymentAmount,10)||0;
  let periodLabel="";
  if(u.planPeriod==="annual") periodLabel="Annual";
  else if(u.planPeriod==="monthly") periodLabel="Monthly";
  else if(amt&&typeof _planLabelFromAmount==="function"){
    const p=_planLabelFromAmount(amt,window._paymentSettingsCache||{});
    if(p) periodLabel=p.periodLabel||(p.period==="annual"?"Annual":"Monthly");
  } else if(amt||ts) periodLabel="Monthly";
  if(typeof _formatSubscriptionLine==="function"){
    planBit=_formatSubscriptionLine(u,window._paymentSettingsCache||{})||"";
  }
  // Force team size into badge when admin set it (even if subscription line omitted it)
  if(ts>0){
    const STANDARD={1:1,30:1,60:1,200:1};
    const custom=!STANDARD[ts];
    const sizeBit=ts===1?"1 Member":(ts+" Members");
    const forced=[periodLabel, custom?"Custom plan":"", sizeBit].filter(Boolean).join(" · ");
    // Prefer forced size line when format line has no member count
    if(!planBit || !/\d+\s*Member/i.test(planBit)) planBit=forced;
  }else if(!planBit){
    if(u.planLabel) planBit=String(u.planLabel);
    else if(amt&&typeof _planLabelFromAmount==="function"){
      const p=_planLabelFromAmount(amt,window._paymentSettingsCache||{});
      if(p&&p.label) planBit=p.label;
    }
  }
}catch(_e){}
let extra="";
const _untilMs = (typeof _resolvePaidUntilMs==='function') ? _resolvePaidUntilMs(u) : 0;
if(_untilMs){
  const daysLeft=Math.ceil((_untilMs - Date.now())/864e5);
  if(daysLeft>=0){
    extra=` · ${daysLeft}d left`;
  } else {
    // Force Expired label when paid-until / validTill already passed
    label = 'Expired';
    color = '#ef4444';
    extra = '';
  }
}
const planPrefix=planBit?`${planBit} · `:"";
return`<span style="font-size:10px;background:${color}22;color:${color};padding:3px 7px;border-radius:5px;font-weight:700;white-space:nowrap">${planPrefix}${label}${extra}</span>`}
function _mobileActionButtons(key,name,status){let _entitlementUid="";const safeName=String(name||"").replace(/'/g,"'"),safeKey=String(key||"").replace(/'/g,"'");
let _tsShow="";
try{
  const norm=function(p){return typeof _normMobileKey==="function"?_normMobileKey(p):String(p||"").replace(/\D/g,"").slice(-10)};
  const ph=norm(key);
  let rec=null;
  if(typeof _cache!=="undefined"&&_cache.mobileUsers){
    rec=_cache.mobileUsers[key]||null;
    if(!rec && ph){
      const matches=Object.keys(_cache.mobileUsers).filter(k=>norm(k)===ph);
      if(matches.length===1)rec=_cache.mobileUsers[matches[0]];
    }
  }
  if(isAdmin() && status==='approved') _entitlementUid=managerEntitlementUid(rec,key);
  if(!rec&&window._paymentStatusCache){rec=window._paymentStatusCache[ph]||window._paymentStatusCache[key]||null;}
  const ts=parseInt(rec&&(rec.teamSize!=null?rec.teamSize:(rec.maxMembers!=null?rec.maxMembers:rec.planMaxMembers)),10)||0;
  if(ts>0)_tsShow=" · "+ts;
}catch(_e){}
const delBtn=`<button type="button" onclick="event.stopPropagation();confirmDeleteMobileUser('${safeKey}','${safeName}')" style="font-size:10px;padding:5px 8px;border-radius:6px;border:1px solid rgba(244,63,94,.45);background:rgba(244,63,94,.12);color:#f43f5e;font-weight:800;cursor:pointer;white-space:nowrap">🗑️ Delete</button>`;return"revoked"===status?`<div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">\n      <button onclick="adminRestoreMobileUser('${safeKey}','${safeName}')" style="font-size:10px;padding:5px 8px;border-radius:6px;border:1px solid rgba(34,197,94,.3);background:rgba(34,197,94,.08);color:#22c55e;font-weight:700;cursor:pointer;white-space:nowrap">↺ Restore</button>\n      ${delBtn}\n    </div>`:"approved"===status||"pending"===status?`<div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">\n      ${_entitlementUid?'<button type="button" data-ent-manager="'+escHtml(_entitlementUid)+'" data-ent-name="'+escHtml(name)+'" style="font-size:10px;padding:5px 8px;border-radius:6px;border:1px solid rgba(99,102,241,.4);background:rgba(99,102,241,.1);color:#4f46e5;font-weight:700;cursor:pointer;white-space:nowrap">Entitlements</button>':''}\n      <button onclick="adminSetAsManager('${safeKey}','${safeName}')" style="font-size:10px;padding:5px 8px;border-radius:6px;border:1px solid rgba(34,197,94,.35);background:rgba(34,197,94,.1);color:#16a34a;font-weight:700;cursor:pointer;white-space:nowrap">👑 Manager</button>\n      <button onclick="adminRevokeMobileUser('${safeKey}','${safeName}')" style="font-size:10px;padding:5px 8px;border-radius:6px;border:1px solid rgba(244,63,94,.3);background:rgba(244,63,94,.08);color:#f43f5e;font-weight:700;cursor:pointer;white-space:nowrap">🚫 Revoke</button>\n      ${delBtn}\n    </div>`:`<div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">${delBtn}</div>`}function confirmDeleteMobileUser(mobileKey,name){if(!isAdmin())return void toast(L("❌ Admin only","❌ Admin only"));const title=L("🗑️ User Delete","🗑️ Delete user"),msg=L((name||mobileKey||"")+" की मोबाइल प्रोफ़ाइल हटाएँ?","Remove the mobile profile for "+(name||mobileKey||"")+"?");"function"!=typeof confirmModal?confirm(String(msg).replace(/<[^>]+>/g," "))&&deleteMobileUserCompletely(mobileKey,name):confirmModal(title,msg,L("🗑️ हाँ, Delete","🗑️ Yes, Delete"),L("रद्द करें","Cancel")).then(ok=>{ok&&deleteMobileUserCompletely(mobileKey,name)})}async function deleteMobileUserCompletely(mobileKey,name){
  if(!isAdmin()) return;
  try {
    if(await routeProtectedManagerRemoval(mobileKey,name)) return;
    if(await routeProtectedMemberRemoval(mobileKey,name)) return;
    toast(L('इस प्रोफ़ाइल की पहचान की पुष्टि नहीं हुई। एडमिन रोस्टर में समीक्षा करें।',
      'This profile has no verified identity. Review it in the Admin Roster.'));
  } catch(error) {
    console.warn('[roster removal]',error?.code || error?.name);
    toast(L('यह प्रोफ़ाइल सुरक्षित तरीके से नहीं हटाई जा सकी।','This profile could not be removed safely.'));
  }
}

/** Admin: set this mobile user as the active Manager; demote other managers in same company */
async function adminSetAsManager(phone, name){
  if(typeof isAdmin!=='function' || !isAdmin()){ toast(L('❌ केवल व्यवस्थापक','❌ Admin only')); return; }
  const key = (typeof _normMobileKey==='function'?_normMobileKey(phone):String(phone||'').replace(/\D/g,'').slice(-10));
  if(!key || key.length!==10){ toast(L('⚠️ अमान्य मोबाइल','⚠️ Invalid mobile')); return; }
  try{
    toast(L('⏳ प्रबंधक बनाया जा रहा है…','⏳ Promoting to Manager…'));
    const muAll = await fbGet('mobileUsers').catch(()=>null) || {};
    const me = muAll[key] || Object.values(muAll).find(u=>_normMobileKey(u.mobile||u.phone||'')===key) || {};
    // ONLY promote this person — do NOT demote other managers or steal other teams
    await fbUpdate('mobileUsers/'+key, {
      role: 'manager',
      status: 'approved',
      name: name || me.name || key,
      mobile: key,
      phone: key,
      company: me.company || '',
      companyId: me.companyId || '',
      updatedAt: new Date().toISOString(),
      promotedBy: (SESSION && SESSION.name) || 'admin'
    }).catch(()=>fbSet('mobileUsers/'+key, {
      role: 'manager',
      status: 'approved',
      name: name || me.name || key,
      mobile: key,
      phone: key,
      updatedAt: new Date().toISOString()
    }));
    // Align employee row if exists
    try{
      const emps = _cache.employees || [];
      const emp = emps.find(e=>_normMobileKey(e.phone||e.mobile||'')===key);
      if(emp && emp.id){
        await fbUpdate('employees/'+emp.id, {
          role: 'manager',
          accessLevel: 'manager',
          isTeamManager: true,
          status: 'active',
          managerId: key,
          updatedAt: new Date().toISOString()
        });
      }
    }catch(ex){}
    toast('✅ '+(name||key)+L(' अब प्रबंधक हैं (अन्य टीमें अपरिवर्तित)',' is Manager (other teams unchanged)'));
    try{ if(typeof renderAdminTeamHierarchy==='function') renderAdminTeamHierarchy(); }catch(e){}
  }catch(err){
    console.error(err);
    toast(L('❌ ','❌ ')+(err.message||err.code||L('विफल','failed')));
  }
}



/** Route legacy access edits to the server-verified payment workflow. */
async function openAdminSetPaymentModal(key,name,bulkForManager){
  if(typeof isAdmin!=='function' || !isAdmin()){toast(L('केवल व्यवस्थापक','Admin only'));return;}
  const account=String(name||key||'').replace(/[<>]/g,'').slice(0,120);
  openModal('<div class="modal-handle"></div>'+
    '<h2 class="modal-title">'+L('सत्यापित भुगतान आवश्यक','Verified payment required')+'</h2>'+
    '<p>'+L('यह पुराना access-date तरीका बंद है। भुगतान संदर्भ, योजना और अवधि की जाँच के बाद ही सदस्यता सक्रिय करें।','This legacy access-date action is disabled. Activate access only after reviewing the payment reference, plan and period in Payment Settings.')+'</p>'+
    '<p><strong>'+escHtml(account)+'</strong></p>'+
    '<button type="button" class="submit-btn" onclick="closeModal();openPaymentSettingsAdmin()">'+L('भुगतान सत्यापन खोलें','Open payment verification')+'</button>'+
    '<button type="button" class="cancel-btn" onclick="closeModal()">'+L('रद्द करें','Cancel')+'</button>');
}
async function adminApplyPaymentDate(){
  if(typeof isAdmin!=='function' || !isAdmin()){toast(L('केवल व्यवस्थापक','Admin only'));return false;}
  toast(L('कृपया Payment Settings में सत्यापित भुगतान workflow का उपयोग करें।','Use the verified payment workflow in Payment Settings.'));
  return false;
}
/**
 * One-time / anytime repair for ALREADY transferred teams:
 * - Promote current employees with role/accessLevel manager into mobileUsers.manager
 * - Remove mobileUsers manager role from left_team / removed / stale managers
 * - Re-point mobileUsers.managerId to the live manager for each company
 */
async function adminRepairManagerHierarchy(){
  if(typeof isAdmin!=='function' || !isAdmin()){ toast(L('❌ केवल व्यवस्थापक','❌ Admin only')); return; }
  try{
    toast(L('⏳ वास्तविक टीम स्वामित्व से सुधार…','⏳ Repairing from real team ownership…'));
    const norm = (p)=> (typeof _normMobileKey==='function' ? _normMobileKey(p) : String(p||'').replace(/\D/g,'').slice(-10));
    const LEFT = new Set(['left','left_team','resigned','removed','revoked']);
    const muAll = await fbGet('mobileUsers').catch(()=>null) || {};
    let emps = _cache.employees || [];
    if(!emps.length){
      try{
        const raw = await fbGet('employees');
        if(raw && typeof raw==='object'){
          emps = Object.entries(raw).map(([id,v])=>({...(v||{}), id:(v&&v.id)||id}));
          _cache.employees = emps;
        }
      }catch(e){}
    }
    const tasks = [];
    const activeEmps = emps.filter(e=>{
      if(!e) return false;
      const st = String(e.status||'active').toLowerCase();
      return !LEFT.has(st);
    });

    // Count roster size by managerId (source of truth for "who owns the team")
    const rosterByMgr = {}; // phone -> [emps]
    activeEmps.forEach(e=>{
      const mid = norm(e.managerId||'');
      if(mid.length!==10) return;
      if(!rosterByMgr[mid]) rosterByMgr[mid] = [];
      rosterByMgr[mid].push(e);
    });

    // Phones that should be managers: have roster OR employee self flagged manager with a phone
    const shouldBeMgr = new Set(Object.keys(rosterByMgr).filter(k=>rosterByMgr[k].length>0));
    activeEmps.forEach(e=>{
      const isMgr = String(e.role||'').toLowerCase()==='manager'
        || String(e.accessLevel||'').toLowerCase()==='manager'
        || e.isTeamManager===true;
      if(!isMgr) return;
      const ph = norm(e.phone||e.mobile||'');
      if(ph.length===10) shouldBeMgr.add(ph);
    });

    const liveNames = [];

    // Promote / ensure mobileUsers for real managers
    for(const ph of shouldBeMgr){
      const roster = rosterByMgr[ph] || [];
      const self = activeEmps.find(e=>norm(e.phone||e.mobile||'')===ph);
      const name = (self && self.name) || (muAll[ph] && muAll[ph].name) || ph;
      liveNames.push(name+(roster.length?` (${roster.length})`:''));
      const existing = muAll[ph] || {};
      tasks.push(fbUpdate('mobileUsers/'+ph, {
        role: 'manager',
        status: 'approved',
        name: name,
        mobile: ph,
        phone: ph,
        empId: (self && self.empId) || existing.empId || '',
        empObjId: (self && self.id) || existing.empObjId || '',
        company: (self && (self.company||self.companyName)) || existing.company || '',
        companyId: (self && self.companyId) || existing.companyId || '',
        repairedAt: new Date().toISOString()
      }).catch(()=>fbSet('mobileUsers/'+ph, {
        role:'manager', status:'approved', name, mobile:ph, phone:ph
      })));
      if(self && self.id){
        tasks.push(fbUpdate('employees/'+self.id, {
          role: 'manager',
          accessLevel: 'manager',
          isTeamManager: true,
          managerId: ph,
          status: 'active',
          updatedAt: new Date().toISOString()
        }).catch(()=>{}));
      }
    }

    // v6.0.11: demote mobileUsers who are employees under ANOTHER manager (joined as member)
    activeEmps.forEach(e=>{
      const ph = norm(e.phone||e.mobile||'');
      if(ph.length!==10) return;
      const mid = norm(e.managerId||'');
      const al = String(e.accessLevel||e.role||'').toLowerCase();
      const isWorkerish = (al==='worker'||al==='member');
      if(isWorkerish && mid && mid.length===10 && mid!==ph){
        // Must not appear as independent manager
        tasks.push(fbUpdate('mobileUsers/'+ph, {
          role: 'member',
          status: 'approved',
          managerId: mid,
          wasManager: true,
          demotedReason: 'joined_other_team',
          demotedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }).catch(()=>{}));
        // paymentStatus: keep validity but role member
        tasks.push(fbUpdate('paymentStatus/'+ph, {
          role: 'member',
          managerId: mid,
          wasManager: true,
          updatedAt: new Date().toISOString()
        }).catch(()=>{}));
        // employee already worker — ensure flags
        if(e.id){
          tasks.push(fbUpdate('employees/'+e.id, {
            role: 'member',
            accessLevel: 'worker',
            isTeamManager: false,
            managerId: mid,
            updatedAt: new Date().toISOString()
          }).catch(()=>{}));
        }
      }
    });

    // Demote mobileUsers who are "manager" but own ZERO roster and are not shouldBeMgr
    Object.entries(muAll).forEach(([k,u])=>{
      if(!u) return;
      const uk = norm(u.mobile||u.phone||k);
      if(!uk) return;
      const role = String(u.role||'').toLowerCase();
      const st = String(u.status||'').toLowerCase();
      if(role!=='manager' && st!=='left_team' && st!=='removed') return;
      if(shouldBeMgr.has(uk)) return;
      // Stale manager (e.g. Vivek after handoff) — remove manager login
      const rosterN = (rosterByMgr[uk]||[]).length;
      if(role==='manager' && rosterN===0){
        // Prefer demote-to-member if still an active employee under someone
        const stillEmp = activeEmps.find(e=>norm(e.phone||e.mobile||'')===uk);
        if(stillEmp && norm(stillEmp.managerId||'') && norm(stillEmp.managerId||'')!==uk){
          tasks.push(fbUpdate('mobileUsers/'+uk, {
            role:'member', status:'approved', managerId:norm(stillEmp.managerId),
            wasManager:true, demotedReason:'joined_other_team', demotedAt:new Date().toISOString()
          }).catch(()=>{}));
          return;
        }
        tasks.push(fbRemove('mobileUsers/'+uk).catch(()=>
          fbSet('mobileUsers/'+uk, {
            status: 'removed',
            role: 'removed',
            forceFreshLogin: true,
            clearedAt: new Date().toISOString(),
            demotedReason: 'repair_no_roster'
          })
        ));
      }
    });

    await Promise.all(tasks.map(p=>Promise.resolve(p).catch(err=>console.warn(err))));
    try{ _cache.mobileUsers = await fbGet('mobileUsers'); }catch(e){}
    try{ if(typeof renderAdminTeamHierarchy==='function') renderAdminTeamHierarchy(); }catch(e){}
    toast(L('✅ रोस्टर से प्रबंधक: ','✅ Managers from roster: ')+(liveNames.join(', ')||L('कोई नहीं','none')));
  }catch(err){
    console.error(err);
    toast(L('❌ सुधार विफल: ','❌ Repair failed: ')+(err.message||err.code||L('त्रुटि','error')));
  }
}

/**
 * Admin: remove names not under any live manager roster.
 * - Active employees with empty/unknown managerId (and not themselves a manager) → left_team
 * - mobileUsers members whose managerId is not a live manager → removed (fresh login next time)
 * Keeps shift history on employee row (status left_team).
 */
async function adminRemoveOrphanMembers(){
  if(typeof isAdmin!=='function' || !isAdmin()){ toast(L('❌ केवल व्यवस्थापक','❌ Admin only')); return; }
  const ok = confirm(
    (typeof L==='function'
      ? L('जो नाम किसी भी live Manager की roster में नहीं हैं — उन्हें app से हटाएँ?\n\n• Schedule / Team से गायब हो जाएँगे\n• Shift history सुरक्षित (left_team)\n• Login हटेगा अगर mobileUsers orphan है','Remove names that are NOT under any live Manager roster?\n\n• They disappear from Schedule / Team\n• Shift history kept (left_team)\n• Orphan logins cleared')
      : 'Remove names not under any live Manager?')
  );
  if(!ok) return;

  try{
    toast(L('⏳ अनाथ रिकॉर्ड खोज…','⏳ Finding orphans…'));
    const norm = (p)=> (typeof _normMobileKey==='function' ? _normMobileKey(p) : String(p||'').replace(/\D/g,'').slice(-10));
    const LEFT = new Set(['left','left_team','resigned','removed','revoked']);
    const muAll = await fbGet('mobileUsers').catch(()=>null) || {};
    let emps = _cache.employees || [];
    if(!emps.length){
      try{
        const raw = await fbGet('employees');
        if(raw && typeof raw==='object'){
          emps = Object.entries(raw).map(([id,v])=>({...(v||{}), id:(v&&v.id)||id}));
          _cache.employees = emps;
        }
      }catch(e){}
    }

    // Live managers = mobileUsers role manager (not left/removed) + employee rows flagged manager
    const liveMgr = new Set();
    Object.entries(muAll).forEach(([k,u])=>{
      if(!u) return;
      const st = String(u.status||'').toLowerCase();
      const role = String(u.role||'').toLowerCase();
      if(LEFT.has(st) || st==='rejected' || st==='demoted') return;
      if(role==='manager' || role==='admin'){
        const ph = norm(u.mobile||u.phone||k);
        if(ph.length===10) liveMgr.add(ph);
      }
    });
    const liveMgrIds = new Set(); // emp object ids of live managers
    emps.forEach(e=>{
      if(!e) return;
      const st = String(e.status||'active').toLowerCase();
      if(LEFT.has(st)) return;
      const isMgr = String(e.role||'').toLowerCase()==='manager'
        || String(e.accessLevel||'').toLowerCase()==='manager'
        || e.isTeamManager===true;
      if(!isMgr) return;
      const ph = norm(e.phone||e.mobile||'');
      if(ph.length===10) liveMgr.add(ph);
      if(e.id) liveMgrIds.add(String(e.id));
      if(e.empId) liveMgrIds.add(String(e.empId));
    });
    // mobileUsers managers may point empObjId
    Object.entries(muAll).forEach(([k,u])=>{
      if(!u) return;
      if(String(u.role||'').toLowerCase()!=='manager') return;
      if(u.empObjId) liveMgrIds.add(String(u.empObjId));
      if(u.employeeId) liveMgrIds.add(String(u.employeeId));
    });

    const tasks = [];
    const orphanNames = [];
    const now = new Date().toISOString();

    // 1) Employees not under any live manager (and not themselves a manager)
    emps.forEach(e=>{
      if(!e || !e.id) return;
      const st = String(e.status||'active').toLowerCase();
      if(LEFT.has(st)) return;
      const isMgr = String(e.role||'').toLowerCase()==='manager'
        || String(e.accessLevel||'').toLowerCase()==='manager'
        || e.isTeamManager===true;
      if(isMgr) return; // keep managers
      const midRaw = String(e.managerId||'').trim();
      const mid = norm(midRaw);
      if(mid.length===10 && liveMgr.has(mid)) return; // under live manager (phone)
      if(midRaw && liveMgrIds.has(midRaw)) return; // under live manager (emp id)
      // Orphan: no managerId or manager not live
      orphanNames.push(e.name || e.empId || e.id);
      const leftPayload = {
        status: 'left_team',
        leftAt: now,
        leftReason: 'orphan_no_manager',
        active: false,
        updatedAt: now
      };
      tasks.push(fbUpdate('employees/'+e.id, leftPayload).catch(()=>{}));
      try{ Object.assign(e, leftPayload); }catch(ex){}
      tasks.push(fbSet('leftEmployees/'+e.id, {
        ...e,
        ...leftPayload,
        id: e.id,
        name: e.name || '',
        phone: e.phone || e.mobile || '',
        archivedAt: Date.now(),
        removedBy: (SESSION && (SESSION.name||SESSION.mobile)) || 'admin'
      }).catch(()=>{}));
      const ph = norm(e.phone||e.mobile||'');
      if(ph.length===10 && !liveMgr.has(ph)){
        tasks.push(fbRemove('mobileUsers/'+ph).catch(()=>
          fbSet('mobileUsers/'+ph, {
            status: 'removed',
            role: 'removed',
            forceFreshLogin: true,
            clearedAt: now,
            demotedReason: 'orphan_no_manager'
          })
        ));
      }
    });

    // 2) mobileUsers members (not manager/admin) whose managerId is missing or not live
    Object.entries(muAll).forEach(([k,u])=>{
      if(!u) return;
      const role = String(u.role||'').toLowerCase();
      const st = String(u.status||'').toLowerCase();
      if(role==='manager' || role==='admin') return;
      if(LEFT.has(st) || st==='rejected' || st==='removed') return;
      const uk = norm(u.mobile||u.phone||k);
      if(!uk || liveMgr.has(uk)) return;
      const mid = norm(u.managerId||u.managerMobile||'');
      if(mid.length===10 && liveMgr.has(mid)) return;
      // Orphan mobile registration
      if(!orphanNames.includes(u.name||uk)) orphanNames.push(u.name||uk);
      tasks.push(fbRemove('mobileUsers/'+uk).catch(()=>
        fbSet('mobileUsers/'+uk, {
          status: 'removed',
          role: 'removed',
          forceFreshLogin: true,
          clearedAt: now,
          demotedReason: 'orphan_no_manager'
        })
      ));
    });

    if(!tasks.length){
      toast(typeof L==='function'?L('✅ कोई orphan नहीं मिला','✅ No orphans found'):'✅ No orphans found');
      return;
    }

    await Promise.all(tasks.map(p=>Promise.resolve(p).catch(err=>console.warn(err))));
    try{ _cache.mobileUsers = await fbGet('mobileUsers'); }catch(e){}
    try{
      // keep local cache consistent
      if(_cache.employees){
        _cache.employees = _cache.employees.map(e=>{
          if(!e) return e;
          const st = String(e.status||'').toLowerCase();
          return e;
        });
      }
    }catch(e){}
    try{ if(typeof renderAdminTeamHierarchy==='function') renderAdminTeamHierarchy(); }catch(e){}
    try{ if(typeof renderTeam==='function') renderTeam(); }catch(e){}
    try{ if(typeof renderSchedule==='function') renderSchedule(); }catch(e){}
    const n = orphanNames.length;
    const sample = orphanNames.slice(0,8).join(', ') + (n>8?'…':'');
    toast(L('✅ ','✅ ')+n+L(' अनाथ नाम हटाए',' orphan name(s) removed')+(sample?': '+sample:''));
  }catch(err){
    console.error(err);
    toast(L('❌ अनाथ सफाई विफल: ','❌ Orphan cleanup failed: ')+(err.message||err.code||L('त्रुटि','error')));
  }
}


/** Admin: fully delete one mobile login profile (keeps shift history; marks left_team on roster) */
async function adminDeleteMobileProfile(phone, name){
  if(typeof isAdmin!=='function' || !isAdmin()){ toast(L('❌ केवल व्यवस्थापक','❌ Admin only')); return; }
  const key = (typeof _normMobileKey==='function'?_normMobileKey(phone):String(phone||'').replace(/\D/g,'').slice(-10));
  if(!key || key.length!==10){ toast(L('⚠️ अमान्य मोबाइल','⚠️ Invalid mobile')); return; }
  try{if(await routeProtectedManagerRemoval(key,name))return;}catch(error){toast(error.message);return;}
  const label = name || key;
  const ok = confirm('Delete profile for '+label+' ('+key+')?\n\n• Removes app login (mobileUsers)\n• Clears device approval\n• Marks team member left_team (shifts kept for schedule history)\n\nThis cannot be undone easily.');
  if(!ok) return;
  try{
    toast(L('⏳ प्रोफ़ाइल हट रही है…','⏳ Deleting profile…'));
    const tasks = [];
    // Remove login
    tasks.push(fbRemove('mobileUsers/'+key).catch(()=>
      fbSet('mobileUsers/'+key, {
        status:'removed', role:'removed', forceFreshLogin:true,
        deletedAt:new Date().toISOString(), deletedBy:(SESSION&&SESSION.name)||'admin'
      })
    ));
    // Device approvals by phone key and by empObjId
    tasks.push(fbRemove('deviceApprovals/'+key).catch(()=>{}));
    const emps = (_cache.employees||[]);
    const emp = emps.find(e=>_normMobileKey(e.phone||e.mobile||'')===key);
    if(emp && emp.id){
      tasks.push(fbRemove('deviceApprovals/'+emp.id).catch(()=>{}));
      // Mark left_team — keep row for schedule history
      tasks.push(fbUpdate('employees/'+emp.id, {
        status: 'left_team',
        active: false,
        leftAt: new Date().toISOString(),
        leftReason: 'profile_deleted',
        role: 'member',
        accessLevel: 'worker',
        updatedAt: new Date().toISOString(),
        deletedProfileAt: new Date().toISOString()
      }));
      tasks.push(fbSet('leftEmployees/'+emp.id, {
        ...emp,
        status: 'left_team',
        leftAt: new Date().toISOString(),
        leftReason: 'profile_deleted',
        archivedAt: Date.now(),
        removedBy: (SESSION&&SESSION.name)||'admin'
      }).catch(()=>{}));
    }
    await Promise.all(tasks.map(p=>Promise.resolve(p).catch(e=>console.warn(e))));
    try{ _cache.mobileUsers = await fbGet('mobileUsers'); }catch(e){}
    try{ if(typeof renderAdminTeamHierarchy==='function') renderAdminTeamHierarchy(); }catch(e){}
    try{ if(typeof renderTeam==='function') renderTeam(); }catch(e){}
    toast(L('✅ प्रोफ़ाइल हटाई: ','✅ Profile deleted: ')+label);
  }catch(err){
    console.error(err);
    toast(L('❌ ','❌ ')+(err.message||err.code||L('विफल','failed')));
  }
}


/* Server-authorized, independent Manager entitlement controls. */
document.addEventListener('click', event => {
  const button = event.target.closest?.('[data-ent-manager]');
  if (button) void openAdminEntitlementModal(button.dataset.entManager, button.dataset.entName);
});
let _adminEntitlementModalState=null;
function _adminEntitlementRequestId(){
  try{return 'adm_'+crypto.randomUUID();}catch(_){return 'adm_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2)+'_'+Math.random().toString(36).slice(2);}
}
function _adminEntitlementModalHtml(uid,name,row,statusText=''){
  const safeName=typeof escHtml==='function'?escHtml(name||'Manager'):String(name||'Manager').replace(/[<>]/g,'');
  const seat=row?.overrides?.seatLimitControlled?row.overrides.seatLimit:row?.effective?.seatLimit;
  const dateSource=row?.overrides?.validTillControlled?row.overrides.validTill:row?.effective?.validTill;
  const date=String(dateSource||'').slice(0,10);
  const over=row?.effective?.membersOverLimit===true;
  const audit=(row?.audit||[]).map(event=>'<li><strong>'+escHtml(new Date(event.at||0).toLocaleString())+'</strong> &middot; '+
    escHtml(event.reason||'')+' <span>'+escHtml(JSON.stringify(event.changes||{}))+'</span></li>').join('')||'<li>'+escHtml(L('बदलाव का कोई इतिहास नहीं है।','No adjustment history.'))+'</li>';
  return '<div class="modal-handle"></div><h2 class="modal-title">'+escHtml(L('मैनेजर पात्रता','Manager entitlement'))+' - '+safeName+'</h2>'+
    '<p>'+escHtml(L('सक्रिय सदस्य','Active members'))+': <strong>'+Number(row?.activeMemberCount||0)+'</strong> | '+escHtml(L('प्रभावी टीम सीमा','Effective team limit'))+': <strong>'+escHtml(seat??L('सेट नहीं','Not set'))+'</strong> | '+escHtml(L('स्थिति','Status'))+': <strong>'+escHtml(row?.effective?.active?L('सक्रिय','Active'):L('समाप्त / अनुपलब्ध','Expired / unavailable'))+'</strong></p>'+
    (over?'<p role="status" style="color:#b45309">'+escHtml(L('मौजूदा सदस्य सुरक्षित रहेंगे; नई सदस्यता टीम सीमा तक ही जोड़ी जा सकेगी।','Existing members are preserved; new members cannot be added beyond the team limit.'))+'</p>':'')+
    '<label class="field">'+escHtml(L('टीम आकार सीमा','Team Size limit'))+'<input id="admEntSeat" aria-label="'+escHtml(L('टीम आकार सीमा','Team Size limit'))+'" class="inp-field" type="number" min="1" max="5000" step="1" value="'+escHtml(seat??'')+'"></label>'+
    '<p><button type="button" class="submit-btn" id="admEntSaveSeat" onclick="saveAdminManagerEntitlementField(\'seatLimit\')">'+escHtml(L('टीम आकार सहेजें','Save Team Size'))+'</button> '+
      '<button type="button" class="cancel-btn" id="admEntClearSeat" onclick="saveAdminManagerEntitlementField(\'seatLimit\',true)">'+escHtml(L('एडमिन टीम सीमा हटाएँ','Clear Admin Team Size override'))+'</button></p>'+
    '<label class="field">'+escHtml(L('वैधता तिथि (भारत)','Valid Upto (India date)'))+'<input id="admEntDate" aria-label="'+escHtml(L('वैधता तिथि','Valid Upto date'))+'" class="inp-field" type="date" value="'+escHtml(date)+'"></label>'+
    '<p><button type="button" class="submit-btn" id="admEntSaveDate" onclick="saveAdminManagerEntitlementField(\'validTill\')">'+escHtml(L('वैधता सहेजें','Save Valid Upto'))+'</button> '+
      '<button type="button" class="cancel-btn" id="admEntClearDate" onclick="saveAdminManagerEntitlementField(\'validTill\',true)">'+escHtml(L('एडमिन वैधता हटाएँ','Clear Admin Valid Upto override'))+'</button></p>'+
    '<label class="field">'+escHtml(L('ऑडिट कारण','Audit reason'))+'<input id="admEntReason" class="inp-field" maxlength="300" required placeholder="'+escHtml(L('ऑडिट कारण आवश्यक है','Required for audit history'))+'"></label>'+
    '<div id="admEntStatus" role="status" aria-live="polite">'+escHtml(statusText)+'</div>'+
    '<details><summary>'+escHtml(L('हाल के एडमिन बदलाव','Recent Admin changes'))+'</summary><ol>'+audit+'</ol></details>'+
    '<button type="button" class="cancel-btn" onclick="closeModal()">'+escHtml(L('बंद करें','Close'))+'</button>';
}
function retryAdminEntitlementModal(){
  const state=_adminEntitlementModalState;
  if(state)void openAdminEntitlementModal(state.managerUid,state.managerName);
}
async function openAdminEntitlementModal(managerUid,managerName){
  if(typeof isAdmin!=='function'||!isAdmin())return void toast(L('Admin only','Admin only'));
  const uid=String(managerUid||'');
  if(!/^[A-Za-z0-9_-]{1,128}$/.test(uid))return void toast(L('Select a valid Manager account','Select a valid Manager account'));
  const state=_adminEntitlementModalState={managerUid:uid,managerName:String(managerName||'Manager'),row:null,busy:false};
  openModal('<div class="modal-handle"></div><h2 class="modal-title">'+escHtml(L('मैनेजर पात्रता','Manager entitlement'))+'</h2><p role="status">'+escHtml(L('सर्वर से वर्तमान मान लोड हो रहे हैं...','Loading current server values...'))+'</p>');
  const loading=document.querySelector('#modalBody [role="status"]');
  try{
    const row=await window._fbCall('adminGetManagerEntitlement',{managerUid:uid});
    if(!isAdmin() || state!==_adminEntitlementModalState || !loading?.closest('#overlay.open'))return;
    if (!Number.isSafeInteger(row?.revision) || !row.effective) throw new Error(L('सर्वर से पात्रता की पुष्टि नहीं हुई।','Server entitlement data could not be verified.'));
    _adminEntitlementModalState.row=row;
    openModal(_adminEntitlementModalHtml(uid,state.managerName,row));
    return row;
  }catch(error){
    if(!isAdmin() || state!==_adminEntitlementModalState || !loading?.closest('#overlay.open'))return;
    const message=String(error?.message||error?.code||'Request failed').slice(0,220);
    openModal('<div class="modal-handle"></div><h2 class="modal-title">'+escHtml(L('पात्रता उपलब्ध नहीं','Entitlement unavailable'))+'</h2><p role="alert">'+escHtml(message)+'</p><button type="button" class="submit-btn" onclick="retryAdminEntitlementModal()">'+escHtml(L('फिर प्रयास करें','Retry'))+'</button><button type="button" class="cancel-btn" onclick="closeModal()">'+escHtml(L('बंद करें','Close'))+'</button>');
  }
}
async function saveAdminManagerEntitlementField(field,clear=false){
  const state=_adminEntitlementModalState;
  if(!state||!state.row||state.busy||!isAdmin())return;
  if(!['seatLimit','validTill'].includes(field))return;
  const reason=String(document.getElementById('admEntReason')?.value||'').trim();
  if(!reason||reason.length>300){const status=document.getElementById('admEntStatus');if(status)status.textContent=L('ऑडिट कारण दर्ज करें (1 से 300 अक्षर)।','Enter an audit reason (1 to 300 characters).');return;}
  let value=null;
  if(!clear){
    if(field==='seatLimit'){
      value=Number(document.getElementById('admEntSeat')?.value);
      if(!Number.isSafeInteger(value)||value<1||value>5000){document.getElementById('admEntStatus').textContent=L('टीम आकार 1 से 5000 के बीच पूर्ण संख्या होनी चाहिए।','Team Size must be a whole number from 1 to 5000.');return;}
    }else{
      value=String(document.getElementById('admEntDate')?.value||'');
      if(!/^\d{4}-\d{2}-\d{2}$/.test(value)){document.getElementById('admEntStatus').textContent=L('वैधता की तिथि चुनें।','Choose a valid end date.');return;}
    }
  }
  state.busy=true;
  for(const id of ['admEntSaveSeat','admEntClearSeat','admEntSaveDate','admEntClearDate']){const button=document.getElementById(id);if(button)button.disabled=true;}
  const status=document.getElementById('admEntStatus');if(status)status.textContent=L('सर्वर बदलाव सहेजे और जाँचे जा रहे हैं...','Saving and verifying the server update...');
  try{
    const result=await window._fbCall('adminSetManagerEntitlement',{managerUid:state.managerUid,
      expectedRevision:state.row.revision,requestId:_adminEntitlementRequestId(),reason,
      changes:{[field]:value}});
    if(!result?.ok||!Number.isSafeInteger(result.revision))throw new Error('Server did not confirm the saved entitlement. Refresh current values before retrying.');
    if(state!==_adminEntitlementModalState || !isAdmin() || !status?.closest('#overlay.open'))return;
    try{if(typeof renderAdminTeamHierarchy==='function')await renderAdminTeamHierarchy();}catch(_){}
    try{if(typeof renderTeam==='function')await renderTeam();}catch(_){}
    if(state!==_adminEntitlementModalState || !isAdmin() || !status?.closest('#overlay.open'))return;
    const current=await openAdminEntitlementModal(state.managerUid,state.managerName);
    if(current){
      const controlled=current.overrides?.[field+'Controlled'] === true;
      const verified=current.revision===result.revision && (clear ? !controlled :
        controlled && (field==='validTill' ? String(current.overrides[field]).slice(0,10) : current.overrides[field])===value);
      document.getElementById('admEntStatus').textContent=verified
        ? L('सर्वर पर बदलाव की पुष्टि हुई।','Change verified on the server.')
        : L('वर्तमान मान जाँचें। आपके बदलाव की पुष्टि नहीं हुई।','Review current values. Your change could not be verified.');
    }
  }catch(error){
    if(state!==_adminEntitlementModalState || !isAdmin() || !status?.closest('#overlay.open'))return;
    const message=String(error?.message||error?.code||'Request failed').slice(0,220);
    toast(L('\u274c ','Error: ')+message);
    // Reconcile server state before allowing another write after timeout/conflict.
    const current=await openAdminEntitlementModal(state.managerUid,state.managerName);
    if(current)document.getElementById('admEntStatus').textContent=L('बदलाव की पुष्टि नहीं हुई। ','Change unconfirmed. ')+message;
  }finally{state.busy=false;}
}
async function openAdminTeamSizeModal(managerUid,managerName){return openAdminEntitlementModal(managerUid,managerName);}
async function saveAdminTeamSize(managerUid){return saveAdminManagerEntitlementField('seatLimit',false);}
window.openAdminEntitlementModal=openAdminEntitlementModal;
window.saveAdminManagerEntitlementField=saveAdminManagerEntitlementField;
window.openAdminTeamSizeModal=openAdminTeamSizeModal;
window.saveAdminTeamSize=saveAdminTeamSize;

/* v3.1.6 force G legend label+times from manager shift config */
(function(){
  function gCfg(){
    try{
      var cfg = (typeof getShiftConfigSync==='function' && getShiftConfigSync()) || {};
      var shifts = cfg.shifts || cfg.shiftList || [];
      var g = null;
      for(var i=0;i<shifts.length;i++){
        var s = shifts[i];
        if(s && String(s.code||s.id||'').toUpperCase()==='G'){ g=s; break; }
      }
      var lab = (g && (g.label||g.name||g.title)) || 'General Shift';
      lab = String(lab).trim();
      if(!lab || lab==='G' || /^general$/i.test(lab)) lab = 'General Shift';
      var st = (g && (g.start||g.startTime||g.from)) || '08:00';
      var en = (g && (g.end||g.endTime||g.to)) || '20:00';
      return {lab:lab, st:String(st).slice(0,5), en:String(en).slice(0,5)};
    }catch(e){ return {lab:'General Shift', st:'08:00', en:'20:00'}; }
  }
  function apply(){
    try{
      var c = gCfg();
      var want = c.lab + ' ' + c.st + '-' + c.en;
      // Legend chips at bottom of schedule
      document.querySelectorAll('[data-shift="G"], .leg-G, .legend-G, .ms-btn[data-shift="G"]').forEach(function(el){
        // don't overwrite button letter-only chips that should stay "G"
      });
      // Text nodes next to G color chip in legend row
      var legends = document.querySelectorAll('.sched-legend, .legend-row, #schedLegend, [class*="legend"]');
      legends.forEach(function(row){
        var txt = row.textContent || '';
        if(/\bG\b/.test(txt) && /General/.test(txt) && txt.indexOf(c.st) < 0){
          // replace trailing General without times
          row.innerHTML = row.innerHTML.replace(/>\s*General\s*</g, '>'+c.lab+' '+c.st+'-'+c.en+'<');
          row.innerHTML = row.innerHTML.replace(/(G<\/[^>]+>)\s*General\b/g, '$1 '+c.lab+' '+c.st+'-'+c.en);
        }
      });
      // Bottom legend line like: "L Leave  G General"
      document.querySelectorAll('span, div, label, p').forEach(function(el){
        if(el.children && el.children.length > 2) return;
        var t = (el.textContent||'').trim();
        if(t === 'General' || t === 'G General' || t === 'General '){
          el.textContent = c.lab + ' ' + c.st + '-' + c.en;
        }
      });
    }catch(e){}
  }
  window.mpForceGLegend316 = apply;
  setInterval(apply, 2000);
  document.addEventListener('click', function(){ setTimeout(apply, 200); });
  if(document.readyState==='complete') setTimeout(apply, 500);
  else window.addEventListener('load', function(){ setTimeout(apply, 500); });
})();


/* ── Minimum Manpower Calculator (Schedule toolbar) ── */
/* ── Minimum Manpower Calculator — guided wizard ──
 * Steps: Plant shifts/offs/running days → Machines (process) → Designation
 *        → Department review → Engineering team → Summary
 * Process team = machine operators + shared designations + dept adjustments
 * Engineering team = separate support/maintenance headcount
 */
var _mpCalcState = null;

function _mpT(hi, en){ if(typeof L==='function') return L(hi, en); try{ var lang=(typeof _lang!=='undefined'&&_lang)?String(_lang).toLowerCase():''; if(lang==='hi'||lang==='hindi') return hi; }catch(e){} return (en!=null&&en!=='')?en:hi; }

function _mpCalcDefaults(){
  var defShifts = 2;
  try{
    var cfg = (typeof getShiftConfigSync==='function') ? getShiftConfigSync() : {};
    var skip = {O:1,L:1,'C/O':1,CO:1,HLF:1,AB:1,H:1,OD:1};
    var active = (cfg.shifts||[]).filter(function(s){
      if(!s || s.active===false) return false;
      var c = String(s.code||'').toUpperCase();
      return c && !skip[c];
    });
    if(active.length >= 1) defShifts = active.length;
  }catch(e){}
  var machines = [], designations = [], departments = [], responsibilities = [];
  try{
    if(typeof _teamFieldValues==='function'){
      machines = _teamFieldValues('machine') || [];
      designations = _teamFieldValues('designation') || [];
      departments = _teamFieldValues('section') || [];
      responsibilities = _teamFieldValues('responsibility') || [];
    }
  }catch(e){}
  var currentTeam = 0;
  try{
    currentTeam = (typeof getEmps==='function'?getEmps():[]).filter(function(e){
      return e && e.status!=='resigned' && e.status!=='left' && e.status!=='left_team';
    }).length;
  }catch(e){}
  return {
    step: 0,
    shifts: defShifts,
    weeklyOffs: 1,
    runningDays: 7,
    bufferPct: 10,
    machines: machines.map(function(m){ return { name: m, count: 1, perShift: 1 }; }),
    designations: designations.map(function(d){ return { name: d, count: 0 }; }),
    departments: departments.map(function(d){ return { name: d, extra: 0 }; }),
    responsibilities: responsibilities,
    engBase: 0,
    engPerMachine: 0,
    currentTeam: currentTeam
  };
}



/** v6.0.72: Admin roster Edit/Remove — resolve by Firebase id, empId, or phone */
function adminOpenEditRosterEmp(ref){
  try{
    if(typeof openEditEmpForm==='function'){ openEditEmpForm(ref); return; }
  }catch(e){ console.warn(e); }
  try{ toast(L('Team टैब में Edit खोलें','Open Edit from Team tab')); }catch(e){}
}
async function adminRemoveRosterEmp(ref, label){
  const key = String(ref||'').trim();
  const list = (typeof getEmps==='function'?getEmps():(_cache&&_cache.employees)||[])||[];
  let e = list.find(x=>x && String(x.id)===key);
  if(!e) e = list.find(x=>x && String(x.empId||'')===key);
  if(!e){
    const k = key.replace(/\D/g,'').slice(-10);
    if(k.length===10) e = list.find(x=>x && String(x.phone||x.mobile||'').replace(/\D/g,'').slice(-10)===k);
  }
  // Never detach a manager's own roster identity; it is used by login and shifts.
  if(e && (e.isManagerSelf===true || String(e.role||'').toLowerCase()==='manager')){
    toast(L('⚠️ Manager की अपनी roster entry यहाँ से नहीं हटाई जा सकती','⚠️ Manager self-entry is protected; use manager account management'));
    return;
  }
  if(!e || !e.id){
    try{ toast(L('❌ Roster row नहीं मिला — Firebase key जाँचें','❌ Roster row not found — check Firebase key')); }catch(ex){}
    return;
  }
  const nm = label || e.name || e.empId || e.id;
  if(!confirm((typeof L==='function'?L('हटाएँ? ','Remove? '):'Remove? ')+nm)) return;
  try{
    if(typeof _ensureWriteAuth==='function'){ const ok=await _ensureWriteAuth(); if(!ok){ toast(L('❌ Auth','❌ Auth')); return; } }
    // Soft-remove from roster (keep history): left_team + clear manager link
    const patch = {
      status: 'left_team',
      managerId: null,
      leftTeamAt: new Date().toISOString(),
      leftTeamBy: (typeof SESSION!=='undefined' && SESSION.name) ? SESSION.name : 'admin'
    };
    if(typeof fbUpdate==='function') await fbUpdate('employees/'+e.id, patch);
    else if(typeof _mpFbUpdate==='function') await _mpFbUpdate('employees/'+e.id, patch);
    try{ if(typeof invalidateShiftCache==='function') invalidateShiftCache(); }catch(_i){}
    try{ if(_cache && Array.isArray(_cache.employees)){
      _cache.employees = _cache.employees.map(x=> x && x.id===e.id ? Object.assign({}, x, patch) : x);
    }}catch(_c){}
    toast((typeof L==='function'?L('✅ Roster से हटाया','✅ Removed from roster'):'✅ Removed')+': '+nm);
    try{ if(typeof renderAdminTeams==='function') renderAdminTeams();
         else if(typeof renderAdminManagers==='function') renderAdminManagers();
         else if(typeof renderTeam==='function') renderTeam(); }catch(_r){}
  }catch(err){
    console.error('[adminRemoveRosterEmp]', err);
    toast(L('❌ ','❌ ')+(err&&err.message||err));
  }
}
try{
  window.adminOpenEditRosterEmp = adminOpenEditRosterEmp;
  window.adminRemoveRosterEmp = adminRemoveRosterEmp;
}catch(e){}


// Pending approvals: each queue is rendered only for its current authorized view.
function _pendingUserUid() {
  const user = window._fbAuth?.currentUser;
  return user && !user.isAnonymous && user.uid === SESSION.authUid ? user.uid : '';
}
function _pendingNode(tag, classes, value) {
  const node = document.createElement(tag);
  if (classes) node.className = classes;
  if (value != null) node.textContent = String(value);
  return node;
}
function _pendingCard(name, details, actions = []) {
  const card = _pendingNode('article', 'card mp-pending-row');
  const info = _pendingNode('div', 'mp-pending-copy');
  info.append(_pendingNode('h3', 'card-name', name));
  details.filter(Boolean).forEach(detail => info.append(_pendingNode('div','card-sub',detail)));
  card.append(info);
  if (actions.length) {
    const uid = _pendingUserUid();
    const buttons = _pendingNode('div', 'action-row');
    for (const [label, kind, perform] of actions) {
      const button = _pendingNode('button', 'act-btn '+kind, label);
      button.type = 'button';
      button.addEventListener('click', async () => {
        if (!uid || _pendingUserUid() !== uid || button.disabled) return;
        [...buttons.children].forEach(btn => {btn.disabled = true;});
        try { await perform(); }
        catch (_) { toast(L('कार्रवाई पूरी नहीं हुई। फिर प्रयास करें।','Could not complete the action. Try again.')); }
        finally { [...buttons.children].forEach(btn => {btn.disabled = false;}); }
      });
      buttons.append(button);
    }
    card.append(buttons);
  }
  return card;
}
function _pendingQueueState(host, state, count=null) {
  const badge = document.getElementById(host.id+'Count');
  if (!badge) return;
  badge.hidden = state === 'hidden';
  badge.dataset.state = state;
  badge.textContent = state === 'ready'
    ? (count === 0 ? L('कोई लंबित नहीं','0 pending') :
        `${count} ${L('लंबित','pending')}`)
    : state === 'error' ? L('लोड नहीं हुआ','Not loaded')
    : state === 'loading' ? L('लोड हो रहा है','Loading') : '';
}
function _pendingStatus(host, text, retry, state='loading') {
  _pendingQueueState(host,retry?'error':state,state==='ready'?0:null);
  const status = _pendingNode('div', 'empty mp-pending-queue-status', null);
  const message = _pendingNode('div','empty-text',text);
  message.setAttribute('role','status');
  status.append(message);
  if (retry) {
    const button = _pendingNode('button','act-btn edit',L('फिर प्रयास करें','Retry'));
    button.type = 'button';
    button.addEventListener('click',retry);
    status.append(button);
  }
  host.replaceChildren(status);
}
function _pendingRenderRows(host, rows, renderCard) {
  if (!rows.length) return _pendingStatus(host,L('कोई अनुरोध बाकी नहीं है।','No requests pending.'),null,'ready');
  _pendingQueueState(host,'ready',rows.length);
  host.replaceChildren(...rows.map(renderCard));
}
const _pendingReads = new WeakMap();
async function _pendingRead(hostId, authorized, path, toRows, card) {
  const host = document.getElementById(hostId);
  if (!host) return;
  const uid = _pendingUserUid(), request = {};
  _pendingReads.set(host,request);
  const allowed = () => !!uid && uid === _pendingUserUid() && authorized() && _pendingReads.get(host) === request;
  if (!allowed()) { _pendingQueueState(host,'hidden'); host.replaceChildren(); return; }
  _pendingStatus(host,L('लोड हो रहा है…','Loading…'));
  try {
    const snap = await fbGet(path);
    if (!allowed()) return;
    if (snap != null && typeof snap !== 'object') throw new Error('Invalid pending list');
    const entries = Object.entries(snap || {});
    _pendingRenderRows(host,toRows(entries.filter(([,row])=>row && row.status === 'pending')),card);
  } catch (_) {
    if (allowed()) _pendingStatus(host,L('अनुरोध लोड नहीं हुए।','Could not load requests.'),()=>
      _pendingRead(hostId,authorized,path,toRows,card));
  }
}
function _pendingDate(value) {
  const date = new Date(value);
  return value && Number.isFinite(+date)
    ? date.toLocaleDateString(typeof mpLocale === 'function' ? mpLocale() : 'en-IN') : '';
}
function _pendingDecisionButtons(approve,reject) {
  return [[L('स्वीकृत करें','Approve'),'approve',approve],[L('अस्वीकार करें','Reject'),'reject',reject]];
}
function _pendingSameManager(value) {
  if (value == null || value === '') return false;
  const ids = [SESSION.authUid,SESSION.uid,SESSION.empObjId,SESSION.mobile].filter(Boolean).map(String);
  const raw = String(value);
  if (ids.includes(raw)) return true;
  // Only normalize values that look like phone numbers; never normalize arbitrary UIDs.
  const phone = s => /^\+?[\d ()-]{10,18}$/.test(s) ? s.replace(/\D/g,'').slice(-10) : '';
  const normalized = phone(raw);
  return !!normalized && ids.some(id => phone(id) === normalized);
}
function _pendingOwnEmployee(empKey) {
  if (empKey == null || empKey === '') return false;
  if (isAdmin()) return true;
  if (String(empKey) === String(SESSION.empObjId || '')) return true;
  const employees = getEmps().filter(Boolean);
  const key = String(empKey);
  const exact = employees.filter(row => [row.id,row.empObjId].some(id=>id!=null && String(id)===key));
  const matches = exact.length ? exact : employees.filter(row=>row.empId!=null && String(row.empId)===key);
  const employee = matches.length === 1 ? matches[0] : null;
  if (!employee) return false;
  if (employee.managerUid) return employee.managerUid === (isMgr() ? SESSION.authUid : SESSION.managerUid);
  if (employee.managerId || employee.managerMobile) return isMgr()
    ? _pendingSameManager(employee.managerId || employee.managerMobile)
    : String(employee.managerId || employee.managerMobile) === String(SESSION.managerId || '');
  // The canonical roster read is already scoped; this accommodates employees
  // without historical manager fields in that scoped result.
  return true;
}
// Shared by Pending and Home; these helpers never fetch or modify records.
function _pendingCachedLeaves() {
  if (!_pendingUserUid() || !canApproveLeave() || _cache.leaves == null) return null;
  return getLeaves().filter(row=>row?.status==='pending' && _pendingOwnEmployee(row.empId || row.empObjId));
}
function _pendingCachedReports() {
  if (!_pendingUserUid() || !canManageReports() || _cache.reports == null) return null;
  return getReports().filter(row=>row?.status==='pending' && (isAdmin() ||
    _pendingOwnEmployee(row.aboutId) || (!row.aboutId || row.aboutId==='all') &&
      (_pendingOwnEmployee(row.reportedById) || _pendingSameManager(row.managerId))));
}
function _pendingShiftAllowed(row) {
  if (!row || !canEditSchedule()) return false;
  if (isAdmin()) return true;
  const mine = row.managerUid ? row.managerUid === SESSION.authUid : _pendingSameManager(row.managerId);
  return mine && _pendingOwnEmployee(row.empObjId || row.empId);
}
function _pendingRegistrationCard([mobile,row]) {
  return _pendingCard(row.name || L('नया सदस्य','New member'),[row.company, _pendingDate(row.registeredAt)],
    _pendingDecisionButtons(()=>openApproveMemberModal(mobile),()=>rejectMobileUser(mobile,row.name || '',row.requestVersion || '')));
}
function renderMyTeamApprovals() {
  const manager = () => !isAdmin() && isMgr();
  const group = document.getElementById('myTeamApprovalsBlock');
  if (group) group.style.display = _pendingUserUid() && manager() ? '' : 'none';
  return _pendingRead('myTeamApprovalsSection',manager,'mobileUsers',rows=>rows.filter(([,row])=>
    (!row.role || ['member','pending_member'].includes(row.role)) &&
    (row.managerUid ? row.managerUid === SESSION.authUid : _pendingSameManager(row.managerId || row.managerMobile || row.mgrId))),
    _pendingRegistrationCard);
}
function renderManagerApprovals() {
  return _pendingRead('mgrApprovalsSection',isAdmin,'mobileUsers',
    rows=>rows.filter(([,row])=>row.role === 'manager'),_pendingRegistrationCard);
}
function renderPendingDevices() {
  return _pendingRead('pendingDevices',isAdmin,'deviceChangeRequests',rows=>rows,([key,row])=>
    _pendingCard(row.empName || L('सदस्य','Member'),[L('नया डिवाइस','New device'),_pendingDate(row.requestedAt)],
      row.empObjId && row.newDeviceId
        ? _pendingDecisionButtons(()=>approveDevice(key,row.empObjId,row.newDeviceId,row.empName || ''),()=>rejectDevice(key))
        : []));
}
function renderPending() {
  const host = document.getElementById('tab-pending');
  if (!host) return;
  const uid = _pendingUserUid(), admin = !!uid && isAdmin(), manager = !!uid && isMgr();
  const leavesAllowed = !!uid && canApproveLeave();
  const reportsAllowed = !!uid && canManageReports();
  const shiftsAllowed = !!uid && canEditSchedule();
  for (const [id,visible] of [['adminOnlyPendingBlock',admin],['myTeamApprovalsBlock',manager],
    ['pendingLeavesGroup',leavesAllowed],['pendingReportsGroup',reportsAllowed],['pendingShiftChangesGroup',shiftsAllowed]]) {
    const el = document.getElementById(id);
    if (el) el.style.display = visible ? '' : 'none';
  }
  for (const [id,hi,en] of [
    ['pageTitlePending','लंबित स्वीकृतियाँ','Pending approvals'],
    ['mpPendingSubtitle','हर अनुरोध के विवरण देखकर फ़ैसला करें।','Check the details of each request before deciding.'],
    ['pendingLeavesTitle','🌴 छुट्टी के अनुरोध','🌴 Leave requests'],
    ['pendingShiftChangesTitle','📅 शिफ्ट बदलने के अनुरोध','📅 Shift change requests'],
    ['pendingReportsTitle','📋 रिपोर्ट','📋 Reports'],
    ['pendingLoginTitle','📱 लॉगिन अनुरोध (केवल व्यवस्थापक)','📱 Login requests (Admin only)'],
    ['pendingDevicesTitle','📱 नए डिवाइस के अनुरोध','📱 New device requests'],
    ['pendingManagersTitle','🔑 नए मैनेजर पंजीकरण','🔑 New manager registrations'],
    ['pendingRegsTitle','👤 पुराने पंजीकरण','👤 Legacy registrations'],
    ['myTeamPendingTitle','टीम में जुड़ने के अनुरोध','Team join requests']
  ]) {
    const el = document.getElementById(id);
    if (el) el.textContent = L(hi,en);
  }
  const leaveHost = document.getElementById('pendingLeaves');
  if (leaveHost) {
    if (!leavesAllowed) { _pendingQueueState(leaveHost,'hidden'); leaveHost.replaceChildren(); }
    else if (_cache.leaves == null) _pendingStatus(leaveHost,L('लोड हो रहा है…','Loading…'));
    else _pendingRenderRows(leaveHost,_pendingCachedLeaves() || [],row=>{
      const key = row._key || row.id;
      return _pendingCard(row.empName || L('सदस्य','Member'),
        [[...new Set([_pendingDate(row.from),_pendingDate(row.to)].filter(Boolean))].join(' → '),
          [row.leaveType || L('छुट्टी','Leave'),row.section].filter(Boolean).join(' · '), row.reason],
        key ? _pendingDecisionButtons(()=>actLeave(key,'approved'),()=>actLeave(key,'rejected')) : []);
    });
  }
  const reports = document.getElementById('pendingReports');
  if (reports) {
    if (!reportsAllowed) { _pendingQueueState(reports,'hidden'); reports.replaceChildren(); }
    else if (_cache.reports == null) _pendingStatus(reports,L('लोड हो रहा है…','Loading…'));
    else _pendingRenderRows(reports,_pendingCachedReports() || [],row=>{
      const key = row._key || row.id;
      const decision = async status => {
        if (_pendingUserUid() !== uid || !canManageReports() || row.status !== 'pending') return;
        await actReport(key,status);
        if (_pendingUserUid() !== uid) return;
        const latest = (_cache.reports || []).find(r=>(r._key || r.id)===key);
        if (latest && latest.status==='pending') latest.status=status;
        renderPending();
      };
      return _pendingCard(row.aboutName || row.reportedByName || L('रिपोर्ट','Report'),
        [row.title, [REPORT_TYPES[row.type]?.label || L('रिपोर्ट','Report'),_pendingDate(row.date)].filter(Boolean).join(' · '), row.description],
        key ? _pendingDecisionButtons(()=>decision('approved'),()=>decision('rejected')) : []);
    });
  }
  const regs = document.getElementById('pendingRegs');
  if (regs) {
    if (!admin) regs.replaceChildren();
    else _pendingRenderRows(regs,getRegs().filter(row=>row?.status==='pending'),row=>
      _pendingCard(row.name || row.empId || L('पुराना पंजीकरण','Legacy registration'),
        [_pendingDate(row.requestedAt),L('सदस्य को सत्यापित मोबाइल से पंजीकरण करने को कहें।','Ask the member to register with their verified mobile number.')]));
  }
  _renderPendingShiftChangeRequests();
  renderMyTeamApprovals();
  renderManagerApprovals();
  renderPendingDevices();
  _pendingRead('pendingLoginRequests',isAdmin,'loginRequests',rows=>rows,([key,row])=>
    _pendingCard(row.empName || L('सदस्य','Member'),[_pendingDate(row.requestedAt),
      row.type === 'device_transfer' ? L('डिवाइस बदलने का अनुरोध','Device transfer request') :
        L('पुराना लॉगिन अनुरोध — सत्यापित मोबाइल से साइन इन करें।','Legacy request — sign in with a verified mobile number.')],
      row.type === 'device_transfer' && row.empObjId && row.deviceId
        ? _pendingDecisionButtons(async()=>{
          if (_pendingUserUid() !== uid || !isAdmin() || !await _ensureWriteAuth() ||
              _pendingUserUid() !== uid || !isAdmin()) return;
          const latest=await fbGet('loginRequests/'+key);
          if (_pendingUserUid() !== uid || !isAdmin() || latest?.status!=='pending' ||
              latest.type!=='device_transfer' || latest.empObjId!==row.empObjId || latest.deviceId!==row.deviceId) return;
          await approveDeviceTransfer(key,row.deviceId); renderPending();
        },async()=>{
          if (_pendingUserUid() !== uid || !isAdmin() || !await _ensureWriteAuth() ||
              _pendingUserUid() !== uid || !isAdmin()) return;
          const latest=await fbGet('loginRequests/'+key);
          if (_pendingUserUid() !== uid || !isAdmin() || latest?.status!=='pending' ||
              latest.type!=='device_transfer' || latest.empObjId!==row.empObjId || latest.deviceId!==row.deviceId) return;
          await rejectDeviceTransfer(key); renderPending();
        }) : []));
  updatePendingBadge();
}
