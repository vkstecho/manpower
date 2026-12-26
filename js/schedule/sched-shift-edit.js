/* Man Power — schedule shift edit: pending save bar, leave, C-Off, OD, WhatsApp
 * Extracted from app-team-excel-ops.js (v5.1.0 module split)
 * Depends on: app-core (L, toast, fb*, SESSION, getEmps), schedule page DOM
 */
// ADMIN: SHIFT CELL EDIT
// ══════════════════════════════════════════════
// ════════════════════════════════════════
// PENDING SHIFT CHANGES (multi-user, single Save)
// ════════════════════════════════════════
// Structure: { 'empId__date': { empId, empName, date, newShift, currentShift } }
let _pendingShiftChanges = {};

// Keep the shift's preferred text where it meets AA. Use dark or white ink as needed.
function _saveBadgeText(background, preferred) {
  const lum = hex => {
    if (/^#[\da-f]{3}$/i.test(hex)) hex = '#'+[...hex.slice(1)].map(c=>c+c).join('');
    if (!/^#[\da-f]{6}$/i.test(hex)) return null;
    return hex.slice(1).match(/../g).reduce((sum,pair,i)=>{
      const value = parseInt(pair,16)/255;
      return sum+[.2126,.7152,.0722][i]*(value<=.04045 ? value/12.92 : ((value+.055)/1.055)**2.4);
    },0);
  };
  const bg = lum(background), fg = lum(preferred);
  if (bg === null) return preferred;
  if (fg !== null && (Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05)>=4.5) return preferred;
  return bg>.179 ? '#000' : '#fff';
}

function _updateSaveBar(){
  const bar   = document.getElementById('schedSaveBar');
  const list  = document.getElementById('saveBarList');
  const title = document.getElementById('saveBarTitle');
  const sub   = document.getElementById('saveBarSub');
  const barMy = document.getElementById('schedSaveBarMyShift');
  const listMy = document.getElementById('saveBarListMy');
  const titleMy = document.getElementById('saveBarTitleMy');
  const subMy = document.getElementById('saveBarSubMy');
  const entries = Object.values(_pendingShiftChanges);
  if(!entries.length){
    if(bar) bar.style.display='none';
    if(barMy) barMy.style.display='none';
    // Also reposition multi-select bar if visible
    if(typeof _msUpdateBar === 'function') setTimeout(_msUpdateBar, 0);
    return;
  }

  if(bar) bar.style.display='block';
  if(barMy) barMy.style.display='block';
  // After Save bar shows, reposition multi-select bar above it
  if(typeof _msUpdateBar === 'function') setTimeout(_msUpdateBar, 50);

  // Count unique employees
  const empIds = [...new Set(entries.map(e=>e.empId))];
  // Pure Hindi / pure English — no mixed "pending" / "Save करने"
  const _titleTxt = L(
    '📝 '+entries.length+' बदलाव लंबित — '+empIds.length+' कर्मचारी',
    '📝 '+entries.length+' changes pending — '+empIds.length+' employee(s)'
  );
  if(title) title.textContent = _titleTxt;
  if(titleMy) titleMy.textContent = _titleTxt;

  const _subTxt = L('दूसरे कर्मचारियों की शिफ्ट सहेजने के बाद WhatsApp खुलेगा।','WhatsApp opens after saving changes for other employees.');
  if(sub) sub.textContent = _subTxt;
  if(subMy) subMy.textContent = _subTxt;

  // List each pending change
  if(list){
    list.innerHTML = entries.map(e=>{
      const fmtD = new Date(e.date).toLocaleDateString((typeof mpLocale==='function'?mpLocale():'en-IN'),{day:'numeric',month:'short'});
      const shiftBg = {'D':'#f59e0b','N':'#4f46e5','O':'#334155','L':'#be123c','G':'#0284c7','C/O':'#92400e','HLF':'#ea580c','Ab':'#7f1d1d','H':'#ea580c','OD':'#0d9488','GP':'#6d28d9','A':'#16a34a','B':'#db2777','C':'#0891b2'};
      let bg = shiftBg[e.newShift] || shiftBg[String(e.newShift||'').toUpperCase()] || '#444';
      let fg = '#fff';
      try{ if(typeof mpShiftStyle==='function'){ const st=mpShiftStyle(e.newShift); if(st&&st.bg) bg=st.bg; if(st?.fg) fg=st.fg; } }catch(_e){}

      const removeLabel = L('बदलाव हटाएँ','Remove change');
      return `<div class="shift-save-item">
      <span class="shift-save-badge" style="background:${bg};color:${_saveBadgeText(bg,fg)}">${cellDisp(e.newShift)}</span>
      <div class="shift-save-detail">
        <div class="shift-save-name">${escHtml(e.empName)}</div>
        <div class="shift-save-date">${fmtD}</div>
      </div>
      <button type="button" class="shift-save-remove" aria-label="${removeLabel}" title="${removeLabel}" onclick="removePendingChange('${escHtml(e.empId)}','${e.date}')">✕</button>
    </div>`;
    }).join('');
  }

  // Sync My Shift list AFTER schedule list is built (was previously empty)
  try{
    if(listMy && list) listMy.innerHTML = list.innerHTML;
  }catch(e){}

  // Language-aware idle Save / Cancel labels on both bars
  try{
    const saveLabel = L('💾 सहेजें','💾 Save');
    const cancelLabel = L('✕ रद्द करें','✕ Cancel');
    const discardLabel = L('✕ रद्द करें','✕ Discard');
    const schedSaveBtn = document.querySelector('#schedSaveBar button[onclick*="saveAllShiftChanges"]');
    if(schedSaveBtn && !schedSaveBtn.disabled) schedSaveBtn.innerHTML = saveLabel;
    const mySaveBtn = document.querySelector('#schedSaveBarMyShift button[onclick*="saveAllShiftChanges"]');
    if(mySaveBtn && !mySaveBtn.disabled) mySaveBtn.innerHTML = saveLabel;
    const schedCancel = document.querySelector('#schedSaveBar button[onclick*="discardAllShiftChanges"]');
    if(schedCancel) schedCancel.textContent = cancelLabel;
    const myCancel = document.querySelector('#schedSaveBarMyShift button[onclick*="discardAllShiftChanges"]');
    if(myCancel) myCancel.textContent = discardLabel;
  }catch(e){}
}

function removePendingChange(empId, date){
  if(!empId || String(empId)==='undefined' || String(empId)==='null'){
    toast(L('❌ कर्मचारी पहचान उपलब्ध नहीं — पेज रीफ्रेश करें','❌ Employee identity missing — refresh the page'));
    console.error('[shift] Refusing to stage shift with invalid employee key');
    return;
  }
  const key = empId+'__'+date;
  delete _pendingShiftChanges[key];
  // Restore the cell in the table to its original shift color
  const cellEl = document.querySelector(`[data-pending="${key}"]`);
  if(cellEl){
    const orig = cellEl.dataset.origShift || 'O';
    cellEl.innerHTML = (typeof mpShiftBadgeHtml==='function') ? mpShiftBadgeHtml(orig,{w:28,h:24,fs:12}) : `<span class="shc ${cellClass(orig)}">${cellDisp(orig)}</span>`;
    cellEl.removeAttribute('data-pending');
  }
  _updateSaveBar();
}

function discardAllShiftChanges(){
  // Restore all pending cells in table
  Object.keys(_pendingShiftChanges).forEach(key=>{
    const cellEl = document.querySelector(`[data-pending="${key}"]`);
    if(cellEl){
      const orig = cellEl.dataset.origShift || 'O';
      cellEl.innerHTML = (typeof mpShiftBadgeHtml==='function') ? mpShiftBadgeHtml(orig,{w:28,h:24,fs:12}) : `<span class="shc ${cellClass(orig)}">${cellDisp(orig)}</span>`;
      cellEl.removeAttribute('data-pending');
    }
  });
  _pendingShiftChanges = {};
  _updateSaveBar();
  toast(L('🗑️ सभी बदलाव रद्द किए गए','🗑️ All changes cancelled'));
}

async function _retrySaveAfterReauth(){
  let ok = await _ensureWriteAuth();
  if (!ok && !window._fbAuth?.currentUser && SESSION.authUid) {
    ok = await _openQuickPhoneReauth(_registrationPhoneKey(SESSION.mobile));
  }
  if(ok){
    const errEl = document.getElementById('saveBarPermErr');
    if(errEl) errEl.remove();
    await saveAllShiftChanges();
  }
}


function findWeeklyOffGap(history) {
  const offDates = Object.entries(history).filter(([,shift])=>['O','C/O','CO'].includes(shift)).map(([date])=>date).sort();
  for (let i=1;i<offDates.length;i++) {
    const days = (Date.parse(offDates[i]) - Date.parse(offDates[i-1])) / 86400000;
    if (days > 9) return {from:offDates[i-1],to:offDates[i],days};
  }
  return null;
}

function showWeeklyOffGapWarnings(savedEntries) {
  const ids = new Set(savedEntries.map(entry=>entry.empId));
  for (const employee of getEmps()) {
    if (!ids.has(employee.id)) continue;
    const history = {};
    for (let i=0;i<60;i++) {
      const day=addDays(TODAY_STR,-i);
      history[day]=getShift(employee,day);
    }
    const gap=findWeeklyOffGap(history);
    if (gap) toast(employee.name + ' · ' + L('साप्ताहिक अवकाश में अंतर: ','Weekly Off gap: ') + gap.days +
      L(' दिन। अनुसूची की समीक्षा करें।',' days. Review the schedule.'));
  }
}

async function applyHolidaysToTeam(dates){
  if (!await _ensureWriteAuth()) throw new Error(L('फ़ोन सत्यापित करें','Verify phone first'));
  const result = await window._fbCall('grantHolidayCredits', {dates, companyId:SESSION.viewCompanyId || SESSION.companyId});
  _cache.overrides = await fbGet('overrides') || {};
  if (typeof invalidateShiftCache === 'function') invalidateShiftCache();
  return result.granted;
}



function getManagerLeaveTypeLabels(){
  try{
    const q = window._leaveQuotaLast || null;
    return _typesFromLeaveQuota(q).map(t=>t.label);
  }catch(e){
    return ['Casual Leave (CL)','Sick Leave (SL)','Earned Leave (EL)','Other'];
  }
}

async function prefetchLeaveQuotaForChips(){
  try{
    const keys = [];
    try{ if(typeof myShiftConfigKey==='function' && myShiftConfigKey()) keys.push('leaveQuotas/'+myShiftConfigKey()); }catch(e){}
    if(SESSION && SESSION.mobile) keys.push('leaveQuotas/'+(typeof _normMobileKey==='function'?_normMobileKey(SESSION.mobile):SESSION.mobile));
    if(SESSION && SESSION.managerId) keys.push('leaveQuotas/'+(typeof _normMobileKey==='function'?_normMobileKey(SESSION.managerId):SESSION.managerId));
    keys.push('leaveQuotas/default');
    for(const k of keys){
      try{
        const r = await fbGet(k);
        if(r && typeof r==='object' && Object.keys(r).length){
          window._leaveQuotaLast = r;
          const ck = (typeof myShiftConfigKey==='function' && myShiftConfigKey()) || '';
          if(ck){ window._leaveQuotaCache = window._leaveQuotaCache||{}; window._leaveQuotaCache[ck]=r; }
          break;
        }
      }catch(e){}
    }
  }catch(e){}
}

function localizedShiftSaveError(message) {
  if (String(message).startsWith('Unresolved C-Off history')) {
    return L('इस तारीख का ऐतिहासिक सी-ऑफ रिकॉर्ड सत्यापित करने के लिए व्यवस्थापक से कहें।',
      'Ask an administrator to verify the historical C-Off record for this date.');
  }
  return L('❌ सहेजना विफल: ','❌ Save failed: ') + String(message).slice(0,120);
}

let _shiftSaveInFlight = false;
let _myShiftSaveAgain = false;
function _showSaveError(message) {
  const list = document.getElementById(_currentTab === 'myshift' ? 'saveBarListMy' : 'saveBarList');
  if (!list) return;
  let error = document.getElementById('saveBarPermErr');
  if (!error) {
    error = document.createElement('div');
    error.id = 'saveBarPermErr';
    error.className = 'shift-save-error';
    error.setAttribute('role','alert');
  }
  list.before(error);
  error.textContent = message;
}

const _shiftRequests = new Map();
const _shiftRetryLedger = 'mp_shift_retry_ids_r21';
function _shiftRetryIds() {
  try {
    const entries=JSON.parse(localStorage.getItem(_shiftRetryLedger) || '{}');
    return Object.fromEntries(Object.entries(entries).filter(([,value])=>value?.until>Date.now() &&
      /^[0-9a-f-]{36}$/.test(value.requestId) && ['en','hi'].includes(value.notificationLanguage)).slice(-24));
  } catch (_) { return {}; }
}
function _rememberShiftRetry(digest,request) {
  try {
    const entries=_shiftRetryIds();
    if (request) entries[digest]={requestId:request.requestId,notificationLanguage:request.notificationLanguage,
      until:Date.now()+24*60*60*1000};
    else delete entries[digest];
    localStorage.setItem(_shiftRetryLedger,JSON.stringify(entries));
  } catch (_) {}
}
function _canonicalShiftPayload(value) {
  if (Array.isArray(value)) return value.map(_canonicalShiftPayload);
  if (value && typeof value==='object') return Object.fromEntries(Object.keys(value).sort()
    .map(key=>[key,_canonicalShiftPayload(value[key])]));
  return value;
}
async function _submitShiftSave(updates,meta) {
  const uid=SESSION.authUid;
  const data=_canonicalShiftPayload({updates,meta});
  const key=uid+'|'+JSON.stringify(data);
  let digest;
  if(crypto.subtle) {
    const encoded=new TextEncoder().encode(key);
    digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoded)),byte=>
      byte.toString(16).padStart(2,'0')).join('');
  }
  if (uid!==SESSION.authUid || uid!==window._fbAuth?.currentUser?.uid) throw Error('Verified account changed');
  const prior=_shiftRequests.get(key) || (digest && _shiftRetryIds()[digest]);
  const request={...data,requestId:prior?.requestId || crypto.randomUUID(),
    notificationLanguage:prior?.notificationLanguage || L('hi','en')};
  _shiftRequests.set(key,request);
  if(digest) _rememberShiftRetry(digest,request);
  const clear=()=>{
    _shiftRequests.delete(key);
    if(digest) _rememberShiftRetry(digest,null);
  };
  try {
    const result=await window._fbCall('saveShiftBatch',prior ? {...request,checkReceipt:true} : request);
    if (!result?.ok) throw new Error(L('सहेजने की पुष्टि नहीं हुई।','Save was not confirmed.'));
    clear();
    return {requestId:result.requestId || request.requestId,previouslyCommitted:result.previouslyCommitted === true};
  } catch (error) {
    if (error.details?.commit === 'none' || ['functions/permission-denied','functions/failed-precondition',
        'functions/invalid-argument','functions/unauthenticated'].includes(error.code)) clear();
    throw error;
  }
}

const _shiftWhatsAppStorage = 'mp_shift_whatsapp_queue';
let _shiftWhatsAppAway = false;
let _shiftWhatsAppBusy = false;
let _shiftWhatsAppMemory;
let _shiftWhatsAppOpenedUid;
let _shiftWhatsAppLaunch; // in-memory evidence for this tab and this attempt only
function _readShiftWhatsApp() {
  let state;
  try { state=JSON.parse(localStorage.getItem(_shiftWhatsAppStorage) || 'null'); } catch (_) { state=_shiftWhatsAppMemory; }
  return SESSION.authUid && state?.uid === SESSION.authUid && state.expiresAt > Date.now() ? state : null;
}
function _storeShiftWhatsApp(state) {
  _shiftWhatsAppMemory = state;
  try {
    if (state) localStorage.setItem(_shiftWhatsAppStorage,JSON.stringify(state));
    else localStorage.removeItem(_shiftWhatsAppStorage);
  } catch (_) {}
}
function _clearShiftWhatsApp() {
  _storeShiftWhatsApp(null);
  _shiftWhatsAppAway=false;
  _shiftWhatsAppOpenedUid=undefined;
  _shiftWhatsAppLaunch=undefined;
  document.getElementById('shiftWhatsAppFallback')?.remove();
  _shiftRequests.clear();
}
function _cleanShiftWhatsAppText(value) {
  // Saved templates may contain a damaged emoji or CRLF copied from another app.
  return String(value || '').replace(/[\uD800-\uDFFF]/gu,'').replace(/[\uFFFD\uFEFF]/g,'')
    .replace(/^\s*[\uFE0E\uFE0F]/u,'').replace(/\r\n?/g,'\n').trim();
}
function _openShiftWhatsApp(number,message) {
  const text = encodeURIComponent(_cleanShiftWhatsAppText(message));
  if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
    return new Promise(resolve=>{
      const link=document.createElement('a');
      link.href='whatsapp://send?phone='+number+'&text='+text;
      let timer;
      const finish=opened=>{
        clearTimeout(timer);
        document.removeEventListener('visibilitychange',onVisibility);
        window.removeEventListener('pagehide',onPageHide);
        resolve(opened);
      };
      const onVisibility=()=>{ if (document.hidden) finish(true); };
      const onPageHide=()=>finish(true);
      document.addEventListener('visibilitychange',onVisibility);
      window.addEventListener('pagehide',onPageHide,{once:true});
      timer=setTimeout(()=>finish(false),1300);
      try {
        link.hidden=true;
        document.body.append(link);
        link.click();
      } catch (_) { finish(false); }
      finally { link.remove(); }
    });
  }
  try {
    const tab = window.open('https://wa.me/'+number+'?text='+text,'_blank');
    if (!tab) return false;
    try { tab.opener=null; } catch (_) {}
    return true;
  } catch (_) { return false; }
}
function _finishShiftWhatsAppHandoff(attemptId) {
  const state=_readShiftWhatsApp();
  if (!state?.items.length || state.attempt!==attemptId) return false;
  state.items.shift();
  state.waiting=state.items.length>0;
  delete state.attempt;
  _storeShiftWhatsApp(state); // keep request-ID deduplication ledger even when empty
  _shiftWhatsAppLaunch=undefined;
  document.getElementById('shiftWhatsAppFallback')?.remove();
  return true;
}
function _noteShiftWhatsAppBackground() {
  _shiftWhatsAppAway=true;
  const launch=_shiftWhatsAppLaunch;
  if (launch && Date.now()-launch.at<=10000) launch.backgrounded=true;
}
function _showShiftWhatsAppFallback() {
  const pending=_readShiftWhatsApp();
  if (!pending?.items.length || pending.waiting) { document.getElementById('shiftWhatsAppFallback')?.remove(); return; }
  if (document.getElementById('shiftWhatsAppFallback')) return;
  const banner = document.createElement('div');
  banner.id='shiftWhatsAppFallback';
  banner.className='shift-whatsapp-fallback';
  banner.setAttribute('role','status');
  const text = document.createElement('span');
  text.textContent=L('WhatsApp खुलने की पुष्टि नहीं मिली। यदि संदेश भेज चुके हैं, अगला सदस्य चुनें।','WhatsApp opening could not be confirmed. If you already sent the message, choose Next employee.');
  const button = document.createElement('button');
  button.className='submit-btn';
  button.textContent=L('WhatsApp पर जाएँ','Continue to WhatsApp');
  button.onclick=()=>{
    _continueShiftWhatsApp(true);
    if (_shiftWhatsAppBusy) banner.querySelectorAll('button').forEach(b=>b.disabled=true);
  };
  const skip = document.createElement('button');
  skip.className='cancel-btn';
  skip.textContent=L('छोड़ें','Skip');
  skip.onclick=()=>{
    if (_shiftWhatsAppBusy) return;
    const state=_readShiftWhatsApp();
    if (state?.items.length) {
      state.items.shift();
      state.waiting=false;
      delete state.attempt;
      _storeShiftWhatsApp(state);
    }
    _shiftWhatsAppLaunch=undefined;
    banner.remove();
    _continueShiftWhatsApp(false);
  };
  const next=document.createElement('button');
  next.className='cancel-btn';
  next.textContent=L('अगला सदस्य (भेज दिया)','Next employee (already sent)');
  next.onclick=()=>{
    if (_shiftWhatsAppBusy) return;
    const state=_readShiftWhatsApp();
    if (!state?.items.length || state.waiting || !state.attempt) { banner.remove(); return; }
    if (!_finishShiftWhatsAppHandoff(state.attempt)) return;
    const current=_readShiftWhatsApp();
    if (current?.items.length) {
      current.waiting=false;
      _storeShiftWhatsApp(current);
      _continueShiftWhatsApp(true); // direct tap gives native launch a user gesture
    }
  };
  banner.append(text,button,next,skip);
  document.body.append(banner);
}
function _continueShiftWhatsApp(manual=false) {
  if (_shiftWhatsAppBusy || document.hidden || !SESSION.authUid || !SESSION.rosterLinked ||
      SESSION.authUid!==window._fbAuth?.currentUser?.uid || document.getElementById('mainContent')?.style.display!=='block') return;
  const attempt=async()=>{
    const state=_readShiftWhatsApp();
    if (!state?.items.length || state.waiting) { document.getElementById('shiftWhatsAppFallback')?.remove(); return; }
    if (state.attempt && !manual) { _showShiftWhatsAppFallback(); return; }
    while (state.items.length) {
      const changes=state.items[0];
      const item=_buildShiftSaveWaQueue(changes)[0];
      if (!item) { state.items.shift(); _storeShiftWhatsApp(state); continue; }

      // Record the attempt before leaving the PWA. An unknown outcome needs an explicit tap.
      const attemptId=crypto.randomUUID();
      state.attempt=attemptId;
      _storeShiftWhatsApp(state);
      _shiftWhatsAppAway=false;
      _shiftWhatsAppLaunch={id:attemptId,at:Date.now(),backgrounded:false};
      document.getElementById('shiftWhatsAppFallback')?.remove();
      const opened=await _openShiftWhatsApp(item.emp.phone,item.msgLines);
      // Read back any messages added during launch; never restore a logged-out user's queue.
      const current=_readShiftWhatsApp();
      if (!current || current.attempt!==attemptId) return;
      if (opened || (_shiftWhatsAppLaunch?.id===attemptId && _shiftWhatsAppLaunch.backgrounded)) {
        _finishShiftWhatsAppHandoff(attemptId);
      } else _showShiftWhatsAppFallback();
      return;
    }
    document.getElementById('shiftWhatsAppFallback')?.remove();
  };
  _shiftWhatsAppBusy=true;
  const run = !manual && navigator.locks
    ? navigator.locks.request('manpower-shift-whatsapp',{ifAvailable:true},lock=>lock && attempt())
    : attempt();
  run.catch(()=>_showShiftWhatsAppFallback()).finally(()=>{
    _shiftWhatsAppBusy=false;
    document.querySelectorAll('#shiftWhatsAppFallback button:disabled').forEach(button=>{button.disabled=false;});
    if (_shiftWhatsAppAway && !document.hidden) _resumeShiftWhatsApp();
  });
}
function _resumeShiftWhatsApp(restored=false) {
  if (_shiftWhatsAppBusy || document.hidden || SESSION.authUid!==window._fbAuth?.currentUser?.uid) return;
  let state=_readShiftWhatsApp();
  // A native handoff can hide the page AFTER the 1.3s fallback timer.
  // Consume only that exact attempt, never a restored or unrelated queue item.
  const launch=_shiftWhatsAppLaunch;
  if (launch?.backgrounded && state?.attempt===launch.id) {
    _finishShiftWhatsAppHandoff(launch.id);
    state=_readShiftWhatsApp();
  }
  if (!state?.items.length) {
    document.getElementById('shiftWhatsAppFallback')?.remove();
    _shiftWhatsAppAway=false;
    return;
  }
  if (state.waiting) {
    if (!_shiftWhatsAppAway && !restored) return;
    state.waiting=false;
    _storeShiftWhatsApp(state);
  }
  _shiftWhatsAppAway=false;
  _continueShiftWhatsApp();
}
document.addEventListener('visibilitychange',()=>{
  if (document.hidden) _noteShiftWhatsAppBackground();
  else _resumeShiftWhatsApp();
});
window.addEventListener('pagehide',()=>{ if (_shiftWhatsAppLaunch || _readShiftWhatsApp()?.waiting) _noteShiftWhatsAppBackground(); });
window.addEventListener('blur',()=>{ const state=_readShiftWhatsApp(); if (state?.waiting || state?.attempt) _shiftWhatsAppAway=true; });
window.addEventListener('focus',()=>_resumeShiftWhatsApp());
window.addEventListener('pageshow',event=>{if(event.persisted) _resumeShiftWhatsApp();});
document.addEventListener('mp-roster-open',()=>{
  if (_shiftWhatsAppOpenedUid===SESSION.authUid) return;
  const uid=SESSION.authUid;
  _shiftWhatsAppOpenedUid=uid;
  if (!_readShiftWhatsApp()?.items.length) return;
  Promise.resolve(typeof getShiftConfig==='function' ? getShiftConfig() : null).then(()=>{
    if (SESSION.authUid===uid) _resumeShiftWhatsApp(true);
  });
});
function _confirmSavedShifts(count,entries,requestId) {
  toast(L('✅ शिफ्ट सहेजी गईं','✅ Shifts saved')+' ('+count+')');
  if (!entries.length || !SESSION.authUid || !SESSION.rosterLinked) return;
  const state=_readShiftWhatsApp() || {uid:SESSION.authUid,items:[],queued:[],waiting:false};
  if (state.queued.includes(requestId)) return;
  const groups = _buildShiftSaveWaQueue(entries).map(item=>item.changes.map(({empId,date,newShift,currentShift,oldShift})=>
    ({empId,date,newShift,currentShift,oldShift})));
  if (!groups.length) return;
  state.items.push(...groups);
  state.queued=[...state.queued.slice(-39),requestId];
  state.expiresAt=Date.now()+60*60*1000;
  _storeShiftWhatsApp(state);
  _continueShiftWhatsApp();
}

function _applyConfirmedShiftOverrides(updates) {
  _cache.overrides ||= {};
  for (const [key,value] of Object.entries(updates)) {
    if (value === null) delete _cache.overrides[key];
    else _cache.overrides[key] = value;
  }
  window._fbNoteConfirmedShiftOverrides?.(_cache.overrides);
  invalidateShiftCache();
}

function _confirmEarlierShiftSave() {
  toast(L('पिछली शिफ्ट सहेजने की पुष्टि हुई।','Earlier shift save confirmed.'));
  window._fbRefreshRoster?.(['overrides']);
}

async function saveAllShiftChanges(opts = {}) {
  if (_shiftSaveInFlight) return;
  const {stayOnMyShift = false} = opts;
  const entries = Object.values(_pendingShiftChanges);
  if(!entries.length){ toast(L('कोई बदलाव नहीं है','No changes to save')); return; }

  const selector = stayOnMyShift ? '#schedSaveBarMyShift' : '#schedSaveBar';
  const saveBtn = document.querySelector(selector+' button[onclick*="saveAllShiftChanges"]');
  const origBtnHtml = saveBtn ? saveBtn.innerHTML : L('💾 सहेजें','💾 Save shifts');
  const showSaving = () => { if(saveBtn){ saveBtn.innerHTML=L('⏳ सहेजा जा रहा है...','⏳ Saving...'); saveBtn.disabled=true; }};
  const restoreBtn = () => { if(saveBtn){ saveBtn.innerHTML=origBtnHtml; saveBtn.disabled=false; }};
  _shiftSaveInFlight = true;
  const uid = SESSION.authUid;
  const company = myCompanyId();
  const sameContext = () => uid === SESSION.authUid && uid === window._fbAuth?.currentUser?.uid && company === myCompanyId();
  let confirmed = false;
  showSaving();

  try{
    // ── 1) CRITICAL PATH: auth + single multi-path update only ──
    const updates = {};
    const metaUpdates = {};
    for(const e of entries){
      if(!e.empId || String(e.empId)==='undefined' || String(e.empId)==='null') throw new Error('Invalid employee identity. Refresh and retry; no shifts were saved.');
      updates[e.empId+'_'+e.date] = e.newShift;
      if(e.coMeta && typeof e.coMeta==='object'){
        metaUpdates[e.empId+'_'+e.date] = {...e.coMeta};
      } else if(typeof isHalfDayShift==='function' && isHalfDayShift(e.newShift)){
        metaUpdates[e.empId+'_'+e.date] = {
          type:'HLF',
          halfOf:(typeof parseHlfHalfOf==='function'?parseHlfHalfOf(e.newShift):'')
        };
      }
    }
    const savedEntries = entries.slice();

    const okAuth = await _ensureWriteAuth();
    if (!okAuth) {
      _showSaveError(L('सत्र की पुष्टि नहीं हुई। कनेक्शन जाँचें और फिर सहेजें।',
        'Could not verify your session. Check your connection and retry the save.'));
      return;
    }

    if (!sameContext()) return;
    const {requestId,previouslyCommitted} = await _submitShiftSave(updates,metaUpdates);
    if (!sameContext()) return;
    confirmed = true;
    document.getElementById('saveBarPermErr')?.remove();

    // Half-day / detail meta (history for single-click info)
    try{
      if(!previouslyCommitted){
        _cache.shiftCellMeta ||= {};
        for(const [key,value] of Object.entries(updates)){
          if(metaUpdates[key]) _cache.shiftCellMeta[key]=metaUpdates[key];
          else if(value!==_cache.overrides?.[key]) delete _cache.shiftCellMeta[key];
        }
      }
    }catch(metaErr){ console.warn('[shiftCellMeta]', metaErr); }

    // Apply to local cache immediately so UI is consistent without waiting for listeners
    if (!previouslyCommitted) _applyConfirmedShiftOverrides(updates);

    // Clear pending + UI RIGHT AWAY (before notifications)
    try{ savedEntries.forEach(entry=>{const key=entry.empId+"__"+entry.date;if(_pendingShiftChanges[key]===entry) delete _pendingShiftChanges[key];}); }catch(e){ _pendingShiftChanges = {}; }
    try{ if(typeof clearSchedUndoHistory==='function') clearSchedUndoHistory(); }catch(e){}
    restoreBtn();
    try{ _updateSaveBar(); }catch(e){}
    if (previouslyCommitted) _confirmEarlierShiftSave();
    else {
      try { _confirmSavedShifts(savedEntries.length,savedEntries,requestId); }
      catch (error) { console.warn('[WhatsApp queue]',error); }
      setTimeout(()=>void _saveShiftChangesBackground(savedEntries).catch(error=>console.warn('[save follow-up]',error)),0);
    }
    if (_currentTab === 'myshift') {
      try { renderMyShift(); } catch (error) { console.warn('[my shift render]',error.name); }
    }
    _refreshTabs(['schedule','myshift','home']);
  } catch (error) {
    console.warn('[shift save]',error.code || error.message);
    const unknown = error.details?.commit === 'unknown' || (error.details?.commit !== 'none' &&
      ['functions/deadline-exceeded','functions/unavailable','functions/internal'].includes(error.code));
    const friendly = unknown ? L('सहेजने की पुष्टि नहीं हुई। इन्हीं बदलावों को दोबारा सुरक्षित तरीके से सहेजें।','Save could not be confirmed. You can safely retry the same edits.') : error.code === 'functions/permission-denied'
      ? L('इस शिफ्ट को बदलने की अनुमति नहीं है। व्यवस्थापक से संपर्क करें।',
        'You do not have permission to change this shift. Contact your administrator.')
      : localizedShiftSaveError(error.message || error.code || 'Network error');
    toast(friendly);
    _showSaveError(friendly);
  } finally {
    _shiftSaveInFlight = false;
    restoreBtn();
    if (confirmed && stayOnMyShift && sameContext() && _myShiftSaveAgain) {
      _myShiftSaveAgain = false;
      if (Object.keys(_pendingShiftChanges).length) void saveAllShiftChanges({stayOnMyShift:true});
    } else _myShiftSaveAgain = false;
  }
}

/** Build WhatsApp queue purely from local emp/config cache (no awaits). */
function _buildShiftSaveWaQueue(savedEntries){
  const byEmp = {};
  for(const e of savedEntries){
    if(!byEmp[e.empId]) byEmp[e.empId] = [];
    byEmp[e.empId].push(e);
  }
  const waQueue = [];
  const _waCfg = (typeof getShiftConfigSync==='function' ? getShiftConfigSync() : {}) || {};
  if(_waCfg.waNotifyOnSave === false) return waQueue;

  const _typeOn = (flag) => flag !== false;
  const emps = new Map((getEmps() || []).map(employee => [employee.id,employee]));

  for(const [empId, changes] of Object.entries(byEmp)){
    try{
      const emp = emps.get(empId);
      if(!emp) continue;
      if (!SESSION.rosterLinked || !SESSION.empObjId || emp.id === SESSION.empObjId) continue;
      const rawNumber=String(emp.phone || emp.mobile || '').trim().replace(/[()\s.-]/g,'');
      const phone = /^[6-9]\d{9}$/.test(rawNumber) ? '91'+rawNumber : rawNumber.replace(/^(?:\+|00)/,'');
      if (!/^\d{8,15}$/.test(phone) || phone.startsWith('0') || (phone.startsWith('91') && !/^91[6-9]\d{9}$/.test(phone))) continue;

      const language = typeof getEmpPreferredLang==='function' ? getEmpPreferredLang(emp) : undefined;
      const locale = language==='hi' ? 'hi-IN' : 'en-IN';
      const personName = _cleanShiftWhatsAppText(emp.name).replace(/\s+/gu,' ');
      const managerName = _cleanShiftWhatsAppText(SESSION.name).replace(/\s+/gu,' ') || 'Manager';
      const dateOptions = {day:'numeric',month:'short',year:'numeric'};
      const todayFmt = new Date().toLocaleDateString(locale,{...dateOptions,timeZone:'Asia/Kolkata'});
      const _fmtDate = date => {
        const parsed=new Date(date+'T00:00:00Z');
        return Number.isFinite(parsed.getTime()) ? parsed.toLocaleDateString(locale,{...dateOptions,timeZone:'UTC'}) : date;
      };
      const buckets = { GP:[], CO:[], Ab:[], L:[], H:[], OTHER:[] };
      changes.forEach(c=>{
        const ns = String(c.newShift||'').toUpperCase();
        if(ns==='GP') buckets.GP.push(c);
        else if(ns==='C/O' || ns==='CO' || ns==='C-OFF' || ns==='COFF') buckets.CO.push(c);
        else if(ns==='AB' || ns==='ABSENT' || ns==='ABS') buckets.Ab.push(c);
        else if(ns==='L') buckets.L.push(c);
        else if(ns==='H') buckets.H.push(c);
        else buckets.OTHER.push(c);
      });

      const _msgParts = [];
      const pushMsg = (msgLines) => {
        if(!msgLines) return;
        let t = _cleanShiftWhatsAppText(msgLines);
        t = t.replace(/\n?📱\s*Check Complete Shift[\s\S]*$/i, '').trim();
        t = t.replace(/\n?📲\s*\*?Android[\s\S]*?(?=\n\n|$)/gi, '').trim();
        t = t.replace(/\n?🍎💻\s*\*?iPhone[\s\S]*?(?=\n\n|$)/gi, '').trim();
        t = t.replace(/\n?https:\/\/(?:play\.google\.com|manpower\.vkstech\.com)[^\s]*/gi, '').trim();
        t = t.replace(/\n{3,}/g, '\n\n').trim();
        if(t) _msgParts.push(t);
      };

      if(buckets.GP.length && _typeOn(_waCfg.waGPEnabled)){
        const datesList = buckets.GP.map(c=>'• '+_fmtDate(c.date)).join('\n');
        const tpl = (typeof getWATemplate==='function')
          ? getWATemplate('waGPTemplate', _waCfg.waGPTemplate, language)
          : '';
        const msgLines = (typeof _fillNotifTemplate==='function')
          ? _fillNotifTemplate(tpl, { name: personName, date: todayFmt, dates: datesList, manager: managerName, changes: datesList })
          : (`🔔 Gate Pass\n${personName}\n${datesList}`);
        pushMsg(msgLines);
      }
      if(buckets.CO.length && _typeOn(_waCfg.waCOEnabled !== undefined ? _waCfg.waCOEnabled : (_waCfg.waCOffEnabled !== undefined ? _waCfg.waCOffEnabled : true))){
        const datesList = buckets.CO.map(c=>'• '+_fmtDate(c.date)).join('\n');
        // C-Off date = actual schedule dates marked C/O (not "today")
        const coffDateStr = buckets.CO.map(c=>_fmtDate(c.date)).join(', ');
        // Reason from pending entry if present, else leave record, else default
        let reasonStr = '';
        try{
          const reasons = [];
          buckets.CO.forEach(c=>{
            if(c.reason) reasons.push(String(c.reason));
            else {
              try{
                const leaves = (_cache && _cache.leaves) || {};
                const arr = Array.isArray(leaves) ? leaves : Object.values(leaves||{});
                const hit = arr.find(l=>l && String(l.empId)===String(empId) && (l.leaveType||'').match(/C-Off|Comp|CO/i) && (l.from===c.date || l.coffDate===c.date || l.to===c.date));
                if(hit && hit.reason) reasons.push(String(hit.reason));
              }catch(e2){}
            }
          });
          reasonStr = [...new Set(reasons.filter(Boolean))].join('; ');
        }catch(e){}
        if(!reasonStr) reasonStr = 'Schedule marked C-Off';
        const tpl = (typeof getWATemplate==='function')
          ? getWATemplate('waCOTemplate', _waCfg.waCOTemplate || _waCfg.waCOffTemplate, language)
          : '';
        let msgLines = (typeof _fillNotifTemplate==='function')
          ? _fillNotifTemplate(tpl, {
              name: personName,
              date: coffDateStr,
              dates: datesList,
              coffDate: coffDateStr,
              reason: reasonStr,
              manager: managerName,
              changes: datesList
            })
          : '';
        if(!msgLines || !_cleanShiftWhatsAppText(msgLines)){
          msgLines = '🔄 *Man Power — C-Off*\n_'+coffDateStr+'_\n\nनमस्ते *'+emp.name+'*,\n\nआपको *Compensatory Off (C-Off)* दिया गया है।\n\n📅 *C-Off Date:* '+coffDateStr+'\n📝 *कारण:* '+reasonStr+'\n\n_— '+(SESSION.name||'Manager')+'_';
        }
        // Ensure placeholders not left blank if template used unknown keys
        msgLines = String(msgLines).replace(/\{coffDate\}/g, coffDateStr).replace(/\{reason\}/g, reasonStr).replace(/\{dates\}/g, datesList);
        pushMsg(msgLines);
      }
if(buckets.Ab.length && _typeOn(_waCfg.waAbsentEnabled !== undefined ? _waCfg.waAbsentEnabled : (_waCfg.waAbEnabled !== undefined ? _waCfg.waAbEnabled : true))){
        const datesList = buckets.Ab.map(c=>'• '+_fmtDate(c.date)).join('\n');
        const tpl = (typeof getWATemplate==='function')
          ? getWATemplate('waAbsentTemplate', _waCfg.waAbsentTemplate || _waCfg.waAbTemplate, language)
          : (_waCfg.waAbsentTemplate || '');
        let msgLines = (typeof _fillNotifTemplate==='function')
          ? _fillNotifTemplate(tpl, { name: personName, date: todayFmt, dates: datesList, manager: managerName, changes: datesList })
          : '';
        if(!msgLines || !_cleanShiftWhatsAppText(msgLines)){
          msgLines = '⚠️ *Man Power — Absent*\n_'+todayFmt+'_\n\n*ध्यान दें '+emp.name+'*,\n\nआप *बिना अनुमति* अनुपस्थित (Absent) चिह्नित किए गए हैं:\n'+datesList+'\n\nतुरंत प्रबंधक से संपर्क करें।\n_— '+(SESSION.name||'Manager')+'_';
        }
        pushMsg(msgLines);
      }
      if(buckets.L.length && _typeOn(_waCfg.waLeaveEnabled !== undefined ? _waCfg.waLeaveEnabled : true)){
        const datesList = buckets.L.map(c=>'• '+_fmtDate(c.date)).join('\n');
        const tpl = (typeof getWATemplate==='function')
          ? getWATemplate('waLeaveTemplate', _waCfg.waLeaveTemplate, language)
          : '';
        const msgLines = (typeof _fillNotifTemplate==='function')
          ? _fillNotifTemplate(tpl, { name: personName, date: todayFmt, dates: datesList, manager: managerName, changes: datesList })
          : (`🔔 Leave\n${personName}\n${datesList}`);
        pushMsg(msgLines);
      }
      if(buckets.H.length && _typeOn(_waCfg.waHolidayEnabled)){
        const datesList = buckets.H.map(c=>'• '+_fmtDate(c.date)).join('\n');
        const tpl = (typeof getWATemplate==='function')
          ? getWATemplate('waHolidayTemplate', _waCfg.waHolidayTemplate, language)
          : '';
        const msgLines = (typeof _fillNotifTemplate==='function')
          ? _fillNotifTemplate(tpl, { name: personName, date: todayFmt, dates: datesList, manager: managerName, changes: datesList })
          : (`🔔 Holiday\n${personName}\n${datesList}`);
        pushMsg(msgLines);
      }
      if(buckets.OTHER.length && _typeOn(_waCfg.waShiftEnabled)){
        const shiftNames = (typeof getShiftDisplayNames==='function'?getShiftDisplayNames():{}) || {};
        let changeLines = '';
        for(const c of buckets.OTHER){
          const fmtD = _fmtDate(c.date);
          const oldS = c.currentShift || c.oldShift || '—';
          const newS = c.newShift || '—';
          changeLines += `• ${fmtD}: ${shiftNames[oldS]||oldS} → *${shiftNames[newS]||newS}*\n`;
        }
        const tpl = ((typeof getWATemplate==='function')
          ? getWATemplate('waShiftTemplate', _waCfg.waShiftTemplate, language)
          : '') || '';
        const msgLines = tpl
          ? _fillNotifTemplate(tpl,{name:personName,manager:managerName,date:todayFmt,changes:changeLines.trim()})
          : (`🔔 *Shift Update*\n\n${personName}\n${changeLines}`);
        pushMsg(msgLines);
      }

      if(_msgParts.length){
        let combined = _msgParts.join('\n\n————————\n\n');
        if(typeof _appendWaAppLink==='function') combined = _appendWaAppLink(combined);
        waQueue.push({ emp: Object.assign({}, emp, { phone: phone }), msgLines: combined, changes: changes });
      }
    }catch(ne){ console.warn('wa queue emp', ne); }
  }
  return waQueue;
}

/** Non-blocking OD cleanup and Weekly Off warnings after the atomic save. */
async function _saveShiftChangesBackground(savedEntries){
  const uid = SESSION.authUid;
  if (!uid || window._fbAuth?.currentUser?.uid !== uid) return;
  // OD cleanup in parallel
  try{
    const odJobs = [];
    for(const e of savedEntries){
      const wasOD = String(e.currentShift||'').toUpperCase() === 'OD';
      const nowOD = String(e.newShift||'').toUpperCase() === 'OD';
      if(wasOD && !nowOD && typeof _removeODRecordsForEmpDate==='function'){
        odJobs.push(_removeODRecordsForEmpDate(e.empId, e.date));
      }
    }
    if(odJobs.length) await Promise.all(odJobs.map(p=>p.catch(err=>{ console.warn('[od]', err); })));
  }catch(odErr){ console.warn('[save] OD cleanup', odErr); }

  if (window._fbAuth?.currentUser?.uid !== uid || SESSION.authUid !== uid) return;
  try{ showWeeklyOffGapWarnings(savedEntries); }catch(e){ console.warn('[weekly off review]', e); }
}



function handleShiftBtnClick(empId, empName, date, currentShift, shiftVal){
  if(shiftVal === 'C/O'){
    closeModal();
    openCompOffDetails(empId, empName, date, currentShift);
  } else if(shiftVal === 'OD'){
    closeModal();
    openODDetails(empId, empName, date, currentShift);
  } else if(shiftVal === 'L'){
    openLeaveReasonModal(empId, empName, date, currentShift);
  } else if(shiftVal === 'HLF' || shiftVal === '½' || String(shiftVal).toUpperCase()==='1/2'){
    closeModal();
    openHlfHalfPicker(empId, empName, date, currentShift);
  } else if(shiftVal === '__DUAL__'){
    closeModal();
    openDualShiftPicker(empId, empName, date, currentShift);
  } else if(shiftVal === '__TRIPLE__'){
    closeModal();
    openTripleShiftPicker(empId, empName, date, currentShift);
  } else if(shiftVal === '__TIME__'){
    closeModal();
    setTimeout(function(){
      try{
        if(typeof _mpOpenTimeLegendStep==='function'){
          _mpOpenTimeLegendStep(empId, empName, date, currentShift, currentShift||'', {_timeDone:false, _timeOnly:true});
        } else if(typeof mpTimeSegmentsFormHtml==='function'){
          // fallback: open time form for current shift without changing code
          _mpOpenTimeLegendStep(empId, empName, date, currentShift, currentShift||'', {_timeOnly:true});
        } else {
          toast(typeof L==='function'?L('Time legend उपलब्ध नहीं','Time legend not available'):'Time legend not available');
        }
      }catch(err){ console.warn('[time btn]', err); toast(L('समय प्रविष्टि विफल','Time entry failed')); }
    }, 40);
  } else {
    try{ closeModal(); }catch(e){}
    setTimeout(function(){
      stageSingleShiftChange(empId, empName, date, currentShift, shiftVal);
    }, 40);
  }
}

/** Dual Shift: all combinations of manager-active work shifts (incl. A2/B2/C2…). */
function openDualShiftPicker(empId, empName, date, currentShift){
  let codes = [];
  try{
    if(typeof getActiveWorkShifts==='function')
      codes = getActiveWorkShifts().map(s=>String(s.code));
  }catch(e){}
  if(!codes.length){
    try{
      const cfg=getShiftConfigSync()||{};
      codes=(cfg.shifts||[]).filter(s=>s&&s.active!==false&&s.kind!=='status').map(s=>String(s.code));
    }catch(e){}
  }
  codes = codes.filter(Boolean);
  if(codes.length<2){
    toast(typeof L==='function'?L('⚠️ Dual के लिए कम से कम 2 active work shifts चाहिए','⚠️ Need at least 2 active work shifts for Dual'):'Need 2+ active shifts');
    editShiftCell(empId, empName, date, currentShift);
    return;
  }
  const pairs=[];
  for(let i=0;i<codes.length;i++){
    for(let j=0;j<codes.length;j++){
      if(i===j) continue;
      pairs.push([codes[i], codes[j]]);
    }
  }
  // Prefer unordered unique a+b with a<b by string then ordered both ways for clarity — show a+b for i<j only
  const seen=new Set();
  const uniq=[];
  pairs.forEach(function(p){
    const v=p[0]+'+'+p[1];
    const rev=p[1]+'+'+p[0];
    if(seen.has(v)||seen.has(rev)) return;
    seen.add(v);
    uniq.push(p);
  });
  const fmtD=(()=>{try{return new Date(date+'T12:00:00').toLocaleDateString((typeof mpLocale==='function'?mpLocale():'en-IN'),{day:'numeric',month:'short',year:'numeric'});}catch(e){return date;}})();
  const btns=uniq.map(function(p){
    const v=p[0]+'+'+p[1];
    const st1=(typeof mpShiftStyle==='function'?mpShiftStyle(p[0]):{bg:'#334155'});
    const st2=(typeof mpShiftStyle==='function'?mpShiftStyle(p[1]):{bg:'#334155'});
    return `<button type="button" onclick="stageSingleShiftChange('${empId}','${String(empName).replace(/'/g,"\\'")}','${date}','${String(currentShift||'').replace(/'/g,"\\'")}','${v}')"
      style="padding:12px 10px;border:2px solid var(--border2);border-radius:12px;background:var(--card);cursor:pointer;font-weight:700;display:flex;align-items:center;gap:8px">
      <span style="display:inline-flex;gap:4px">
        <span style="padding:4px 8px;border-radius:6px;background:${st1.bg};color:#fff;font-weight:900;font-size:12px">${p[0]}</span>
        <span style="color:#a78bfa;font-weight:900">+</span>
        <span style="padding:4px 8px;border-radius:6px;background:${st2.bg};color:#fff;font-weight:900;font-size:12px">${p[1]}</span>
      </span>
      <span style="font-size:13px;color:var(--text)">Dual ${p[0]}+${p[1]}</span>
    </button>`;
  }).join('');
  openModal(`<div class="modal-handle"></div>
    <div class="modal-title">🔀 ${typeof L==='function'?L('Dual Shift','Dual Shift'):'Dual Shift'}</div>
    <div style="font-size:12px;color:var(--muted2);margin-bottom:10px"><b>${escHtml(empName)}</b> · ${fmtD}</div>
    <div style="font-size:11px;color:#64748b;margin-bottom:10px">${typeof L==='function'?L('Manager के active shifts की जोड़ी चुनें','Pick a pair from manager-active shifts'):'Pick a pair from active shifts'}</div>
    <div style="display:flex;flex-direction:column;gap:8px;max-height:55vh;overflow-y:auto">${btns}</div>
    <button class="cancel-btn" style="margin-top:12px" onclick="editShiftCell('${empId}','${String(empName).replace(/'/g,"\\'")}','${date}','${String(currentShift||'').replace(/'/g,"\\'")}')">← ${typeof L==='function'?L('वापस','Back'):'Back'}</button>`);
}
try{ window.openDualShiftPicker=openDualShiftPicker; }catch(e){}


/** Triple duty: three distinct manager-active working shifts; saves a single A+B+C roster value. */
function openTripleShiftPicker(empId, empName, date, currentShift){
  let codes=[];
  try{if(typeof getActiveWorkShifts==='function') codes=getActiveWorkShifts().map(s=>String(s.code).toUpperCase());}catch(e){}
  if(!codes.length){
    try{const cfg=getShiftConfigSync()||{};codes=(cfg.shifts||[]).filter(s=>s&&s.active!==false&&s.kind!=='status').map(s=>String(s.code).toUpperCase());}catch(e){}
  }
  const statuses=new Set(['O','L','C/O','CO','HLF','AB','H','OD','GP','G']);
  codes=[...new Set(codes.filter(c=>c&&!statuses.has(c)&&/^[A-Z][A-Z0-9]{0,3}$/.test(c)))];
  if(codes.length<3){
    toast(L('⚠️ Triple Duty के लिए कम से कम 3 active working shifts चाहिए','⚠️ Triple Duty needs at least 3 active working shifts'));
    editShiftCell(empId,empName,date,currentShift);return;
  }
  window._mpTripleDutyContext={empId,empName,date,currentShift};
  const choices=[];
  for(let i=0;i<codes.length;i++)for(let j=i+1;j<codes.length;j++)for(let k=j+1;k<codes.length;k++)choices.push([codes[i],codes[j],codes[k]]);
  const buttons=choices.map(parts=>{
    const v=parts.join('+');
    const chips=parts.map(c=>{const st=typeof mpShiftStyle==='function'?mpShiftStyle(c):{bg:'#475569',fg:'#fff'};
      return '<span style="padding:5px 8px;border-radius:6px;background:'+st.bg+';color:'+(st.fg||'#fff')+';font-weight:900">'+c+'</span>';}).join('<span style="color:var(--text)">+</span>');
    return '<button type="button" onclick="mpApplyTripleDuty(&quot;'+v+'&quot;)" style="display:flex;align-items:center;gap:5px;padding:10px;border:1px solid var(--border2);border-radius:10px;background:var(--card);color:var(--text);cursor:pointer;font-weight:700">'+chips+'</button>';
  }).join('');
  openModal('<div class="modal-handle"></div><div class="modal-title">3× '+L('तीन शिफ्ट चुनें','Choose Triple Duty')+'</div>'+
    '<div style="color:var(--muted2);font-size:12px;margin:8px 0">'+escHtml(empName)+' · '+date+' · '+L('2 C-Off credits','2 C-Off credits')+'</div>'+
    '<div style="display:flex;flex-wrap:wrap;gap:8px;max-height:55vh;overflow:auto">'+buttons+'</div>'+
    '<button class="cancel-btn" onclick="mpTripleDutyBack()">'+L('वापस','Back')+'</button>');
}
function mpApplyTripleDuty(value){const c=window._mpTripleDutyContext;if(!c)return;stageSingleShiftChange(c.empId,c.empName,c.date,c.currentShift,value);}
function mpTripleDutyBack(){const c=window._mpTripleDutyContext;if(c)editShiftCell(c.empId,c.empName,c.date,c.currentShift);}
try{window.openTripleShiftPicker=openTripleShiftPicker;window.mpApplyTripleDuty=mpApplyTripleDuty;window.mpTripleDutyBack=mpTripleDutyBack;}catch(e){}

/** Half Day → pick which work shift the half belongs to (manager-ticked codes). */
function openHlfHalfPicker(empId, empName, date, currentShift){
  let work = [];
  try{
    if(typeof getActiveWorkShifts==='function') work = getActiveWorkShifts() || [];
  }catch(e){}
  if(!work.length){
    try{
      const cfg = (typeof getShiftConfigSync==='function'?getShiftConfigSync():{})||{};
      work = (cfg.shifts||[]).filter(s=>s&&s.code&&s.active!==false&&s.kind!=='status').map(s=>({code:s.code,label:s.label||s.code,start:s.start||'',end:s.end||''}));
    }catch(e){}
  }
  if(!work.length) work = [{code:'D',label:'Day Shift'},{code:'N',label:'Night Shift'},{code:'A',label:'A Shift'},{code:'G',label:'General Shift'}];
  const fmtD = (()=>{ try{ return new Date(date+'T12:00:00').toLocaleDateString((typeof mpLocale==='function'?mpLocale():'en-IN'),{day:'numeric',month:'short',year:'numeric',weekday:'short'}); }catch(e){ return date; }})();
  const btns = work.map(s=>{
    const st = (typeof mpShiftStyle==='function'?mpShiftStyle(s.code):{bg:'#334155',fg:'#fff'});
    const time = (s.start&&s.end)?(' '+s.start+'–'+s.end):'';
    const lab = (s.label||s.code)+time;
    const code = String(s.code).replace(/'/g,"\\'");
    return `<button type="button" onclick="confirmHlfHalf('${empId}','${String(empName).replace(/'/g,"\\'")}','${date}','${String(currentShift||'').replace(/'/g,"\\'")}','${code}')"
      style="padding:12px 10px;border:2px solid var(--border2);border-radius:12px;background:var(--card);color:var(--text);cursor:pointer;font-weight:700;text-align:left;display:flex;align-items:center;gap:10px">
      <span style="display:inline-flex;min-width:40px;height:28px;padding:0 6px;background:${st.bg};color:${st.fg||'#fff'};border-radius:6px;align-items:center;justify-content:center;font-weight:900;font-size:12px">½${escHtml(s.code)}</span>
      <span style="font-size:13px;line-height:1.3">${escHtml(lab)}</span>
    </button>`;
  }).join('');
  openModal(`<div class="modal-handle"></div>
    <div class="modal-title">½ ${typeof L==='function'?L('हाफ डे — किस शिफ्ट का?','Half Day — which shift?'):'Half Day — which shift?'}</div>
    <div style="font-size:12px;color:var(--muted2);margin-bottom:12px"><b>${escHtml(empName)}</b> · ${fmtD}</div>
    <div style="font-size:11px;color:#64748b;margin-bottom:10px;line-height:1.4">${typeof L==='function'?L('Manager द्वारा active किये गए shifts में से चुनें। इतिहास में रहेगा।','Pick from shifts the manager enabled. Saved in history.'):'Pick from manager-enabled shifts. Saved in history.'}</div>
    <div style="display:flex;flex-direction:column;gap:8px;max-height:55vh;overflow-y:auto">${btns}</div>
    <button class="cancel-btn" style="margin-top:14px" onclick="editShiftCell('${empId}','${String(empName).replace(/'/g,"\\'")}','${date}','${String(currentShift||'').replace(/'/g,"\\'")}')">← ${typeof L==='function'?L('वापस','Back'):'Back'}</button>`);
}
function confirmHlfHalf(empId, empName, date, currentShift, halfOf){
  const code = (typeof formatHlfCode==='function') ? formatHlfCode(halfOf) : ('HLF:'+String(halfOf||'').toUpperCase());
  const meta = { type:'HLF', halfOf:String(halfOf||'').toUpperCase(), markedAt: new Date().toISOString(), markedBy: (SESSION&&SESSION.name)||'Manager' };
  stageSingleShiftChange(empId, empName, date, currentShift, code, meta);
}
try{ window.openHlfHalfPicker=openHlfHalfPicker; window.confirmHlfHalf=confirmHlfHalf; }catch(e){}


function _leaveTypeLabel(code){
  const map={CL:'Casual Leave (CL)',SL:'Sick Leave (SL)',EL:'Earned Leave (EL)',CO:'Comp Off (CO)',ML:'Maternity (ML)',other:'Other',OTHER:'Other'};
  const c=String(code||'');
  return map[c] || map[c.toUpperCase()] || c.replace(/_/g,' ');
}
/** Leave chips = manager quota types with days > 0 (custom types included). */
function _typesFromLeaveQuota(q){
  const skip = new Set(['updatedAt','updatedBy','yearStart','yearEnd','custom']);
  if(!q || typeof q!=='object'){
    // Match _defaultLeaveQuotas: CL12 SL6 EL15 CO0 other5 → hide CO
    return [
      {code:'CL', label:_leaveTypeLabel('CL')},
      {code:'SL', label:_leaveTypeLabel('SL')},
      {code:'EL', label:_leaveTypeLabel('EL')},
      {code:'other', label:_leaveTypeLabel('other')}
    ];
  }
  let codes = Object.keys(q).filter(x=>!skip.has(x) && (typeof q[x]==='number' || !isNaN(Number(q[x]))));
  // custom array: [{name,days,key}]
  try{
    if(Array.isArray(q.custom)){
      q.custom.forEach(ct=>{
        const k = (ct && (ct.key||ct.code||ct.name)) ? String(ct.key||ct.code||ct.name).replace(/\s+/g,'_') : '';
        if(k && !codes.includes(k)) codes.push(k);
      });
    }
  }catch(e){}
  const positive = codes.filter(c=>Number(q[c])>0);
  const use = positive.length ? positive : codes.filter(c=>['CL','SL','EL','other'].includes(c));
  return use.map(c=>({code:c, label:_leaveTypeLabel(c)}));
}
async function _loadManagerLeaveQuota(){
  const keys = [];
  try{ if(typeof myShiftConfigKey==='function' && myShiftConfigKey()) keys.push('leaveQuotas/'+myShiftConfigKey()); }catch(e){}
  try{
    const mob = (typeof _normMobileKey==='function'?_normMobileKey(SESSION&&SESSION.mobile||''):'');
    if(mob){
      keys.push('leaveQuotas/mgr:'+mob);
      keys.push('leaveQuotas/'+mob);
    }
  }catch(e){}
  try{
    const mid = SESSION&&SESSION.managerId;
    if(mid){
      const m = (typeof _normMobileKey==='function'?_normMobileKey(mid):String(mid));
      keys.push('leaveQuotas/mgr:'+m);
      keys.push('leaveQuotas/'+m);
    }
  }catch(e){}
  keys.push('leaveQuotas/default');
  // Prefer memory cache
  try{
    if(window._leaveQuotaLast && typeof window._leaveQuotaLast==='object') return window._leaveQuotaLast;
  }catch(e){}
  for(const k of keys){
    try{
      const r = await fbGet(k);
      if(r && typeof r==='object' && Object.keys(r).length){
        try{
          window._leaveQuotaLast = r;
          window._leaveQuotaCache = window._leaveQuotaCache || {};
          window._leaveQuotaCache[k.replace(/^leaveQuotas\//,'')] = r;
        }catch(e){}
        return r;
      }
    }catch(e){}
  }
  return null;
}

async function openLeaveReasonModal(empId, empName, date, currentShift){
  const fmtD = new Date(date).toLocaleDateString((typeof mpLocale==='function'?mpLocale():'en-IN'),{day:'numeric',month:'short',year:'numeric'});
  let typeOpts = _typesFromLeaveQuota(null);
  try{
    const q = await _loadManagerLeaveQuota();
    typeOpts = _typesFromLeaveQuota(q);
  }catch(e){}
  const QUICK_REASONS = typeOpts; // used below as objects

  openModal(`<div class="modal-handle"></div>
    <div class="modal-title">🌴 ${(typeof L==='function'?L('छुट्टी का कारण','Leave reason'):'Leave reason')}</div>
    <div style="text-align:center;padding:4px 0 12px">
      <div style="font-size:16px;font-weight:900;color:#fff">${empName}</div>
      <div style="font-size:12px;color:var(--muted2);margin-top:2px">${fmtD} — Leave (L)</div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px" id="lrChips">
      ${QUICK_REASONS.map(r=>{
        const code = (r&&r.code)||r;
        const label = (r&&r.label)||r;
        return `<button type="button"
        onclick="selectLRChip(this,'${String(label).replace(/'/g,"\'")}','${String(code).replace(/'/g,"\'")}')"
        style="padding:7px 12px;border-radius:20px;border:1.5px solid var(--border2);
        background:var(--card);color:var(--muted2);font-size:12px;font-weight:700;
        cursor:pointer;font-family:inherit;white-space:nowrap">${label}</button>`;
      }).join('')}
    </div>
    <input type="hidden" id="lrTypeCode" value="CL">
    <div class="field" style="margin-bottom:4px">
      <label style="color:var(--lv)">${typeof L==='function'?L('Leave Type / कारण * (अनिवार्य)','Leave type / reason * (required)'):'Leave type / reason * (required)'}</label>
      <textarea id="lrReasonText" rows="2"
        style="border-color:rgba(244,63,94,.3);width:100%;padding:10px;background:var(--card);
        border:2px solid rgba(244,63,94,.3);border-radius:10px;color:var(--text);font-size:14px;
        font-family:inherit;resize:none;outline:none"
        placeholder="${typeof L==='function'?L('Leave का कारण लिखें...','Write leave reason...'):'Write leave reason...'}"
        oninput="this.style.borderColor=this.value.trim()?'var(--border2)':'rgba(244,63,94,.3)'"></textarea>
    </div>
    <div class="field" style="margin-bottom:4px">
      <label style="color:var(--muted2);font-size:12px">📎 Document / Photo (Optional)</label>
      <div id="lrImgPreview" style="margin-bottom:6px"></div>
      <div style="display:flex;gap:6px">
        <button type="button" onclick="document.getElementById('lrCamInput').click()"
          style="flex:1;padding:10px;border:1.5px dashed var(--border2);border-radius:10px;
          background:transparent;color:var(--muted2);font-size:12px;font-weight:700;cursor:pointer;font-family:inherit">
          📸 Camera
        </button>
        <button type="button" onclick="document.getElementById('lrFileInput').click()"
          style="flex:1;padding:10px;border:1.5px dashed var(--border2);border-radius:10px;
          background:transparent;color:var(--muted2);font-size:12px;font-weight:700;cursor:pointer;font-family:inherit">
          🖼️ Gallery/File
        </button>
      </div>
      <input type="file" id="lrCamInput" accept="image/*" capture="environment" style="display:none" onchange="previewLeaveImg(this,'lrImgPreview')">
      <input type="file" id="lrFileInput" accept="image/*,.pdf" style="display:none" onchange="previewLeaveImg(this,'lrImgPreview')">
    </div>
    <button class="submit-btn" style="margin-top:10px"
      onclick="confirmLeaveWithReason('${empId}','${empName}','${date}','${currentShift}')">
      ${typeof L==='function'?L('✅ Leave Mark करें','✅ Mark Leave'):'✅ Mark Leave'}
    </button>
    <button class="cancel-btn" onclick="editShiftCell('${empId}','${empName}','${date}','${currentShift}')">← ${typeof L==='function'?L('वापस','Back'):'Back'}</button>`);
}

function selectLRChip(btn, reason, typeCode){
  document.querySelectorAll('#lrChips button').forEach(b=>{
    b.style.background='var(--card)'; b.style.color='var(--muted2)'; b.style.borderColor='var(--border2)';
  });
  btn.style.background='rgba(244,63,94,.12)'; btn.style.color='var(--lv)'; btn.style.borderColor='var(--lv)';
  const ta=document.getElementById('lrReasonText');
  if(ta){ ta.value=reason; ta.style.borderColor='var(--border2)'; }
  const tc=document.getElementById('lrTypeCode');
  if(tc) tc.value = typeCode || 'CL';
}

let _leaveImgBase64=null;
function previewLeaveImg(input, previewId){
  if(!input.files||!input.files[0]) return;
  const file=input.files[0];
  const targetId=previewId||'lrImgPreview';
  const reader=new FileReader();
  reader.onload=function(e){
    if(file.type.startsWith('image/')){
      const img=new Image();
      img.onload=function(){
        const canvas=document.createElement('canvas');
        const maxW=800;
        let w=img.width,h=img.height;
        if(w>maxW){h=h*(maxW/w);w=maxW}
        canvas.width=w;canvas.height=h;
        canvas.getContext('2d').drawImage(img,0,0,w,h);
        _leaveImgBase64=canvas.toDataURL('image/jpeg',0.7);
        const prev=document.getElementById(targetId);
        if(prev) prev.innerHTML=`<div style="position:relative;display:inline-block;margin-top:6px">
          <img src="${_leaveImgBase64}" style="max-width:100%;max-height:150px;border-radius:8px;border:1px solid var(--border2)">
          <button onclick="_leaveImgBase64=null;this.parentElement.remove()" style="position:absolute;top:-6px;right:-6px;background:#ef4444;border:none;color:#fff;border-radius:50%;width:22px;height:22px;cursor:pointer;font-size:12px;font-weight:700">✕</button>
        </div>`;
      };
      img.src=e.target.result;
    }else{
      _leaveImgBase64=e.target.result;
      const prev=document.getElementById(targetId);
      if(prev) prev.innerHTML=`<div style="margin-top:6px;padding:8px;background:var(--card);border:1px solid var(--border2);border-radius:8px;font-size:11px;color:var(--text)">
        📄 ${escHtml(file.name)} <button onclick="_leaveImgBase64=null;this.parentElement.remove()" style="background:#ef4444;border:none;color:#fff;border-radius:4px;padding:2px 6px;cursor:pointer;font-size:10px;margin-left:8px">✕</button>
      </div>`;
    }
  };
  reader.readAsDataURL(file);
}

async function confirmLeaveWithReason(empId, empName, date, currentShift){
  const reason=(document.getElementById('lrReasonText')||{}).value?.trim();
  if(!reason){
    const ta=document.getElementById('lrReasonText');
    if(ta){ ta.style.borderColor='var(--lv)'; ta.focus(); }
    toast(L('⚠️ कारण / Leave Type अनिवार्य है','⚠️ Reason / leave type is required')); return;
  }
  let typeCode = (document.getElementById('lrTypeCode')?.value||'').trim().toUpperCase();
  if(!typeCode){
    const t = reason.toLowerCase();
    if(/sick|\bsl\b/.test(t)) typeCode='SL';
    else if(/earned|\bel\b|privilege/.test(t)) typeCode='EL';
    else if(/matern|\bml\b/.test(t)) typeCode='ML';
    else if(/comp|c-?off|\bco\b/.test(t)) typeCode='CO';
    else if(/casual|\bcl\b/.test(t)) typeCode='CL';
    else typeCode='CL';
  }
  // Manager marks leave → APPROVED immediately (no pending approval notification)
  const _bulkDates = (window._myShiftPendingLeaveDates && window._myShiftPendingLeaveDates.length)
    ? window._myShiftPendingLeaveDates.slice().sort() : [date];
  const updates = {}, meta = {};
  for (const selectedDate of _bulkDates) {
    const key = empId + '_' + selectedDate;
    updates[key] = 'L';
    meta[key] = {leaveType:typeCode, reason, ...(selectedDate === _bulkDates[0] && _leaveImgBase64 ? {attachment:_leaveImgBase64} : {})};
  }
  const uid=SESSION.authUid;
  let confirmed;
  try {
    if (!await _ensureWriteAuth()) return;
    confirmed = await _submitShiftSave(updates,meta);
    if (SESSION.authUid !== uid || window._fbAuth?.currentUser?.uid !== uid) return;
    if (!confirmed.previouslyCommitted) _applyConfirmedShiftOverrides(updates);
  } catch (error) {
    toast(L('अवकाश सहेजा नहीं गया: ','Leave could not be saved: ') + error.message);
    return;
  }
  _leaveImgBase64 = null;
  closeModal();
  try{ window._myShiftPendingLeaveDates = null; }catch(e){}
  try{ if(window._myShiftMultiSel) window._myShiftMultiSel.clear(); }catch(e){}
  try{ document.querySelectorAll('.ms-day.selected,.ms-day.ms-selected,td.cell-selected').forEach(function(el){ el.classList.remove('selected','ms-selected','cell-selected'); }); }catch(e){}
  try{ var bar=document.getElementById('myShiftBulkBar')||document.getElementById('multiSelectBar'); if(bar) bar.style.display='none'; }catch(e){}
  /*_bulkLeaveCleared314*/

  try{ if(typeof renderSchedule==='function') renderSchedule(); }catch(e){}
  try{ if(typeof renderMyShift==='function') renderMyShift(); }catch(e){}

  const saved = _bulkDates.map(day => ({empId,empName,date:day,newShift:'L',coMeta:{reason,leaveType:typeCode}}));
  if (confirmed.previouslyCommitted) _confirmEarlierShiftSave();
  else {
    void _saveShiftChangesBackground(saved);
    _confirmSavedShifts(saved.length,saved,confirmed.requestId);
  }

}


function editShiftCell(empId, empName, date, currentShift){
  const isOwn = (SESSION.empObjId && empId===SESSION.empObjId) || (myEmp() && myEmp().id===empId);
  // v6.0.44: nested manager — edit only direct reports (or parent team if delegated)
  var _empForGate = null;
  try{
    _empForGate = (typeof getEmps==='function' ? getEmps() : []).find(function(e){ return e && e.id===empId; })
      || ((_cache && _cache.employees)||[]).find(function(e){ return e && e.id===empId; });
  }catch(ex){}
  if(typeof _canEditEmpSchedule==='function' && _empForGate){
    if(!_canEditEmpSchedule(_empForGate) && !isOwn){ return; }
  } else if(!canEditSchedule() && !isOwn){ return; }
  // Own shift change still queues like schedule edit if they have rights; members can request via pending
  if(!canEditSchedule() && isOwn){
    // Allow open picker; save uses same pending path if canEdit OR request-to-manager
  }

  const _cfg = getShiftConfigSync();
  const _fixedShiftStyle = {};
  Object.keys(window.MP_SHIFT_COLORS||{}).forEach(k=>{
    const c = MP_SHIFT_COLORS[k];
    _fixedShiftStyle[k] = {bg:c.bg, color:c.fg};
  });
  // Offer only manager-ticked work shifts (std + custom A2/B2/…) — hide inactive
  const _cfgByCode = {};
  (_cfg.shifts||[]).forEach(s=>{ if(s&&s.code) _cfgByCode[String(s.code).toUpperCase()]=s; });
  let _stdCodes = [];
  try{
    if(typeof getActiveWorkShifts==='function'){
      _stdCodes = getActiveWorkShifts().map(s=>String(s.code));
    }
  }catch(e){}
  if(!_stdCodes.length){
    _stdCodes = ['D','N','G','A','B','C'].filter(code=>{
      const s = _cfgByCode[code];
      if(s && s.active === false) return false;
      return true;
    });
  }
  // Also include active custom codes present in config but not in helper edge case
  Object.keys(_cfgByCode).forEach(function(k){
    const s=_cfgByCode[k];
    if(!s||s.active===false) return;
    if(s.kind==='status') return;
    const u=String(k).toUpperCase();
    if(['O','L','C/O','CO','H','HLF','AB','OD','GP'].indexOf(u)>=0) return;
    if(_stdCodes.map(x=>String(x).toUpperCase()).indexOf(u)<0) _stdCodes.push(s.code||k);
  });
  const _isShiftActive = (code)=>{
    const s = _cfgByCode[String(code).toUpperCase()] || _cfgByCode[code];
    if(s && s.active === false) return false;
    // only allow codes in active list for work; status handled separately
    return true;
  };
  // Dual combinations built dynamically from all active work shifts (std + custom)
  const _dblAll = [];
  try{
    const codes = (_stdCodes||[]).map(String).filter(Boolean);
    for(let i=0;i<codes.length;i++){
      for(let j=i+1;j<codes.length;j++){
        const a=codes[i], b=codes[j];
        _dblAll.push({v:a+'+'+b, label:'Dual: '+a+' + '+b, bg:'#7c3aed', color:'#fff'});
        // also reverse label option only one direction is enough for storage a+b
      }
    }
  }catch(e){}
  const SHIFT_OPTIONS = [
    ..._stdCodes.map(code=>{
      const s=_cfgByCode[String(code).toUpperCase()]||_cfgByCode[code]||{code,label:code};
      // v6.0.33: manager colours (mpShiftStyle) first; MP_SHIFT_COLORS only as fallback
      const stStyle=(typeof mpShiftStyle==='function'?mpShiftStyle(code):null);
      const stFall=_fixedShiftStyle[code]||_fixedShiftStyle[String(code).toUpperCase()]||{bg:'#334155',color:'#fff'};
      const st=stStyle?{bg:stStyle.bg||stFall.bg,color:stStyle.fg||stStyle.color||stFall.color}:stFall;
      const _defTimes={D:['07:00','19:00'],N:['19:00','07:00'],G:['08:00','20:00'],A:['06:00','14:00'],B:['14:00','22:00'],C:['22:00','06:00']};
      let stt=s.start, enn=s.end;
      const cu=String(code).toUpperCase();
      if((!stt||!enn) && _defTimes[cu]){ stt=_defTimes[cu][0]; enn=_defTimes[cu][1]; }
      const time=(stt&&enn)?` (${stt}–${enn})`:'';
      let lab = (s.label && String(s.label).trim()) ? s.label : (cu==='G' ? 'General Shift' : code);
      if(cu==='G' && (!s.label || String(s.label).trim()==='G')) lab = 'General Shift';
      return {v:code, label:lab+time, bg:st.bg, color:st.color||st.fg||'#fff'};
    }),
    // Dual Shift entry opens full combination list (not every pair on main screen)
    {v:'__DUAL__', label:(typeof L==='function'?L('Dual Shift (दो शिफ्ट जोड़ें)','Dual Shift (combine two)'):'Dual Shift (combine two)'), bg:'#6d28d9', color:'#ffffff'},
    {v:'__TRIPLE__', label:(typeof L==='function'?L('Triple Shift (तीन शिफ्ट जोड़ें)','Triple Shift (combine three)'):'Triple Shift (combine three)'), bg:'#7c3aed', color:'#ffffff'},
    // v6.0.8: explicit Time button (not auto after work-shift pick)
    ...((typeof mpIsTimeLegendEnabled==='function' && mpIsTimeLegendEnabled())
      ? [{v:'__TIME__', label:(typeof L==='function'?L('Time (कार्य समय)','Time (worked hours)'):'Time (worked hours)'), bg:'#f97316', color:'#ffffff'}]
      : []),
    ...[
      {v:'O',   label:'Weekly Off',       bg:'#64748b', color:'#ffffff'},
      {v:'L',   label:'Leave (pick type)', bg:'#fb7185', color:'#ffffff'},
      {v:'G',   label:'General Shift',    bg:'#2563eb', color:'#ffffff'},
      {v:'C/O', label:'Comp Off',         bg:'#a16207', color:'#ffffff'},
      {v:'H',   label:'Holiday',          bg:'#f97316', color:'#ffffff'},
      {v:'OD',  label:'Other Dept/Door',  bg:'#0d9488', color:'#ffffff'},
      {v:'GP',  label:'Gate Pass',        bg:'#9333ea', color:'#ffffff'},
      {v:'HLF', label:'Half Day',         bg:'#f97316', color:'#ffffff'},
      {v:'Ab',  label:'Absent',           bg:'#b91c1c', color:'#ffffff'},
    ].filter(opt=>{
      const s = _cfgByCode[String(opt.v).toUpperCase()] || _cfgByCode[opt.v] || _cfgByCode[String(opt.v).toLowerCase()];
      if(s && s.active === false) return false;
      if(_stdCodes.includes(opt.v)) return false;
      const base = (s && s.label) ? s.label : opt.label;
      let stt = s && s.start, enn = s && s.end;
      if(opt.v==='G' && (!stt||!enn)){ stt='08:00'; enn='20:00'; }
      const time = (stt&&enn) ? (' ('+stt+'–'+enn+')') : '';
      opt.label = base + time;
      return true;
    })
  ];

  const fmtD = new Date(date).toLocaleDateString((typeof mpLocale==='function'?mpLocale():'en-IN'),{day:'numeric',month:'short',year:'numeric'});
  const pendingKey = empId+'__'+date;
  const alreadyPending = _pendingShiftChanges[pendingKey];
  const effectiveCurrent = alreadyPending ? alreadyPending.newShift : currentShift;

  openModal(`<div class="modal-handle"></div>
    <div class="modal-title">✏️ ${typeof L==='function'?L('Shift चुनें','Select shift'):'Select shift'}</div>
    <div style="text-align:center;padding:6px 0 14px">
      <div style="font-size:17px;font-weight:900;color:var(--text)">${empName}</div>
      <div style="font-size:12px;color:var(--muted2);margin-top:2px">${fmtD}</div>
      <div style="margin-top:6px;font-size:12px;color:var(--muted2)">
        ${typeof L==='function'?L('वर्तमान','Current'):'Current'}: ${(typeof mpShiftBadgeHtml==='function')?mpShiftBadgeHtml(currentShift,{w:28,h:24,fs:12,extraStyle:'display:inline-flex;vertical-align:middle'}):('<span class="shc '+cellClass(currentShift)+'" style="display:inline-flex;vertical-align:middle">'+cellDisp(currentShift)+'</span>')}
        ${alreadyPending?`<span style="color:var(--day);margin-left:8px">⚡ pending: ${cellDisp(alreadyPending.newShift)}</span>`:''}
        ${(typeof mpIsTimeLegendEnabled==='function' && mpIsTimeLegendEnabled()) ? `<div style="margin-top:10px;padding:8px 10px;border-radius:10px;background:rgba(249,115,22,.08);border:1px dashed rgba(249,115,22,.4);font-size:11px;color:#f97316;font-weight:700;text-align:left;line-height:1.4">⏱️ ${typeof L==='function'?L('कार्य समय के लिए नीचे Time बटन दबाएँ','Use the Time button below to enter worked hours'):'Use the Time button below to enter worked hours'}</div>` : ''}
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      ${SHIFT_OPTIONS.map(s=>`
        <button onclick="handleShiftBtnClick('${empId}','${empName}','${date}','${currentShift}','${s.v}')"
          style="padding:12px 8px;border:2px solid ${s.v===effectiveCurrent?s.bg:'var(--border2)'};
          border-radius:10px;background:${s.v===effectiveCurrent?s.bg+'22':'var(--card)'};
          color:var(--text);cursor:pointer;font-weight:700;font-size:13px;
          display:flex;align-items:center;gap:8px;position:relative">
          <span style="display:inline-flex;min-width:28px;height:26px;padding:0 6px;background:${s.bg};color:${s.color||'#fff'};
            border-radius:6px;align-items:center;justify-content:center;font-weight:900;font-size:${(s.v==='__DUAL__'||s.v==='__TRIPLE__'||s.v==='__TIME__'||String(s.v).length>2)?'11px':'12px'};line-height:1;box-sizing:border-box">
            ${s.v==='C/O'?'CO':s.v==='HLF'?'½':(s.v==='__DUAL__'?'2×':s.v==='__TRIPLE__'?'3×':s.v==='__TIME__'?'⏱':s.v)}
          </span>
          <span style="font-size:12px;text-align:left;line-height:1.3">${escHtml(s.label)}</span>
          ${''}
        </button>`).join('')}
    </div>
    <button onclick="resetShiftOverride('${empId}','${date}')"
      style="width:100%;padding:11px;background:none;border:1px solid var(--border2);
      border-radius:10px;color:var(--muted);font-size:12px;cursor:pointer;margin:12px 0 4px">
      ${typeof L==='function'?L('🔄 Original पर Reset करें','🔄 Reset to original'):'🔄 Reset to original'}
    </button>
    <button class="cancel-btn" onclick="closeModal()">${L('रद्द करें','Cancel')}</button>`);
}

// ── India Public Holidays (Man Power relevant) ──
const MET_HOLIDAYS = {
  // ── 2026 Gazetted + Flexible Packaging Industry Holidays ──
  '2026-01-01': 'New Year\'s Day',
  '2026-01-14': 'Makar Sankranti',
  '2026-01-26': 'Republic Day',
  '2026-02-15': 'Mahashivratri',
  '2026-03-03': 'Holika Dahan',
  '2026-03-04': 'Holi',
  '2026-04-02': 'Ram Navami',
  '2026-04-10': 'Mahavir Jayanti',
  '2026-04-14': 'Dr. Ambedkar Jayanti',
  '2026-04-17': 'Good Friday',
  '2026-04-19': 'Easter Sunday',
  '2026-05-01': 'Labour Day / May Day',
  '2026-05-24': 'Buddha Purnima',
  '2026-06-06': 'Eid ul-Fitr',
  '2026-07-16': 'Eid ul-Adha',
  '2026-08-09': 'Muharram',
  '2026-08-15': 'Independence Day',
  '2026-08-27': 'Janmashtami',
  '2026-09-07': 'Milad-un-Nabi',
  '2026-10-02': 'Gandhi Jayanti',
  '2026-10-20': 'Navratri Begins',
  '2026-10-22': 'Dussehra',
  '2026-11-04': 'Diwali (Lakshmi Puja)',
  '2026-11-05': 'Diwali (Govardhan Puja)',
  '2026-11-06': 'Bhai Dooj',
  '2026-11-24': 'Guru Nanak Jayanti',
  '2026-12-25': 'Christmas Day',
  // ── 2025 holidays (for past C-Off claims) ──
  '2025-01-14': 'Makar Sankranti',
  '2025-01-26': 'Republic Day',
  '2025-02-26': 'Mahashivratri',
  '2025-03-13': 'Holika Dahan',
  '2025-03-14': 'Holi',
  '2025-03-31': 'Eid ul-Fitr',
  '2025-04-10': 'Ram Navami',
  '2025-04-14': 'Dr. Ambedkar Jayanti / Baisakhi',
  '2025-04-18': 'Good Friday',
  '2025-05-01': 'Labour Day / May Day',
  '2025-05-12': 'Buddha Purnima',
  '2025-06-07': 'Eid ul-Adha',
  '2025-08-15': 'Independence Day',
  '2025-08-16': 'Janmashtami',
  '2025-10-02': 'Gandhi Jayanti',
  '2025-10-02': 'Dussehra',
  '2025-10-20': 'Diwali',
  '2025-10-21': 'Govardhan Puja',
  '2025-10-22': 'Bhai Dooj',
  '2025-11-05': 'Guru Nanak Jayanti',
  '2025-12-25': 'Christmas Day',
};

// ── Comp Off Details Modal ──
function _mpCompOffLookbackDays(){
  const cfg=(typeof getShiftConfigSync==='function'?getShiftConfigSync():{})||{};
  const raw=Number(cfg.compOffLookbackDays);
  return Number.isFinite(raw)&&raw>=1?Math.min(365,Math.max(1,Math.floor(raw))):31;
}
function _mpCoDateUtcDay(iso){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(iso||''))) return NaN;
  const d=new Date(String(iso)+'T00:00:00Z');
  return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===iso?Math.floor(d.getTime()/86400000):NaN;
}
function _mpCoDutyDateAllowed(workedDate,coDate,lookback){
  const w=_mpCoDateUtcDay(workedDate),c=_mpCoDateUtcDay(coDate);
  return Number.isFinite(w)&&Number.isFinite(c)&&c>w&&(c-w)<=lookback;
}
async function openCompOffDetails(empId, empName, coDate, currentShift){
  closeModal();
  try{if(typeof getShiftConfig==='function') await getShiftConfig();}catch(e){console.warn('[C-Off policy] config unavailable',e);}
  const lookbackDays=_mpCompOffLookbackDays();
  const emp = getEmps().find(e=>e.id===empId);
  const woff = emp?.woff||'SUN';
  
  // Configurable eligible duty window, relative to the requested C-Off date.
  const today = new Date(String(coDate)+'T12:00:00');
  const dateOpts = [];
  for(let i=1;i<=lookbackDays;i++){
    const d = new Date(today);
    d.setDate(d.getDate()-i);
    const ds = d.toISOString().slice(0,10);
    const dayName = ['SUN','MON','TUE','WED','THU','FRI','SAT'][d.getDay()];
    const isWoff = dayName===woff;
    const isHoli = !!MET_HOLIDAYS[ds];
    // Only show if it was a W-off or holiday AND employee actually came to duty (D or N)
    if(isWoff || isHoli){
      const actualShift = getShift(emp, ds);
      if(['A','B','C','D','N','G'].includes(String(actualShift||'').toUpperCase())){
        dateOpts.push({
          ds, 
          label: d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})+' ('+dayName+')',
          isHoli,
          isWoff,
          holiName: MET_HOLIDAYS[ds]||null,
          shift: actualShift
        });
      }
    }
  }
  
  const coDateFmt = new Date(coDate).toLocaleDateString((typeof mpLocale==='function'?mpLocale():'en-IN'),{day:'numeric',month:'short',year:'numeric'});
  
  const modalDiv = document.createElement('div');
  modalDiv.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.88);z-index:9998;display:flex;align-items:flex-end;justify-content:center;padding:0';
  modalDiv.id='compOffModal';
  modalDiv.className='mp-comp-off-dialog';
  const coLight = document.body.classList.contains('light') || document.documentElement.classList.contains('light') || document.body.dataset.theme==='light' || document.documentElement.dataset.theme==='light';
  modalDiv.setAttribute('role','dialog');
  modalDiv.setAttribute('aria-labelledby','coHeading');
  modalDiv.dataset.coTheme=coLight?'light':'dark';
  if(!document.getElementById('mpCoThemeStyle')){
    const st=document.createElement('style');st.id='mpCoThemeStyle';st.textContent=`
    #compOffModal[data-co-theme="light"] > div{background:#fff!important;border-color:#dbe4f0!important;box-shadow:0 24px 65px rgba(15,23,42,.18)!important}
    #compOffModal[data-co-theme="light"] > div > div[style*="width:36px"]{background:#cbd5e1!important}
    #compOffModal[data-co-theme="light"] div[style*="color:#fff"],#compOffModal[data-co-theme="light"] div[style*="color:#e2e8f0"]{color:#0f172a!important}
    #compOffModal[data-co-theme="light"] div[style*="color:#94a3b8"]{color:#475569!important}
    #compOffModal[data-co-theme="light"] .co-date-card,#compOffModal[data-co-theme="light"] #coReasonBtns button{background:#f8fafc!important;color:#0f172a!important;border-color:#cbd5e1!important}
    #compOffModal[data-co-theme="light"] .co-date-card span[style*="color:#fde68a"],#compOffModal[data-co-theme="light"] .co-date-card span[style*="color:#cbd5e1"]{color:#0f172a!important}
    #compOffModal[data-co-theme="light"] input:not([type="hidden"]){background:#fff!important;color:#0f172a!important;border-color:#cbd5e1!important}
    #compOffModal[data-co-theme="light"] button[onclick*="remove()"]{background:#f1f5f9!important;color:#0f172a!important;border-color:#cbd5e1!important}
    #compOffModal[data-co-theme="light"] #coSummary{background:#fff7ed!important;color:#7c2d12!important;border-color:#fdba74!important}
    #compOffModal .co-date-card.co-selected,#compOffModal #coReasonBtns button.co-selected{border-color:#f97316!important;background:#fff7ed!important;color:#9a3412!important}
    #compOffModal[data-co-theme="dark"] .co-date-card.co-selected,#compOffModal[data-co-theme="dark"] #coReasonBtns button.co-selected{background:#713f12!important;color:#fde68a!important}
    @media(min-width:700px){#compOffModal{align-items:center!important;padding:16px!important}#compOffModal>div{border-radius:18px!important}}
    `;document.head.appendChild(st);
  }
  modalDiv.innerHTML=`
    <div style="background:#1e293b;border:1px solid #334155;border-radius:20px 20px 0 0;padding:20px 18px 30px;width:100%;max-width:480px;max-height:90vh;overflow-y:auto">
      <div style="width:36px;height:4px;background:#334155;border-radius:2px;margin:0 auto 18px"></div>
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:18px">
        <div style="width:42px;height:42px;background:#713f12;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:900;color:#fde68a;flex-shrink:0">CO</div>
        <div>
          <div style="font-size:18px;font-weight:900;color:#fff" id="coHeading">${L('प्रतिपूरक अवकाश','Comp-Off details')}</div>
          <div style="font-size:14px;color:#94a3b8;font-weight:600">${escHtml(empName)} · ${coDateFmt}</div>
        </div>
      </div>

      <div style="font-size:14px;font-weight:800;color:#e2e8f0;letter-spacing:.5px;margin-bottom:8px">${typeof L==='function'?L('किस दिन काम किया था?','Which day did they work?'):'Which day did they work?'} * <span style="font-weight:600;color:#f97316">${typeof L==='function'?L('('+lookbackDays+' दिन की सीमा)','(within '+lookbackDays+' days)'):'(within '+lookbackDays+' days)'}</span></div>
      <div id="coWorkedDateSel" style="margin-bottom:14px">
        ${dateOpts.length===0?('<div style="color:#fca5a5;font-size:14px;padding:10px;background:rgba(244,63,94,.12);border-radius:8px;border:1px solid rgba(244,63,94,.3)">'+ (typeof L==='function'?L('⚠️ पिछले '+lookbackDays+' दिनों में कोई योग्य W-Off/Holiday duty नहीं मिली','⚠️ No eligible W-Off/Holiday duty in the last '+lookbackDays+' days'):'⚠️ No eligible W-Off/Holiday duty in the last '+lookbackDays+' days') +'</div>'):''}
        <input type="hidden" id="coWorkedDate" value="">
        <input type="hidden" id="coWorkedIsHoli" value="">
        <input type="hidden" id="coWorkedHoliName" value="">
        <div id="coDateCards" style="display:flex;flex-direction:column;gap:6px;max-height:180px;overflow-y:auto;padding:2px">
          ${dateOpts.map(o=>`<button type="button" aria-pressed="false" class="co-date-card" onclick="selectCoDate(this,'${o.ds}',${o.isHoli},'${escHtml((o.holiName||'').replace(/'/g,'\\&#39;'))}',${o.isWoff})" data-val="${o.ds}"
            style="padding:14px 16px;border-radius:12px;border:2px solid #475569;background:#0f172a;cursor:pointer;display:flex;align-items:center;gap:12px;transition:all .15s">
            <span style="font-size:22px;flex-shrink:0">${o.isHoli?'🎉':'📅'}</span>
            <span>
              <span style="font-size:16px !important;font-weight:900 !important;color:#fde68a !important;display:block">${escHtml(o.isHoli?o.holiName:'W-OFF')} — ${escHtml(o.label.split('(')[0].trim())}</span>
              <span style="font-size:14px !important;color:#22c55e !important;font-weight:700;display:block;margin-top:3px">✅ ${o.shift} Shift worked</span>
            </span>
          </button>`).join('')}
          <button type="button" aria-pressed="false" class="co-date-card" onclick="selectCoDate(this,'OTHER',false,'',false)" data-val="OTHER"
            style="padding:14px 16px;border-radius:12px;border:2px solid #475569;background:#0f172a;cursor:pointer;display:flex;align-items:center;gap:12px">
            <span style="font-size:22px">📝</span>
            <span style="font-size:16px !important;font-weight:800 !important;color:#cbd5e1 !important">${L('अन्य तारीख चुनें','Choose another date')}</span>
          </button>
        </div>
        <div id="coManualDate" style="display:none;margin-top:8px">
          <label for="coManualDateInput">${L("काम की तारीख","Date worked")}</label>
          <input type="date" aria-describedby="coDateError" id="coManualDateInput" style="width:100%;padding:12px;border-radius:10px;background:#0f172a;border:1.5px solid #475569;color:#fff;font-size:15px" min="${(()=>{const x=new Date(String(coDate)+'T12:00:00');x.setDate(x.getDate()-lookbackDays);return [x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-')})()}" max="${(()=>{const x=new Date(String(coDate)+'T12:00:00');x.setDate(x.getDate()-1);return [x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-')})()}">
        </div>
      </div>

      <p id="coDateError" role="alert" hidden></p>
      <label for="coReasonText">${L('कारण','Reason')}</label>
      <div id="coReasonArea" style="margin-bottom:14px">
        <div id="coReasonBtns" style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:8px">
          <button onclick="selectCoReason(this,(typeof L==='function'?L((typeof L==='function'?L('W-Off पर बुलाया गया','Called on weekly off'):'Called on weekly off'),'Called on weekly off'):'Called on weekly off'))" style="padding:10px 14px;border-radius:10px;border:1.5px solid #475569;background:#0f172a;color:#e2e8f0;font-size:14px;font-weight:700;cursor:pointer">🔔 ${typeof L==='function'?L('W-Off पर बुलाया','Called on Weekly Off'):'Called on Weekly Off'}</button>
          <button onclick="selectCoReason(this,(typeof L==='function'?L('Holiday पर काम किया','Worked on holiday'):'Worked on holiday'))" style="padding:10px 14px;border-radius:10px;border:1.5px solid #475569;background:#0f172a;color:#e2e8f0;font-size:14px;font-weight:700;cursor:pointer">🎉 ${typeof L==='function'?L('Holiday काम किया','Worked on Holiday'):'Worked on Holiday'}</button>
          <button onclick="selectCoReason(this,(typeof L==='function'?L('Extra shift ली','Took extra shift'):'Took extra shift'))" style="padding:10px 14px;border-radius:10px;border:1.5px solid #475569;background:#0f172a;color:#e2e8f0;font-size:14px;font-weight:700;cursor:pointer">⏰ ${L('अतिरिक्त शिफ्ट','Extra Shift')}</button>
          <button onclick="selectCoReason(this,L('आपातकालीन ड्यूटी','Emergency duty'))" style="padding:10px 14px;border-radius:10px;border:1.5px solid #475569;background:#0f172a;color:#e2e8f0;font-size:14px;font-weight:700;cursor:pointer">🚨 ${L('आपातकालीन ड्यूटी','Emergency')}</button>
        </div>
        <input id="coReasonText" placeholder="${typeof L==='function'?L('या कारण लिखें...','Or write reason...'):'Or write reason...'}" style="width:100%;padding:12px;border-radius:10px;background:#0f172a;border:1.5px solid #475569;color:#fff;font-size:15px;box-sizing:border-box;font-weight:600">
      </div>

      <div id="coSummary" style="display:none;background:rgba(113,63,18,.15);border:1px solid rgba(253,230,138,.2);border-radius:10px;padding:12px;margin-bottom:16px;font-size:12px;color:#fde68a;line-height:1.7"></div>

      <div style="display:flex;gap:10px">
        <button onclick="document.getElementById('compOffModal')?.remove()" style="flex:1;padding:13px;border-radius:10px;border:1px solid #334155;background:none;color:#64748b;font-size:14px;cursor:pointer">${typeof L==='function'?L('रद्द करें','Cancel'):'Cancel'}</button>
        <button id="coConfirm" style="flex:2;padding:13px;border-radius:10px;border:none;background:linear-gradient(135deg,#713f12,#92400e);color:#fde68a;font-size:14px;font-weight:900;cursor:pointer">${typeof L==='function'?L('✅ C-Off Mark करें','✅ Mark C-Off'):'✅ Mark C-Off'}</button>
      </div>
    </div>`;
  modalDiv.querySelector('#coConfirm').onclick = () => confirmCompOff(empId, empName, coDate, currentShift);
  modalDiv.querySelector('#coManualDateInput').oninput = () => {
    clearCoDateError();
    updateCoSummary();
  };
  document.body.appendChild(modalDiv);
}

function selectCoDate(card, val, isHoli, holiName, isWoff){
  clearCoDateError();
  // Deselect all
  document.querySelectorAll('.co-date-card').forEach(c=>{
    c.setAttribute('aria-pressed','false');
    c.classList.remove('co-selected'); c.style.borderColor=''; c.style.background='';
  });
  // Select this one
  card.setAttribute('aria-pressed','true');
  card.classList.add('co-selected');
  document.getElementById('coWorkedDate').value = val;
  // Store metadata in hidden fields so confirmCompOff/updateCoSummary can read them
  const ihEl = document.getElementById('coWorkedIsHoli');
  const hnEl = document.getElementById('coWorkedHoliName');
  if(ihEl) ihEl.value = isHoli ? 'true' : 'false';
  if(hnEl) hnEl.value = holiName || '';
  // Show/hide manual date
  document.getElementById('coManualDate').style.display = val==='OTHER' ? 'block' : 'none';
  // Auto-fill reason
  if(isHoli && holiName){
    const re = document.getElementById('coReasonText');
    if(re && !re.value) re.value = (holiName+((typeof L==='function'?L(' पर काम किया',' — worked'):' — worked')));
  }
  updateCoSummary();
}

function onCoWorkedDateChange(){
  const sel = document.getElementById('coWorkedDate');
  const manDiv = document.getElementById('coManualDate');
  if(sel.value==='OTHER'){
    manDiv.style.display='block';
  } else {
    manDiv.style.display='none';
    const isHoli = false;
    const holiName = '';
    if(isHoli && holiName){
      const reasonEl = document.getElementById('coReasonText');
      if(reasonEl && !reasonEl.value) reasonEl.value = (holiName+((typeof L==='function'?L(' पर काम किया',' — worked'):' — worked')));
      // Highlight the Holiday reason button
      document.querySelectorAll('#coReasonBtns button').forEach(b=>{
        if(b.textContent.includes('Holiday')) b.click();
      });
    }
    updateCoSummary();
  }
}

function selectCoReason(btn, reason){
  document.querySelectorAll('#coReasonBtns button').forEach(b=>{
    b.classList.remove('co-selected'); b.style.background=''; b.style.color=''; b.style.borderColor='';
  });
  btn.classList.add('co-selected');
  document.getElementById('coReasonText').value = reason;
  updateCoSummary();
}

function updateCoSummary(){
  const sel = document.getElementById('coWorkedDate');
  const reason = document.getElementById('coReasonText')?.value||'';
  const summaryEl = document.getElementById('coSummary');
  if(!summaryEl) return;
  let workedDate = sel?.value==='OTHER' ? (document.getElementById('coManualDateInput')?.value||'') : sel?.value||'';
  if(workedDate && workedDate!=='OTHER'){
    const isHoli = document.getElementById('coWorkedIsHoli')?.value === 'true';
    const holiName = document.getElementById('coWorkedHoliName')?.value || '';
    const wdFmt = new Date(workedDate).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
    summaryEl.style.display='block';
    summaryEl.innerHTML=`<b>${L('प्रतिपूरक अवकाश का विवरण','Comp-Off summary')}</b><br>
      ${typeof L==='function'?L('काम किया: ','Worked: '):'Worked: '}${isHoli?'🎉 '+escHtml(holiName)+' — ':'📅 W-OFF — '}${wdFmt}<br>
      ${reason?((typeof L==='function'?L('कारण: ','Reason: '):'Reason: ')+escHtml(reason)):''}`;
  } else {
    summaryEl.style.display='none';
  }
}

function clearCoDateError(){
  const error = document.getElementById('coDateError');
  error.hidden = true;
  error.textContent = '';
  document.querySelector('#compOffModal [aria-invalid]')?.removeAttribute('aria-invalid');
}

function confirmCompOff(empId, empName, coDate, currentShift){
  const sel = document.getElementById('coWorkedDate');
  let workedDate = sel?.value==='OTHER' ? (document.getElementById('coManualDateInput')?.value||'') : sel?.value||'';
  const reason = document.getElementById('coReasonText')?.value?.trim()||'';
  const allowedDays=_mpCompOffLookbackDays();
  if (!workedDate || !_mpCoDutyDateAllowed(workedDate,coDate,allowedDays)) {
    const error = document.getElementById('coDateError');
    error.textContent = !workedDate
      ? L('काम की तारीख चुनें।','Select the date worked.')
      : L('अवकाश की तारीख से पहले के '+allowedDays+' दिनों में काम की तारीख चुनें।',
          'Choose a date in the '+allowedDays+' days before the Comp-Off date.');
    error.hidden = false;
    const control = sel.value === 'OTHER' ? document.getElementById('coManualDateInput') :
      document.querySelector('#coDateCards button');
    control.setAttribute('aria-invalid','true');
    control.setAttribute('aria-describedby','coDateError');
    control.focus();
    return;
  }

  // Get holiday name if applicable (stored in hidden field by selectCoDate)
  const holiName = document.getElementById('coWorkedHoliName')?.value || null;
  
  // Close modal
  document.getElementById('compOffModal')?.remove();
  
  // Stage the C/O with metadata
  stageSingleShiftChange(empId, empName, coDate, currentShift, 'C/O', {
    workedDate, reason: reason||(holiName?(holiName+((typeof L==='function'?L(' पर काम किया',' — worked'):' — worked'))):(typeof L==='function'?L('W-Off पर काम किया','Worked on weekly off'):'Worked on weekly off')), holiName
  });
}

// Stage a shift change — adds to pending, updates cell in table visually, shows save bar
// ── OD (Other Department) Details Modal ──
function openODDetails(empId, empName, odDate, currentShift){
  const fmtD = new Date(odDate).toLocaleDateString((typeof mpLocale==='function'?mpLocale():'en-IN'),{day:'numeric',month:'short',year:'numeric'});
  const emps = getEmps().filter(e=>e.status!=='resigned');
  const machines = [...new Set(emps.map(e=>e.mc||'Other'))].sort();
  const machineOpts = machines.map(m=>`<option value="${m}">${m}</option>`).join('');

  openModal(`<div class="modal-handle"></div>
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px">
      <div style="width:42px;height:42px;background:#0d9488;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:900;color:#ccfbf1;flex-shrink:0">OD</div>
      <div>
        <div style="font-size:16px;font-weight:900;color:#fff">Other Department</div>
        <div style="font-size:12px;color:var(--muted2)">${empName} · ${fmtD}</div>
      </div>
    </div>
    <div class="field">
      <label>${typeof L==='function'?L('किस Machine / Department में गए? *','Which machine / department? *'):'Which machine / department? *'}</label>
      <select class="inp-field" id="odDept">
        <option value="">${typeof L==='function'?L('-- चुनें --','-- Select --'):'-- Select --'}</option>
        ${machineOpts}
        <option value="__OTHER__">${typeof L==='function'?L('✏️ Other (type करें)','✏️ Other (type)'):'✏️ Other (type)'}</option>
      </select>
    </div>
    <div id="odCustomDeptWrap" style="display:none" class="field">
      <label>${typeof L==='function'?L('Department / Machine का नाम','Department / machine name'):'Department / machine name'}</label>
      <input class="inp-field" id="odCustomDept" placeholder="e.g. Packing, Store, M-9">
    </div>
    <div class="field">
      <label>${typeof L==='function'?L('कारण (Reason)','Reason'):'Reason'}</label>
      <input class="inp-field" id="odReason" placeholder="e.g. Manpower shortage, Training">
    </div>
    <button class="submit-btn" onclick="submitOD('${empId}','${empName}','${odDate}','${currentShift}')">${typeof L==='function'?L('✅ OD Mark करें','✅ Mark OD'):'✅ Mark OD'}</button>
    <button class="cancel-btn" onclick="closeModal()">${L('रद्द करें','Cancel')}</button>`);
  setTimeout(()=>{
    const sel=document.getElementById('odDept');
    if(sel) sel.addEventListener('change',function(){
      document.getElementById('odCustomDeptWrap').style.display=this.value==='__OTHER__'?'block':'none';
    });
  },100);
}


/**
 * Remove OD report records for an employee on a given date.
 * Called when schedule cell is changed away from OD.
 */
async function _removeODRecordsForEmpDate(empId, date){
  if(!empId || !date) return 0;
  try{
    const all = await fbGet('reports');
    if(!all || typeof all !== 'object') return 0;
    const emp = (typeof getEmps==='function' ? getEmps() : []).find(e=>e && e.id===empId);
    const code = emp ? String(emp.empId||emp.empCode||'') : '';
    const dateKey = String(date).slice(0,10);
    const targets = [];
    Object.entries(all).forEach(([k, r])=>{
      if(!r || r.type !== 'od') return;
      if(r.status === 'removed') return;
      const sameEmp = r.empId === empId
        || (code && (String(r.empCode||'') === code || String(r.empId||'') === code))
        || (r.odKey && r.odKey === empId + '_' + dateKey);
      if(!sameEmp) return;
      const rd = String(r.date||'').slice(0,10);
      if(rd === dateKey) targets.push(k);
    });
    let n = 0;
    for(const k of targets){
      try{
        if(typeof fbRemove==='function') await fbRemove('reports/'+k);
        else await fbSet('reports/'+k, null);
        n++;
      }catch(e){
        try{
          await fbUpdate('reports/'+k, {
            status:'removed',
            removedAt: new Date().toISOString(),
            removedReason:'schedule_changed_from_OD'
          });
          n++;
        }catch(e2){ console.warn('[OD remove]', k, e2); }
      }
    }
    try{
      if(_cache && _cache.reports && typeof _cache.reports==='object'){
        targets.forEach(k=>{ try{ delete _cache.reports[k]; }catch(e){} });
      }
    }catch(e){}
    if(n) console.info('[OD] Removed records:', n);
    return n;
  }catch(err){
    console.warn('[removeODRecords]', err);
    return 0;
  }
}

async function submitOD(empId, empName, date, currentShift){
  const deptSel = document.getElementById('odDept').value;
  const customDept = (document.getElementById('odCustomDept')?.value||'').trim();
  const reason = (document.getElementById('odReason')?.value||'').trim();
  const toDept = deptSel==='__OTHER__' ? customDept : deptSel;

  if(!toDept){ toast(L('❌ Department / Machine चुनें','❌ Select department / machine')); return; }

  // Save OD record to Firebase under reports (accessible to Manager)
  try{
    await fbPush('reports', {
      type: 'od',
      empId, empName, date,
      odKey: empId + '_' + date,
      toDept, reason,
      markedBy: SESSION.name||'Admin',
      markedAt: new Date().toISOString(),
      status: 'approved',
      aboutName: empName,
      section: (getEmps().find(e=>e.id===empId)||{}).sec || 'M1',
      description: `OD → ${toDept}${reason ? ' | '+reason : ''}`,
      createdAt: new Date().toISOString()
    });
  }catch(e){ console.warn('[OD save]', e.message); }

  // Stage the shift change
  stageSingleShiftChange(empId, empName, date, currentShift, 'OD');
}


/** Count Gate Pass days for emp in YYYY-MM of given dateStr (includes pending GP for same month). */
function _countGPInMonth(empId, dateStr){
  let count = 0;
  try{
    const d0 = new Date(dateStr+'T12:00:00');
    const y = d0.getFullYear(), m = d0.getMonth();
    const emp = getEmps().find(e=>e.id===empId);
    // Walk calendar days of that month
    const daysInMonth = new Date(y, m+1, 0).getDate();
    for(let day=1; day<=daysInMonth; day++){
      const ds = y+'-'+String(m+1).padStart(2,'0')+'-'+String(day).padStart(2,'0');
      // pending override for this day wins
      const pend = _pendingShiftChanges[empId+'__'+ds];
      let sh = pend ? pend.newShift : (emp ? getShift(emp, ds) : null);
      if(sh === 'GP') count++;
    }
  }catch(e){}
  return count;
}

/** Apply notification template placeholders. */

/** Resolve WhatsApp template in current UI language.
 *  Prefer translated default from _i18n_WA when config still has stock Hindi/English default.
 *  Custom manager-edited templates are left as-is.
 */

/** Normalize any language label/code to short code (hi/en/…). */
function _normPreferredLangCode(raw){
  if(raw==null || raw==='') return '';
  var s = String(raw).trim().toLowerCase();
  if(!s) return '';
  // already a code
  var codes = ['hi','en','gu','ta','te','kn','bn','or','ar','ur','zh','de','it','es','tr','pt','th','id','vi','ml','pa','mr','fr'];
  if(codes.indexOf(s)>=0) return s;
  // common display names / native names
  var map = {
    'hindi':'hi','हिन्दी':'hi','हिंदी':'hi','hin':'hi',
    'english':'en','eng':'en','अंग्रेज़ी':'en','अंग्रेजी':'en',
    'gujarati':'gu','ગુજરાતી':'gu',
    'tamil':'ta','தமிழ்':'ta',
    'telugu':'te','తెలుగు':'te',
    'kannada':'kn','ಕನ್ನಡ':'kn',
    'bengali':'bn','bangla':'bn','বাংলা':'bn',
    'odia':'or','oriya':'or','ଓଡ଼ିଆ':'or',
    'arabic':'ar','العربية':'ar',
    'urdu':'ur','اردو':'ur',
    'chinese':'zh','中文':'zh',
    'german':'de','deutsch':'de',
    'italian':'it','italiano':'it',
    'spanish':'es','español':'es',
    'turkish':'tr','türkçe':'tr',
    'portuguese':'pt','português':'pt',
    'thai':'th','ไทย':'th',
    'indonesian':'id','indonesia':'id',
    'vietnamese':'vi','tiếng việt':'vi'
  };
  if(map[s]) return map[s];
  // Devanagari-only short labels
  if(/[\u0900-\u097F]/.test(String(raw)) && /हिंद|हिन्द/.test(String(raw))) return 'hi';
  return '';
}

/** Preferred language for WhatsApp to this employee.
 *  Order: emp.preferredLang → mobileUsers/{phone}.preferredLang → cache → default hi
 *  NEVER fall back to manager UI language (_lang) — that caused English WA when manager used English UI.
 */
function getEmpPreferredLang(emp){
  var codes = ['hi','en','gu','ta','te','kn','bn','or','ar','ur','zh','de','it','es','tr','pt','th','id','vi','ml','pa','mr','fr'];
  function ok(c){
    if(!c) return '';
    if(typeof _i18n_SUPPORTED!=='undefined' && _i18n_SUPPORTED.indexOf(c)>=0) return c;
    if(codes.indexOf(c)>=0) return c;
    return '';
  }
  if(emp){
    var p = ok(_normPreferredLangCode(emp.preferredLang || emp.lang || emp.language || emp.waLang || ''));
    if(p) return p;
    // Resolve from mobileUsers by phone (often where profile language is saved)
    try{
      var mob = (typeof _normMobileKey==='function')
        ? _normMobileKey(emp.phone||emp.mobile||'')
        : String(emp.phone||emp.mobile||'').replace(/\D/g,'').slice(-10);
      if(mob && mob.length===10){
        var mu = null;
        if(_cache && _cache.mobileUsers){
          mu = _cache.mobileUsers[mob] || _cache.mobileUsers['+91'+mob];
        }
        if(mu){
          p = ok(_normPreferredLangCode(mu.preferredLang || mu.lang || mu.language || ''));
          if(p) return p;
        }
      }
    }catch(e){}
  }
  // Default for WhatsApp: Hindi (India team default) — do NOT use manager UI lang
  return 'hi';
}


/**
 * Build WhatsApp message for an employee in THEIR preferred language.
 * type: waShiftTemplate | waLeaveTemplate | waAbsentTemplate | waGPTemplate |
 *       waHolidayTemplate | waCOffTemplate | waTaskTemplate | waLeaveApproved | waLeaveRejected
 */
function buildWAForEmp(type, emp, vars, cfgVal){
  // Always member preferred language (never manager UI lang)
  const lang = (typeof getEmpPreferredLang==='function') ? getEmpPreferredLang(emp) : 'hi';
  // Pull manager template from shift config when caller omitted cfgVal
  if(cfgVal==null || cfgVal===''){
    try{
      const cfg = (typeof getShiftConfigSync==='function') ? getShiftConfigSync() : {};
      if(cfg && cfg[type]) cfgVal = cfg[type];
    }catch(e){}
  }
  let tpl = '';
  if(typeof getWATemplate==='function'){
    tpl = getWATemplate(type, cfgVal, lang) || '';
  }
  if(!tpl && typeof mlWA==='function'){
    tpl = mlWA(type, lang) || '';
  }
  // Last resort: Hindi stock (not English) for India-first teams
  if(!tpl) tpl = (typeof mlWA==='function' && (mlWA(type, 'hi') || mlWA(type, 'en'))) || '';
  const map = Object.assign({
    name: (emp && (emp.name||emp.empId)) || '',
    manager: (typeof SESSION!=='undefined' && SESSION.name) || 'Manager',
    date: '', dates: '', changes: '', gpCount: '', gpMax: '',
    coffDate: '', reason: '', title: '', desc: '', priority: '', assigner: '', due: '',
    leaveType: '', currentShift: '', newShift: ''
  }, vars||{});
  let out = String(tpl||'');
  Object.keys(map).forEach(function(k){
    out = out.replace(new RegExp('\\{'+k+'\\}','g'), map[k]==null?'':String(map[k]));
  });
  // clean empty due fragment
  out = out.replace(/\{due\}/g, '');
  return out;
}

function getWATemplate(key, cfgVal, preferredLang){
  // preferredLang must be the MEMBER language — never default to manager UI
  const lang = preferredLang || 'hi';
  const def = (typeof _defaultShiftConfig === 'function') ? _defaultShiftConfig() : {};
  const stock = def[key] || '';
  // Normalize whitespace for stock comparison (unicode dash variants etc.)
  const _normTpl = (s) => String(s||'').replace(/[\u2013\u2014\u2212]/g,'-').replace(/\s+/g,' ').trim();
  const isCustom = !!(cfgVal && stock && _normTpl(cfgVal) !== _normTpl(stock));
  // Custom manager template: still localize via mlWA when member lang is set and
  // custom text is just a slight edit of stock Hindi — but if clearly customized, keep as-is.
  if(isCustom){
    const isStockEn = (key === 'waMemberLeaveToMgrTemplate' || key === 'waMemberShiftToMgrTemplate');
    if(!isStockEn) return cfgVal;
  }
  // Stock template → multilingual pack for MEMBER language
  if(typeof mlWA === 'function'){
    const tr = mlWA(key, lang);
    if(tr) return tr;
  }
  // Prefer Hindi stock over English when lang is hi
  if(lang === 'hi' && stock) return stock;
  return cfgVal || stock || '';
}

function _fillNotifTemplate(tpl, fields){
  return String(tpl||'').replace(/\{(name|date|dates|manager|changes|gpCount|gpMax)\}/g,
    (_,field)=>String(fields[field] ?? ''));
}

function stageSingleShiftChange(empId, empName, date, currentShift, newShift, coMeta){
  if(!empId || String(empId)==='undefined' || String(empId)==='null'){ toast('Employee identity unavailable; shift not saved.'); return; }
  // v6.0.8: time entry is via explicit "Time" button in Select shift — not auto after every work shift
  try{ if(!window._msBulkCommit) closeModal(); }catch(e){}
  const key = empId+'__'+date;
  const isOwn = (SESSION.empObjId && empId===SESSION.empObjId) || (myEmp() && myEmp().id===empId);
  const fromMyShift = (typeof _currentTab!=='undefined' && _currentTab==='myshift');
  const canEdit = (typeof canEditSchedule==='function') && canEditSchedule();

  if(!(_shiftSaveInFlight && fromMyShift) && newShift === currentShift && !coMeta?.timeOnly && !coMeta?._timeOnly){
    delete _pendingShiftChanges[key];
    const cellEl = document.querySelector(`[data-pending="${key}"]`);
    if(cellEl){
      cellEl.innerHTML = (typeof mpShiftBadgeHtml==='function') ? mpShiftBadgeHtml(currentShift,{w:28,h:24,fs:12}) : `<span class="shc ${cellClass(currentShift)}">${cellDisp(currentShift)}</span>`;
      cellEl.removeAttribute('data-pending');
    }
    _updateSaveBar();
    if(fromMyShift){ try{ renderMyShift(); }catch(e){} }
    return;
  }

  // Gate Pass monthly limit
  if(newShift === 'GP'){
    const cfg = getShiftConfigSync();
    const gpMax = Math.max(1, Number(cfg.gpMaxPerMonth)||2);
    const prev = _pendingShiftChanges[key];
    _pendingShiftChanges[key] = { empId, empName, date, newShift, currentShift, coMeta: coMeta||null };
    const gpCount = _countGPInMonth(empId, date);
    if(gpCount > gpMax){
      if(prev) _pendingShiftChanges[key] = prev;
      else delete _pendingShiftChanges[key];
      toast(`⛔ Gate Pass limit: ${L('महीने में अधिकतम','max per month')} ${gpMax} GP. ${empName} ${L('के पास पहले से limit पूरी है।','already at the limit.')}`);
      return;
    }
  }

  // ── Member (no schedule authority): request manager approval — stay on My Shift ──
  if(isOwn && !canEdit){
    delete _pendingShiftChanges[key];
    _submitOwnShiftChangeRequest(empId, empName, date, currentShift, newShift, coMeta);
    return;
  }

  // ── Manager / authorized: from My Shift → save here (no jump to Schedule) ──
  if(fromMyShift && canEdit && !window._msBulkCommit){
    _pendingShiftChanges[key] = { empId, empName, date, newShift, currentShift, coMeta: coMeta||null };
    _updateSaveBar();
    if (_shiftSaveInFlight) { _myShiftSaveAgain = true; return; }
    // Auto-save here; the queue excludes the verified actor’s own shifts.
    toast(L('⏳ शिफ्ट सहेजी जा रही है…','⏳ Saving shift…'));
    saveAllShiftChanges({stayOnMyShift:true}).catch(e=>{
      toast(L('❌ ','❌ ')+(e&&e.message||e));
    });
    return;
  }

  // ── Schedule grid path: stage + save bar ──
  try{ if(typeof pushSchedUndoSnapshot==='function') pushSchedUndoSnapshot(); }catch(e){}
  _pendingShiftChanges[key] = { empId, empName, date, newShift, currentShift, coMeta: coMeta||null };

  // Prefer exact empId+date (keyboard + click); fallback to legacy data-cellkey
  let cellEl = document.querySelector(`td[data-empid="${empId}"][data-date="${date}"]`)
    || document.querySelector(`td[data-cellkey="${empId}_${date}"]`);
  if(cellEl){
    cellEl.dataset.pending = key;
    cellEl.dataset.origShift = currentShift;
    cellEl.innerHTML = `
      ${(typeof mpShiftBadgeHtml==='function')?mpShiftBadgeHtml(newShift,{w:28,h:24,fs:12,extraStyle:'outline:2px solid var(--m1);border-radius:4px;box-shadow:0 0 6px rgba(249,115,22,.5)'}):('<span class="shc '+cellClass(newShift)+'" style="outline:2px solid var(--m1);border-radius:4px">'+cellDisp(newShift)+'</span>')}
      <div style="font-size:7px;color:var(--m1);text-align:center;line-height:1;margin-top:1px;font-weight:900">NEW</div>`;
  }
  try{
    if(_currentTab==='myshift' && typeof renderMyShift==='function') renderMyShift();
  }catch(e){}

  _updateSaveBar();
  if(!window._msBulkCommit) toast(`⚡ ${empName}: ${cellDisp(newShift)} pending — ${L('Save दबाएँ','press Save')}`);
}

/** Member requests own shift change → assigned manager only */
async function _submitOwnShiftChangeRequest(empId, empName, date, currentShift, newShift, coMeta){
  const isEn = (typeof _lang !== 'undefined' && _lang !== 'hi');
  try{
    toast(L('⏳ Manager को request भेजी जा रही है…','⏳ Sending request to Manager…'));
    try{ await window._fbSignInAnon && window._fbSignInAnon(); }catch(e){}
    const me = myEmp() || {};
    const managerId = SESSION.managerId || me.managerId || '';
    if(!managerId){
      toast(L('❌ प्रबंधक लिंक नहीं है — व्यवस्थापक से संपर्क करें','❌ No manager linked — contact Admin'));
      return;
    }
    const req = {
      type: 'shift_change_request',
      empObjId: empId,
      empId: me.empId || SESSION.empId || '',
      empName: empName || SESSION.name || '',
      date,
      currentShift,
      newShift,
      coMeta: coMeta || null,
      managerId: String(managerId),
      phone: SESSION.mobile || me.phone || me.mobile || '',
      status: 'pending',
      requestedAt: new Date().toISOString(),
      requestedBy: SESSION.name || empName || ''
    };
    const reqKey = await fbPush('shiftChangeRequests', req);
    await fbUpdate('shiftChangeRequests/'+reqKey, { _key: reqKey });

    // Notify assigned manager only
    const notif = {
      type: 'shift_change_request',
      title: L('📅 Shift बदलने का अनुरोध','📅 Shift change request'),
      body: (empName||'')+' · '+date+' · '+(currentShift||'—')+' → '+(newShift||''),
      reqKey, empObjId: empId, date, newShift, currentShift,
      managerId: String(managerId),
      read: false, at: new Date().toISOString()
    };
    const targets = new Set([String(managerId)]);
    try{
      const allMu = await fbGet('mobileUsers') || {};
      Object.entries(allMu).forEach(([mobKey, u])=>{
        if(!u || u.role!=='manager' || u.status!=='approved') return;
        const mid = String(managerId);
        if(u.empObjId===mid || u.employeeId===mid || mobKey===(typeof _normMobileKey==='function'?_normMobileKey(mid):mid) ||
           (typeof _normMobileKey==='function' && _normMobileKey(u.mobile||'')===_normMobileKey(mid))){
          targets.add(mobKey);
          if(u.empObjId) targets.add(u.empObjId);
          if(u.mobile) targets.add(_normMobileKey(u.mobile));
        }
      });
    }catch(e){}
    for(const t of targets){
      if(!t) continue;
      try{ await fbPush('userNotifications/'+t, notif); }catch(e){}
    }

    toast(isEn
      ? ('✅ Request sent to Manager — wait for approval')
      : (typeof L==='function'?L('✅ Manager को request भेज दी — Approve के बाद shift अपडेट होगी','✅ Request sent to manager — shift updates after approval'):'✅ Request sent to manager — shift updates after approval'));
    try{ renderMyShift(); }catch(e){}
  }catch(e){
    console.error('[shift change request]', e);
    toast(L('❌ ','❌ ')+(e&&e.message||e));
  }
}


function _renderPendingShiftChangeRequests() {
  return _pendingRead('pendingShiftChangeReqs',canEditSchedule,'shiftChangeRequests',
    rows=>rows.filter(([,row])=>_pendingShiftAllowed(row)),([key,row])=>
      _pendingCard(row.empName || L('सदस्य','Member'),[
        [_pendingDate(row.date), String(row.currentShift || '—') + ' → ' + String(row.newShift || '—')].filter(Boolean).join(' · ')
      ],_pendingDecisionButtons(()=>approveShiftChangeRequest(key),()=>rejectShiftChangeRequest(key))));
}

async function approveShiftChangeRequest(reqKey){
  const uid = _pendingUserUid();
  if (!uid || !canEditSchedule()) return;
  try{
    const rec = await fbGet('shiftChangeRequests/'+reqKey);
    if(!rec || rec.status!=='pending'){ toast(L('पहले से निपटाया गया','Already handled')); return; }
    if(_pendingUserUid() !== uid || !_pendingShiftAllowed(rec)){
      toast(L('❌ अनुमति नहीं है','❌ Permission denied')); return;
    }
    const okAuth = await _ensureWriteAuth();
    if(!okAuth || _pendingUserUid() !== uid || !_pendingShiftAllowed(rec)){ toast(L('❌ Phone verify करें','❌ Verify phone')); return; }
    const ovKey = rec.empObjId+'_'+rec.date;
    await window._fbCall('reviewShiftRequest', {key:reqKey, status:'approved'});
    if (_pendingUserUid() !== uid) return;
    _cache.overrides = {...(getOverrides()||{}), [ovKey]: rec.newShift};
    // Notify member
    try{
      if(rec.empObjId){
        await fbPush('userNotifications/'+rec.empObjId, {
          type: 'shift_change_approved',
          title: '✅ Shift change approved',
          body: (rec.date||'')+' → '+(rec.newShift||''),
          read: false, at: new Date().toISOString()
        });
      }
    }catch(e){}
    toast(L('✅ शिफ्ट अपडेट','✅ Shift updated'));
    try{ if(typeof renderPending==='function') renderPending(); }catch(e){}
    try{ if(typeof renderSchedule==='function') renderSchedule(); }catch(e){}
    try{ if(typeof renderMyShift==='function') renderMyShift(); }catch(e){}
  }catch(e){ toast(L('❌ ','❌ ')+(e.message||e)); }
}

async function rejectShiftChangeRequest(reqKey){
  const uid = _pendingUserUid();
  if (!uid || !canEditSchedule()) return;
  try{
    const rec = await fbGet('shiftChangeRequests/'+reqKey);
    if (rec?.status !== 'pending' || _pendingUserUid() !== uid || !_pendingShiftAllowed(rec)) return;
    if (!await _ensureWriteAuth() || _pendingUserUid() !== uid || !_pendingShiftAllowed(rec)) return;
    await window._fbCall('reviewShiftRequest', {key:reqKey, status:'rejected'});
    toast(L('अनुरोध अस्वीकृत','Request rejected'));
    try{ if(typeof renderPending==='function') renderPending(); }catch(e){}
  }catch(e){ toast(L('❌ ','❌ ')+(e.message||e)); }
}

// Legacy single-call — now just a wrapper used by resetShiftOverride
async function applyShiftChange(){ /* unused — replaced by stageSingleShiftChange */ }

async function resetShiftOverride(empId, date){
  closeModal();
  try{
    // If current override/display was OD, drop OD report for that day
    try{
      const emp = (typeof getEmps==='function'?getEmps():[]).find(e=>e&&e.id===empId);
      const cur = emp && typeof getShift==='function' ? getShift(emp, date) : '';
      if(String(cur||'').toUpperCase()==='OD' && typeof _removeODRecordsForEmpDate==='function'){
        await _removeODRecordsForEmpDate(empId, date);
      }
    }catch(e){}
    await window._fbCall('saveShiftBatch', {updates:{[empId+'_'+date]:null}});
    toast(L('🔄 Original shift restore हो गई','🔄 Original shift restored'));
    renderSchedule();
  }catch(e){ toast(L('❌ त्रुटि: ','❌ Error: ')+(e.message||e)); }
}


// ════════════════════════════════════════════════════════
// DYNAMIC SCHEDULE BUILDER — Admin
// ════════════════════════════════════════════════════════

const SHIFT_QUICK = ['D','N','A','B','C','O','L','G','C/O','HLF','Ab'];


/** Active work shifts from Profile (hide unticked A/B/C etc.) */
function _sbActiveShiftCodes(){
  try{
    const cfg = (typeof getShiftConfigSync==='function') ? getShiftConfigSync() : {};
    const shifts = (cfg.shifts||[]).filter(s=>s && s.code && s.active!==false);
    let codes = shifts.map(s=>String(s.code).toUpperCase());
    // If Profile hid A/B/C summary, drop those codes even if present
    if(cfg.hideSummaryABC){
      codes = codes.filter(c=>c!=='A' && c!=='B' && c!=='C');
    }
    // Always allow at least D/N if nothing configured
    if(!codes.length) codes = ['D','N'];
    return codes;
  }catch(e){ return ['D','N']; }
}

function _sbLockLandscape(on){
  try{
    if(on){
      document.body.classList.add('sb-builder-open');
      const o = screen.orientation || screen.mozOrientation || screen.msOrientation;
      if(screen.orientation && screen.orientation.lock){
        screen.orientation.lock('landscape').catch(()=>{});
      } else if(screen.lockOrientation){
        try{ screen.lockOrientation('landscape'); }catch(e){}
      }
    } else {
      document.body.classList.remove('sb-builder-open');
      if(screen.orientation && screen.orientation.unlock){
        try{ screen.orientation.unlock(); }catch(e){}
      }
    }
  }catch(e){}
}



// The Android keyboard can shrink only the visual viewport, not 100dvh.
let _mpTimeLegendViewportCleanup=null;
function _mpFitTimeLegendViewport(){
  _mpTimeLegendViewportCleanup?.();
  const overlay=document.getElementById('overlay');
  const layout=overlay?.querySelector('.mp-time-legend-layout');
  const scroll=layout?.querySelector('.mp-time-legend-scroll');
  if(!layout || !scroll) return;
  const vp=window.visualViewport;
  let frame=0;
  function cleanup(){
    if(_mpTimeLegendViewportCleanup!==cleanup) return;
    _mpTimeLegendViewportCleanup=null;
    if(frame) cancelAnimationFrame(frame);
    vp?.removeEventListener('resize',update);
    vp?.removeEventListener('scroll',update);
    window.removeEventListener('resize',update);
    layout.removeEventListener('focusin',update);
    observer.disconnect();
    overlay.style.removeProperty('--mp-time-vv-height');
    overlay.style.removeProperty('--mp-time-vv-top');
  }
  const observer=new MutationObserver(()=>{
    if(!layout.isConnected || !overlay.classList.contains('open')) cleanup();
  });
  _mpTimeLegendViewportCleanup=cleanup;
  observer.observe(overlay,{attributes:true,attributeFilter:['class'],childList:true,subtree:true});
  function update(){
    if(!layout.isConnected || !overlay.classList.contains('open')){cleanup();return;}
    if(vp && Math.abs(vp.scale-1)<0.02){
      overlay.style.setProperty('--mp-time-vv-height',Math.floor(vp.height)+'px');
      overlay.style.setProperty('--mp-time-vv-top',Math.round(vp.offsetTop)+'px');
    }else{
      overlay.style.removeProperty('--mp-time-vv-height');
      overlay.style.removeProperty('--mp-time-vv-top');
    }
    if(frame) cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      frame=0;
      const field=document.activeElement;
      if(!field?.matches('input') || !scroll.contains(field)) return;
      const r=field.getBoundingClientRect(), box=scroll.getBoundingClientRect();
      if(r.bottom>box.bottom-6) scroll.scrollTop+=r.bottom-box.bottom+6;
      else if(r.top<box.top+6) scroll.scrollTop+=r.top-box.top-6;
    });
  }
  vp?.addEventListener('resize',update);
  vp?.addEventListener('scroll',update);
  window.addEventListener('resize',update);
  layout.addEventListener('focusin',update);
  update();
}

/** v6.0 — time legend step before committing a work shift */
function _mpOpenTimeLegendStep(empId, empName, date, currentShift, newShift, coMeta){
  try{
    var meta = (typeof MPWorkHours!=='undefined' && MPWorkHours.getDayMeta) ? MPWorkHours.getDayMeta(empId, date) : null;
    var form = (typeof mpTimeSegmentsFormHtml==='function') ? mpTimeSegmentsFormHtml(meta) : '';
    var Lfn = (typeof L==='function') ? L : function(h,e){return e||h;};
    var html = '<div class="mp-time-legend-layout">'+
      '<div class="mp-time-legend-heading"><div class="modal-handle"></div>'+
      '<div class="modal-title">⏱️ '+Lfn('कार्य समय','Work time')+' · '+String(newShift||'')+'</div>'+
      '<div class="mp-time-legend-person">'+escHtml(empName||'')+' · '+String(date||'')+'</div></div>'+
      '<div class="mp-time-legend-scroll">'+form+'</div>'+
      '<div class="mp-time-legend-actions">'+
      '<button class="cancel-btn" onclick="closeModal()">'+Lfn('रद्द करें','Cancel')+'</button>'+
      '<button class="submit-btn" id="mpTimeLegendSave">'+Lfn('सेव करें','Save')+'</button></div></div>';
    if(typeof openModal==='function'){
      openModal(html,{focusDialog:true});
      _mpFitTimeLegendViewport();
    }
    setTimeout(function(){
      try{ if(typeof mpBindTimeSegmentsUi==='function') mpBindTimeSegmentsUi(); }catch(e){}
      var btn = document.getElementById('mpTimeLegendSave');
      if(btn) btn.onclick = function(){
        var segs = (typeof mpValidateTimeSegments==='function') ? mpValidateTimeSegments(!!(coMeta && coMeta._timeOnly)) : null;
        if (segs === null) return; // Never save an incomplete or invalid range.
        var hours = (typeof MPWorkHours!=='undefined' && MPWorkHours.segmentsHours) ? MPWorkHours.segmentsHours(segs) : 0;
        if(!segs.length && typeof MPWorkHours!=='undefined' && MPWorkHours.legendHoursForCode){
          hours = MPWorkHours.legendHoursForCode(newShift);
        }
        var meta2 = Object.assign({}, coMeta||{}, { _timeDone: true, segments: segs, hours: hours });
        window._mpSkipTimeLegend = true;
        try{
          if(coMeta && coMeta._timeOnly){
            // Custom times that do not map to a named work shift → mark day as T (show e.g. 4H)
            try{ closeModal(); }catch(e){}
            var matchedCode = '';
            try{
              if(typeof mpMatchShiftFromSegments==='function') matchedCode = mpMatchShiftFromSegments(segs) || '';
            }catch(e){}
            var codeToSet = matchedCode || ('T:' + (hours % 1 === 0 ? String(hours) : String(hours)));
            // Apply as real schedule change so B/B2 is replaced by 4H
            try{
              window._mpSkipTimeLegend = true;
              stageSingleShiftChange(empId, empName, date, currentShift, codeToSet, Object.assign({}, meta2, {timeOnly:true, hours:hours, segments:segs}));
            }catch(e){
              console.warn('[time→T]', e);
              try{ if(typeof renderSchedule==='function') renderSchedule(); }catch(x){}
              try{ if(typeof renderMyShift==='function') renderMyShift(); }catch(x){}
            }

          } else {
            stageSingleShiftChange(empId, empName, date, currentShift, newShift, meta2);
          }
        }finally{
          window._mpSkipTimeLegend = false;
        }
      };
    }, 30);
  }catch(err){
    console.warn('[time legend step]', err);
    window._mpSkipTimeLegend = true;
    try{ stageSingleShiftChange(empId, empName, date, currentShift, newShift, Object.assign({}, coMeta||{}, {_timeDone:true})); }
    finally{ window._mpSkipTimeLegend = false; }
  }
}
try{ window._mpOpenTimeLegendStep = _mpOpenTimeLegendStep; }catch(e){}
