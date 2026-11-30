/**
 * Man Power — extracted module (v3.2.6+)
 * Split from app-team-import.js for maintainability.
 * Global function names unchanged — load order matters (see index.html).
 */

/** v3.2.1 — enforce Admin-set teamSize / maxMembers for this manager's roster */
async function _getMyTeamSizeLimit(){
  try{
    if(typeof isAdmin==='function' && isAdmin()) return 9999; // admin unrestricted
    const grant=typeof _currentCommercialEntitlement==='function' && _currentCommercialEntitlement();
    if (Number.isSafeInteger(grant?.seatLimit) && grant.seatLimit>0) return grant.seatLimit;
    const mob = (typeof _normMobileKey==='function')
      ? _normMobileKey((SESSION&&(SESSION.mobile||SESSION.uid))||'')
      : String((SESSION&&SESSION.mobile)||'').replace(/\D/g,'').slice(-10);
    if(!mob) return 25;
    let lim = null;
    let planLim = null;
    for(const path of ['mobileUsers/'+mob,'managers/'+mob,'users/'+mob]){
      try{
        const rec = await fbGet(path);
        if(!rec || typeof rec!=='object') continue;
        // Admin-set team size wins
        if(rec.teamSize!=null || rec.maxMembers!=null){
          const n = parseInt(rec.teamSize!=null ? rec.teamSize : rec.maxMembers, 10);
          if(n>0){ lim = n; break; }
        }
        // Payment / plan band (e.g. Monthly · 200 Members)
        if(planLim==null){
          const p = parseInt(rec.planMaxMembers!=null ? rec.planMaxMembers : (rec.planMembers!=null?rec.planMembers:0), 10);
          if(p>0) planLim = p;
        }
      }catch(e){}
    }
    if(!lim || lim<1) lim = (planLim && planLim>0) ? planLim : 25;
    return lim;
  }catch(e){ return 25; }
}
function _countMyActiveRoster(){
  try{
    const mob = (typeof _normMobileKey==='function')
      ? _normMobileKey((SESSION&&(SESSION.mobile||SESSION.uid))||'')
      : String((SESSION&&SESSION.mobile)||'').replace(/\D/g,'').slice(-10);
    const all = (typeof getEmps==='function' ? getEmps() : []) || [];
    return all.filter(e=>{
      if(!e || e.status==='resigned' || e.status==='left' || e.status==='left_team' || e.status==='removed') return false;
      if(typeof isAdmin==='function' && isAdmin()) return true;
      if (e.managerUid && SESSION.authUid) return e.managerUid===SESSION.authUid && e.id!==SESSION.empObjId && e.role!=='manager';
      const mid = (typeof _normMobileKey==='function') ? _normMobileKey(e.managerId||'') : String(e.managerId||'').replace(/\D/g,'').slice(-10);
      // Manager's own record + members under this manager
      if(mid && mob && mid===mob) return true;
      const ePhone = (typeof _normMobileKey==='function') ? _normMobileKey(e.phone||e.mobile||'') : '';
      if(ePhone && mob && ePhone===mob) return true;
      return false;
    }).length;
  }catch(e){ return 0; }
}
async function _assertCanAddToRoster(addCount){
  addCount = addCount || 1;
  try{
    if(typeof isAdmin==='function' && isAdmin()) return true;
    if(SESSION && SESSION.role==='admin') return true;
    const lim = await _getMyTeamSizeLimit();
    const cur = _countMyActiveRoster();
    if(cur + addCount > lim){
      toast((typeof L==='function')
        ? L('❌ Team size limit: अधिकतम '+lim+' members (Admin ने सेट किया). अभी roster में '+cur+' हैं।',
            '❌ Team size limit: max '+lim+' members (set by Admin). Roster now has '+cur+'.')
        : '❌ Team size limit: max '+lim+' members. Current: '+cur);
      return false;
    }
    return true;
  }catch(e){ return true; }
}
window._getMyTeamSizeLimit = _getMyTeamSizeLimit;
window._countMyActiveRoster = _countMyActiveRoster;
window._assertCanAddToRoster = _assertCanAddToRoster;

/**
 * Man Power — Bulk import / ops / schedule builder helpers
 * Split from monolithic module for maintainability. Global scope (no ES modules).
 * Load order must match index.html. Behaviour unchanged.
 */
// ════════════════════════════════════════
// BULK IMPORT TEAM FROM EXCEL (creates NEW employees — unlike Emp Upload which only updates existing)
// ════════════════════════════════════════



/** Create missing employee records so Team + Schedule both show the same people.
 *  items: [{ name, empId/code, sec, machine, phone/mobile, designation, resp, woff }]
 *  Returns { created, updated, failed }
 */




function openBulkImportTeam(){
  openModal(`<div class="modal-handle"></div>
  <div class="modal-title">📊 ${L('Excel से टीम सूची जोड़ें','Import team from Excel')}</div>
  <div style="font-size:12px;color:#94a3b8;line-height:1.7;margin-bottom:14px">Upload Excel/CSV — columns in <b>any order</b>. Match by header name (case-insensitive).<br>
    <b style="color:var(--text)">Minimum:</b> Name + Emp ID/E Code (2 columns is enough to start).<br>
    <b style="color:var(--text)">Optional:</b> Department, Machine, Designation, Responsibility, Mobile, Salary, Weekly Off, Joining Date, Date of Birth, and daily shift columns (e.g. 01-09-2026).<br>
    Only columns present in your file are updated — you can upload just 3 columns if you want.</div>
  <button class="cancel-btn" style="margin-bottom:12px" onclick="downloadBulkImportTemplate()">⬇️ ${typeof L==='function'?L('Sample Template Download करें','Download Sample Template'):'Download Sample Template'}</button>
  <input type="file" id="bulkImportFile" accept=".xlsx,.xls,.csv" style="display:none" onchange="handleBulkImportFile(this.files[0])">
  <button class="submit-btn" onclick="document.getElementById('bulkImportFile').click()">📁 ${L('Excel या CSV फ़ाइल चुनें','Choose Excel or CSV')}</button>
  <div id="bulkImportPreview" style="margin-top:14px"></div>
  <button class="cancel-btn" style="margin-top:10px" onclick="closeModal()">${L('रद्द करें','Cancel')}</button>`);
}

function downloadBulkImportTemplate(){return window.MP_ROSTER_EXCEL.saveTemplate().catch(error=>toast(error.message));}


function handleBulkImportFile(file){return window.openRosterWorkbook(file);}



/** Reject base64 / token-like garbage that sometimes appears when wrong sheet or corrupted XLSX is parsed */
function _isGarbageImportName(s){
  const v = String(s||'').trim();
  if(!v) return true;
  if(v.length > 48) return true;
  // long mixed alphanumeric with no space (typical base64 tokens)
  if(v.length >= 18 && !/\s/.test(v) && /^[A-Za-z0-9+\/=_-]+$/.test(v)){
    const hasLower = /[a-z]/.test(v), hasUpper = /[A-Z]/.test(v), hasDigit = /\d/.test(v);
    if((hasLower && hasUpper) || (hasDigit && (hasLower||hasUpper) && v.length>=20)) return true;
  }
  // mostly non-letters
  const letters = (v.match(/[A-Za-z\u0900-\u097F]/g)||[]).length;
  if(v.length >= 8 && letters / v.length < 0.35) return true;
  return false;
}
function _isGarbageImportCode(s){
  const v = String(s||'').trim();
  if(!v) return true;
  if(v.length > 32) return true;
  if(v.length >= 18 && !/\s/.test(v) && /^[A-Za-z0-9+\/=_-]+$/.test(v) && /[A-Za-z]/.test(v) && /\d/.test(v)) return true;
  return false;
}




const _WOFF_MAP={SUN:'SUN',SUNDAY:'SUN',MON:'MON',MONDAY:'MON',TUE:'TUE',TUESDAY:'TUE',WED:'WED',WEDNESDAY:'WED',THU:'THU',THURSDAY:'THU',FRI:'FRI',FRIDAY:'FRI',SAT:'SAT',SATURDAY:'SAT'};
function _parseImportWoff(val){
  const s=(val||'').toString().trim().toUpperCase();
  return _WOFF_MAP[s]||'SUN';
}




function _normShiftCode(val){
  let s = String(val==null?'':val).trim().toUpperCase();
  if(!s) return '';
  // Excel sometimes gives formulas or spaces
  s = s.replace(/\s+/g,'');
  if (s.includes('+')) {
    const work = s.split('+');
    return work.length >= 2 && work.length <= 3 && new Set(work).size === work.length &&
      work.every(code=>['A','B','C','D','N','G'].includes(code)) ? work.join('+') : '';
  }
  const map = {
    'DAY':'D','D':'D','NIGHT':'N','N':'N',
    'A':'A','B':'B','C':'C',
    'O':'O','OFF':'O','WO':'O','W/OFF':'O','WEEKLYOFF':'O',
    'L':'L','LEAVE':'L','SL':'L','CL':'L','EL':'L',
    'C/O':'C/O','CO':'C/O','C-OFF':'C/O','COMPOFF':'C/O','COMP':'C/O',
    'G':'G','GENERAL':'G','GEN':'G',
    'GP':'GP','GATEPASS':'GP',
    'HLF':'HLF','HALF':'HLF','½':'HLF','1/2':'HLF',
    'AB':'Ab','ABS':'Ab','ABSENT':'Ab',
    'H':'H','HOLIDAY':'H','OD':'OD'
  };
  return map[s] || (s.length<=3 ? s : '');
}
/** True if value is a role code (MGR/SUP) wrongly used as Section — not a real plant section. */
function _isRoleOnlySec(v){
  const k = String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  return k==='MGR'||k==='MANAGER'||k==='SUP'||k==='SUPERVISOR'||k==='STAFF';
}

/**
 * Map machine code only — NEVER map Designation (Manager/Engineer) to Section.
 * Section must come from Excel "Section" column (Metalliser, Slitter, MetProd, …).
 */
function _mapMachineToSec(machine, designation){
  const raw = String(machine||'').trim();
  const u = raw.toUpperCase().replace(/\s+/g,'');
  if(!raw) return '';
  if(/^M-?1$/.test(u) || /METALLISER-?1/.test(u)) return 'M1';
  if(/^M-?2$/.test(u) || /METALLISER-?2/.test(u)) return 'M2';
  if(/^S-?1$/.test(u) || /SLITTER-?1/.test(u)) return 'S1';
  if(/^S-?2$/.test(u) || /SLITTER-?2/.test(u)) return 'S2';
  if(/METALLISER|^MET$/.test(u)) return 'MET';
  if(/SLITTER|^SLIT$/.test(u)) return 'SLIT';
  // Do NOT map designation Manager→MGR or Engineer→SUP — those are Designation, not Section
  if(/SUP|SUPERVISOR|ENGINEER|SHIFTENG/.test(u)) return 'SUP';
  if(/MGR|MANAGER/.test(u)) return 'MGR';
  return raw;
}



let _bulkImportInProgress=false;


function _normalizeMachineLabel(raw){
  const s = String(raw||'').trim();
  if(!s) return '';
  // M1 / m1 / M-1 → M-1; S2 → S-2
  let m = s.match(/^M[\s\-]?(\d+)$/i);
  if(m) return 'M-'+m[1];
  m = s.match(/^S[\s\-]?(\d+)$/i);
  if(m) return 'S-'+m[1];
  // Metalliser / Slitter umbrella keep title-case
  if(/^metalliser$/i.test(s) || /^met$/i.test(s)) return 'Metalliser';
  if(/^slitter$/i.test(s) || /^slit$/i.test(s)) return 'Slitter';
  if(/^s\.?i\.?$/i.test(s) || /^supervisor$/i.test(s) || /^engg$/i.test(s) || /^engineer$/i.test(s)) return 'S.I.';
  if(/^manager$/i.test(s) || /^mgr$/i.test(s)) return 'Manager';
  return s;
}

/** Derive internal section key (M1, S2, SUP, MGR…) from machine label. */
function _secFromMachine(machine, designation){
  if(typeof _mapMachineToSec === 'function'){
    const s = _mapMachineToSec(machine, designation||'');
    if(s && s !== 'STAFF') return s;
  }
  const u = String(machine||'').trim().toUpperCase().replace(/\s+/g,'');
  if(/^M-?1$/.test(u) || u==='METALLISER' || u==='MET') return 'M1';
  if(/^M-?2$/.test(u)) return 'M2';
  if(/^M-?(\d+)$/.test(u)) return 'M'+RegExp.$1;
  if(/^S-?1$/.test(u) || u==='SLITTER' || u==='SLIT') return 'S1';
  if(/^S-?2$/.test(u)) return 'S2';
  if(/^S-?(\d+)$/.test(u)) return 'S'+RegExp.$1;
  if(/S\.?I|SUP|ENGG|ENGINEER/.test(u)) return 'SUP';
  if(/MGR|MANAGER/.test(u)) return 'MGR';
  return 'M1';
}

function _buildSecOptions(selectedSec){
  const cfg=getShiftConfigSync();
  const opts=[];
  // Kept for edit form fallback / admin — prefer Machine field in Add form
  (cfg.metallisers||[]).forEach(m=>{
    const key = String(m).replace(/^M[\s\-]?(\d+)$/i,'M$1').toUpperCase().replace(/[^A-Z0-9]/g,'') || m;
    opts.push(`<option value="${key}"${selectedSec===key||selectedSec===m?' selected':''}>${secName(key)||_normalizeMachineLabel(m)}</option>`);
  });
  (cfg.slitters||[]).forEach(s=>{
    const key = String(s).replace(/^S[\s\-]?(\d+)$/i,'S$1').toUpperCase().replace(/[^A-Z0-9]/g,'') || s;
    opts.push(`<option value="${key}"${selectedSec===key||selectedSec===s?' selected':''}>${secName(key)||_normalizeMachineLabel(s)}</option>`);
  });
  opts.push(`<option value="SUP"${selectedSec==='SUP'?' selected':''}>${secName('SUP')||'Engineers / Supervisor'}</option>`);
  opts.push(`<option value="MGR"${selectedSec==='MGR'?' selected':''}>${secName('MGR')||'Manager'}</option>`);
  return opts.join('');
}

/**
 * Machine dropdown — ONLY machines from manager Profile (Shift & Machine Settings).
 * Display: M-1, M-2, Metalliser, S-1, S-2, Slitter (no hardcoded S-3/S-4, no M1+M-1 duplicates).
 */

/** Unique values from roster (Excel-uploaded employees) for a field */
function _rosterFieldList(field){
  try{
    if(typeof _teamFieldValues==='function'){
      return (_teamFieldValues(field)||[]).filter(Boolean);
    }
  }catch(e){}
  return [];
}

function _fallbackFieldList(field){
  if(field==='designation')
    return ['Operator','Ass. Operator','Team Member','Sr. Team Member','Jr. Team Member','Trainee','Engineer','Jr. Engineer','Officer','Supervisor','Sr. Supervisor','Manager','Shift Engineer','Admin'];
  if(field==='responsibility')
    return ['Operation','Assistant','Trainee','Engineer','Manager','Setup','5S','P,Q,M','Quality','Maintenance'];
  if(field==='machine')
    return ['M-1','M-2','S-1','S-2','S.I.'];
  return [];
}

function _buildDynamicFieldOptions(field, selected){
  const seen = new Set();
  const ordered = [];
  const add = (v)=>{
    const s = String(v||'').trim();
    if(!s) return;
    const k = s.toLowerCase();
    if(seen.has(k)) return;
    seen.add(k);
    ordered.push(s);
  };
  (_rosterFieldList(field)||[]).forEach(add);
  (_fallbackFieldList(field)||[]).forEach(add);
  if(selected){
    const sel = String(selected).trim();
    if(sel && !seen.has(sel.toLowerCase())){
      ordered.unshift(sel);
      seen.add(sel.toLowerCase());
    }
  }
  ordered.sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'}));
  const en = (typeof _lang!=='undefined' && _lang!=='hi');
  const otherLbl = en ? 'Others (type manually)' : 'अन्य (खुद लिखें)';
  let html = `<option value="">— ${en?'Select':'चुनें'} —</option>`;
  ordered.forEach(v=>{
    const sel = selected && String(selected).trim().toLowerCase()===v.toLowerCase() ? ' selected' : '';
    html += `<option value="${String(v).replace(/"/g,'&quot;')}"${sel}>${v}</option>`;
  });
  html += `<option value="__OTHER__">${otherLbl}</option>`;
  return html;
}

function _onDynFieldChange(selectId, otherWrapId){
  try{
    const sel = document.getElementById(selectId);
    const wrap = document.getElementById(otherWrapId);
    if(!sel || !wrap) return;
    const isOther = sel.value === '__OTHER__';
    wrap.style.display = isOther ? 'block' : 'none';
    if(isOther){
      const inp = wrap.querySelector('input');
      if(inp) inp.focus();
    }
  }catch(e){}
}

function _resolveDynField(selectId, otherInputId){
  const sel = document.getElementById(selectId);
  if(!sel) return '';
  const v = String(sel.value||'').trim();
  if(v === '__OTHER__'){
    const inp = document.getElementById(otherInputId);
    return String((inp && inp.value)||'').trim();
  }
  return v;
}

function _dynFieldHtml(field, selectId, otherInputId, otherWrapId, selected, required){
  const en = (typeof _lang!=='undefined' && _lang!=='hi');
  const labels = {
    section: en?'Department':'विभाग',
    machine: en?'Machine':'मशीन',
    responsibility: en?'Responsibility':'ज़िम्मेदारी',
    designation: en?'Designation':'पद'
  };
  const placeholders = {
    section: en?'Type department name':'विभाग लिखें',
    machine: en?'Type machine name':'मशीन लिखें',
    responsibility: en?'Type responsibility':'ज़िम्मेदारी लिखें',
    designation: en?'Type designation':'पद लिखें'
  };
  const opts = _buildDynamicFieldOptions(field, selected);
  const req = required ? ' <span style="color:var(--lv)">*</span>' : '';
  return `<div class="field">
    <label>${labels[field]||field}${req}</label>
    <select class="inp-field" id="${selectId}" onchange="_onDynFieldChange('${selectId}','${otherWrapId}')">${opts}</select>
    <div id="${otherWrapId}" style="display:none;margin-top:6px">
      <input class="inp-field" id="${otherInputId}" placeholder="${placeholders[field]||''}" maxlength="60">
    </div>
  </div>`;
}

function _buildMachineOptions(selectedMc){
  return _buildDynamicFieldOptions('machine', selectedMc);
}
function _buildDesignationOptions(selected){
  return _buildDynamicFieldOptions('designation', selected);
}
function _buildRespOptions(selected){
  return _buildDynamicFieldOptions('responsibility', selected);
}

