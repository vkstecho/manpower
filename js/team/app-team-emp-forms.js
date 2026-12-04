/**
 * Man Power — extracted module (v3.2.6+)
 * Split from app-team-import.js for maintainability.
 * Global function names unchanged — load order matters (see index.html).
 */
async function openAddEmpForm(){
  const isEn = (typeof _lang !== 'undefined' && _lang !== 'hi');
  // Ensure managers list for Admin dropdown
  try{
    if(typeof isAdmin==='function' && isAdmin() && typeof fbGet==='function'){
      if(!_cache.mobileUsers || !Object.keys(_cache.mobileUsers||{}).length){
        const mu = await fbGet('mobileUsers');
        if(mu) _cache.mobileUsers = mu;
      }
    }
  }catch(_e){}
  openModal(`<div class="modal-handle"></div>
  <div class="modal-title">👤 ${typeof t==='function'?t('नया कर्मचारी'):'New Employee'}</div>
  <div class="grid2">
    <div class="field"><label>${typeof t==='function'?t('नाम'):'Name'}</label><input class="inp-field" id="ne_name" placeholder="FULL NAME" oninput="this.value=this.value.toUpperCase()"></div>
    <div class="field"><label>Employee Code / ID</label><input class="inp-field" id="ne_code" placeholder="30000XXX"></div>
  </div>
  <div class="grid2">
    ${_dynFieldHtml('section','ne_section','ne_section_other','ne_section_other_wrap','',true)}
    ${_dynFieldHtml('designation','ne_designation','ne_desig_other','ne_desig_other_wrap','Team Member',false)}
  </div>
  <div class="grid2">
    ${_dynFieldHtml('machine','ne_mc','ne_mc_other','ne_mc_other_wrap','',false)}
    ${_dynFieldHtml('responsibility','ne_resp','ne_resp_other','ne_resp_other_wrap','Operation',false)}
  </div>
  <div class="grid2">
    <div class="field"><label>Week Off</label>
      <select id="ne_woff" class="inp-field"><option>MON</option><option>TUE</option><option>WED</option><option>THU</option><option>FRI</option><option>SAT</option><option selected>SUN</option></select>
    </div>
    <div class="field"><label>📱 ${typeof t==='function'?t('मोबाइल नंबर'):'Mobile'} (SMS)</label><input class="inp-field" id="ne_phone" placeholder="+91 …" type="tel" maxlength="24" autocomplete="tel"></div>
  </div>
  <div class="grid2">
    <div class="field"><label>📅 Joining Date</label><input class="inp-field" id="ne_joining" type="date"></div>
    <div class="field"><label>🎂 Date of Birth</label><input class="inp-field" id="ne_dob" type="date"></div>
  </div>
  ${typeof isAdmin==='function'&&isAdmin()?`<div class="field"><label>🏅 ${L('किस Manager की team में','Under which Manager')}</label>
    <select id="ne_managerId" class="inp-field" style="width:100%">
      <option value="">— ${L('स्वतंत्र सदस्य','Independent member')} —</option>
      ${Object.values(_cache.mobileUsers || {}).filter(row=>row?.role==='manager' && row.status==='approved' && row.accountUid)
        .map(row=>`<option value="${escHtml(row.accountUid)}">${escHtml(row.name || row.displayName || row.accountUid)}</option>`).join('')}
    </select>
    <div style="font-size:10px;color:var(--muted2);margin-top:4px">${L('यह सदस्य चुने हुए Manager की team + schedule में दिखेगा','Member appears on that Manager’s team & schedule')}</div>
  </div>`:''}
  <div class="field"><label>💰 Monthly Salary (₹)</label><input class="inp-field" id="ne_salary" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="e.g. 15000"></div>
  <div style="font-size:11px;color:var(--muted2);margin:4px 0 12px">${L('Section = schedule फ़िल्टर के लिए समूह (Machine से अलग)।','Section = team group for schedule filters (not the same as Machine).')}</div>
  <button type="button" id="ne_saveBtn" data-enter-action class="submit-btn" onclick="addEmployee()">✅ ${typeof t==='function'?t('जोड़ें'):'Add'}</button>
  <button class="cancel-btn" onclick="closeModal()">${typeof t==='function'?t('रद्द करें'):'Cancel'}</button>`);
}

function _rosterPhoneInput(value){
  let phone=String(value || '').trim();
  if (!phone || !/^[+0-9 ()-]+$/.test(phone)) return '';
  phone=phone.replace(/[ ()-]/g,'').replace(/^00/,'+');
  if (/^[1-9]\d{9}$/.test(phone)) return phone;
  if (/^(?:\+91|91)[1-9]\d{9}$/.test(phone)) return phone.slice(-10);
  return /^\+[1-9]\d{7,14}$/.test(phone) ? phone : '';
}
function _rosterWriteError(error) {
  const msg=String(error?.message || '');
  if (/mobile.*already exists/i.test(msg)) return L('मोबाइल पहले से दर्ज है। लंबित अनुरोध या सत्यापित ट्रांसफ़र का उपयोग करें।','That mobile is already recorded. Use pending approval or verified transfer.');
  if (/employee code already/i.test(msg)) return L('इस कंपनी में कर्मचारी कोड पहले से दर्ज है।','That employee code already exists in this company.');
  if (/team size/i.test(msg)) return L('टीम की सदस्य सीमा पूरी हो गई है।','The team has reached its employee limit.');
  if (/account owner workflow/i.test(msg)) return L('सत्यापित मोबाइल बदलने के लिए खाता मालिक की प्रक्रिया का उपयोग करें।','Use the account owner workflow to change a verified login mobile.');
  if (/permission|assignment/i.test(msg)) return L('आपको इस टीम में बदलाव का अधिकार नहीं है।','You do not have permission to change this team.');
  if (/unavailable|deadline|confirm|network|internal/i.test(msg+' '+error?.code)) return L('सेव की पुष्टि नहीं हुई। इसी फ़ॉर्म से फिर कोशिश करें।','The save could not be confirmed. Retry from this form.');
  return L('सेव नहीं हुआ। नाम, कर्मचारी कोड, मोबाइल और टीम विवरण जाँचें।','Save failed. Check the name, employee code, phone and team details.');
}

async function addEmployee(){
  const button=document.getElementById('ne_saveBtn');
  if (!button || button.disabled) return;
  const uid=SESSION.authUid;
  const field=id=>document.getElementById(id)?.value.trim() || '';
  const name=field('ne_name').toUpperCase();
  const empId=field('ne_code');
  const sec=_resolveDynField('ne_section','ne_section_other');
  const mc=_resolveDynField('ne_mc','ne_mc_other');
  const rawPhone=field('ne_phone');
  const phone=_rosterPhoneInput(rawPhone);
  if (!name || !empId || !sec || !mc || rawPhone && !phone) {
    toast(L('नाम, कर्मचारी कोड, विभाग, मशीन और वैध मोबाइल जाँचें।','Check name, employee code, department, machine and mobile format.'));
    return;
  }
  const managerUid=isAdmin()?field('ne_managerId'):uid;
  const employee={name,empId,sec,section:sec,mc,phone,woff:field('ne_woff'),
    resp:_resolveDynField('ne_resp','ne_resp_other'),designation:_resolveDynField('ne_designation','ne_desig_other'),
    joiningDate:field('ne_joining'),dob:field('ne_dob'),
    ...(field('ne_salary') && {monthlySalary:Number(field('ne_salary'))}),
    ...(managerUid ? {managerUid} : {companyId:myCompanyId()==='ALL'?'default':myCompanyId()}),
    ms:Array(31).fill('D')};
  const oldLabel=button.textContent;
  button.disabled=true;
  button.textContent=L('सहेजा जा रहा है…','Saving…');
  button.dataset.createId ||= 'e'+crypto.randomUUID();
  try {
    if (typeof _ensureWriteAuth==='function' && !await _ensureWriteAuth()) throw Error('Session permission denied');
    const result=await window._fbCall('writeEmployee',{create:{id:button.dataset.createId,employee}});
    if(!result?.ok || result.employee?.id!==button.dataset.createId) throw Error('Save could not be confirmed');
    if(uid!==SESSION.authUid || uid!==window._fbAuth?.currentUser?.uid) return;
    _cache.employees=[...(_cache.employees || []).filter(row=>row.id!==result.employee.id),result.employee];
    invalidateShiftCache?.();
    if (button.isConnected) closeModal();
    if (typeof renderTeam==='function') renderTeam();
    if (typeof renderSchedule==='function' && typeof _currentTab!=='undefined' && _currentTab==='schedule') renderSchedule();
    toast(L('कर्मचारी जोड़ दिया गया।','Employee added.'));
  } catch(error) {
    if (uid!==SESSION.authUid || !button.isConnected) return;
    toast(_rosterWriteError(error));
    if (/mobile.*already exists/i.test(String(error?.message)) && /^\d{10}$/.test(phone)) {
      const clash=typeof _findPhoneConflictAsync==='function' ? await _findPhoneConflictAsync(phone,null,empId).catch(()=>null) : null;
      if (uid!==SESSION.authUid || !button.isConnected || !clash) return;
      if (clash.kind==='pending_same_manager' && typeof openApproveMemberModal==='function') {
        closeModal();
        openApproveMemberModal(phone);
      } else if (typeof openPhoneTransferModal==='function') {
        openPhoneTransferModal({clash,phone,intended:{...employee,code:empId,salaryRaw:field('ne_salary')}});
      }
    }
  } finally {
    button.disabled=false;
    button.textContent=oldLabel;
  }
}

function openEditEmpForm(empId){
  const key = String(empId||'').trim();
  if(!key){ try{ toast(L('❌ कर्मचारी नहीं मिला','❌ Employee not found')); }catch(e){} return; }
  const list = (typeof getEmps==='function'?getEmps():[])||[];
  let e = list.find(x=>x && String(x.id)===key);
  if(!e) e = list.find(x=>x && String(x.empId||'')===key);
  if(!e){
    const k = key.replace(/\D/g,'').slice(-10);
    if(k.length===10) e = list.find(x=>x && String(x.phone||x.mobile||'').replace(/\D/g,'').slice(-10)===k);
  }
  if(!e){ try{ toast(L('❌ कर्मचारी नहीं मिला','❌ Employee not found')); }catch(ex){} return; }
  const isEn = (typeof _lang !== 'undefined' && _lang !== 'hi');
  const statusSel = ['active','resigned'].map(s=>`<option value="${s}"${(e.status||'active')===s?' selected':''}>${s}</option>`).join('');
  const curSec = (e.section||e.sec||'');
  const _careerBlock = (typeof mpCareerHistoryHtml==='function') ? mpCareerHistoryHtml(e) : '';
  openModal(`<div class="modal-handle"></div>
  <div class="modal-title">✏️ ${L('संपादित करें','Edit')} ${escHtml(e.name)}</div>
  ${_careerBlock}
  <div class="grid2">
    <div class="field"><label>${L('नाम','Name')}</label><input class="inp-field" id="ee_name" value="${escHtml(e.name)}"></div>
    <div class="field"><label>Employee Code / ID</label><input class="inp-field" id="ee_code" value="${escHtml(e.empId||'')}"></div>
  </div>
  <div class="grid2">
    ${_dynFieldHtml('section','ee_sec','ee_sec_other','ee_sec_other_wrap',curSec,false)}
    ${_dynFieldHtml('designation','ee_designation','ee_desig_other','ee_desig_other_wrap',e.designation||'',false)}
  </div>
  <div class="grid2">
    ${_dynFieldHtml('machine','ee_mc','ee_mc_other','ee_mc_other_wrap',e.mc||'',false)}
    ${_dynFieldHtml('responsibility','ee_resp','ee_resp_other','ee_resp_other_wrap',e.resp||'',false)}
  </div>
<div class="grid2">
    <div class="field"><label>Week Off</label>
      <select id="ee_woff">${['MON','TUE','WED','THU','FRI','SAT','SUN'].map(d=>`<option${(e.woff||'SUN')===d?' selected':''}>${d}</option>`).join('')}</select>
    </div>
    <div class="field"></div>
  </div>
  ${(()=>{
    const lockPhone = isManagerSelfRecord(e);
    const ph = e.phone||e.mobile||'';
    if(lockPhone){
      return `<div class="field"><label>📱 ${L('मोबाइल (लॉगिन — लॉक)','Mobile (login — locked)')}</label>
        <input class="inp-field" id="ee_phone" value="${escHtml(ph)}" readonly style="opacity:.85;cursor:not-allowed;background:rgba(148,163,184,.12)">
        <div style="font-size:11px;color:#fbbf24;margin-top:4px">${L('Manager का मोबाइल लॉगिन नंबर से जुड़ा है — यहाँ नहीं बदल सकते।','Manager mobile must match login number and cannot be changed here.')}</div></div>`;
    }
    return `<div class="field"><label>📱 ${L('मोबाइल नंबर','Mobile')}</label><input class="inp-field" id="ee_phone" value="${escHtml(ph)}" placeholder="+91 …" type="tel" maxlength="24" autocomplete="tel"></div>`;
  })()}
  <div class="grid2">
    <div class="field"><label>📅 ${L('इस टीम में Joining Date','Current team joining date')}</label><input class="inp-field" id="ee_joining" type="date" value="${e.joiningDate||''}">
      <div style="font-size:10px;color:var(--muted2);margin-top:4px;line-height:1.35">${L('केवल प्रबंधक बदल सकता है। पुरानी company की dates ऊपर Company history में — schedule इतिहास छुपता नहीं।','Only Manager can change this. Past company dates are in Company history above — does not hide old schedule data.')}</div></div>
    <div class="field"><label>🎂 Date of Birth</label><input class="inp-field" id="ee_dob" type="date" value="${e.dob||''}"></div>
  </div>
  <div class="grid2">
    <div class="field"><label>💰 Monthly Salary (₹)</label><input class="inp-field" id="ee_salary" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${e.monthlySalary||''}"></div>
    <div class="field"><label>Status</label><select id="ee_status">${statusSel}</select></div>
  </div>
  ${isAdmin()?`<div class="field"><label>${L('भूमिका','Role')}</label>
    <span>${escHtml(e.accessLevel || e.role || 'worker')}</span>
    <small>${L('भूमिका बदलने के लिए सत्यापित प्रबंधक प्रक्रिया का उपयोग करें।','Use the verified Manager workflow to change roles.')}</small></div>`:''}
  <input type="hidden" id="ee_accessLevel" value="${escHtml(e.accessLevel || 'worker')}">
  ${(isMgr()||isAdmin()) && !isManagerSelfRecord(e) ? `
  <div style="margin:12px 0;padding:12px;border-radius:12px;border:1px solid rgba(168,85,247,.35);background:rgba(168,85,247,.08)">
    <div style="font-size:12px;font-weight:800;color:#c084fc;margin-bottom:8px">🔐 ${L('टीम अधिकार (सौंपें)','Team authorization (delegate)')}</div>
    <div style="font-size:11px;color:var(--muted2);margin-bottom:10px;line-height:1.4">${L('इस सदस्य को टीम मैनेज करने की अनुमति दें:','Allow this member to help manage the team:')}</div>
    <label style="display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:13px;font-weight:700;color:var(--text);cursor:pointer">
      <input type="checkbox" id="ee_perm_schedule" ${(e.perms&&e.perms.schedule)?'checked':''} style="width:18px;height:18px;accent-color:#a855f7">
      📅 ${L('Shift schedule बनाएं / बदलें','Make / edit shift schedule')}
    </label>
    <label style="display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:13px;font-weight:700;color:var(--text);cursor:pointer">
      <input type="checkbox" id="ee_perm_leave" ${(e.perms&&e.perms.leave)?'checked':''} style="width:18px;height:18px;accent-color:#22c55e">
      🏖️ ${L('Leave approve / manage','Approve / manage leave')}
    </label>
    <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:var(--text);cursor:pointer">
      <input type="checkbox" id="ee_perm_reports" ${(e.perms&&e.perms.reports)?'checked':''} style="width:18px;height:18px;accent-color:#38bdf8">
      📋 ${L('Team reports manage','Manage team reports')}
    </label>
    <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:var(--text);cursor:pointer">
      <input type="checkbox" id="ee_perm_pending" ${(e.perms&&e.perms.pending)?'checked':''} style="width:18px;height:18px;accent-color:#a78bfa">
      ⏳ ${L('Pending approvals (delegate)','See Pending approvals (delegate)')}
    </label>
    <div style="font-size:10px;color:var(--muted2);margin-top:6px">${L('Leave ✓ = team leave / C-Off approve कर सकते हैं','Leave tick = can approve team leave & C-Off')}</div>
  </div>` : ''}
  <div style="font-size:11px;color:var(--muted2);margin:4px 0 12px">${L('Section Excel / form से (Machine से नहीं)।','Section comes from Excel / edit form (not from Machine).')}</div>
  <div class="field"><label>🌐 ${L('WhatsApp भाषा / Preferred language','WhatsApp / Preferred language')}</label>
    <select class="inp-field" id="ee_preferredLang" style="width:100%">
      ${['hi','en','gu','ta','te','kn','bn','or','ar','ur','zh','de','it','es','tr','pt','th','id','vi'].map(c=>{
        const titles={hi:'हिन्दी',en:'English',gu:'ગુજરાતી',ta:'தமிழ்',te:'తెలుగు',kn:'ಕನ್ನಡ',bn:'বাংলা',or:'ଓଡ଼ିଆ',ar:'العربية',ur:'اردو',zh:'中文',de:'Deutsch',it:'Italiano',es:'Español',tr:'Türkçe',pt:'Português',th:'ไทย',id:'Indonesia',vi:'Tiếng Việt'};
        const sel=(e.preferredLang||e.lang||'')===c?'selected':'';
        return '<option value="'+c+'" '+sel+'>'+(titles[c]||c)+'</option>';
      }).join('')}
    </select>
    <div style="font-size:10px;color:var(--muted2);margin-top:4px">${L('इस भाषा में WhatsApp messages जाएंगे','WhatsApp messages will use this language')}</div>
  </div>
  <div class="modal-scroll-spacer" style="height:max(120px,calc(100px + env(safe-area-inset-bottom,0px)));flex-shrink:0" aria-hidden="true"></div>
  <div class="modal-sticky-actions" style="display:flex;flex-direction:column;gap:8px;margin-top:12px">
  <button type="button" class="submit-btn" id="ee_saveBtn" data-enter-action onclick="event.preventDefault();event.stopPropagation();saveEmployee('${empId}')">💾 ${L('सेव करें','Save')}</button>
  <button type="button" class="cancel-btn" onclick="event.preventDefault();closeModal()">${L('रद्द करें','Cancel')}</button>
  </div>`);
}

async function saveEmployee(empId){
  const _saveBtn = document.getElementById('ee_saveBtn');
  if (_saveBtn?.disabled) return;
  const _setBusy = (busy, label)=>{
    if(!_saveBtn) return;
    _saveBtn.disabled = !!busy;
    _saveBtn.classList.toggle('is-busy', !!busy);
    if(label) _saveBtn.textContent = label;
  };
  if(_saveBtn && !_saveBtn.dataset.prevLabel){
    _saveBtn.dataset.prevLabel = _saveBtn.textContent || '';
  }
  _setBusy(true, (typeof L==='function') ? L('⏳ सेव हो रहा…','⏳ Saving…') : '⏳ Saving…');

  try{
  const e = (getEmps().find(x=>x.id===empId))
    || ((_cache.employees||[]).find(x=>x.id===empId))
    || null;
  if(!isAdmin() && !isMgr()){ _setBusy(false, _saveBtn && _saveBtn.dataset.prevLabel); toast(L('❌ संपादन केवल व्यवस्थापक/प्रबंधक','❌ Only Admin/Manager can edit')); return; }
  if(!empId){ _setBusy(false, _saveBtn && _saveBtn.dataset.prevLabel); toast(L('❌ कर्मचारी आईडी अनुपलब्ध','❌ Missing employee id')); return; }

  // Multi-device: each browser needs Phone Auth once; does NOT log out other devices
  // Fast path: skip long waits when device already verified this session
  if(typeof _ensureWriteAuth === 'function'){
    const ok = await _ensureWriteAuth();
    if(!ok){
      _setBusy(false, _saveBtn && _saveBtn.dataset.prevLabel);
      toast(L('❌ इस device पर Phone verify करें (दूसरा device logout नहीं होगा)','❌ Phone verify on this device (other devices stay logged in)'));
      return;
    }
  }

  const val = (id) => {
    const el = document.getElementById(id);
    return el ? String(el.value||'').trim() : '';
  };
  const checked = (id) => {
    const el = document.getElementById(id);
    return !!(el && el.checked);
  };

  const mcVal = _resolveDynField('ee_mc','ee_mc_other') || val('ee_mc');
  const desigVal = _resolveDynField('ee_designation','ee_desig_other') || val('ee_designation');
  const rawPhone=val('ee_phone');
  let phoneVal=_rosterPhoneInput(rawPhone);
  if (rawPhone && !phoneVal) { toast(L('वैध मोबाइल नंबर दर्ज करें।','Enter a valid mobile number.')); return; }
  // Manager cannot change their own login mobile
  if(e && isManagerSelfRecord(e)){
    phoneVal = _normMobileKey(SESSION.mobile||SESSION.uid||e.phone||e.mobile||'');
  }
  const nameVal = val('ee_name').toUpperCase();
  if(!nameVal){ _setBusy(false, _saveBtn && _saveBtn.dataset.prevLabel); toast(L('⚠️ नाम आवश्यक','⚠️ Name required')); return; }

  const secVal = _resolveDynField('ee_sec','ee_sec_other') || (document.getElementById('ee_sec') ? val('ee_sec') : ((e&&(e.section||e.sec)) || ''));
  const respVal = _resolveDynField('ee_resp','ee_resp_other') || val('ee_resp');
  const update = {
    name:        nameVal,
    empId:       val('ee_code'),
    mc:          mcVal,
    sec:         secVal,
    section:     secVal,
    resp:        respVal,
    woff:        val('ee_woff') || 'SUN',
    status:      val('ee_status') || 'active',
    phone:       phoneVal,
    mobile:      phoneVal,
    designation: desigVal,
    accessLevel: val('ee_accessLevel') || (e && e.accessLevel) || 'worker',
    updatedAt:   new Date().toISOString(),
    updatedBy:   SESSION.name || SESSION.mobile || 'manager'
  };

  // v6.0.5: when Emp Code changes, archive previous code under companyHistory (mobile stays primary)
  try{
    const oldCode = e ? String(e.empId||e.empCode||'').trim() : '';
    const newCode = String(update.empId||'').trim();
    const oldCo = e ? String(e.company||e.companyName||e.companyId||'').trim() : '';
    if(oldCode && newCode && oldCode !== newCode){
      const hist = Array.isArray(e.companyHistory) ? e.companyHistory.slice() : [];
      hist.push({
        company: oldCo,
        empCode: oldCode,
        from: e.joiningDate || e.doj || '',
        to: new Date().toISOString().slice(0,10)
      });
      update.companyHistory = hist;
    }
  }catch(_ch){}

  // Team authorization (always write when manager/admin edits a member — not self)
  if((isMgr()||isAdmin()) && !(e && isManagerSelfRecord(e))){
    const hasPermUi = !!document.getElementById('ee_perm_schedule');
    if(hasPermUi){
      update.perms = {
        schedule: checked('ee_perm_schedule'),
        leave: checked('ee_perm_leave'),
        reports: checked('ee_perm_reports'),
        pending: checked('ee_perm_pending')
      };
    }
  }

  const joining = val('ee_joining');
  const dob     = val('ee_dob');
  const salary  = val('ee_salary');
  if(joining) update.joiningDate = joining;
  if(dob) update.dob = dob;
  if(salary !== ''){
    const n = parseFloat(salary);
    update.monthlySalary = isFinite(n) ? n : null;
  }

  // Phone clash — live check across all teams + mobileUsers
  // v6.0.74: never treat manager self-edit as a transfer clash
  if(update.phone){
    update.phone = _rosterPhoneInput(update.phone);
  }
  const _isSelfMgrEdit = !!(e && typeof isManagerSelfRecord==='function' && isManagerSelfRecord(e));
  if(_isSelfMgrEdit){
    update.phone = (typeof _normMobileKey==='function' ? _normMobileKey(SESSION.mobile||SESSION.uid||e.phone||e.mobile||update.phone||'') : String(SESSION.mobile||'').replace(/\D/g,'').slice(-10));
    update.mobile = update.phone;
  }

  try{ const pl=document.getElementById('ee_preferredLang'); if(pl) update.preferredLang=pl.value||''; }catch(e){}

  const primary = Object.fromEntries(Object.entries(update).filter(([key,value]) => {
    if (key === 'updatedAt' || key === 'updatedBy') return false;
    const previous = e?.[key];
    if (key === 'phone' || key === 'mobile') return _rosterPhoneInput(previous || e?.phone || e?.mobile || '') !== _rosterPhoneInput(value || '');
    if (key === 'empId') return String(previous || e?.empCode || e?.code || '').trim() !== value;
    if (key === 'status' && value === 'active' && !previous) return false;
    if (key === 'accessLevel' && value === 'worker' && !previous) return false;
    if (key === 'perms') return Object.keys(value).some(permission => Boolean(previous?.[permission] ?? e?.['perm'+permission[0].toUpperCase()+permission.slice(1)]) !== value[permission]);
    if (value === '' && previous == null) return false;
    return previous !== value;
  }));
  if (!Object.keys(primary).length) {
    closeModal();
    toast(L('कोई बदलाव नहीं है','No changes to save'));
    return;
  }
  primary.updatedAt = update.updatedAt;
  primary.updatedBy = update.updatedBy;
  await fbUpdate('employees/'+empId, primary);
  if (SESSION.authUid !== window._fbAuth?.currentUser?.uid) return;
  try{

    try{ if(typeof invalidateShiftCache==='function') invalidateShiftCache(); }catch(_ic){}
    // Knowledge-loss alert when marking left/resigned
    try{
      const st = String(update.status||'').toLowerCase();
      if((st==='resigned'||st==='left'||st==='left_team') && e && window.MP_OPS && typeof window.MP_OPS.onEmployeeLeaving==='function'){
        const merged = Object.assign({}, e, update);
        window.MP_OPS.onEmployeeLeaving(merged, (typeof L==='function')
          ? L('स्थिति Left / Resigned पर सेट की गई।','Status set to Left / Resigned.')
          : 'Status set to Left / Resigned.');
      }
    }catch(klErr){ console.warn('[knowledge-loss hook]', klErr); }

  }catch(followupError){ console.warn('[employee edit follow-up]',followupError); }

  // Patch local cache so UI updates immediately (before modal closes)
  try{
    if(!_cache.employees) _cache.employees = [];
    const ix = _cache.employees.findIndex(x=>x.id===empId);
    if(ix>=0) _cache.employees[ix] = {..._cache.employees[ix], ...primary, id: empId};
    else _cache.employees.push({...update, id: empId});
  }catch(e){}

  // Close + toast NOW — secondary sync runs in background (feels instant)
  closeModal();
  try{ if(typeof renderTeam==='function') renderTeam(); }catch(e){}
  toast(L('✅ जानकारी अपडेट हो गई','✅ Details updated'));

  }catch(err){
    console.error('saveEmployee', err);
    _setBusy(false, _saveBtn && _saveBtn.dataset.prevLabel);
    toast(err.details?.commit === 'unknown' || err.code === 'functions/deadline-exceeded'
      ? L('सहेजने की पुष्टि नहीं हो सकी। बदलाव खुले हैं।','Save could not be confirmed. Your edits are still open.')
      : _rosterWriteError(err));
    const phone=_rosterPhoneInput(document.getElementById('ee_phone')?.value);
    if (/mobile.*already exists/i.test(String(err?.message)) && /^\d{10}$/.test(phone) &&
        typeof _findPhoneConflictAsync==='function') {
      const clash=await _findPhoneConflictAsync(phone,empId,null).catch(()=>null);
      if(_saveBtn?.isConnected && clash && typeof openPhoneTransferModal==='function')
        openPhoneTransferModal({clash,phone,intended:null,editEmpId:empId});
    }
  } finally { _setBusy(false, _saveBtn?.dataset.prevLabel); }
}

function confirmDelEmp(id, name){
  if(!isAdmin() && !isMgr()){ toast(L('❌ केवल व्यवस्थापक/प्रबंधक','❌ Admin/Manager only')); return; }
  const safeName = String(name||'').replace(/</g,'').replace(/'/g,"\'");
  const safeId = String(id||'').replace(/'/g,"\'");
  const en = (typeof _lang!=='undefined' && _lang!=='hi');
  openModal(`<div class="modal-handle"></div>
  <div style="text-align:center;padding:6px 0 10px">
    <div style="font-size:36px;margin-bottom:10px">🚪</div>
    <div class="modal-title">${en?('Remove '+safeName+' from team?'):(safeName+' को टीम से हटाएं?')}</div>
    <div style="font-size:12px;color:var(--muted2);margin-bottom:16px">${en?'Member moves to Left Members — data is kept.':'यह कर्मचारी "Left Members" सूची में चला जाएगा — डेटा सुरक्षित रहेगा।'}</div>
    <div class="field" style="text-align:left">
      <label>${en?'Reason for leaving':'जाने का कारण'}</label>
      <select class="inp-field" id="exitReasonSel" onchange="document.getElementById('exitReasonOther').style.display=this.value==='other'?'block':'none'">
        <option value="resigned">🚶 ${en?'Resigned':'खुद छोड़ा (Resigned)'}</option>
        <option value="terminated">❌ ${en?'Terminated':'हटाया गया (Terminated)'}</option>
        <option value="contract_end">📋 ${en?'Contract ended':'Contract समाप्त'}</option>
        <option value="retired">🏖️ Retired</option>
        <option value="other">✏️ ${en?'Other':'अन्य कारण'}</option>
      </select>
    </div>
    <div class="field" id="exitReasonOther" style="text-align:left;display:none">
      <label>${en?'Type reason':'कारण लिखें'}</label>
      <input class="inp-field" id="exitReasonText" placeholder="${en?'Reason…':'कारण लिखें...'}">
    </div>
    <button class="big-btn red" onclick="archiveEmployee('${safeId}','${safeName}')">✅ ${en?'Yes, Delete':'हाँ, हटाएं'}</button>
    <button class="cancel-btn" onclick="closeModal()">${en?'Cancel':'रद्द करें'}</button>
  </div>`);
}

async function archiveEmployee(id, name){
  if(!isAdmin() && !isMgr()){ toast(L('❌ केवल व्यवस्थापक/प्रबंधक','❌ Admin/Manager only')); return; }
  const reasonSel = document.getElementById('exitReasonSel');
  const reasonOther = document.getElementById('exitReasonText');
  const reason = reasonSel ? (reasonSel.value === 'other' ? ((reasonOther && reasonOther.value) || 'Other') : reasonSel.value) : 'resigned';

  let empData = (typeof getEmps==='function' ? getEmps() : []).find(e => e && e.id === id)
    || ((_cache.employees||[]).find(e => e && e.id === id))
    || {};
  if(!empData.id){ empData = Object.assign({}, empData, { id, name: name || empData.name || '' }); }

  try{
    toast(L('⏳ हटा रहे हैं…','⏳ Removing…'));
    if(typeof _ensureWriteAuth==='function'){
      const ok = await _ensureWriteAuth();
      if(!ok){
        toast((typeof L==='function')?L('❌ इस device पर Phone verify करें','❌ Verify phone on this device first'):'❌ Verify phone first');
        return;
      }
    }

    // Archive copy
    try{
      await fbSet('leftEmployees/' + id, {
        ...empData,
        id,
        name: empData.name || name || '',
        leftAt: new Date().toISOString(),
        leftReason: reason,
        archivedAt: Date.now(),
        removedBy: SESSION.name || SESSION.mobile || 'manager'
      });
    }catch(archErr){ console.warn('[archive] leftEmployees', archErr); }

    // Remove active record (or soft-delete)
    try{
      if(typeof fbRemove==='function') await fbRemove('employees/' + id);
      else await fbSet('employees/' + id, null);
    }catch(remErr){
      console.warn('[archive] hard remove failed → soft', remErr);
      try{
        await fbUpdate('employees/' + id, {
          status: 'left_team',
          leftAt: new Date().toISOString(),
          leftReason: reason,
          removedBy: SESSION.name || SESSION.mobile || 'manager',
          active: false,
          phone: null,
          mobile: null,
          previousPhone: (empData.phone||empData.mobile||null),
          forceFreshLogin: true
        });
      }catch(softErr){
        toast(L('❌ हटाना विफल: ','❌ Delete failed: ')+(softErr.message||softErr));
        return;
      }
    }

    // Local cache
    try{
      if(Array.isArray(_cache.employees)){
        _cache.employees = _cache.employees.filter(e => e && e.id !== id);
      }
    }catch(e){}

    // Clear mobileUsers identity so next login does not show this old name
    try{
      if(typeof _unlinkMobileUserOnLeave==='function'){
        await _unlinkMobileUserOnLeave({ ...empData, id, status: reason||'removed', phone: empData.phone||empData.mobile });
      }
    }catch(e){}
    try{
      const mob = (typeof _normMobileKey==='function')
        ? _normMobileKey(empData.phone||empData.mobile||'')
        : String(empData.phone||empData.mobile||'').replace(/\D/g,'').slice(-10);
      if(mob && mob.length===10){
        await fbUpdate('mobileUsers/'+mob, {
          name: '',
          empId: null,
          empCode: null,
          empObjId: null,
          employeeId: null,
          status: 'left_team',
          leftAt: new Date().toISOString(),
          leftReason: reason||'removed'
        });
      }
    }catch(e){}
    try{
      await fbUpdate('deviceApprovals/'+id, {
        empName: (name||empData.name||'')+' (left)',
        validTill: new Date(0).toISOString(),
        leftAt: new Date().toISOString()
      });
    }catch(e){}

    closeModal();
    toast('🚪 ' + (name||empData.name||'') + L(' → छोड़े सदस्य',' → Left Members'));
    try{ renderTeam(document.querySelector('#teamSearch, input[oninput*=renderTeam]')?.value || ''); }catch(e){ try{ renderTeam(); }catch(e2){} }
    try{ renderLeftMembers(); }catch(e){}
  }catch(err){
    console.error('[archiveEmployee]', err);
    toast(L('❌ हटाना विफल: ','❌ Delete failed: ')+(err.message||err));
  }
}

async function delEmployee(id){
  // Legacy — now calls archive flow
  archiveEmployee(id, '');
}

let _leftMembersOpen = false;

function toggleLeftMembers(){
  _leftMembersOpen = !_leftMembersOpen;
  document.getElementById('leftMembersList').style.display = _leftMembersOpen ? 'block' : 'none';
  document.getElementById('leftMembersToggleIcon').textContent = _leftMembersOpen ? '▲' : '▼';
  if(_leftMembersOpen) renderLeftMembers();
}

async function renderLeftMembers(){
  const listEl = document.getElementById('leftMembersList');
  if(!listEl) return;

  listEl.innerHTML = '<div style="text-align:center;padding:16px;color:var(--muted)"><div style="animation:spin 1s linear infinite;display:inline-block;width:20px;height:20px;border:2px solid rgba(244,63,94,.3);border-top-color:#f43f5e;border-radius:50%"></div></div>';

  // Source 1: Firebase leftEmployees path (properly resigned/archived)
  const raw = await fbGet('leftEmployees').catch(() => null);
  let leftList = raw ? Object.entries(raw).map(([k,v]) => ({...v, _fbKey:k, id:k})) : [];

  // Scope: Manager sees only THEIR left members; Admin sees company-scoped
  const _leftBelongsHere = (rec) => {
    if(!rec) return false;
    try{
      if(typeof isAdmin === 'function' && isAdmin()){
        const cid = (SESSION && SESSION.viewCompanyId) || 'ALL';
        if(!cid || cid === 'ALL') return true;
        const n = (typeof _normCompanyId==='function') ? _normCompanyId(rec.companyId||rec.company||'') : String(rec.companyId||rec.company||'').toLowerCase();
        const want = (typeof _normCompanyId==='function') ? _normCompanyId(cid) : String(cid).toLowerCase();
        // Strict: missing company does not match a specific company filter
        if(!n || n === 'default') return false;
        return n === want;
      }
      if(SESSION && SESSION.role === 'manager' && SESSION.mobile){
        const key = (typeof _normMobileKey==='function') ? _normMobileKey(SESSION.mobile) : String(SESSION.mobile||'').replace(/\D/g,'').slice(-10);
        const mid = (typeof _normMobileKey==='function') ? _normMobileKey(rec.managerId||rec.managerMobile||rec.mgrId||'') : String(rec.managerId||'').replace(/\D/g,'').slice(-10);
        if(mid && mid === key) return true;
        // Legacy rows without managerId: do NOT show (prevents cross-manager leak)
        return false;
      }
    }catch(e){}
    return false;
  };
  leftList = leftList.filter(_leftBelongsHere);

  // Source 2: full employee cache (NOT getEmps — that hides left/resigned for managers)
  const LEFT_STATUSES = new Set(['resigned','left','left_team','removed','revoked']);
  const allEmps = (_cache.employees || []).concat(
    (typeof getEmps==='function' ? getEmps() : [])
  );
  const seenIds = new Set(leftList.map(l => l.id || l._fbKey).filter(Boolean));
  allEmps.forEach(e => {
    if(!e || !e.id) return;
    if(seenIds.has(e.id)) return;
    const st = String(e.status||'').toLowerCase();
    if(!LEFT_STATUSES.has(st) && e.active !== false) return;
    if(!_leftBelongsHere(e)) return;
    seenIds.add(e.id);
    leftList.push({
      ...e,
      _fromCache: true,
      leftReason: e.leftReason || st || 'left',
      leftAt: e.leftAt || e.updatedAt || e.demotedAt || null
    });
  });

  // Source 3: mobileUsers marked left / demoted-after-transfer (ex-managers who left)
  try{
    let mu = _cache.mobileUsers;
    if(!mu) mu = await fbGet('mobileUsers').catch(()=>null);
    if(mu){
      Object.entries(mu).forEach(([k,v])=>{
        if(!v) return;
        const st = String(v.status||'').toLowerCase();
        // Only if explicitly left — not mere demote to member still active
        if(!LEFT_STATUSES.has(st) && !v.leftAt) return;
        const id = v.empObjId || v.employeeId || ('mu_'+k);
        if(seenIds.has(id) || seenIds.has(k)) return;
        const cand = {
          id,
          name: v.name || k,
          phone: v.mobile || v.phone || k,
          mobile: v.mobile || v.phone || k,
          managerId: v.managerId || v.managerMobile || '',
          companyId: v.companyId || '',
          company: v.company || ''
        };
        if(!_leftBelongsHere(cand)) return;
        seenIds.add(id);
        leftList.push({
          id,
          name: v.name || k,
          phone: v.mobile || v.phone || k,
          mobile: v.mobile || v.phone || k,
          empId: v.empId || v.empCode || '',
          company: v.company || '',
          leftReason: v.leftReason || st || 'left',
          leftAt: v.leftAt || v.demotedAt || v.updatedAt || null,
          _fromMobileUsers: true
        });
      });
    }
  }catch(e){}

  // If still empty, seed with DEFAULT_LEFT_EMP
  if(leftList.length === 0 && typeof DEFAULT_LEFT_EMP !== 'undefined'){
    leftList = DEFAULT_LEFT_EMP.map(e => ({...e}));
  }

  // Update count badge
  const countEl = document.getElementById('leftMemberCount');
  if(countEl) countEl.textContent = leftList.length;

  if(leftList.length === 0){
    listEl.innerHTML = '<div style="text-align:center;padding:20px;color:var(--muted);font-size:13px">🎉 '+(typeof L==='function'?L('कोई भी Left नहीं हुआ','No one has left'):'No one has left')+'</div>';
    return;
  }

  const _enLeft = (typeof _lang!=='undefined' && _lang && _lang!=='hi');
  const reasonLabel = _enLeft
    ? { resigned:'Resigned', terminated:'Terminated', contract_end:'Contract ended', retired:'Retired', other:'Other' }
    : { resigned:'खुद छोड़ा', terminated:'हटाया गया', contract_end:'Contract समाप्त', retired:'Retired', other:'अन्य' };

  // Sort by leftAt descending
  leftList.sort((a,b) => new Date(b.leftAt||0) - new Date(a.leftAt||0));

  // Group by section
  const SEC_ORDER = ['M1','M2','S1','S2','SUP','MGR'];
  const secGroups = {};
  leftList.forEach(e => {
    const k = e.sec || 'OTHER';
    if(!secGroups[k]) secGroups[k] = [];
    secGroups[k].push(e);
  });

  let html = `<div style="font-size:11px;color:var(--muted2);margin-bottom:8px;font-weight:700">${typeof L==='function'?L('कुल '+leftList.length+' कर्मचारी · विभाग के अनुसार:','Total '+leftList.length+' employees · Section-wise:'):(leftList.length+' employees · Section-wise:')}</div>`;
  
  const renderOrder = [...SEC_ORDER, ...Object.keys(secGroups).filter(k => !SEC_ORDER.includes(k))];
  renderOrder.forEach(sec => {
    const members = secGroups[sec];
    if(!members || !members.length) return;
    const s = getSectionMeta(sec);
    const secTitle = (typeof secName==='function'?secName(sec):null) || ((_enLeft?(s.label||sec):(s.hi||s.label||sec)));
    html += `<div style="font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:1px;color:${s.color};margin:10px 0 6px;display:flex;align-items:center;gap:6px">${s.icon||'👤'} ${secTitle} <span style="background:rgba(244,63,94,.1);border:1px solid rgba(244,63,94,.2);border-radius:4px;padding:1px 6px;font-size:9px;color:var(--lv)">${members.length}</span></div>`;
    html += members.map(e => {
      const ini = (e.name||'?').split(' ').map(n=>n[0]).join('').substring(0,2).toUpperCase();
      const leftDate = e.leftAt ? new Date(e.leftAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : '—';
      const joinDate = e.joiningDate ? new Date(e.joiningDate+'T00:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : null;
      const reason = reasonLabel[e.leftReason] || e.leftReason || (_enLeft?'Unknown':'अज्ञात');

      return `<div class="left-card">
        <div class="left-avatar">${ini}</div>
        <div style="flex:1;min-width:0">
          <div class="left-name">${escHtml(e.name||'—')}</div>
          <div class="left-meta">${escHtml(e.empId||'—')} · ${escHtml(e.mc||'—')} · ${escHtml(e.designation||'—')}</div>
          ${joinDate ? `<div class="left-meta">📅 Joined: ${joinDate}</div>` : ''}
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:4px">
            <span class="left-exit">🚪 ${L("टीम छोड़ी","Left")}: ${leftDate}</span>
            <span style="font-size:10px;color:var(--muted2)">${_enLeft?'Reason: ':'कारण: '}${escHtml(reason)}</span>
          </div>
        </div>
        ${e.restoration ? '<span>' + L('बहाल किया गया','Restored') + '</span>' : isAdmin() && !e._fromCache ? `<div style="display:flex;flex-direction:column;gap:5px;flex-shrink:0">
          <button data-restore-key="${escHtml(e._fbKey || e.id)}" data-restore-name="${escHtml(e.name||'')}" style="padding:6px 9px;font-size:11px;background:rgba(34,197,94,.1);border:1px solid rgba(34,197,94,.3);border-radius:7px;color:#22c55e;cursor:pointer;font-weight:700">↩️ ${_enLeft?'Restore':'वापस'}</button>
        </div>` : ''}
      </div>`;
    }).join('');
  });

  listEl.innerHTML = html;
  for (const button of listEl.querySelectorAll('[data-restore-key]')) {
    button.onclick = async () => {
      button.disabled = true;
      try { await restoreEmployee(button.dataset.restoreKey,button.dataset.restoreName); }
      finally { button.disabled = false; }
    };
  }
}

async function restoreEmployee(id, name){
  try {
    await window._fbCall('restoreArchivedEmployee',{key:id});
    toast(name + L(' वापस टीम में आ गए!',' is back on the team!'));
    await renderTeam();
    await renderLeftMembers();
  } catch (error) { toast(error.message); }
}

// ── Manager: delete ALL team members (OTP verified) ──
let _deleteAllInProgress = false;
let _deleteAllPending = null;

function _resolveManagerMobile(){
  const user=window._fbAuth?.currentUser;
  const phone=/^\+91([0-9]{10})$/.exec(user?.phoneNumber || '');
  return user?.uid===SESSION.authUid && phone ? phone[1] : '';
}

function _deleteAllOperationKey(fingerprint){return 'mp-team-removal:'+SESSION.authUid+':'+fingerprint;}
function _deleteAllPendingStorageKey(){return 'mp-team-removal-pending:'+SESSION.authUid;}
function _deleteAllOperationId(fingerprint){
  const key=_deleteAllOperationKey(fingerprint);
  try{const existing=localStorage.getItem(key);if(/^[a-f0-9]{32}$/.test(existing||''))return existing;}catch(e){}
  const bytes=new Uint8Array(16);crypto.getRandomValues(bytes);
  const id=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  try{localStorage.setItem(key,id);}catch(e){}
  return id;
}
function _saveDeleteAllPending(pending){try{localStorage.setItem(_deleteAllPendingStorageKey(),JSON.stringify({fingerprint:pending.fingerprint,memberCount:pending.memberCount,operation:pending.operation}));}catch(e){}}
function _restoreDeleteAllPending(){try{const saved=JSON.parse(localStorage.getItem(_deleteAllPendingStorageKey())||sessionStorage.getItem(_deleteAllPendingStorageKey())||'null');return saved&&/^[a-f0-9]{64}$/.test(saved.fingerprint||'')&&/^[a-f0-9]{32}$/.test(saved.operation||'')&&Number(saved.memberCount)>0?saved:null;}catch(e){return null;}}
function _clearDeleteAllPending(){try{localStorage.removeItem(_deleteAllPendingStorageKey());}catch(e){}try{sessionStorage.removeItem(_deleteAllPendingStorageKey());}catch(e){}}

function _deleteAllModal(title,message,actions=''){
  openModal('<div class="modal-handle"></div><div class="modal-title">'+escHtml(title)+'</div><div role="status" aria-live="polite" style="font-size:14px;color:var(--muted2);line-height:1.6;margin:12px 0">'+message+'</div>'+actions);
}
function _boundedDeleteAllCall(payload,timeoutMs=10000){
  let timer;
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Object.assign(Error('The request timed out. Check its status before retrying.'),{code:'client-timeout'})),timeoutMs);});
  return Promise.race([Promise.resolve().then(()=>window._fbCall('removeTeamMembers',payload)),timeout]).finally(()=>clearTimeout(timer));
}

async function startDeleteAllMembersFlow(){
  if(_deleteAllInProgress)return;
  if((SESSION.role!=='manager'&&!(typeof isMgr==='function'&&isMgr()))||!SESSION.authUid){toast(L('यह सुविधा केवल Manager के लिए है','Only the signed-in Manager can do this'));return;}
  _deleteAllInProgress=true;
  const trigger=document.querySelector('.team-btn-delete'),triggerHtml=trigger?.innerHTML,triggerDisabled=!!trigger?.disabled;
  if(trigger){trigger.disabled=true;trigger.setAttribute('aria-busy','true');trigger.textContent=L('टीम जाँची जा रही है…','Checking team…');}
  try{
    if(!_deleteAllPending)_deleteAllPending=_restoreDeleteAllPending();
    const pendingStatus=await _boundedDeleteAllCall({action:'status',...(_deleteAllPending?.operation?{operation:_deleteAllPending.operation}:{})},10000);
    if(_deleteAllPending && pendingStatus?.status==='not_found'){
      try{localStorage.removeItem(_deleteAllOperationKey(_deleteAllPending.fingerprint));}catch(e){}
      _deleteAllPending=null;_clearDeleteAllPending();
    }else if(_deleteAllPending && pendingStatus?.status==='complete'){
      await _completeDeleteAllRemoval(pendingStatus);return;
    }else if(!_deleteAllPending && pendingStatus?.status==='complete'){
      // A completed prior operation does not block a new, separately confirmed review.
    }else if(pendingStatus?.status && pendingStatus.status!=='not_found' && !(pendingStatus.status==='stale'&&!_deleteAllPending)){
      if(pendingStatus.operation){
        _deleteAllPending={fingerprint:pendingStatus.fingerprint||_deleteAllPending?.fingerprint||'',memberCount:Number(pendingStatus.memberCount)||0,operation:pendingStatus.operation};
        if(/^[a-f0-9]{64}$/.test(_deleteAllPending.fingerprint)&&_deleteAllPending.memberCount>0)_saveDeleteAllPending(_deleteAllPending);
      }
      _showDeleteAllStatus(pendingStatus);return;
    }
    const preview=await _boundedDeleteAllCall({action:'preview'},15000);
    const count=Number(preview?.memberCount)||0;
    if(!count){toast(L('हटाने के लिए सक्रिय सदस्य नहीं हैं','There are no active team members to remove'));return;}
    _deleteAllPending={fingerprint:preview.fingerprint,memberCount:count,operation:_deleteAllOperationId(preview.fingerprint)};
    _saveDeleteAllPending(_deleteAllPending);
    _deleteAllModal(L('टीम के सदस्य हटाएँ','Remove team members'),
      L('यह '+count+' सदस्यों को सक्रिय टीम roster से हटाएगा। ऐतिहासिक shifts, employee IDs और leave records सुरक्षित रहेंगे। पहले Manager phone OTP से फिर से verify किया जाएगा。','This will remove '+count+' members from the active team roster. Historical shifts, employee IDs and leave records will be preserved. Manager phone OTP re-verification is required.'),
      '<button type="button" class="submit-btn" id="confirmDeleteAllMembers" onclick="_confirmDeleteAllWithOtp()">'+L('समीक्षा करें और जारी रखें','Review and continue')+'</button><button type="button" class="cancel-btn" onclick="_cancelDeleteAllFlow()">'+L('रद्द करें','Cancel')+'</button>');
  }catch(error){console.error('[team removal preview]',error);toast(L('टीम की जाँच नहीं हो सकी। कनेक्शन जाँचकर फिर प्रयास करें।','Could not check the team. Check your connection and try again.'));}
  finally{_deleteAllInProgress=false;if(trigger?.isConnected){trigger.disabled=triggerDisabled;trigger.removeAttribute('aria-busy');trigger.innerHTML=triggerHtml;}}
}

function _cancelDeleteAllFlow(){if(_deleteAllInProgress)return;_deleteAllPending=null;_clearDeleteAllPending();closeModal();}

async function _refreshTeamAfterRemoval(){
  const refresh=Promise.allSettled([typeof renderTeam==='function'?renderTeam():Promise.resolve(),typeof renderLeftMembers==='function'?renderLeftMembers():Promise.resolve(),typeof refreshAll==='function'?refreshAll():Promise.resolve(),typeof renderSchedule==='function'?renderSchedule():Promise.resolve()]);
  let timer;
  try{await Promise.race([refresh,new Promise(resolve=>{timer=setTimeout(resolve,12000);})]);}catch(error){console.warn('[team removal refresh]',error);}finally{clearTimeout(timer);}
}

async function _completeDeleteAllRemoval(result){
  const operation=result?.operation||_deleteAllPending?.operation;
  if(!operation){_showDeleteAllStatus({status:'reconciliation_required',removedCount:result?.removedCount,memberCount:result?.memberCount});return false;}
  let verified;
  try{verified=await _boundedDeleteAllCall({action:'status',operation},12000);}catch(error){console.error('[team removal completion readback]',error);_showDeleteAllStatus({status:'processing',retryAvailable:false,removedCount:result?.removedCount,memberCount:result?.memberCount});return false;}
  if(verified?.status!=='complete'||Number(verified.memberCount)!==Number(verified.removedCount)){_showDeleteAllStatus(verified?.status?verified:{status:'reconciliation_required'});return false;}
  result=verified;
  const pending=_deleteAllPending;
  if(pending){try{localStorage.removeItem(_deleteAllOperationKey(pending.fingerprint));}catch(e){}}
  _deleteAllPending=null;_clearDeleteAllPending();closeModal();await _refreshTeamAfterRemoval();
  const count=Number(result?.removedCount)||0;toast(L(count+' सदस्य सक्रिय roster से हटाए गए। इतिहास सुरक्षित है।',count+' members were removed from the active roster. History was preserved.'));
}

function _restartDeleteAllReview(){if(_deleteAllInProgress)return;_deleteAllPending=null;_clearDeleteAllPending();closeModal();void startDeleteAllMembersFlow();}
function _deleteAllProgressMarkup(done,total){
  const safeTotal=Math.max(0,Math.floor(Number(total)||0)),safeDone=Math.max(0,Math.min(safeTotal,Math.floor(Number(done)||0)));
  if(!safeTotal)return '';
  return '<progress id="deleteAllProgressBar" max="'+safeTotal+'" value="'+safeDone+'" aria-label="'+L('सदस्य हटाने की प्रगति','Member removal progress')+'" style="display:block;width:100%;height:10px;margin:12px 0 5px;accent-color:var(--m1)"></progress><div id="deleteAllProgressLabel" style="font-size:12px;font-weight:750;color:var(--muted2)">'+L(safeDone+' / '+safeTotal+' सदस्य अपडेट','Updating '+safeDone+' of '+safeTotal+' members')+'</div>';
}
function _updateDeleteAllProgress(status){
  const bar=document.getElementById('deleteAllProgressBar'),label=document.getElementById('deleteAllProgressLabel');
  if(!bar&&!label)return;
  const total=Math.max(0,Math.floor(Number(status?.memberCount)||Number(bar?.max)||0)),done=Math.max(0,Math.min(total,Math.floor(Number(status?.removedCount)||0)));
  if(bar&&total){bar.max=total;bar.value=done;bar.setAttribute('aria-valuenow',String(done));}
  if(label)label.textContent=L(done+' / '+total+' सदस्य अपडेट','Updating '+done+' of '+total+' members');
}
function _showDeleteAllStatus(status){
  if(status?.status==='complete'){void _completeDeleteAllRemoval(status);return;}
  const busy=status?.status==='processing'&&!status.retryAvailable,stale=status?.status==='stale',changed=Number(status?.removedCount)||0;
  const title=busy?L('सदस्य हटाए जा रहे हैं','Removal is processing'):L('हटाने की स्थिति','Removal status');
  const text=busy?L('सर्वर सुरक्षित रूप से काम कर रहा है। कृपया कुछ क्षण बाद स्थिति जाँचें।','The server is processing safely. Check status again shortly.'):
    stale?L(changed+' सदस्य पहले ही सक्रिय roster से हटाए गए; बाकी नहीं बदले। नई roster जाँच से पहले कुछ भी फिर से नहीं हटेगा।',changed+' members were already removed from the active roster; the remaining records were not changed. Review the roster before starting again.'):
    L(changed+' सदस्यों की पुष्टि हो चुकी है। स्थिति जाँचें या उसी सुरक्षित operation को retry करें।',changed+' member updates are confirmed. Check status or retry the same safe operation.');
  const actions='<button type="button" class="submit-btn" onclick="_checkDeleteAllRemovalStatus()">'+L('स्थिति जाँचें','Check status')+'</button>'+
    (status?.retryAvailable?'<button type="button" class="submit-btn" onclick="_confirmDeleteAllWithOtp()">'+L('OTP verify करके इसी operation को retry करें','Verify OTP and retry this operation')+'</button>':'')+
    (stale?'<button type="button" class="submit-btn" onclick="_restartDeleteAllReview()">'+L('Roster की नई जाँच','Review roster again')+'</button>':'')+
    '<button type="button" class="cancel-btn" onclick="closeModal()">'+L('बंद करें','Close')+'</button>';
  _deleteAllModal(title,text+_deleteAllProgressMarkup(status?.removedCount,status?.memberCount),actions);
}

async function _checkDeleteAllRemovalStatus(){
  const pending=_deleteAllPending;if(!pending||_deleteAllInProgress)return;
  _deleteAllInProgress=true;
  try{const status=await _boundedDeleteAllCall({action:'status',operation:pending.operation},10000);_showDeleteAllStatus(status);}
  catch(error){console.error('[team removal status]',error);_deleteAllModal(L('स्थिति उपलब्ध नहीं','Status unavailable'),L('कनेक्शन विफल हुआ। डेटा बदलने की पुष्टि नहीं हुई है। फिर से स्थिति जाँचें।','The connection failed. No data change has been confirmed. Check the status again.'));
  }finally{_deleteAllInProgress=false;}
}

async function _confirmDeleteAllWithOtp(){
  const pending=_deleteAllPending;if(!pending||_deleteAllInProgress)return;
  _deleteAllInProgress=true;
  let stopStatusPolling=false,pollTimer=null,pollRunning=false;
  const button=document.getElementById('confirmDeleteAllMembers');if(button){button.disabled=true;button.textContent=L('जाँच और सुरक्षित processing जारी है…','Verifying and processing safely…');}
  try{
    const mobile=_resolveManagerMobile();
    if(!/^\d{10}$/.test(mobile))throw Error(L('Manager profile में verified mobile number उपलब्ध नहीं है।','A verified mobile number is not available in the Manager profile.'));
    closeModal();
    const verified=await window._openQuickPhoneReauth?.(mobile);
    if(!verified)throw Error(L('Phone verification पूरी नहीं हुई। कोई बदलाव नहीं किया गया।','Phone verification was not completed. No change was made.'));
    _deleteAllModal(L('सदस्य सुरक्षित रूप से हटाए जा रहे हैं','Removing members safely'),L('OTP सत्यापित है। सक्रिय roster अपडेट हो रहा है; historical shifts और balances सुरक्षित रहेंगे।','OTP is verified. Updating the active roster; historical shifts and balances remain preserved.')+_deleteAllProgressMarkup(0,pending.memberCount));
    const pollStatus=async()=>{
      if(stopStatusPolling||pollRunning)return;
      pollRunning=true;
      try{
        const status=await _boundedDeleteAllCall({action:'status',operation:pending.operation},8000);
        _updateDeleteAllProgress(status);
        if(!stopStatusPolling&&(status?.status==='processing'||status?.status==='not_found'))pollTimer=setTimeout(pollStatus,3000);
      }catch(error){if(!stopStatusPolling)pollTimer=setTimeout(pollStatus,5000);}
      finally{pollRunning=false;}
    };
    pollTimer=setTimeout(pollStatus,2000);
    let result;
    try{result=await _boundedDeleteAllCall({action:'execute',operation:pending.operation,fingerprint:pending.fingerprint},25000);}
    catch(error){
      if(error?.code==='functions/failed-precondition'&&/team changed|roster changed/i.test(error.message||''))throw error;
      const status=await _boundedDeleteAllCall({action:'status',operation:pending.operation},10000).catch(()=>null);
      if(status?.status==='complete'){result=status;}
      else{_showDeleteAllStatus(status||{status:'processing',retryAvailable:false});return;}
    }
    if(result?.status==='complete')await _completeDeleteAllRemoval(result);
    else _showDeleteAllStatus(result||{status:'processing',retryAvailable:false});
  }catch(error){
    console.error('[team removal]',error);
    const status=await _boundedDeleteAllCall({action:'status',operation:pending.operation},10000).catch(()=>null);
    if(status?.status==='complete'){await _completeDeleteAllRemoval(status);return;}
    if(status&&status.status!=='not_found'){_showDeleteAllStatus(status);return;}
    _deleteAllModal(L('सदस्य नहीं हटाए गए','Members were not removed'),escHtml(String(error?.message||error)),'<button type="button" class="cancel-btn" onclick="closeModal()">'+L('बंद करें','Close')+'</button>');
  }finally{stopStatusPolling=true;clearTimeout(pollTimer);_deleteAllInProgress=false;}
}

/** Normalize Excel header cell for matching */
function _normHeaderCell(h){
  return String(h||'').toLowerCase().trim()
    .replace(/[₹$]/g,'')
    .replace(/\(.*?\)/g,'')
    .replace(/[_\.\/\-]+/g,' ')
    .replace(/\s+/g,' ')
    .trim();
}
/**
 * Map spreadsheet headers → column indexes.
 * Supports: Emp ID, Employee Code, Mobile, Machine, Salary (₹/month), etc.
 */
function _mapExcelColumns(headerRow){
  const header = (headerRow||[]).map(_normHeaderCell);
  const aliases = {
    name:        ['name','naam','employee name','emp name','full name','worker name'],
    code:        ['emp id','empid','emp code','employee code','employee id','e code','ecode','code','id','emp no','emp number','employee no','e. code','emp. code'],
    mobile:      ['mobile','mobile no','mobile number','phone','phone no','phone number','contact','contact no','मोबाइल','mobile no.'],
    designation: ['designation','desig','role','position','post','पद'],
    machine:     ['machine','mc','machine name','section machine','मशीन'],
    section:     ['department','dept','section','sec','department section','dept section','सेक्शन','विभाग','area','unit'],
    responsibility: ['responsibility','responsibilities','duty','job'],
    doj:         ['joining date','joining','date of joining','doj','join date'],
    dob:         ['date of birth','dob','birth date','d.o.b','birthdate'],
    woff:        ['weekly off','weekly off day','woff','week off','off day','w off','weeklyoff'],
    salary:      ['salary','monthly salary','basic salary','ctc','gross','net pay','wage','pay','वेतन','sal','salary (₹/month)','salary (rs/month)'],
  };
  const colMap = {};
  Object.entries(aliases).forEach(([key, list])=>{
    let idx = -1;
    // Pass 1: exact match any column
    for(const a of list){
      idx = header.findIndex(h => h === a);
      if(idx >= 0) break;
    }
    // Pass 2: header contains alias OR alias contains header (any column position)
    if(idx < 0){
      for(const a of list){
        idx = header.findIndex(h => h && (h.includes(a) || (a.length>=3 && a.includes(h))));
        if(idx >= 0) break;
      }
    }
    // Pass 3: fuzzy tokens
    if(idx < 0 && key === 'code'){
      idx = header.findIndex(h => /emp/.test(h) && /(id|code|no|number)/.test(h));
    }
    if(idx < 0 && key === 'section'){
      idx = header.findIndex(h => /section|sec\b|dept|department|area|unit|सेक्शन/.test(h));
    }
    if(idx < 0 && key === 'mobile'){
      idx = header.findIndex(h => /mobile|phone|contact|whatsapp|मोबाइल/.test(h));
    }
    colMap[key] = idx;
  });
  return { header, colMap };
}

// ════════════════════════════════════════



// ═══════════════════════════════════════════════════════════
// PHONE TRANSFER REQUESTS — already-registered mobile flow
// kinds: manager_with_team | manager_solo | member_other_team | member_same_team
// RULE: manager_with_team MUST pick a successor (another team mobile) before leaving.
// ═══════════════════════════════════════════════════════════

function _teamMembersUnderManager(mgrPhone){
  const key = _normMobileKey(mgrPhone||'');
  const all = (_cache && _cache.employees) || [];
  return all.filter(function(e){
    if(!e || e.status==='resigned' || e.status==='left' || e.status==='removed') return false;
    return _normMobileKey(e.managerId||'') === key;
  });
}

function _isManagerWithTeamNow(){
  try{
    if(typeof isMgr==='function' && !isMgr()) return false;
    const myKey = _normMobileKey(SESSION.mobile||SESSION.uid||'');
    if(!myKey) return false;
    const members = _teamMembersUnderManager(myKey).filter(function(e){
      return _normMobileKey(e.phone||e.mobile||'') !== myKey;
    });
    return members.length > 0;
  }catch(e){ return false; }
}

function openPhoneTransferModal(opts){
  opts = opts || {};
  const clash = opts.clash || {};
  const emp = clash.emp || {};
  const kind = clash.kind || (clash.isManager ? 'manager_solo' : 'member_other_team');
  const phone = opts.phone || emp.phone || '';
  const nm = emp.name || emp.empId || phone;
  const title = (typeof L==='function'?L('📱 नंबर पहले से registered','📱 Number already registered'):'📱 Number already registered');
  let body = '';
  let canRequest = true;
  if(kind === 'manager_with_team'){
    body = (typeof L==='function'?L(
      nm+' पहले से Manager है और उनके पास team है। सीधे add नहीं हो सकता। Request भेज सकते हैं। वे accept करने से पहले अपनी team में किसी दूसरे mobile को नया Manager बनाना अनिवार्य है — उसके बाद वे आपकी team में member के रूप में join करेंगे। पुरानी तारीखों के shifts केवल उनको और आपको दिखेंगे।',
      nm+' is already a Manager with a team. They cannot be added directly. You can send a request. Before they accept, they must transfer the Manager role to another mobile number on their team — then they join yours as a member. Old-date shifts stay visible only to them and you.'
    ):'');
  } else if(kind === 'manager_solo'){
    body = (typeof L==='function'?L(
      nm+' Manager account है (individual)। Request accept करने पर उनका पुराना manager account हटेगा और वे आपकी team में member बनेंगे। पुराने shifts transfer होंगे।',
      nm+' has a Manager (individual) account. On accept their manager account is closed and they join your team as a member. Old shifts transfer with them.'
    ):'');
  } else if(kind === 'member_other_team'){
    body = (typeof L==='function'?L(
      nm+' पहले से किसी दूसरी team में member हैं। Request accept करने पर वे पुरानी team छोड़कर आपकी team join करेंगे। पुराने shifts उनके साथ रहेंगे (केवल वे + आप देख सकेंगे)।',
      nm+' is already a member of another team. On accept they leave that team and join yours. Old shifts stay with them (visible only to them + you).'
    ):'');
  } else if(kind === 'member_same_team'){
    body = (typeof L==='function'?L('यह नंबर पहले से आपकी team में है।','This number is already on your team.'):'Already on your team.');
    canRequest = false;
  } else {
    body = (typeof L==='function'?L('यह मोबाइल नंबर पहले से app में registered है।','This mobile is already registered in the app.'):'Already registered.');
  }
  const esc = (typeof escHtml==='function'?escHtml:function(s){return String(s||'').replace(/</g,'&lt;');});
  const html = '<div class="modal-handle"></div>'
    + '<div class="modal-title">'+title+'</div>'
    + '<div style="font-size:13px;color:var(--text);line-height:1.55;margin:8px 0 14px">'+body+'</div>'
    + '<div style="font-size:12px;color:var(--muted2);margin-bottom:12px">📱 '+esc(String(phone))+' · <b>'+esc(String(nm))+'</b></div>'
    + (canRequest
      ? '<button type="button" class="submit-btn" id="mpSendTransferBtn">'+(typeof L==='function'?L('📨 Transfer request भेजें','📨 Send transfer request'):'Send transfer request')+'</button>'
      : '')
    + '<button type="button" class="cancel-btn" onclick="closeModal()">'+(typeof L==='function'?L('ठीक है','OK'):'OK')+'</button>';
  try{ openModal(html); }catch(e){ toast(body); }
  try{
    const btn = document.getElementById('mpSendTransferBtn');
    if(btn){
      btn.onclick = function(){
        sendTeamTransferRequest({phone:String(phone), kind:kind, targetEmpId:emp.id||null, targetName:nm});
      };
    }
  }catch(e){}
}

async function sendTeamTransferRequest(payload){
  try{
    if(!payload||!payload.phone){ toast(typeof L==='function'?L('❌ Phone missing','❌ Phone missing'):'Phone missing'); return; }
    const phone = _normMobileKey(payload.phone);
    const fromMgr = _normMobileKey(SESSION.mobile||'');
    if(!fromMgr){ toast(typeof L==='function'?L('❌ Manager login required','❌ Manager login required'):'Manager login required'); return; }
    await window._fbCall('createVerifiedTeamTransfer',{phone});
    try{ if(typeof renderTeamPendingTransfers==='function') await renderTeamPendingTransfers(); }catch(e){}
    try{ if(typeof renderTeam==='function') renderTeam(); }catch(e){}
    try{
      if(payload.targetEmpId){
        await fbPush('userNotifications/'+payload.targetEmpId, {
          title: (typeof L==='function'?L('Team transfer request','Team transfer request'):'Team transfer request'),
          body: (typeof L==='function'?L((SESSION.name||'Manager')+' ने आपको अपनी team में join करने का request भेजा है।','A manager invited you to join their team.'):'Team invite'),
          type: 'team_transfer',
          read: false,
          at: new Date().toISOString()
        });
      }
      // Also notify by mobileUsers path
      await fbPush('userNotifications/'+phone, {
        title: (typeof L==='function'?L('Team transfer request','Team transfer request'):'Team transfer request'),
        body: (typeof L==='function'?L((SESSION.name||'Manager')+' invited you to their team.','A manager invited you to their team.'):'Team invite'),
        type: 'team_transfer',
        read: false,
        at: new Date().toISOString()
      });
    }catch(e){}
    try{ closeModal(); }catch(e){}
    toast(typeof L==='function'?L('✅ Request भेज दी — accept करने पर team transfer होगा','✅ Request sent — transfer completes when they accept'):'Request sent');
  }catch(e){
    console.warn('[transfer req]', e);
    toast(L('❌ ','❌ ')+(e&&e.message||e));
  }
}

/** Entry: accept transfer. If current user still leads a team, force successor handoff first. */
async function acceptTeamTransferRequest(reqKey, req){
  try{
    if(!reqKey||!req) return;
    const kind = req.kind || '';
    const hasTeam = (kind === 'manager_with_team') || _isManagerWithTeamNow() || !!req.requiresSuccessor;
    if(hasTeam){
      // Only force successor picker when at least one OTHER member has a valid 10-digit mobile
      openTransferAcceptSuccessorModal(reqKey, req);
      return;
    }
    // Solo manager / no other members → join directly
    await _finalizeJoinAsMemberAfterTransfer(reqKey, req, null);
  }catch(e){
    console.warn('[accept transfer]', e);
    toast(L('❌ ','❌ ')+(e&&e.message||e));
  }
}

/** Mandatory UI: pick who leads the old team before this manager can leave. */
function openTransferAcceptSuccessorModal(reqKey, req){
  const myKey = _normMobileKey(SESSION.mobile||SESSION.uid||'');
  const ranked = (typeof _rankManagerSuccessors==='function')
    ? _rankManagerSuccessors()
    : _teamMembersUnderManager(myKey).map(function(e){
        const ph = _normMobileKey(e.phone||e.mobile||'');
        return { emp:e, phone:ph, eligible: ph.length===10, score: ph.length===10?50:0 };
      }).sort(function(a,b){ return b.score-a.score; });
  const eligible = ranked.filter(function(r){ return r.eligible && r.phone !== myKey; });
  const esc = (typeof escHtml==='function'?escHtml:function(s){return String(s||'').replace(/</g,'&lt;');});
  const fromName = (req && (req.fromManagerName||req.fromManagerId)) || 'Manager';

  if (!eligible.length) {
    toast(L('पहले सीधे रिपोर्ट करने वाले कर्मचारी का खाता सत्यापित करें।','Verify an account for a direct report before choosing a successor.'));
    return;
  }

  const opts = eligible.map(function(r){
    const e = r.emp;
    const lab = esc((e.name||'')+' · '+(r.phone||'')+(e.empId?(' · '+e.empId):''));
    return '<option value="'+esc(e.id)+'">'+lab+'</option>';
  }).join('');

  openModal('<div class="modal-handle"></div>'
    +'<div class="modal-title">'+(typeof L==='function'?L('🏅 नया Manager चुनें (अनिवार्य)','🏅 Choose new Manager (required)'):'Choose new Manager')+'</div>'
    +'<div style="font-size:13px;line-height:1.55;color:var(--text);margin:8px 0 12px">'
    +(typeof L==='function'?L(
      fromName+' की team में join करने से पहले आपको अपनी वर्तमान team का Manager role किसी दूसरे member (mobile) को देना अनिवार्य है। Accept के बाद आप उनकी team में member बनेंगे; पुरानी team नए Manager के अधीन रहेगी।',
      'Before joining '+fromName+'’s team, you must transfer your Manager role to another member (mobile) on your current team. After accept you join as a member; your old team continues under the new Manager.'
    ):'')
    +'</div>'
    +'<label style="font-size:11px;font-weight:800;color:var(--muted2)">'+(typeof L==='function'?L('नया Manager (team member)','New Manager (team member)') : 'New Manager')+'</label>'
    +'<select class="inp-field" id="xferSuccessorSel" style="width:100%;margin:8px 0 14px">'+opts+'</select>'
    +'<button type="button" class="submit-btn" id="xferAcceptWithSuccBtn">'+(typeof L==='function'?L('✅ Handoff करें और join करें','✅ Handoff & join'):'Handoff & join')+'</button>'
    +'<button type="button" class="cancel-btn" onclick="rejectTeamTransferRequest(\''+String(reqKey).replace(/'/g,"\\'")+'\');closeModal()">'+(typeof L==='function'?L('अस्वीकार','Decline'):'Decline')+'</button>');

  try{
    const btn = document.getElementById('xferAcceptWithSuccBtn');
    if(btn){
      btn.onclick = function(){
        try{
          const sel = document.getElementById('xferSuccessorSel');
          const succId = sel && sel.value;
          if(!succId){ toast(typeof L==='function'?L('⚠️ Successor चुनें','⚠️ Select a successor'):'Select successor'); return; }
          if(typeof confirmTransferAcceptWithSuccessor!=='function'){
            toast(L('❌ स्वीकार हैंडलर अनुपलब्ध — ऐप रीफ़्रेश करें','❌ Accept handler missing — refresh app')); return;
          }
          btn.disabled = true; btn.textContent = '⏳…';
          Promise.resolve(confirmTransferAcceptWithSuccessor(reqKey, req, succId)).catch(function(err){
            toast(L('❌ ','❌ ')+(err&&err.message||err));
            try{ btn.disabled=false; }catch(e){}
          });
        }catch(err){ toast(L('❌ ','❌ ')+(err&&err.message||err)); }
      };
    }
  }catch(e){}
}

/** Handoff old team to successor, then join requesting manager as member. */

/** Accept join request when no successor is required — move remaining members under new manager, then join. */
async function confirmTransferAcceptWithoutSuccessor(reqKey){
  await _finalizeJoinAsMemberAfterTransfer(reqKey);
}

async function confirmTransferAcceptWithSuccessor(reqKey, req, successorId){
  await _finalizeJoinAsMemberAfterTransfer(reqKey, req, {successorId});
}

async function _finalizeJoinAsMemberAfterTransfer(reqKey, req, handoff){
  try {
    if (!await _ensureWriteAuth()) return;
    await window._fbCall('acceptVerifiedTeamTransfer',{key:reqKey,successorId:handoff?.successorId || null});
    await window._fbCall('syncMyClaims');
    await window._fbAuth.currentUser.getIdToken(true);
    await launchVerifiedRosterSession(_normMobileKey(window._fbAuth.currentUser.phoneNumber));
    closeModal();
    toast(L('टीम स्थानांतरण पूरा हुआ','Team transfer completed'));
  } catch (error) { toast(error.message); }
}

async function rejectTeamTransferRequest(reqKey){
  try{
    await fbUpdate('teamTransferRequests/'+reqKey, { status:'rejected', rejectedAt: new Date().toISOString() });
    toast(typeof L==='function'?L('Request अस्वीकार','Request declined'):'Declined');
  }catch(e){ toast(L('❌ ','❌ ')+(e&&e.message||e)); }
}

/** Incoming pending: requests targeting my mobile (person being added) */
async function loadMyPendingTeamTransfers(){
  try{
    const phone = _normMobileKey(SESSION.mobile||SESSION.uid||'');
    if(!phone) return [];
    const all = await fbGet('teamTransferRequests') || {};
    const list = [];
    Object.keys(all).forEach(function(k){
      const r = all[k];
      if(!r || r.status!=='pending') return;
      if(_normMobileKey(r.phone||'')!==phone) return;
      list.push(Object.assign({ _key:k, _direction:'incoming' }, r));
    });
    return list;
  }catch(e){ return []; }
}

/** Outgoing pending: requests I (manager) sent to add someone */
async function loadMyOutgoingTeamTransfers(){
  try{
    const me = _normMobileKey(SESSION.mobile||SESSION.uid||'');
    if(!me) return [];
    const all = await fbGet('teamTransferRequests') || {};
    const list = [];
    Object.keys(all).forEach(function(k){
      const r = all[k];
      if(!r || r.status!=='pending') return;
      if(_normMobileKey(r.fromManagerId||'')!==me) return;
      list.push(Object.assign({ _key:k, _direction:'outgoing' }, r));
    });
    return list;
  }catch(e){ return []; }
}

/** All pending relevant to me (incoming + outgoing) for Team page tracking */
async function loadTeamPageTransferRequests(){
  try{
    const [inc, out] = await Promise.all([
      loadMyPendingTeamTransfers(),
      loadMyOutgoingTeamTransfers()
    ]);
    // de-dupe by key
    const map = {};
    (inc||[]).concat(out||[]).forEach(function(r){ if(r && r._key) map[r._key] = r; });
    return Object.keys(map).map(function(k){ return map[k]; })
      .sort(function(a,b){ return String(b.createdAt||'').localeCompare(String(a.createdAt||'')); });
  }catch(e){ return []; }
}

async function cancelTeamTransferRequest(reqKey){
  try{
    if(!reqKey) return;
    const ok = await (typeof confirmModal==='function'
      ? confirmModal(
          (typeof L==='function'?L('Request रद्द?','Cancel request?'):'Cancel request?'),
          (typeof L==='function'?L('यह transfer request cancel हो जाएगी।','This transfer request will be cancelled.'):'Cancel this request?'),
          (typeof L==='function'?L('हाँ, Cancel','Yes, Cancel'):'Yes, Cancel'),
          (typeof L==='function'?L('वापस','Back'):'Back')
        )
      : confirm('Cancel this transfer request?'));
    if(!ok) return;
    await fbUpdate('teamTransferRequests/'+reqKey, {
      status: 'cancelled',
      cancelledAt: new Date().toISOString(),
      cancelledBy: _normMobileKey(SESSION.mobile||'')
    });
    toast(typeof L==='function'?L('✅ Request cancel हो गई','✅ Request cancelled'):'Request cancelled');
    try{ if(typeof renderTeamPendingTransfers==='function') await renderTeamPendingTransfers(); }catch(e){}
    try{ if(typeof renderPendingTeamTransferBanner==='function') await renderPendingTeamTransferBanner(); }catch(e){}
    try{ if(typeof renderTeam==='function') renderTeam(); }catch(e){}
  }catch(e){
    toast(L('❌ ','❌ ')+(e&&e.message||e));
  }
}

async function renderPendingTeamTransferBanner(){
  const host = document.getElementById('homeTransferBanner') || document.getElementById('homeNotice');
  if(!host) return;
  try{
    const list = await loadMyPendingTeamTransfers();
    if(!list.length){
      if(host.id==='homeTransferBanner') host.innerHTML='';
      return;
    }
    const esc = (typeof escHtml==='function'?escHtml:function(s){return String(s||'');});
    host.innerHTML = list.map(function(r){
      const needSucc = r.kind==='manager_with_team' || r.requiresSuccessor || (typeof _isManagerWithTeamNow==='function' && _isManagerWithTeamNow());
      return '<div style="margin:10px 0;padding:12px 14px;border-radius:12px;border:1px solid rgba(168,85,247,.45);background:rgba(168,85,247,.12)">'
        +'<div style="font-size:13px;font-weight:800;color:#c084fc;margin-bottom:6px">'+(typeof L==='function'?L('📨 Team join request','📨 Team join request'):'Team join request')+'</div>'
        +'<div style="font-size:12px;color:var(--text);line-height:1.45;margin-bottom:10px">'
        +esc(r.fromManagerName||r.fromManagerId||'Manager')
        +' '+(typeof L==='function'?L('आपको अपनी team में member के रूप में invite कर रहे हैं।','invites you to join their team as a member.') :'invites you.')
        +(needSucc ? ('<br><span style="color:#fbbf24">'+(typeof L==='function'?L('Accept पर: team में mobile वाले सदस्य हों तो नया Manager चुनें; नहीं तो बाकी members नए Manager के नीचे चले जाएंगे।','On Accept: if a team member has a mobile you pick a new Manager; otherwise remaining members move under the inviting Manager.'):'')+'</span>') : '')
        +'</div>'
        +'<div style="display:flex;gap:8px;flex-wrap:wrap">'
        +'<button type="button" class="submit-btn" style="flex:1;min-width:120px;padding:10px" onclick=\'acceptTeamTransferRequest('+JSON.stringify(r._key)+','+JSON.stringify({kind:r.kind,phone:r.phone,fromManagerId:r.fromManagerId,fromManagerName:r.fromManagerName,requiresSuccessor:r.requiresSuccessor})+')\'>'
        +(typeof L==='function'?L('समीक्षा / Accept','Review / Accept'):'Review / Accept')+'</button>'
        +'<button type="button" class="cancel-btn" style="flex:1;min-width:100px;padding:10px" onclick="rejectTeamTransferRequest(\''+String(r._key).replace(/'/g,"\\'")+'\')">'
        +(typeof L==='function'?L('अस्वीकार','Decline'):'Decline')+'</button>'
        +'</div></div>';
    }).join('');
  }catch(e){ console.warn('[transfer banner]', e); }
}

/** Team page: show pending transfers for BOTH sides (requester + person being added) */
async function renderTeamPendingTransfers(){
  try{
    let host = document.getElementById('teamPendingTransfers');
    if(!host){
      // Insert above Left Members or after teamList
      const left = document.getElementById('leftMembersSection');
      const teamList = document.getElementById('teamList');
      host = document.createElement('div');
      host.id = 'teamPendingTransfers';
      host.style.cssText = 'margin:12px 0 8px';
      if(left && left.parentNode) left.parentNode.insertBefore(host, left);
      else if(teamList && teamList.parentNode) teamList.parentNode.appendChild(host);
      else return;
    }
    const list = await loadTeamPageTransferRequests();
    if(!list.length){
      host.innerHTML = '';
      host.style.display = 'none';
      return;
    }
    host.style.display = 'block';
    const esc = (typeof escHtml==='function'?escHtml:function(s){return String(s||'').replace(/</g,'&lt;');});
    const me = _normMobileKey(SESSION.mobile||'');
    const cards = list.map(function(r){
      const isOut = r._direction==='outgoing' || _normMobileKey(r.fromManagerId||'')===me;
      const isIn = r._direction==='incoming' || _normMobileKey(r.phone||'')===me;
      const statusLbl = (typeof L==='function'?L('Pending — approval wait','Pending — waiting approval'):'Pending — waiting approval');
      const when = r.createdAt ? (function(){
        try{ return new Date(r.createdAt).toLocaleString(typeof mpLocale==='function'?mpLocale():'en-IN',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}); }catch(e){ return String(r.createdAt).slice(0,16); }
      })() : '';
      let title, body, actions='';
      if(isOut && !isIn){
        title = (typeof L==='function'?L('⏳ Add request भेजा गया','⏳ Add request sent'):'Add request sent');
        body = (typeof L==='function'?L(
          'आपने <b>'+esc(r.targetName||r.phone)+'</b> (+91 '+esc(r.phone)+') को team में add करने का request भेजा है। वे Accept करें तब join होगा।',
          'You requested to add <b>'+esc(r.targetName||r.phone)+'</b> (+91 '+esc(r.phone)+') to your team. They must Accept before joining.'
        ):'');
        actions = '<button type="button" class="cancel-btn" style="flex:1;min-width:110px;padding:10px;font-size:12px" onclick="cancelTeamTransferRequest(\''+String(r._key).replace(/'/g,"\\'")+'\')">'
          +(typeof L==='function'?L('Request Cancel','Cancel request'):'Cancel request')+'</button>';
      } else if(isIn){
        title = (typeof L==='function'?L('📨 Team join request','📨 Team join request'):'Team join request');
        body = esc(r.fromManagerName||r.fromManagerId||'Manager')
          +' '+(typeof L==='function'?L('आपको अपनी team में invite कर रहे हैं।','invites you to their team.'):'invites you.');
        if(r.kind==='manager_with_team' || r.requiresSuccessor){
          body += '<br><b style="color:#fbbf24">'+(typeof L==='function'?L('Accept से पहले नया Manager चुनना जरूरी।','Appoint a new Manager before Accept.'):'Successor required')+'</b>';
        }
        actions = '<button type="button" class="submit-btn" style="flex:1;min-width:110px;padding:10px;font-size:12px" onclick=\'acceptTeamTransferRequest('+JSON.stringify(r._key)+','+JSON.stringify({kind:r.kind,phone:r.phone,fromManagerId:r.fromManagerId,fromManagerName:r.fromManagerName,requiresSuccessor:r.requiresSuccessor})+')\'>'
          +(typeof L==='function'?L('समीक्षा / Accept','Review / Accept'):'Review / Accept')+'</button>'
          +'<button type="button" class="cancel-btn" style="flex:1;min-width:100px;padding:10px;font-size:12px" onclick="rejectTeamTransferRequest(\''+String(r._key).replace(/'/g,"\\'")+'\')">'
          +(typeof L==='function'?L('अस्वीकार','Decline'):'Decline')+'</button>';
      } else {
        title = statusLbl;
        body = esc(r.targetName||r.phone)+' · '+esc(r.fromManagerName||'');
      }
      return '<div style="margin:0 0 10px;padding:12px 14px;border-radius:12px;border:1px solid rgba(249,115,22,.4);background:rgba(249,115,22,.08)">'
        +'<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">'
        +'<div style="font-size:13px;font-weight:800;color:#fb923c">'+title+'</div>'
        +'<span style="font-size:10px;font-weight:700;padding:3px 8px;border-radius:999px;background:rgba(251,146,60,.2);color:#fdba74">'+statusLbl+'</span>'
        +'</div>'
        +'<div style="font-size:12px;color:var(--text);line-height:1.45;margin-bottom:8px">'+body+'</div>'
        +(when?('<div style="font-size:10px;color:var(--muted2);margin-bottom:8px">'+when+'</div>'):'')
        +(actions?('<div style="display:flex;gap:8px;flex-wrap:wrap">'+actions+'</div>'):'')
        +'</div>';
    }).join('');
    host.innerHTML = '<div style="font-size:12px;font-weight:800;color:var(--muted2);letter-spacing:.4px;margin:4px 2px 8px">'
      +(typeof L==='function'?L('PENDING TRANSFERS / ADD REQUESTS','PENDING TRANSFERS / ADD REQUESTS'):'PENDING TRANSFERS / ADD REQUESTS')
      +' · '+list.length+'</div>'+cards;
  }catch(e){ console.warn('[team pending transfers]', e); }
}

window.openPhoneTransferModal = openPhoneTransferModal;
window.loadMyPendingTeamTransfers = loadMyPendingTeamTransfers;
window.loadMyOutgoingTeamTransfers = loadMyOutgoingTeamTransfers;
window.loadTeamPageTransferRequests = loadTeamPageTransferRequests;
window.renderTeamPendingTransfers = renderTeamPendingTransfers;
window.cancelTeamTransferRequest = cancelTeamTransferRequest;
window.renderPendingTeamTransferBanner = renderPendingTeamTransferBanner;
window.sendTeamTransferRequest = sendTeamTransferRequest;
window.acceptTeamTransferRequest = acceptTeamTransferRequest;
window.confirmTransferAcceptWithoutSuccessor = confirmTransferAcceptWithoutSuccessor;
window.openTransferAcceptSuccessorModal = openTransferAcceptSuccessorModal;
window.confirmTransferAcceptWithSuccessor = confirmTransferAcceptWithSuccessor;
window.rejectTeamTransferRequest = rejectTeamTransferRequest;
window.loadMyPendingTeamTransfers = loadMyPendingTeamTransfers;
window.renderPendingTeamTransferBanner = renderPendingTeamTransferBanner;
window._isManagerWithTeamNow = _isManagerWithTeamNow;



/** Admin: options for manager dropdown (mobileUsers + employee managers) */
function _adminManagerOptionsHtml(){
  try{
    const seen = new Set();
    const opts = [];
    const push = (phone, label)=>{
      const k = (typeof _normMobileKey==='function'?_normMobileKey(phone):String(phone||'').replace(/\D/g,'').slice(-10));
      if(!k || k.length!==10 || seen.has(k)) return;
      seen.add(k);
      const nm = String(label||k).replace(/</g,'');
      opts.push('<option value="'+k+'">'+nm+' · '+k+'</option>');
    };
    const mu = (_cache && _cache.mobileUsers) || {};
    Object.entries(mu).forEach(([k,u])=>{
      if(!u) return;
      if(String(u.role||'').toLowerCase()!=='manager') return;
      if(String(u.status||'').toLowerCase()==='removed' || String(u.status||'').toLowerCase()==='revoked') return;
      const ph = (typeof _normMobileKey==='function'?_normMobileKey(u.mobile||u.phone||k):String(u.mobile||u.phone||k).replace(/\D/g,'').slice(-10));
      const label = (u.name||u.displayName||'') + (u.company?(' · '+u.company):'');
      push(ph, label || ph);
    });
    const emps = (_cache && _cache.employees) || [];
    emps.forEach(e=>{
      if(!e) return;
      const al = String(e.accessLevel||e.role||'').toLowerCase();
      if(al!=='manager' && !e.isTeamManager) return;
      if(String(e.status||'')==='resigned' || String(e.status||'')==='left' || String(e.status||'')==='left_team') return;
      push(e.phone||e.mobile||e.managerId, (e.name||'')+(e.company||e.companyLabel?(' · '+(e.company||e.companyLabel)):''));
    });
    if(!opts.length) return '<option value="" disabled>'+L('कोई Manager नहीं — पहले Add Manager करें','No managers — use Add Manager first')+'</option>';
    return opts.join('');
  }catch(e){
    return '<option value="">—</option>';
  }
}

/** Admin: form to pre-create a Manager (OTP login → Manager, no registration) */
function openAddManagerForm(){
  if(typeof isAdmin!=='function' || !isAdmin()){
    toast(L('❌ केवल व्यवस्थापक','❌ Admin only'));
    return;
  }
  openModal(`<div class="modal-handle"></div>
  <div class="modal-title">🏅 ${L('नया Manager जोड़ें','Add Manager')}</div>
  <div style="font-size:12px;color:var(--muted2);line-height:1.45;margin:0 0 12px;padding:10px;border-radius:10px;background:rgba(124,58,237,.08);border:1px solid rgba(124,58,237,.25)">
    ${L('मोबाइल OTP से लॉगिन पर सीधा Manager बनेंगे — Registration नहीं दिखेगा। उसके बाद आप उसी Manager की team में members + shift schedule Admin लॉगिन से जोड़ सकते हैं।','On OTP login they enter as Manager — no Registration screen. You can then add members & shift schedule under that Manager while logged in as Admin.')}
  </div>
  <div class="grid2">
    <div class="field"><label>${L('नाम','Name')} *</label><input class="inp-field" id="am_name" placeholder="FULL NAME" oninput="this.value=this.value.toUpperCase()"></div>
    <div class="field"><label for="am_phone">📱 ${L('सत्यापित मोबाइल','Verified mobile')} *</label><input class="inp-field" id="am_phone" type="tel" maxlength="24"></div>
  </div>
  <div class="grid2">
    <div class="field"><label for="am_company_id">${L('मौजूदा कंपनी','Existing company')}</label><select class="inp-field" id="am_company_id"><option value="">${L('नई कंपनी','New company')}</option>${listAllCompanies().map(company => `<option value="${escAttr(company.id)}">${escHtml(company.label)} · ${escHtml(company.id)}</option>`).join('')}</select></div>
    <div class="field"><label for="am_company">${L('नई कंपनी का नाम','New company name')}</label><input class="inp-field" id="am_company"></div>
    <div class="field"><label>${L('पद / Designation','Designation')}</label><input class="inp-field" id="am_desig" placeholder="Manager" value="Manager"></div>
  </div>
  <div class="grid2">
    <div class="field"><label>Employee Code (optional)</label><input class="inp-field" id="am_code" placeholder="MGR001"></div>
    <div class="field"><label>${L('विभाग','Department')}</label><input class="inp-field" id="am_dept" placeholder="General"></div>
  </div>
  <div class="modal-scroll-spacer" style="height:max(100px,calc(80px + env(safe-area-inset-bottom,0px)));flex-shrink:0" aria-hidden="true"></div>
  <div class="modal-sticky-actions" style="display:flex;flex-direction:column;gap:8px;margin-top:12px">
    <button type="button" class="submit-btn" id="am_saveBtn" onclick="addManagerByAdmin()">✅ ${L('Manager सेव करें','Save Manager')}</button>
    <button type="button" class="cancel-btn" onclick="closeModal()">${L('रद्द करें','Cancel')}</button>
  </div>`);
}

async function addManagerByAdmin(){
  if (!isAdmin()) return;
  const field = id => document.getElementById(id)?.value.trim() || '';
  const button = document.getElementById('am_saveBtn');
  if (button) button.disabled = true;
  try {
    await window._fbCall('provisionManagerCompany', {
      name: field('am_name'), phone: field('am_phone'), companyId: field('am_company_id'),
      displayName: field('am_company'), designation: field('am_desig') || 'Manager',
      section: field('am_dept') || 'General', code: field('am_code')
    });
    closeModal();
    toast(L('प्रबंधक का खाता तैयार है।', 'Manager account is ready.'));
    if (typeof renderAdminTeamHierarchy === 'function') renderAdminTeamHierarchy();
  } catch (error) {
    toast(error.message);
  } finally {
    if (button) button.disabled = false;
  }
}

try{
  window.openAddManagerForm = openAddManagerForm;
  window.addManagerByAdmin = addManagerByAdmin;
  window._adminManagerOptionsHtml = _adminManagerOptionsHtml;
}catch(e){}


/** Bulk remove selected roster members (Admin multi-select or Manager own team) */
function confirmBulkDeleteTeamMs(){
  if(typeof isAdmin!=='function' && typeof isMgr!=='function'){ return; }
  if(!(isAdmin() || isMgr())){ toast(L('❌ केवल व्यवस्थापक/प्रबंधक','❌ Admin/Manager only')); return; }
  const ids = Array.from((typeof _teamMsSelected!=='undefined' && _teamMsSelected) ? _teamMsSelected : []);
  if(!ids.length){ toast(L('⚠️ पहले सदस्य चुनें','⚠️ Select members first')); return; }
  const all = (typeof getEmps==='function'?getEmps():[]) || (_cache.employees||[]);
  const picked = ids.map(id => all.find(e=>e && String(e.id)===String(id))).filter(Boolean);
  const names = picked.slice(0,5).map(e=>e.name||e.empId||e.id).join(', ');
  const more = picked.length>5 ? (' +'+(picked.length-5)+' more') : '';
  const en = (typeof _lang!=='undefined' && _lang!=='hi');
  openModal(`<div class="modal-handle"></div>
  <div style="text-align:center;padding:6px 0 10px">
    <div style="font-size:36px;margin-bottom:10px">🗑️</div>
    <div class="modal-title">${en?('Remove '+picked.length+' member(s)?'):(picked.length+' सदस्य हटाएँ?')}</div>
    <div style="font-size:12px;color:var(--muted2);margin-bottom:10px;line-height:1.4">${escHtml(names)}${more}</div>
    <div style="font-size:12px;color:var(--muted2);margin-bottom:14px">${en?'They move to Left Members. Mobile can be added again later.':'Left Members में जाएंगे। बाद में मोबाइल दोबारा जोड़ा जा सकता है।'}</div>
    <div class="field" style="text-align:left">
      <label>${en?'Reason':'कारण'}</label>
      <select class="inp-field" id="bulkExitReasonSel">
        <option value="terminated">❌ ${en?'Removed by Admin/Manager':'Admin/Manager ने हटाया'}</option>
        <option value="resigned">🚶 Resigned</option>
        <option value="contract_end">📋 Contract ended</option>
        <option value="other">✏️ Other</option>
      </select>
    </div>
    <button class="big-btn red" id="bulkDelBtn" onclick="bulkArchiveTeamMs()">✅ ${en?'Yes, remove selected':'हाँ, चयनित हटाएँ'}</button>
    <button class="cancel-btn" onclick="closeModal();_renderTeamMsBar()">${en?'Cancel':'रद्द करें'}</button>
  </div>`);
  try{ if(typeof _renderTeamMsBar==='function') _renderTeamMsBar(); }catch(e){}
}

async function bulkArchiveTeamMs(){
  if(!(isAdmin() || isMgr())){ toast(L('❌ केवल व्यवस्थापक/प्रबंधक','❌ Admin/Manager only')); return; }
  const ids = Array.from((typeof _teamMsSelected!=='undefined' && _teamMsSelected) ? _teamMsSelected : []);
  if(!ids.length){ toast(L('⚠️ कोई चयन नहीं','⚠️ Nothing selected')); return; }
  const btn = document.getElementById('bulkDelBtn');
  if(btn){ btn.disabled = true; btn.textContent = L('⏳ हटा रहे…','⏳ Removing…'); }
  const reasonSel = document.getElementById('bulkExitReasonSel');
  const reason = reasonSel ? reasonSel.value : 'terminated';
  const all = (typeof getEmps==='function'?getEmps():[]) || (_cache.employees||[]);
  let ok = 0, fail = 0;
  const failedIds = new Set();
  const succeededIds = new Set();
  for(const id of ids){
    try{
      const emp = all.find(e=>e && String(e.id)===String(id));
      if(!emp){ fail++; failedIds.add(String(id)); continue; }
      // Managers may only remove their own team members
      if(!isAdmin() && isMgr()){
        const myKey = (typeof _normMobileKey==='function'?_normMobileKey(SESSION.mobile||''):String(SESSION.mobile||'').replace(/\D/g,'').slice(-10));
        const mid = (typeof _normMobileKey==='function'?_normMobileKey(emp.managerId||''):String(emp.managerId||'').replace(/\D/g,'').slice(-10));
        if(mid && myKey && mid !== myKey){ fail++; failedIds.add(String(id)); continue; }
        // Don't let manager delete themselves / other managers via bulk
        const al = String(emp.accessLevel||emp.role||'').toLowerCase();
        if(al==='manager' || emp.isTeamManager){ fail++; failedIds.add(String(id)); continue; }
      }
      await _archiveOneEmployeeSilent(emp, reason);
      ok++;
      succeededIds.add(String(id));
    }catch(err){
      console.warn('[bulkArchive]', id, err);
      fail++;
      failedIds.add(String(id));
    }
  }
  let rosterReadback=false,activeIds=new Set();
  try{
    if(typeof getEmps==='function'){
      if(typeof refreshAll==='function') refreshAll();
      activeIds=new Set((getEmps()||[]).filter(e=>e&&e.id).map(e=>String(e.id)));
      rosterReadback=true;
      for(const id of ids) if(activeIds.has(String(id))) failedIds.add(String(id));
    }
  }catch(e){ console.warn('[bulkArchive readback]',e); }
  if(!rosterReadback) ids.forEach(id=>failedIds.add(String(id)));
  const unresolved=ids.filter(id=>failedIds.has(String(id))||!succeededIds.has(String(id)));
  const verifiedComplete=rosterReadback&&unresolved.length===0&&fail===0&&succeededIds.size===ids.length;
  if(verifiedComplete){
    try{ if(typeof _teamMsSelected!=='undefined') _teamMsSelected.clear(); }catch(e){}
    try{ if(typeof _teamMsMode!=='undefined') _teamMsMode = false; }catch(e){}
  }else{
    try{ _teamMsSelected=new Set(unresolved.length?unresolved:ids); }catch(e){}
    try{ _teamMsMode = true; }catch(e){}
  }
  try{ if(typeof invalidateShiftCache==='function') invalidateShiftCache(); }catch(e){}
  try{ closeModal(); }catch(e){}
  try{ if(typeof renderTeam==='function') renderTeam(); }catch(e){}
  try{ if(typeof _renderTeamMsBar==='function') _renderTeamMsBar(); }catch(e){}
  if(!verifiedComplete) toast(L('⚠️ ','⚠️ ')+ok+L(' हटाए, ',' removed, ')+fail+L(' विफल। बाकी सदस्य चयनित हैं।',' failed. Remaining members stay selected.'));
  else toast('✅ '+ok+L(' सदस्य हटाए गए',' member(s) removed'));
}

/** Core archive used by single + bulk (no modal) */
async function _archiveOneEmployeeSilent(emp, reason){
  if(!emp || !emp.id) throw new Error('missing emp');
  const id = emp.id;
  const name = emp.name || '';
  const phone = (typeof _normMobileKey==='function'?_normMobileKey(emp.phone||emp.mobile||''):String(emp.phone||emp.mobile||'').replace(/\D/g,'').slice(-10));
  const leftAt = new Date().toISOString();
  const leftRec = Object.assign({}, emp, {
    status: 'left_team',
    leftAt,
    leftReason: reason || 'terminated',
    removedBy: (SESSION && (SESSION.name || SESSION.mobile)) || 'admin',
    archivedFrom: 'bulk_or_silent'
  });
  // leftEmployees archive
  try{
    const leftKey = id;
    await fbUpdate('leftEmployees/'+leftKey, leftRec).catch(()=>fbSet('leftEmployees/'+leftKey, leftRec));
  }catch(e){ console.warn('[archive silent] leftEmployees', e); }
  // Archive the roster row in place so historical references remain valid.
  await fbUpdate('employees/'+id, {
      status: 'left_team',
      leftAt,
      leftReason: reason || 'terminated',
      removedBy: (SESSION && (SESSION.name || SESSION.mobile)) || 'admin',
      updatedAt: leftAt,
      phone: null,
      mobile: null,
      previousPhone: phone || null,
      forceFreshLogin: true
  });
  // mobileUsers: free the number (strong tombstone) so next OTP requires registration
  try{
    if(typeof _unlinkMobileUserOnLeave==='function'){
      await _unlinkMobileUserOnLeave({ phone: phone, mobile: phone, id: id, status: reason||'removed' });
    } else if(phone && phone.length===10){
      const tomb = {
        status: 'removed', role: 'removed', forceFreshLogin: true,
        pendingApproval: false, managerId: null, removedAt: leftAt,
        removedBy: (SESSION && (SESSION.name || SESSION.mobile)) || 'admin',
        updatedAt: leftAt, name: null, empObjId: null
      };
      await fbSet('mobileUsers/'+phone, tomb).catch(()=>fbUpdate('mobileUsers/'+phone, tomb));
    }
  }catch(e){ console.warn('[archive silent] mobileUsers', e); }
  // local cache
  try{
    if(_cache && Array.isArray(_cache.employees)){
      _cache.employees = _cache.employees.map(e=>{
        if(e && e.id===id) return Object.assign({}, e, { status:'left_team', leftAt });
        return e;
      });
    }
  }catch(e){}
}

try{
  window.confirmBulkDeleteTeamMs = confirmBulkDeleteTeamMs;
  window.bulkArchiveTeamMs = bulkArchiveTeamMs;
  window._archiveOneEmployeeSilent = _archiveOneEmployeeSilent;
}catch(e){}
