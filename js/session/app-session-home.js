/**
 * Man Power — extracted module (v3.2.6+)
 * Split from app-login-session.js for maintainability.
 * Global function names unchanged — load order matters (see index.html).
 */
function _homeManpowerCards(departments, workByEmployee, shifts, coverageRows) {
  const coverageByMachine=new Map();
  for (const row of coverageRows) {
    const key=String(row.machine).trim().toLowerCase();
    if(!coverageByMachine.has(key)) coverageByMachine.set(key,new Map());
    coverageByMachine.get(key).set(row.code,row);
  }
  let html='';
  for (const [department,employees] of departments) {
    const machines=new Map();
    const departmentCounts=new Map();
    let headcount=0;
    for (const employee of employees) {
      const assignments=workByEmployee.get(employee) || [];
      if (assignments.length) headcount++;
      const machine=getEmpMachine(employee);
      if (machine && !machines.has(machine)) machines.set(machine,{size:0,counts:new Map()});
      const row=machines.get(machine);
      if (row) row.size++;
      for (const code of assignments) {
        departmentCounts.set(code,(departmentCounts.get(code) || 0)+1);
        if (row) row.counts.set(code,(row.counts.get(code) || 0)+1);
      }
    }
    const badges=(counts,machine)=>shifts.map(shift=>{
      const code=String(shift.code).toUpperCase();
      const coverage=machine && coverageByMachine.get(String(machine).trim().toLowerCase())?.get(code);
      const count=coverage ? coverage.assigned ?? '—' : counts.get(code) || 0;
      const shortage=coverage?.status==='short';
      const review=coverage?.status==='partial'||coverage?.status==='unplanned';
      const label=String(shift.label||code);
      const detail=coverage ? label+' · '+L('पूरी मशीन का कवरेज','Whole-machine coverage')+(review?' · '+L('समीक्षा आवश्यक','Needs review'):'') : label;
      const rawColor=String(shift.bg||shift.color||mpShiftStyle(code)?.bg||'');
      const color=/^#[0-9a-f]{3,8}$/i.test(rawColor) ? rawColor : 'var(--border2)';
      return `<span class="home-manpower-count${shortage?' is-short':''}" data-shift="${escHtml(code)}" title="${escHtml(detail)}" style="--mp-shift-color:${color}">${escHtml(label)}: ${shortage?'⚠ ':''}${count}${coverage?'/'+coverage.required:''}${review?' · '+L('जाँचें','Review'):''}</span>`;
    }).join('');
    const machineCards=[...machines].map(([machine,row])=>`<div class="home-manpower-machine"><strong>${escHtml(machine)} (${row.size})</strong><div>${badges(row.counts,machine)}</div></div>`).join('');
    html+=`<div class="sec-card home-manpower-department"><div><strong>${escHtml(department)}</strong> <span class="sec-count-lbl">${headcount}/${employees.length} ${L('ड्यूटी पर','working')}</span></div><div>${badges(departmentCounts)}</div>${machineCards}</div>`;
  }
  return html;
}
// Use the same saved coverage as Schedule, without making another read.
function _renderHomeDailyPriorities(emps, coverageRows, loading, scheduleRecorded, coverageUnavailable=false) {
  const anchor=document.getElementById('homeStats');
  if(!anchor) return;
  let host=document.getElementById('mpHomePriorities');
  if(!host){
    host=document.createElement('div');
    host.id='mpHomePriorities';
    anchor.before(host);
    host.addEventListener('click',event=>{
      const action=event.target.closest('button[data-daily-action]')?.dataset.dailyAction;
      if(action==='schedule'||action==='pending') goTab(action);
      if(action==='handover') window.openHandoverHistory?.('mine');
    });
  }
  const user=window._fbAuth?.currentUser;
  const admin=isAdmin(), manager=isMgr();
  if(!user?.uid || user.isAnonymous || SESSION.authUid!==user.uid || (!admin && !SESSION.rosterLinked) || isPendingMember()){
    host.replaceChildren();
    const title=document.getElementById('mpHomeManagerTitle');
    if(title) title.hidden=true;
    document.getElementById('homeDateLbl')?.classList.remove('mp-home-manager-date');
    host.classList.remove('mp-home-manager-priorities');
    return;
  }
  const view=String(SESSION.viewCompanyId||'ALL');
  const scopedView=!admin||view.toUpperCase()!=='ALL';
  // Manager-only shell polish. Keep the live date element so existing refreshes
  // and hooks continue to update the same node.
  const date=document.getElementById('homeDateLbl');
  let title=document.getElementById('mpHomeManagerTitle');
  if(date && manager && !admin && !title){
    title=document.createElement('h1');
    title.id='mpHomeManagerTitle';
    date.before(title);
  }
  if(title){ title.hidden=!manager||admin; title.textContent=L('होम','Home'); }
  date?.classList.toggle('mp-home-manager-date',manager&&!admin);
  host.classList.toggle('mp-home-manager-priorities',manager&&!admin);
  const cards=[];
  const button=(action,label)=>`<button type="button" data-daily-action="${action}" class="mp-daily-action">${label}</button>`;
  if(admin||manager){
    if(scopedView){
      const gaps=coverageRows.filter(row=>row.status==='short')
        .sort((a,b)=>b.gap-a.gap||a.machine.localeCompare(b.machine));
      const review=coverageRows.filter(row=>row.status==='partial'||row.status==='unplanned');
      let line=L('आज की अनुसूची लोड हो रही है।','Loading today’s schedule.');
      if(coverageUnavailable) line=L('स्टाफ़ कवरेज उपलब्ध नहीं है।','Staffing coverage is unavailable.');
      else if(!loading){
        if(!emps.length) line=L('अभी कोई टीम सदस्य उपलब्ध नहीं है।','No team members are available yet.');
        else if(!coverageRows.length) line=L('दिख रही मशीनों के लिए न्यूनतम स्टाफ़ तय नहीं है।','No staffing minimums are set for the machines shown.');
        else if(!scheduleRecorded) line=L('आज के लिए अभी कोई शिफ्ट दर्ज नहीं है।','No shifts are recorded for today yet.');
        else if(!gaps.length&&!review.length) line=L('दिख रही मशीनें तय न्यूनतम स्टाफ़ पूरा करती हैं।','The machines shown meet their configured minimums.');
        else {
          line=gaps.length ? `<strong>${gaps.length} ${L('मशीन-शिफ्ट में स्टाफ़ कम है',gaps.length===1?'machine-shift gap':'machine-shift gaps')}</strong><ul>${gaps.slice(0,3).map(row=>`<li>${escHtml(row.machine)} · ${escHtml(row.label)}: ${row.assigned}/${row.required}</li>`).join('')}</ul>` : '';
          if(review.length) line+=`<div><strong>${L('समीक्षा आवश्यक: ','Needs review: ')}${review.length}</strong><ul>${review.slice(0,3).map(row=>`<li>${escHtml(row.machine)} · ${escHtml(row.label)}: ${row.status==='unplanned'?L('शिफ्ट तय नहीं','No confirmed shifts'):L('खाली सेल जाँचें','Review unfilled cells')}</li>`).join('')}</ul></div>`;
        }
      }
      cards.push(`<section class="mp-daily-card mp-home-coverage" aria-labelledby="mpDailyCoverageTitle"><h2 id="mpDailyCoverageTitle">${L('आज का स्टाफ़ कवरेज','Today’s coverage')}</h2><div>${line}</div>${button('schedule',L('अनुसूची देखें','View schedule'))}</section>`);
    }
    // Pending is the action queue. Home summarizes only the cached leave and
    // report cards, keeping the selected-company filter for an Admin on Home.
    const ids=admin&&scopedView ? new Set(emps.flatMap(e=>[e.id,e._key,e.empObjId,e.empId,e.code]).filter(Boolean).map(String)) : null;
    const matchesIds=(...keys)=>keys.some(id=>id!=null&&ids?.has(String(id)));
    const leaveRows=window._pendingCachedLeaves?.();
    const reportRows=window._pendingCachedReports?.();
    const leaveCount=leaveRows?(ids?leaveRows.filter(row=>matchesIds(row.empId,row.empObjId)):leaveRows).length:null;
    const reportCount=reportRows?(ids?reportRows.filter(row=>matchesIds(row.aboutId,row.empId,row.empObjId) ||
      (!row.aboutId||row.aboutId==='all')&&matchesIds(row.reportedById)):reportRows).length:null;
    const leaveLabel=leaveCount==null ? L('छुट्टी के अनुरोध लोड हो रहे हैं','Leave requests loading')
      : `${leaveCount} ${L('छुट्टी अनुरोध',leaveCount===1?'leave request':'leave requests')}`;
    const reportLabel=reportCount==null ? L('रिपोर्ट लोड हो रही हैं','Reports loading')
      : `${reportCount} ${L('रिपोर्ट',reportCount===1?'report':'reports')}`;
    // Never add the shift-change/team-join queues to this subtotal: those are
    // only read on Pending. They may be nonempty even when both numbers are zero.
    cards.push(`<section class="mp-daily-card mp-home-decisions" aria-labelledby="mpDailyDecisionTitle"><h2 id="mpDailyDecisionTitle">${L('लंबित छुट्टी और रिपोर्ट','Pending leave and reports')}</h2><div class="mp-home-decision-counts"><span>${leaveLabel}</span><span class="mp-home-count-separator" aria-hidden="true"> · </span><span>${reportLabel}</span></div><p class="mp-home-card-detail">${L('शिफ्ट बदलाव और अन्य मंज़ूरियों के लिए लंबित अनुरोध खोलें।','Open Pending for shift changes and other approvals.')}</p>${button('pending',L('लंबित अनुरोध देखें','Open Pending'))}</section>`);
  }
  if(myEmp()?.id && window.MP_OPS?.isFeatureOn('shiftHandover') && typeof window.openHandoverHistory==='function'){
    cards.push(`<section class="mp-daily-card mp-home-handover" aria-labelledby="mpDailyHandoverTitle"><h2 id="mpDailyHandoverTitle">${L('शिफ्ट हैंडओवर','Shift handover')}</h2><div>${L('पिछली शिफ्ट से मिले नोट और अपने भेजे गए नोट देखें।','Review notes sent to you by the previous shift and notes you’ve sent.')}</div>${button('handover',L('मेरे हैंडओवर देखें','View my handovers'))}</section>`);
  }
  const markup=cards.join('');
  if(host.innerHTML!==markup) host.innerHTML=markup;
  window.MPStartupTrace?.home(!loading && !coverageUnavailable && !!host.querySelector('.mp-home-coverage > div'));
}

// Repaint only the trace's coverage card after the existing configuration read.
window._mpRefreshTraceHomeCoverage=function(){
  if(!window.MPStartupTrace||!document.querySelector('#tab-home.on .mp-home-coverage'))return;
  const emps=getEmps().filter(e=>e&&!['resigned','left','left_team','removed'].includes(e.status));
  const state=window.MPStartupTrace.coverageStatus();
  const loading=_cache.employees===null||_cache.schedules===null||state==='pending';
  const unavailable=state==='unavailable'||typeof window.MPScheduleCoverage?.getRows!=='function';
  const rows=!loading&&!unavailable?window.MPScheduleCoverage?.getRows(TODAY_STR)||[]:[];
  _renderHomeDailyPriorities(emps,rows,loading,emps.some(e=>!!getShift(e,TODAY_STR)),unavailable);
};

async function renderHome(){
  window.MP_LAUNCH_ONBOARDING?.render();
  try{ if(typeof _forceShiftBadgeColors==='function') _forceShiftBadgeColors(); }catch(e){}
  if(typeof isPendingMember==='function' && isPendingMember()){
    try{
      const roster = document.getElementById('homeRoster');
      if(roster) roster.innerHTML = `<div class="hm-empty" style="padding:14px;margin:8px 0;border-radius:12px;border:1px dashed rgba(234,179,8,.5);background:rgba(234,179,8,.08)">
        <div style="font-weight:900;color:var(--text);margin-bottom:6px">⏳ Manager approval pending</div>
        <div style="font-size:12px;color:var(--muted2);line-height:1.5">${typeof L==='function'?L('आप Manager की approval का इंतज़ार कर रहे हैं। अभी सिर्फ <b>होम</b>, <b>अपनी शिफ्ट</b>, <b>कार्य सूची</b> और <b>डायरी</b> उपलब्ध हैं। Team schedule / Leave / Reports Manager approve के बाद खुलेंगे।','Waiting for Manager approval. Only <b>Home</b>, <b>My Shift</b>, <b>To-Do</b> and <b>Diary</b> are available for now. Team schedule / Leave / Reports open after approval.'):'Waiting for Manager approval.'}</div>
      </div>`;
    }catch(e){}
  }

  const emps=getEmps().filter(e=>e&&e.status!=='resigned'&&e.status!=='left'&&e.status!=='left_team'&&e.status!=='removed');
  const stillLoading = _cache.employees === null;
  const en = (_lang !== 'hi');
  const config=getShiftConfigSync();
  const workingShifts=getActiveWorkShifts();
  const workingCodes=new Set(workingShifts.map(shift=>String(shift.code).toUpperCase()));
  const today=new Map(emps.map(employee=>[employee,getShift(employee,TODAY_STR)]));
  const workByEmployee=new Map([...today].map(([employee,shift])=>[employee,parseShiftWorkCodes(shift,workingCodes)]));
  const getTodayShift=employee=>today.get(employee);
  const coverageState=window.MPStartupTrace?.coverageStatus()||'ready';
  const coverageLoading=stillLoading||_cache.schedules===null||coverageState==='pending';
  const coverageUnavailable=coverageState==='unavailable'||(!!window.MPStartupTrace&&typeof window.MPScheduleCoverage?.getRows!=='function');
  let coverageRows=[];
  try {
    if(!coverageLoading&&!coverageUnavailable) coverageRows=window.MPScheduleCoverage?.getRows(TODAY_STR)||[];
    _renderHomeDailyPriorities(emps,coverageRows,coverageLoading,[...today.values()].some(Boolean),coverageUnavailable);
  } catch(e){ console.warn('[home priorities]',e); }
  const departments=new Map();
  for (const employee of emps) {
    const department=getEmpSection(employee) || L('अविभाजित','Unassigned');
    if (!departments.has(department)) departments.set(department,[]);
    departments.get(department).push(employee);
  }

  // Always show BOTH blocks (same Home for Manager + Individual)
  const adminEl = document.getElementById('homeAdminView');
  const workerEl = document.getElementById('homeWorkerView');
  if(adminEl) adminEl.style.display='block';
  // Personal 3/14 calendar removed — My Shift tab only
  if(workerEl) workerEl.style.display='none';

  const _hdl=document.getElementById('homeDateLbl');
  if(_hdl) _hdl.textContent =
    TODAY_DATE.toLocaleDateString((typeof mpLocale==='function'?mpLocale():'en-IN'),{weekday:'long',day:'numeric',month:'long',year:'numeric'});

  if(!emps || emps.length===0){
    const _hs0=document.getElementById('homeStats');
    if (_hs0 && !stillLoading) _hs0.innerHTML = _homeTodaySummaryHtml(emps,TODAY_STR,config,workingShifts,getTodayShift);
    if(_hs0 && stillLoading) _hs0.innerHTML=`
      <div class="stat-card"><div class="stat-val" style="color:var(--muted)">...</div><div class="stat-lbl" id="dayStatLbl">${en?'Day Shift':'दिन शिफ्ट'}</div></div>
      <div class="stat-card"><div class="stat-val" style="color:var(--muted)">...</div><div class="stat-lbl" id="nightStatLbl">${en?'Night Shift':'रात शिफ्ट'}</div></div>
      <div class="stat-card"><div class="stat-val" style="color:var(--muted)">...</div><div class="stat-lbl" id="leaveStatLbl">${en?'On Leave':'छुट्टी पर'}</div></div>`;
    if(stillLoading){
      (document.getElementById('homeSections')||{innerHTML:''}).innerHTML='<div style="text-align:center;padding:20px;color:var(--muted2)">🔄 '+(en?'Loading data from Firebase...':'Firebase से डेटा लोड हो रहा है...')+'</div>';
    } else {
      (document.getElementById('homeSections')||{innerHTML:''}).innerHTML=`<div style="text-align:center;padding:30px 16px;color:var(--muted2)">
        <div style="font-size:36px;margin-bottom:10px">👥</div>
        <div style="font-size:14px;font-weight:700;color:var(--text);margin-bottom:6px">${en?'Team data not available yet':'अभी Team डेटा उपलब्ध नहीं'}</div>
      </div>`;
    }
    (document.getElementById('homeRoster')||{innerHTML:''}).innerHTML='';
    // Still try personal calendar
    try{ _renderHomePersonalCalendar(); }catch(e){}
    try{ updateHomeTodoSummary(); }catch(e){}
    return;
  }

  // ════════════════════════════════════════
  // 1) MANPOWER SUMMARY — same for all users
  // ════════════════════════════════════════
  (document.getElementById('homeNotice')||{innerHTML:''}).innerHTML='';
  // Pending team-transfer requests (manager-with-team must appoint successor)
  try{
    let tb = document.getElementById('homeTransferBanner');
    if(!tb){
      const hs = document.getElementById('homeStats') || document.getElementById('homeNotice');
      if(hs && hs.parentNode){
        tb = document.createElement('div');
        tb.id = 'homeTransferBanner';
        hs.parentNode.insertBefore(tb, hs);
      }
    }
    if(typeof renderPendingTeamTransferBanner==='function') renderPendingTeamTransferBanner();
  }catch(e){}

  // ONE summary only (under date) — coloured shift-split cards, non-zero codes
  try{
    const hs = document.getElementById('homeStats');
    if(hs){
      hs.className = 'today-summary-host';
      hs.innerHTML = (typeof _homeTodaySummaryHtml==='function') ? _homeTodaySummaryHtml(emps,TODAY_STR,config,workingShifts,getTodayShift) : '';
    }
    const topDup = document.getElementById('homeTodaySummary');
    if(topDup){ topDup.innerHTML = ''; topDup.style.display = 'none'; }
  }catch(e){ console.warn('[homeStats]', e); }


  const isEng = e => {
    const t=(SEC[e.sec]||{}).type;
    if(t==='sup' || t==='mgr') return true;
    const s=String(e.sec||'').toUpperCase();
    if(s==='SUP'||s==='ALL'||s==='MGR') return true;
    const role=(getEmpRole(e).role||'');
    if(role==='sup_met'||role==='sup_slit'||role==='mgr') return true;
    const des=(e.designation||'').toLowerCase();
    if(des.includes('engineer')||des.includes('supervisor')||des.includes('get')) return true;
    return false;
  };
  const engToday = emps.filter(e=>isEng(e) && workByEmployee.get(e).length);
  const secNames = [...departments.keys()];
  const _hst = document.getElementById('homeSectionTitle');
  if(_hst) _hst.textContent = en
    ? ("Today's Shift — " + (secNames.join(' · ') || 'All departments'))
    : ('आज की शिफ्ट — ' + (secNames.join(' · ') || 'सभी'));

  const sections=document.getElementById('homeSections');
  if (sections) sections.innerHTML = _homeManpowerCards(departments,workByEmployee,workingShifts,coverageRows);

  function _nameChip(emp, sh){
    const role=(typeof getEmpRole==='function'?getEmpRole(emp):null)||{role:'assist'};
    const isMain=role.role==='main';
    const isSup=role.role==='sup_met'||role.role==='sup_slit';
    const chipCls = 'hm-chip' + (isMain?' main':isSup?' sup':'');
    const badge=isMain?'<span class="hm-chip-badge-main">MAIN</span>'
               :isSup?'<span class="hm-chip-badge-sup">SUP</span>':'';
    const _st = (typeof mpShiftStyle==='function') ? mpShiftStyle(cellDisp(sh)||sh) : {bg:'#475569',fg:'#fff'};
    const shLabel = sh ? mpShiftBadgeHtml(sh, {w:28,h:24,fs:13,extraStyle:'margin-left:6px;'}) : '';
    return `<div class="${chipCls}">
      <div class="hm-chip-name">${escHtml(emp.name)}</div>
      <div class="hm-chip-meta">
        <span>${emp.mc||(typeof secName==='function'?secName(emp.sec):'')||'—'}</span>
        ${badge}${shLabel}
      </div>
    </div>`;
  }
  function _groupBlock(title, icon, color, list, emptyMsg){
    const chips = list.length
      ? `<div class="hm-chips">${list.map(e=>_nameChip(e,getTodayShift(e))).join('')}</div>`
      : `<div class="hm-empty">${emptyMsg}</div>`;
    return `<div class="hm-group">
      <div class="hm-group-hdr">
        <span class="hm-group-icon">${icon}</span>
        <span class="hm-group-title" style="color:${color}">${title}</span>
        <span class="hm-group-count" style="color:${color}">${list.length}</span>
      </div>
      ${chips}
    </div>`;
  }

  let rosterHtml = `<div class="stitle hm-section-title">${en?'Manpower on Duty — Names':'ड्यूटी पर Manpower — नाम'}</div>`;
  for (const [department, employees] of departments) for (const shift of workingShifts) {
    const code=String(shift.code).toUpperCase();
    const workers=employees.filter(employee=>workByEmployee.get(employee).includes(code));
    if (workers.length) rosterHtml += _groupBlock(escHtml(shift.label || code)+' — '+escHtml(department),'🏭','var(--text)',workers,'');
  }
  // Engineers / non-operation roles still shown
  if(typeof engToday!=='undefined' && engToday && engToday.length)
    rosterHtml += _groupBlock(en?'Engineers / Others Today':'आज Engineers / अन्य', '👷', '#7c3aed', engToday, '');
  rosterHtml += `<div class="hm-link-sched" onclick="goTab('schedule')">${en?'View full schedule →':'पूरा शेड्यूल देखें →'}</div>`;
  (document.getElementById('homeRoster')||{innerHTML:''}).innerHTML = rosterHtml;

  // ════════════════════════════════════════
  // 2) PERSONAL CALENDAR — previous 3 + upcoming 14 (all users)
  // ════════════════════════════════════════
  try{ _renderHomePersonalCalendar(); }catch(e){ console.warn('[home] personal cal', e); }
  try{ updateHomeTodoSummary(); }catch(e){}
}

/** Personal shift strip: Past 3 days + Upcoming 14 days — used by every role */
function _renderHomePersonalCalendar(){
  const en = (_lang !== 'hi');
  const calEl = document.getElementById('homeShiftCalendar');
  const titleEl = document.getElementById('homeWorkerCalTitle');
  if(titleEl) titleEl.textContent = en ? '📅 My Shift — Past 3 & Next 14 Days' : '📅 मेरी शिफ्ट — पिछले 3 और अगले 14 दिन';
  if(!calEl) return;

  const e = myEmp();
  if(!e){
    calEl.innerHTML = `<div class="hm-empty" style="padding:16px;text-align:center">${en?'Your employee profile is not linked — personal shift not available.':'आपकी employee profile लिंक नहीं है — व्यक्तिगत शिफ्ट उपलब्ध नहीं।'}</div>`;
    return;
  }

  try{
    if(!isAdminOrMgr()){
      fbGet('deviceApprovals/' + e.id).then(approval=>{
        if(approval && approval.validTill){
          const daysLeft = Math.ceil((new Date(approval.validTill) - new Date()) / 86400000);
          if(daysLeft <= 7 && daysLeft > 0 && !sessionStorage.getItem('validity_warned')){
            sessionStorage.setItem('validity_warned','1');
            setTimeout(()=> toast((typeof L==='function')?L('⚠️ Paid till: सिर्फ '+daysLeft+' दिन बाकी! Profile tap करें।','⚠️ Paid till: Only '+daysLeft+' days left! Tap Profile.'):('⚠️ Only '+daysLeft+' days left')), 2500);
          }
        }
      }).catch(()=>{});
    }
  }catch(e2){}

  const todaySh=getShift(e,TODAY_STR);
  const DAYS_EN = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const dayName = (dObj) => en ? DAYS_EN[dObj.getDay()] : DAYS[dObj.getDay()];

  function _dayCard(dateStr){
    const dO = new Date(dateStr+'T12:00:00');
    const sh = getShift(e, dateStr);
    const isT = dateStr===TODAY_STR;
    const infoShifts = ['L','CO','C/O','OD','Ab','HLF','H'];
    const click = infoShifts.includes(sh)
      ? `onclick="showShiftInfo('${e.id}','${escHtml(String(e.name).replace(/'/g,"\\'"))}','${dateStr}','${sh}')" style="cursor:pointer"`
      : '';
    return `<div class="hm-day-card${isT?' today':''}" ${click}>
      <div class="hm-day-name">${dayName(dO)}</div>
      <div class="hm-day-num">${dO.getDate()}</div>
      ${shiftBadgeHtml(sh)}
    </div>`;
  }

  const prevDates = [-3,-2,-1].map(n => addDays(TODAY_STR, n));
  const nextDates = Array.from({length:14}, (_,i)=> addDays(TODAY_STR, i+1));

  let calHtml = '';

  const todayLabel = todaySh ? `${cellDisp(todaySh)} · ${shiftWord(todaySh)}` : '—';
  const longLabel = todaySh==='D' ? (en?'Day Shift':'दिन शिफ्ट')
                    : todaySh==='N' ? (en?'Night Shift':'रात शिफ्ट')
                    : todaySh==='A' ? (en?'A Shift (morning)':'A शिफ्ट')
                    : todaySh==='B' ? (en?'B Shift (afternoon)':'B शिफ्ट')
                    : todaySh==='C' ? (en?'C Shift (evening)':'C शिफ्ट')
                    : todaySh==='L' ? (en?'On Leave':'छुट्टी')
                    : todaySh==='O' ? (en?'Weekly Off':'साप्ताहिक छुट्टी')
                    : todaySh==='G' ? (en?'General Shift':'जनरल शिफ्ट')
                    : (shiftWord(todaySh) || cellDisp(todaySh) || '—');

  calHtml += `<div class="hm-today-banner">
    ${shiftBadgeHtml(todaySh, 'lg')}
    <div style="flex:1">
      <div class="hm-today-label">${en?'Today':'आज'}</div>
      <div class="hm-today-shift">${longLabel}</div>
      <div class="hm-today-sub">${escHtml(e.name||'')} · ${secName(e.sec)||''}${e.mc?' · '+e.mc:''}</div>
    </div>
  </div>`;

  calHtml += `<div class="stitle">${en?'Previous 3 Days':'पिछले 3 दिन'}</div>
  <div class="hm-day-row">${prevDates.map(d => _dayCard(d)).join('')}</div>`;

  calHtml += `<div class="stitle">${en?'Upcoming 14 Days':'अगले 14 दिन'}</div>
  <div class="hm-day-row">${nextDates.map(d => _dayCard(d)).join('')}</div>`;

  // Full fixed legend
  const legendItems = en
    ? [['D','Day','#f59e0b','#1a1a2e'],['N','Night','#4f46e5','#fff'],['A','A Shift','#16a34a','#fff'],['B','B Shift','#db2777','#fff'],['C','C Shift','#0891b2','#fff'],['O','Off','#475569','#fff'],['L','Leave','#be123c','#fff'],['G','General Shift','#0284c7','#fff'],['CO','C-Off','#92400e','#fde68a'],['H','Holiday','#ea580c','#fff']]
    : [['D','दिन','#f59e0b','#1a1a2e'],['N','रात','#4f46e5','#fff'],['A','A शिफ्ट','#16a34a','#fff'],['B','B शिफ्ट','#db2777','#fff'],['C','C शिफ्ट','#0891b2','#fff'],['O','ऑफ','#475569','#fff'],['L','छुट्टी','#be123c','#fff'],['G','जनरल','#0284c7','#fff'],['CO','C-Off','#92400e','#fde68a'],['H','हॉलिडे','#ea580c','#fff']];
  calHtml += `<div class="hm-legend">
    ${legendItems.map(([c,l,bg,fg])=>
      `<div class="hm-legend-item"><span class="hm-leg-swatch" style="background:${bg};color:${fg}">${c}</span><span>${l}</span></div>`
    ).join('')}
  </div>`;

  if(todaySh && isWorking(todaySh)){
    const allEmps = getEmps().filter(emp => emp.status !== 'resigned' && emp.id !== e.id);
    const shiftMates = allEmps.filter(emp => {
      const theirShift = getShift(emp, TODAY_STR);
      return theirShift === todaySh || (todaySh === 'G' && isWorking(theirShift));
    });
    if(shiftMates.length > 0){
      const shiftLabel = todaySh === 'D' ? (en?'Day Shift mates':'दिन शिफ्ट साथी') : todaySh === 'N' ? (en?'Night Shift mates':'रात शिफ्ट साथी') : (en?'Shift mates today':'आज के शिफ्ट साथी');
      const shiftColor = todaySh === 'D' ? '#f59e0b' : todaySh === 'N' ? '#4f46e5' : todaySh === 'G' || todaySh === 'GP' ? '#0284c7' : '#38bdf8';
      calHtml += `<div class="stitle" style="margin-top:8px">${shiftLabel}</div>
      <div class="hm-mates">
        <div class="hm-mates-meta">${en?'Total':'कुल'} <b style="color:${shiftColor}">${shiftMates.length}</b></div>
        <div class="hm-chips">
          ${shiftMates.slice(0,24).map(emp => {
            const role=getEmpRole(emp);
            const isMain=role.role==='main';
            const isSup=role.role==='sup_met'||role.role==='sup_slit';
            const chipCls = 'hm-chip' + (isMain?' main':isSup?' sup':'');
            return `<div class="${chipCls}">
              <div class="hm-chip-name">${escHtml(emp.name)}</div>
              <div class="hm-chip-meta">${emp.mc||secName(emp.sec)||'—'}</div>
            </div>`;
          }).join('')}
        </div>
      </div>`;
    }
  } else if(todaySh === 'O' || todaySh === 'L' || todaySh === 'CO' || todaySh === 'C/O'){
    const offMsg = todaySh === 'L'
      ? (en?'🏖️ You are on leave today — rest well!':'🏖️ आज आपकी छुट्टी है — आराम करें!')
      : (en?'😊 Weekly off today — enjoy!':'😊 आज आपका ऑफ है — मज़े करें!');
    calHtml += `<div class="hm-off-msg">${offMsg}</div>`;
  }

  calEl.innerHTML = calHtml;
}


// ════════════════════════════════════════
// HOME TODO SUMMARY (compact card linking to tab)
// ════════════════════════════════════════

async function updateHomeTodoSummary(){
  try{
    const raw = await fbGetTodos();
    let todos = Object.entries(raw).map(([id,v])=>({...v,id}));
    const myEmpObjId = SESSION.empObjId||'';
    const myEmpId = SESSION.empId||'';
    const myName = (SESSION.name||'').toLowerCase();
    
    // Scope same as To-Do tab (manager = own team only)
    todos = todos.filter(t=> typeof _todoBelongsToMe==='function' ? _todoBelongsToMe(t) : (
      t.assignedToEmpId===myEmpObjId ||
      (t.assignedToEmpId===''&&t.assignedTo&&t.assignedTo.toLowerCase()===myName) ||
      t.createdBy===myEmpId || t.createdBy===myEmpObjId
    ));
    
    const pending = todos.filter(t=>!t.done).length;
    const done = todos.filter(t=>t.done).length;
    const urgent = todos.filter(t=>!t.done && t.priority==='high').length;
    
    const titleEl = document.getElementById('homeTodoTitle');
    const metaEl = document.getElementById('homeTodoMeta');
    const badgeEl = document.getElementById('homeTodoPendingBadge');
    
    if(titleEl) titleEl.textContent = pending > 0
      ? (typeof L==='function'?L(`${pending} काम बाकी`, `${pending} tasks left`):`${pending} tasks left`)
      : (typeof L==='function'?L('सब काम पूरा!','All tasks done!'):'All tasks done!');
    if(metaEl) metaEl.textContent = `${done} done` + (urgent > 0 ? ` · ${urgent} urgent` : '') + ` · Total ${todos.length}`;
    if(badgeEl){
      badgeEl.textContent = pending;
      badgeEl.style.color = pending > 0 ? (urgent > 0 ? 'var(--lv)' : 'var(--day)') : 'var(--green)';
    }
  }catch(e){
    const metaEl = document.getElementById('homeTodoMeta');
    if(metaEl) metaEl.textContent = 'Load error';
  }
}

async function submitHomeTodo(){
  const title=(document.getElementById('htdTitle')?.value||'').trim();
  if(!title){ toast(L('❌ काम का नाम डालें','❌ Enter task name')); return; }
  const desc=(document.getElementById('htdDesc')?.value||'').trim();
  const priority=document.getElementById('htdPriority')?.value||'medium';
  const dueDate=document.getElementById('htdDue')?.value||'';
  const assigneeVal=document.getElementById('htdAssignee')?.value||'';
  const [assigneeId, assigneeName] = assigneeVal.split('|');

  const todo = {
    title, desc, priority,
    done: false,
    dueDate: dueDate||null,
    assignedToEmpId: assigneeId||SESSION.empObjId||'',
    assignedTo: assigneeName||SESSION.name||'',
    section: SESSION.dept||'',
    createdBy: SESSION.empId||SESSION.empObjId||'',
    createdByName: SESSION.name||'',
    createdAt: Date.now()
  };
  try{
    await fbPush('todos', todo);
    // Notify assignee if different from self
    if(assigneeId && assigneeId !== SESSION.empObjId){
      try{
        await fbPush('userNotifications/'+assigneeId,{
          title:(typeof L==='function'?L('📌 नया काम assign हुआ','📌 New task assigned'):'📌 New task assigned'),
          body: title + (SESSION.name?' — '+SESSION.name:''),
          read:false, at:new Date().toISOString()
        });
        // WhatsApp notification
        const emp = getEmps().find(e => e.id === assigneeId);
        if(emp && emp.phone && emp.phone.length === 10){
          const prioLabel = priority==='high' ? '🔴 Urgent' : priority==='low' ? '🟢 Low' : '🟡 Normal';
          const dueFmt = dueDate ? (typeof mpFormatDate==='function'?mpFormatDate(dueDate):new Date(dueDate).toLocaleDateString()) : '';
          const waMsg = (typeof buildWAForEmp==='function')
            ? buildWAForEmp('waTaskTemplate', emp, {
                title: title, desc: desc||'', priority: prioLabel,
                assigner: SESSION.name||'Admin',
                due: dueFmt ? (' *'+dueFmt+'*') : ''
              })
            : ('📌 *Task*\n'+title);
          setTimeout(()=>{ openWA(emp.phone, waMsg); }, 400);
        }
      }catch(e2){}
    }
    document.getElementById('htdTitle').value='';
    document.getElementById('htdDesc').value='';
    toast(L('✅ काम जोड़ा गया!','✅ Task added!'));
    updateHomeTodoSummary();
    goTab('todo');
  }catch(e){ toast(L('❌ त्रुटि: ','❌ Error: ')+(e.message||e)); }
}

// ════════════════════════════════════════
// MY SHIFT
// ════════════════════════════════════════

// ════════════════════════════════════════
// MY SHIFT — records + branded calendar download
// ════════════════════════════════════════
function openMyShiftRecordsPanel(){
  const host = document.getElementById('myShiftDlPanel');
  if(!host) return;
  if(host.dataset.open === '1'){
    host.innerHTML = '';
    host.dataset.open = '0';
    return;
  }
  host.dataset.open = '1';
  host.innerHTML = `
    <div style="background:var(--panel);border:1px solid var(--border2);border-radius:12px;padding:12px;margin-bottom:12px">
      <div style="font-size:13px;font-weight:900;margin-bottom:8px">📥 ${L('शिफ्ट विवरण डाउनलोड करें','Shift Details Download')}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
        <div>
          <label style="font-size:10px;color:var(--muted2);font-weight:700">${L('प्रकार','Type')}</label>
          <select id="msLdType" class="inp-field" style="width:100%;margin-top:4px">
            <option value="shift_all">All Shift Codes</option>
            <option value="shift_D">Day Shift (D)</option>
            <option value="shift_N">Night Shift (N)</option>
            <option value="shift_O">Weekly Off (O)</option>
            <option value="shift_L">Leave (L)</option>
            <option value="shift_Ab">Absent (Ab)</option>
            <option value="shift_H">Holiday (H)</option>
            <option value="shift_CO">C-Off (C/O)</option>
            <option value="shift_G">General (G)</option>
            <option value="shift_A">A Shift</option>
            <option value="shift_B">B Shift</option>
            <option value="shift_C">C Shift</option>
          </select>
        </div>
        <div>
          <label style="font-size:10px;color:var(--muted2);font-weight:700">${L('से','From')}</label>
          <input type="date" id="msLdFrom" class="inp-field" style="width:100%;margin-top:4px">
        </div>
        <div>
          <label style="font-size:10px;color:var(--muted2);font-weight:700">${L('तक','To')}</label>
          <input type="date" id="msLdTo" class="inp-field" style="width:100%;margin-top:4px">
        </div>
        <div style="display:flex;align-items:flex-end">
          <button type="button" onclick="downloadMyShiftRecords()" class="submit-btn" style="width:100%;padding:10px;border-radius:10px;font-weight:800;border:none;cursor:pointer;background:linear-gradient(135deg,#ea580c,#c2410c);color:#fff">📥 Download Excel</button>
        </div>
      </div>
    </div>`;
  try{
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth();
    const iso = d => d.toISOString().slice(0,10);
    document.getElementById('msLdFrom').value = iso(new Date(y, m, 1));
    document.getElementById('msLdTo').value = iso(new Date(y, m+1, 0));
  }catch(e){}
}

async function downloadMyShiftRecords(){
  // Reuse leave/shift download pipeline with My Shift field ids
  const typeEl = document.getElementById('msLdType');
  const fromEl = document.getElementById('msLdFrom');
  const toEl = document.getElementById('msLdTo');
  if(!typeEl || !fromEl || !toEl){ toast(L('⚠️ Panel open करें','⚠️ Open the panel')); return; }
  // Temporarily map to ld* ids expected by downloadLeaveOrShiftRecords OR inline
  const type = typeEl.value || 'shift_all';
  const from = fromEl.value || '';
  const to = toEl.value || '';
  if(!from || !to){ toast(L('⚠️ From / To date चुनें','⚠️ Select From / To dates')); return; }
  if(from > to){ toast(L('⚠️ From date, To से पहले हो','⚠️ From date must be before To')); return; }

  const emp = (typeof myEmp==='function' ? myEmp() : null)
    || (getEmps()||[]).find(e=>e.id===SESSION.empObjId || e.empId===SESSION.empId);
  if(!emp){ toast(L('⚠️ Employee profile नहीं मिला','⚠️ Employee profile not found')); return; }
  const myMobile = String(SESSION.mobile||emp.phone||'').replace(/\D/g,'').slice(-10);
  const genAt = new Date().toLocaleString('en-IN');
  const want = type.replace('shift_','');
  const rows = [];
  rows.push(['Man Power App — Shift History']);
  rows.push(['VKS Tech — Technology is power']);
  rows.push(['Member', emp.name||SESSION.name||'', 'Code', emp.empId||'', 'Mobile', myMobile]);
  rows.push(['Filter', want==='all'?'All codes':want, 'From', from, 'To', to]);
  rows.push(['Generated', genAt]);
  rows.push([]);
  rows.push(['#','Date','Day','Shift Code','Meaning']);
  const meaning = {D:'Day',N:'Night',A:'A',B:'B',C:'C',O:'Weekly Off',L:'Leave','C/O':'Comp Off',CO:'Comp Off',H:'Holiday',Ab:'Absent',G:'General Shift',GP:'Gate Pass',HLF:'Half Day',OD:'Other Dept'};
  let n = 0;
  const cur = new Date(from+'T12:00:00');
  const end = new Date(to+'T12:00:00');
  while(cur <= end){
    const ymd = cur.toISOString().slice(0,10);
    let sh = '';
    try{ sh = (typeof getShift==='function') ? String(getShift(emp, ymd)||'') : ''; }catch(e){}
    const up = sh.toUpperCase();
    let match = false;
    if(want==='all') match = !!sh;
    else if(want==='CO') match = (up==='C/O'||up==='CO'||up==='C-OFF');
    else if(want==='Ab') match = (typeof _isAbsentShift==='function' ? _isAbsentShift(sh) : /^Ab/i.test(sh));
    else match = (up === want.toUpperCase() || sh === want);
    if(match){
      n++;
      rows.push([n, ymd, cur.toLocaleDateString('en-IN',{weekday:'short'}), sh||'—', meaning[sh]||meaning[up]||'']);
    }
    cur.setDate(cur.getDate()+1);
  }
  if(!n) rows.push(['—','No matching shifts in range']);
  const fileBase = 'ManPower_Shifts_'+want+'_'+from+'_to_'+to;
  try{
    try{ await _ensureXlsxLib(); }catch(e){}
    if(window.XLSX){
      const ws = XLSX.utils.aoa_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Shifts');
      XLSX.writeFile(wb, fileBase + '.xlsx');
      toast(L('📤 एक्सेल डाउनलोड हुआ','📤 Excel downloaded'));
      return;
    }
  }catch(e){ console.warn(e); }
  const csv = rows.map(r=>r.map(c=>{ const s=String(c==null?'':c); return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s; }).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));
  a.download = fileBase+'.csv'; a.click();
  toast(L('📤 सीएसवी डाउनलोड हुआ','📤 CSV downloaded'));
}

function openShiftCalendarDownload(){
  const emp = (typeof myEmp==='function' ? myEmp() : null);
  if(!emp){ toast(L('⚠️ प्रोफ़ाइल नहीं मिली','⚠️ Profile not found')); return; }
  const now = new Date();
  const months = [];
  let curKey = '';
  if(_myShiftMonth){
    curKey = _myShiftMonth.getFullYear()+'-'+String(_myShiftMonth.getMonth()+1).padStart(2,'0');
  } else {
    curKey = now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
  }
  // Wider window: 24 months back, 12 months forward
  for(let i=-24;i<=12;i++){
    const d = new Date(now.getFullYear(), now.getMonth()+i, 1);
    const key = d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
    const label = d.toLocaleDateString((typeof mpLocale==='function'?mpLocale():'en-IN'),{month:'long',year:'numeric'});
    const sel = (key === curKey) ? ' selected' : '';
    months.push(`<option value="${key}"${sel}>${label}</option>`);
  }
  openModal(`<div class="modal-handle"></div>
    <div class="modal-title">📅 ${L('शिफ्ट कैलेंडर डाउनलोड करें','Shift Calendar Download')}</div>
    <div style="font-size:12px;color:var(--muted2);margin-bottom:12px">${L('कैलेंडर के लिए महीनों की अवधि चुनें।','Choose the months to include in your calendar.')}</div>
    <div class="field" style="margin-bottom:10px">
      <label for="scDlMonthFrom">${L('शुरुआती महीना','From month')}</label>
      <select id="scDlMonthFrom" class="inp-field">${months.join('')}</select>
    </div>
    <div class="field" style="margin-bottom:14px">
      <label for="scDlMonthTo">${L('अंतिम महीना','To month')}</label>
      <select id="scDlMonthTo" class="inp-field">${months.join('')}</select>
    </div>
    <div style="font-size:11px;color:var(--muted2);margin-bottom:10px">${L('एक महीने के लिए दोनों जगह वही महीना चुनें। अधिकतम 12 महीने चुन सकते हैं।','One month = set From and To same. Max 12 months.')}</div>
    <button class="submit-btn" onclick="downloadMyShiftCalendar()" style="width:100%">📥 ${L('कैलेंडर डाउनलोड करें','Download Calendar')}</button>
    <button class="cancel-btn" onclick="closeModal()" style="width:100%;margin-top:8px">${L('रद्द','Cancel')}</button>`);
}

/** Personal month calendar PNG — same shift colours + branding as Schedule print */
async function downloadMyShiftCalendar(){
  const emp = (typeof myEmp==='function' ? myEmp() : null);
  if(!emp){ toast(L('⚠️ प्रोफ़ाइल नहीं मिली','⚠️ Profile not found')); return; }
  // Support range (From/To). Fall back to legacy single select id if present.
  let mkFrom = (document.getElementById('scDlMonthFrom')||{}).value || '';
  let mkTo   = (document.getElementById('scDlMonthTo')||{}).value || '';
  if(!mkFrom && !mkTo){
    const legacy = (document.getElementById('scDlMonth')||{}).value || '';
    mkFrom = mkTo = legacy;
  }
  if(!mkFrom) mkFrom = mkTo;
  if(!mkTo) mkTo = mkFrom;
  if(!mkFrom){ toast(L('⚠️ Month चुनें','⚠️ Select month')); return; }
  if(mkFrom > mkTo){ const t=mkFrom; mkFrom=mkTo; mkTo=t; }

  // Expand YYYY-MM range into month keys (max 12 months)
  const monthKeys = [];
  {
    let [y,m] = mkFrom.split('-').map(Number);
    const [y2,m2] = mkTo.split('-').map(Number);
    for(let guard=0; guard<12; guard++){
      const key = y+'-'+String(m).padStart(2,'0');
      monthKeys.push(key);
      if(y===y2 && m===m2) break;
      m++; if(m>12){ m=1; y++; }
    }
  }
  if(!monthKeys.length){ toast(L('⚠️ Month चुनें','⚠️ Select month')); return; }

  const genAt = new Date().toLocaleString('en-IN');
  const rangeLabel = monthKeys.length===1
    ? (new Date(monthKeys[0]+'-01')).toLocaleDateString('en-IN',{month:'long',year:'numeric'})
    : ((new Date(monthKeys[0]+'-01')).toLocaleDateString('en-IN',{month:'short',year:'numeric'})
        + ' – ' +
       (new Date(monthKeys[monthKeys.length-1]+'-01')).toLocaleDateString('en-IN',{month:'short',year:'numeric'}));

  // v6.0.36: same palette as print — overlay manager Shift Settings colours
  const SBG={D:'#f59e0b',N:'#4f46e5',A:'#16a34a',B:'#db2777',C:'#0891b2',O:'#dcfce7',L:'#fee2e2','C/O':'#ede9fe',G:'#e0f2fe',H:'#ffedd5',OD:'#ccfbf1',HLF:'#fed7aa',Ab:'#fecaca',GP:'#fdf4ff'};
  const SCL={D:'#000',N:'#fff',A:'#fff',B:'#fff',C:'#fff',O:'#16a34a',L:'#dc2626','C/O':'#7c3aed',G:'#0369a1',H:'#c2410c',OD:'#0d9488',HLF:'#c2410c',Ab:'#991b1b',GP:'#9333ea'};
  try{
    if(typeof mpShiftStyle==='function'){
      const codes = new Set(Object.keys(SBG));
      try{
        const cfg=(typeof getShiftConfigSync==='function'?getShiftConfigSync():null)||{};
        (cfg.shifts||[]).forEach(function(s){ if(s&&s.code) codes.add(String(s.code)); });
      }catch(e){}
      codes.forEach(function(code){
        try{
          const st=mpShiftStyle(code);
          if(st&&st.bg){
            SBG[code]=st.bg; SBG[String(code).toUpperCase()]=st.bg;
            SCL[code]=st.fg||'#fff'; SCL[String(code).toUpperCase()]=st.fg||'#fff';
          }
        }catch(e){}
      });
    }
  }catch(e){}

  let logoDataUrl = null;
  try{ logoDataUrl = await _loadVksLogoDataUrl(); }catch(e){}

  const dows = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const legend = ['D','N','O','L','C/O','H','Ab','G'].map(c=>{
    return `<span style="display:inline-flex;align-items:center;gap:4px;margin-right:10px;font-size:10px;color:#334155"><span style="width:14px;height:14px;border-radius:3px;background:${SBG[c]};border:1px solid rgba(0,0,0,.15)"></span>${c}</span>`;
  }).join('');

  function buildMonthBlock(mk){
    const [yr, mo] = mk.split('-').map(Number);
    const daysInMonth = new Date(yr, mo, 0).getDate();
    const first = new Date(yr, mo-1, 1);
    const startDow = first.getDay();
    const monthName = first.toLocaleDateString('en-IN',{month:'long',year:'numeric'});
    let dayCells = '';
    for(let i=0;i<startDow;i++) dayCells += `<div style="min-height:64px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px"></div>`;
    for(let d=1; d<=daysInMonth; d++){
      const ds = yr+'-'+String(mo).padStart(2,'0')+'-'+String(d).padStart(2,'0');
      let sh = '';
      try{ sh = String(getShift(emp, ds)||''); }catch(e){}
      let bg = SBG[sh] || SBG[String(sh||'').toUpperCase()] || '#f1f5f9';
      let cl = SCL[sh] || SCL[String(sh||'').toUpperCase()] || '#475569';
      try{
        if(sh && typeof mpShiftStyle==='function'){
          const st=mpShiftStyle(sh);
          if(st&&st.bg){ bg=st.bg; cl=st.fg||'#fff'; }
        }
      }catch(e){}
      const disp = (typeof cellDisp==='function'?cellDisp(sh):null)||(sh==='C/O'?'CO':(sh==='HLF'?'½':(sh||'·')));
      const isToday = (typeof TODAY_STR!=='undefined' && ds===TODAY_STR);
      dayCells += `<div style="min-height:64px;background:#fff;border:1px solid ${isToday?'#f97316':'#e2e8f0'};border-radius:8px;padding:6px;${isToday?'box-shadow:0 0 0 2px rgba(249,115,22,.25)':''}">
        <div style="font-size:11px;font-weight:800;color:#64748b;margin-bottom:4px">${d}</div>
        <div style="display:inline-block;min-width:28px;text-align:center;padding:3px 6px;border-radius:6px;font-weight:900;font-size:12px;background:${bg};color:${cl};border:1px solid rgba(0,0,0,.12)">${disp}</div>
      </div>`;
    }
    return `
      <div style="margin-bottom:22px;page-break-inside:avoid">
        <div style="font-size:14px;font-weight:900;color:#0f172a;margin:8px 0 10px;padding:6px 10px;background:#fff7ed;border-left:4px solid #ea580c;border-radius:6px">${monthName}</div>
        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-bottom:6px">
          ${dows.map(d=>`<div style="text-align:center;font-size:11px;font-weight:800;color:#64748b;padding:4px 0">${d}</div>`).join('')}
        </div>
        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px">${dayCells}</div>
      </div>`;
  }

  const monthsHtml = monthKeys.map(buildMonthBlock).join('');

  const imgWidth = 720;
  const printDiv = document.createElement('div');
  printDiv.style.cssText = `position:fixed;top:-99999px;left:0;background:#fff;padding:18px;font-family:Arial,sans-serif;width:${imgWidth}px;color:#0f172a`;
  printDiv.innerHTML = `
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;border-bottom:2px solid #ea580c;padding-bottom:12px">
      ${logoDataUrl?`<img src="${logoDataUrl}" width="52" height="52" style="border-radius:12px;object-fit:contain;background:#fff;border:1px solid #e2e8f0;padding:2px"/>`:''}
      <div style="flex:1">
        <div style="font-size:20px;font-weight:900;color:#ea580c;letter-spacing:.3px">Man Power App</div>
        <div style="font-size:13px;font-weight:700;color:#0f172a">My Shift Calendar — ${rangeLabel}</div>
        <div style="font-size:11px;color:#64748b">${escHtml(emp.name||'')}${escHtml(emp.empId?' · #'+emp.empId:'')} · ${escHtml(SESSION.company||'')}</div>
      </div>
      <div style="text-align:right;font-size:10px;color:#64748b">VKS Tech<br/>Technology is power</div>
    </div>
    ${monthsHtml}
    <div style="margin-top:14px;padding-top:10px;border-top:1px solid #e2e8f0">${legend}</div>
    <div style="margin-top:10px;text-align:center;font-size:10px;color:#94a3b8">
      ${logoDataUrl?`<img src="${logoDataUrl}" width="14" height="14" style="vertical-align:middle;border-radius:3px"/>`:''}
      Generated ${genAt} · Man Power App · VKS Tech — vkstech.com
    </div>`;
  document.body.appendChild(printDiv);

  const finish = ()=>{ try{ document.body.removeChild(printDiv); }catch(e){} };
  const fileTag = monthKeys.length===1 ? monthKeys[0] : (monthKeys[0]+'_to_'+monthKeys[monthKeys.length-1]);

  try{
    if(typeof html2canvas !== 'function'){
      const w = window.open('', '_blank');
      if(w){
        w.document.write('<html><head><title>Shift Calendar</title></head><body>'+printDiv.innerHTML+'</body></html>');
        w.document.close();
        w.focus();
        setTimeout(()=>{ try{ w.print(); }catch(e){} }, 300);
      }
      closeModal();
      finish();
      toast(L('🖨️ प्रिंट संवाद खुला','🖨️ Print dialog opened'));
      return;
    }
    const imgs = printDiv.querySelectorAll('img');
    await Promise.all([...imgs].map(img=> img.complete ? Promise.resolve() : new Promise(r=>{ img.onload=img.onerror=r; })));
    const canvas = await html2canvas(printDiv, { scale: 2, backgroundColor: '#ffffff', useCORS: true, width: imgWidth });
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'ManPower_ShiftCalendar_'+(emp.name||'member').replace(/\s+/g,'_')+'_'+fileTag+'.png';
    a.click();
    closeModal();
    toast(L('📥 शिफ्ट कैलेंडर डाउनलोड (पीएनजी)','📥 Shift calendar downloaded (PNG)'));
  }catch(err){
    console.warn('[shift cal dl]', err);
    toast(L('❌ डाउनलोड विफल','❌ Download failed'));
  }finally{
    finish();
  }
}


var _myShiftViewEmpId=null;

/* ── My Shift: manager edit member calendar (click + multi-select) ── */
window._myShiftMultiSel = window._myShiftMultiSel || new Set();
window._myShiftMultiEmp = window._myShiftMultiEmp || null;
window._myShiftLastTap = window._myShiftLastTap || {ds:null, t:0};

function setMyShiftViewEmp(id){
  try{
    _myShiftViewEmpId = id || null;
    window._myShiftMultiSel = new Set();
    window._myShiftMultiEmp = id || null;
    _hideMyShiftBulkBar();
    renderMyShift();
  }catch(e){}
}

/** Single tap = toggle multi-select; double-tap (or long-press path) = open picker for one day */
function handleMyShiftDayClick(ev, empId, empName, date, currentShift){
  try{
    if(ev){ ev.preventDefault(); ev.stopPropagation(); }
    const _own = (typeof myEmp==='function' && myEmp() && String(myEmp().id)===String(empId));
    if(!canEditSchedule() && !_own){
      toast(L('❌ अनुसूची संपादन की अनुमति नहीं है','❌ No schedule edit permission'));
      return;
    }
    // Remember cell as paste origin for clipboard
    try{
      window._myShiftMultiEmp = empId;
      window._myShiftKbFocus = { empId: empId, date: date };
      window._msPasteAnchor = { empId: empId, date: date };
    }catch(_a){}
    // Clipboard ready + not multi-selecting → show Paste bar on this cell
    if(!window._myShiftMultiMode && window._msClipboard && (window._msClipboard.count || (window._msClipboard.flat && window._msClipboard.flat.length))){
      try{
        document.querySelectorAll('.ms-day.ms-paste-target').forEach(function(el){
          el.classList.remove('ms-paste-target');
          el.style.outline = '';
        });
        var cell = document.querySelector('.ms-day[data-ms-date="'+date+'"][data-ms-empid="'+empId+'"]');
        if(cell){ cell.classList.add('ms-paste-target'); cell.style.outline='2px solid #16a34a'; }
        window._myShiftMultiSel = new Set([date]);
        _showMyShiftBulkBar(empId, empName);
      }catch(_p){}
      return;
    }
    // Multi-select mode: toggle cells and show bulk bar
    if(window._myShiftMultiMode){
      if(window._myShiftMultiEmp && window._myShiftMultiEmp !== empId){
        window._myShiftMultiSel = new Set();
      }
      window._myShiftMultiEmp = empId;
      if(!window._myShiftMultiSel) window._myShiftMultiSel = new Set();
      if(window._myShiftMultiSel.has(date)) window._myShiftMultiSel.delete(date);
      else window._myShiftMultiSel.add(date);
      const cell = document.querySelector('.ms-day[data-ms-date="'+date+'"][data-ms-empid="'+empId+'"]');
      if(cell){
        if(window._myShiftMultiSel.has(date)){
          cell.classList.add('ms-multi-on');
          cell.style.outline = '2px solid #f97316';
          cell.style.background = 'rgba(249,115,22,.12)';
        } else {
          cell.classList.remove('ms-multi-on');
          cell.style.outline = '';
          cell.style.background = '';
        }
      }
      if(window._myShiftMultiSel.size === 0){ _hideMyShiftBulkBar(); return; }
      _showMyShiftBulkBar(empId, empName);
      return;
    }
    // If day is Leave, show saved reason first (tap again / Edit opens picker)
    const isLeave = String(currentShift||'').toUpperCase()==='L' || String(currentShift||'').toUpperCase().startsWith('L');
    if(isLeave){
      showLeaveReasonForDay(empId, empName, date, currentShift);
      return;
    }
    // Custom time-only (4H / T:…) — show worked from–to first, like Leave details
    const isTimeOnly = (typeof mpIsTimeOnlyShiftCode==='function' && mpIsTimeOnlyShiftCode(currentShift))
      || /^T([:\-_].*)?$/i.test(String(currentShift||''))
      || /^\d+(\.\d+)?H$/i.test(String(currentShift||''));
    if(isTimeOnly && typeof showShiftInfo==='function'){
      showShiftInfo(empId, empName, date, currentShift);
      return;
    }
    if(typeof editShiftCell === 'function'){
      editShiftCell(empId, empName, date, currentShift);
    } else {
      toast(L('संपादन चयन उपलब्ध नहीं','Edit picker unavailable'));
    }
  }catch(e){ console.warn('[handleMyShiftDayClick]', e); }
}

async function showLeaveReasonForDay(empId, empName, date, currentShift){
  let reason = '', typeCode = '', status = '';
  try{
    const day = String(date).slice(0,10);
    // 1) leaves collection
    const leaves = await fbGet('leaves') || {};
    Object.keys(leaves).forEach(k=>{
      const lv = leaves[k];
      if(!lv) return;
      const matchEmp = (lv.empId===empId || lv.employeeId===empId || String(lv.empObjId||'')===String(empId));
      const from = String(lv.from||lv.date||lv.start||'').slice(0,10);
      const to = String(lv.to||lv.from||lv.date||lv.end||from).slice(0,10);
      if(matchEmp && from && day >= from && day <= to){
        reason = lv.leaveType || lv.reason || lv.leaveReason || lv.remark || reason;
        typeCode = lv.type || lv.leaveCode || typeCode;
        status = lv.status || status;
      }
    });
    // 2) schedule cell meta
    if(!reason){
      try{
        const y = day.slice(0,4), m = day.slice(5,7);
        const path = 'schedules/'+y+'/'+m+'/'+empId+'/'+day;
        const cell = await fbGet(path);
        if(cell && typeof cell === 'object'){
          reason = cell.leaveReason || cell.reason || cell.remark || cell.leaveType || reason;
          typeCode = cell.leaveCode || cell.type || typeCode;
        } else if(typeof cell === 'string' && cell.length>1 && cell!=='L'){
          reason = cell;
        }
      }catch(e2){}
    }
    // 3) in-memory cache
    if(!reason && window._cache && window._cache.leaves){
      Object.values(window._cache.leaves).forEach(lv=>{
        if(!lv) return;
        if((lv.empId===empId||lv.employeeId===empId) && String(lv.from||'').slice(0,10)<=day && String(lv.to||lv.from||'').slice(0,10)>=day)
          reason = lv.leaveType||lv.reason||reason;
      });
    }
  }catch(e){}
  const fmtD = new Date(date).toLocaleDateString((typeof mpLocale==='function'?mpLocale():'en-IN'),{day:'numeric',month:'short',year:'numeric'});
  const body = reason
    ? `<div style="padding:12px;background:rgba(244,63,94,.08);border-radius:12px;border:1px solid rgba(244,63,94,.25)">
         <div style="font-size:11px;color:var(--muted2);margin-bottom:4px">${typeCode?('Type: '+typeCode):'Leave'}${status?(' · '+status):''}</div>
         <div style="font-size:15px;font-weight:700;color:var(--text)">${String(reason).replace(/</g,'')}</div>
       </div>`
    : `<div style="padding:12px;color:var(--muted2);font-size:13px">${typeof L==='function'?L('कोई कारण सुरक्षित नहीं','No reason saved'):'No reason saved'}</div>`;
  openModal(`<div class="modal-handle"></div>
    <div class="modal-title">🌴 ${typeof L==='function'?L('Leave विवरण','Leave details'):'Leave details'}</div>
    <div style="text-align:center;margin-bottom:10px">
      <div style="font-weight:900">${String(empName||'').replace(/</g,'')}</div>
      <div style="font-size:12px;color:var(--muted2)">${fmtD}</div>
    </div>
    ${body}
    <button class="big-btn" style="margin-top:14px" onclick="closeModal();window._forceShiftPicker=true;if(typeof editShiftCell==='function')editShiftCell('${empId}','${String(empName||'').replace(/'/g,"\'")}','${date}','${currentShift||'L'}')">${typeof L==='function'?L('शिफ्ट बदलें','Change shift'):'Change shift'}</button>
    <button class="cancel-btn" style="width:100%;margin-top:8px" onclick="closeModal()">${typeof L==='function'?L('बंद करें','Close'):'Close'}</button>`);
}
window.showLeaveReasonForDay = showLeaveReasonForDay;


function toggleMyShiftMultiMode(){
  window._myShiftMultiMode = !window._myShiftMultiMode;
  if(!window._myShiftMultiMode){
    window._myShiftMultiSel = new Set();
    _hideMyShiftBulkBar();
  }
  try{ renderMyShift(); }catch(e){}
  toast(window._myShiftMultiMode
    ? L('☑️ Multi-Select ON — क्लिक+ड्रैग या टैप','☑️ Multi-Select ON — click-drag or tap days')
    : L('Multi-Select OFF','Multi-Select OFF'));
}

function _hideMyShiftBulkBar(){
  const bar = document.getElementById('myShiftBulkBar');
  if(bar) bar.remove();
}


/** Click-drag multi-select on My Shift calendar (manager + member) */
window._msDrag = window._msDrag || { active:false, empId:null, empName:null, moved:false, startDate:null };

function _msMarkCell(cell, on){
  if(!cell || cell.classList.contains('empty')) return;
  const ds = cell.getAttribute('data-ms-date');
  if(!ds) return;
  if(on){
    window._myShiftMultiSel.add(ds);
    cell.classList.add('ms-multi-on');
    cell.style.outline = '2px solid #f97316';
    cell.style.background = 'rgba(249,115,22,.12)';
  } else {
    window._myShiftMultiSel.delete(ds);
    cell.classList.remove('ms-multi-on');
    cell.style.outline = '';
    cell.style.background = '';
  }
}

function _msSelectRange(grid, dateA, dateB){
  if(!grid || !dateA || !dateB) return;
  const a = dateA < dateB ? dateA : dateB;
  const b = dateA < dateB ? dateB : dateA;
  grid.querySelectorAll('.ms-day[data-ms-date]').forEach(cell=>{
    const ds = cell.getAttribute('data-ms-date');
    if(ds >= a && ds <= b) _msMarkCell(cell, true);
  });
}

function bindMyShiftDragSelect(root){
  try{
    const grids = (root || document).querySelectorAll('.ms-grid');
    grids.forEach(grid=>{
      if(grid._msDragBound) return;
      grid._msDragBound = true;
      grid.style.touchAction = 'pan-y';
      grid.style.userSelect = 'none';
      let lastTapAt = 0, lastTapKey = '';

      const onDown = (ev)=>{
        const cell = ev.target.closest && ev.target.closest('.ms-day[data-ms-date]');
        if(!cell || cell.classList.contains('empty')) return;
        const empId = cell.getAttribute('data-ms-empid');
        const empName = cell.getAttribute('data-ms-empname') || '';
        const ds = cell.getAttribute('data-ms-date');
        if(!empId || !ds) return;
        if(ev.pointerType === 'mouse' && ev.button !== 0) return;
        window._msDrag = {
          active:false, pending:true, empId, empName, moved:false, startDate:ds,
          pointerId:ev.pointerId, x:ev.clientX, y:ev.clientY, cell, curShift: cell.getAttribute('data-ms-shift')||''
        };
      };

      const onMove = (ev)=>{
        const drag = window._msDrag;
        if(!drag || (!drag.pending && !drag.active)) return;
        const dx = Math.abs(ev.clientX - drag.x);
        const dy = Math.abs(ev.clientY - drag.y);
        if(drag.pending && dy > 12 && dy > dx * 1.2){
          window._msDrag = null;
          return;
        }
        if(drag.pending && (dx > 10 || dy > 10) && dx >= dy * 0.85){
          drag.pending = false;
          drag.active = true;
          drag.moved = true;
          try{ grid.setPointerCapture(ev.pointerId); }catch(e){}
          window._myShiftMultiMode = true;
          if(window._myShiftMultiEmp && window._myShiftMultiEmp !== drag.empId){
            window._myShiftMultiSel = new Set();
            grid.querySelectorAll('.ms-day.ms-multi-on').forEach(c=>{
              c.classList.remove('ms-multi-on');
              c.style.outline=''; c.style.background='';
            });
          }
          window._myShiftMultiEmp = drag.empId;
          if(!window._myShiftMultiSel) window._myShiftMultiSel = new Set();
          if(typeof _msMarkCell==='function') _msMarkCell(drag.cell, true);
          try{ ev.preventDefault(); }catch(e){}
        }
        if(!drag.active) return;
        try{ ev.preventDefault(); }catch(e){}
        drag.moved = true;
        const el = document.elementFromPoint(ev.clientX, ev.clientY);
        const over = el && el.closest && el.closest('.ms-day[data-ms-date]');
        if(!over || over.classList.contains('empty')) return;
        if(over.getAttribute('data-ms-empid') !== drag.empId) return;
        if(typeof _msMarkCell==='function') _msMarkCell(over, true);
        if(typeof _showMyShiftBulkBar==='function') _showMyShiftBulkBar(drag.empId, drag.empName);
      };

      const onUp = (ev)=>{
        const drag = window._msDrag;
        window._msDrag = null;
        if(!drag) return;
        try{ grid.releasePointerCapture(drag.pointerId); }catch(e){}
        if(drag.active){
          if(typeof _showMyShiftBulkBar==='function') _showMyShiftBulkBar(drag.empId, drag.empName);
          return;
        }
        // Tap (no drag): open single-day Select Shift picker
        // v6.0.74: single tap opens picker when Multi-Select is OFF.
        // Multi-Select ON still only toggles selection (handleMyShiftDayClick / drag path).
        // Managers and users with canEditSchedule: single tap on own calendar too.
        if(drag.pending && !drag.moved){
          const key = drag.empId + '|' + drag.startDate;
          const now = Date.now();
          const ownId = (typeof myEmp==='function' && myEmp()) ? myEmp().id : (SESSION && SESSION.empObjId);
          const isEditingOther = !!(drag.empId && ownId && String(drag.empId) !== String(ownId));
          const canEdit = (typeof canEditSchedule==='function') ? !!canEditSchedule() : false;
          const multiOn = !!window._myShiftMultiMode;
          const openPicker = function(){
            try{
              if(typeof editShiftCell === 'function'){
                editShiftCell(drag.empId, drag.empName, drag.startDate, drag.curShift || '');
              }
            }catch(e){ console.warn('[myShift cell tap]', e); }
          };
          if(multiOn){
            // multi-select handled elsewhere; do not open picker
          } else if(isEditingOther || canEdit || (!isEditingOther && ownId && String(drag.empId) === String(ownId))){
            // Own calendar must open even when a newly registered manager's claims are still syncing.
            // The save/request path independently enforces write permissions.
            openPicker();
          } else if(lastTapKey === key && (now - lastTapAt) < 350){
            lastTapAt = 0; lastTapKey = '';
            openPicker();
          } else {
            lastTapAt = now; lastTapKey = key;
            try{
              if(drag.curShift === 'L' && typeof editShiftCell === 'function'){
                setTimeout(()=>{
                  if(lastTapKey === key && Date.now() - lastTapAt >= 340){
                    editShiftCell(drag.empId, drag.empName, drag.startDate, 'L');
                  }
                }, 360);
              }
            }catch(e){}
          }
        }
      };

      grid.addEventListener('pointerdown', onDown, {passive:true});
      grid.addEventListener('pointermove', onMove, {passive:false});
      grid.addEventListener('pointerup', onUp);
      grid.addEventListener('pointercancel', onUp);
    });
  }catch(e){ console.warn('[bindMyShiftDragSelect]', e); }
}
try{ window.bindMyShiftDragSelect = bindMyShiftDragSelect; }catch(e){}


function _showMyShiftBulkBar(empId, empName){
  _hideMyShiftBulkBar();
  var n = (window._myShiftMultiSel && window._myShiftMultiSel.size) || 0;
  var hasClip = !!(window._msClipboard && (window._msClipboard.count || (window._msClipboard.flat && window._msClipboard.flat.length)));
  if(n === 0 && !hasClip) return;
  var bar = document.createElement('div');
  bar.id = 'myShiftBulkBar';

  // v6.0.47: keep picker OFF the selected cells.
  // Prefer bottom sheet (thumb zone). If selection sits in the lower area,
  // park the bar at the top. Cap height + scroll so a tall palette never covers the grid.
  var placeTop = false;
  var selTop = Infinity, selBottom = 0;
  try{
    var cells = document.querySelectorAll('.ms-day.ms-multi-on');
    cells.forEach(function(c){
      var r = c.getBoundingClientRect();
      if(r.top < selTop) selTop = r.top;
      if(r.bottom > selBottom) selBottom = r.bottom;
    });
    if(cells.length){
      // If selection is mostly in the lower 45% of the viewport → use top placement
      if(selBottom > window.innerHeight * 0.55 || selTop > window.innerHeight * 0.42){
        placeTop = true;
      }
    }
  }catch(e){}

  var maxH = Math.round(window.innerHeight * 0.42);
  if(maxH < 200) maxH = 200;
  if(maxH > 360) maxH = 360;

  var baseCss = 'position:fixed;left:50%;transform:translateX(-50%);z-index:450;max-width:min(96vw,420px);width:min(96vw,420px);padding:12px 14px;border-radius:16px;background:linear-gradient(165deg,#1e1b4b,#0f172a);border:1.5px solid rgba(99,102,241,.5);box-shadow:0 12px 36px rgba(0,0,0,.45);display:flex;flex-direction:column;gap:8px;color:#f8fafc;max-height:'+maxH+'px;overflow-y:auto;-webkit-overflow-scrolling:touch;';
  bar.style.cssText = placeTop
    ? baseCss + 'top:calc(56px + env(safe-area-inset-top,0px));bottom:auto;'
    : baseCss + 'bottom:calc(64px + env(safe-area-inset-bottom,0px));top:auto;';

  // After paint, if bar still overlaps selection, flip side once
  setTimeout(function(){
    try{
      var br = bar.getBoundingClientRect();
      if(!br || !isFinite(selTop)) return;
      var overlaps = !(br.bottom < selTop - 6 || br.top > selBottom + 6);
      if(!overlaps) return;
      // Flip
      if(placeTop){
        bar.style.top = 'auto';
        bar.style.bottom = 'calc(64px + env(safe-area-inset-bottom,0px))';
      } else {
        bar.style.bottom = 'auto';
        bar.style.top = 'calc(56px + env(safe-area-inset-top,0px))';
      }
      // Scroll first selected cell into the clear band
      var first = document.querySelector('.ms-day.ms-multi-on');
      if(first && first.scrollIntoView){
        first.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }catch(e){}
  }, 40);

  var clipN = hasClip ? (window._msClipboard.count || window._msClipboard.flat.length || 0) : 0;
  var title = n > 0
    ? (n + ' day' + (n>1?'s':'') + ' selected · ' + (empName || ''))
    : (typeof L==='function' ? L('पेस्ट करने के लिए तैयार','Ready to paste') : 'Ready to paste');

  var copyLbl = typeof L==='function' ? L('Copy','Copy') : 'Copy';
  var pasteLbl = typeof L==='function' ? L('Paste','Paste') : 'Paste';
  var clearLbl = typeof L==='function' ? L('Clear','Clear') : 'Clear';
  var actions = '';
  if(n > 0){
    actions += '<button type="button" class="ms-bulk-copy" style="flex:1;min-width:88px;padding:10px 12px;border-radius:12px;border:none;background:linear-gradient(135deg,#0f766e,#0d9488);color:#fff;font-weight:900;font-size:13px;cursor:pointer">📋 '+copyLbl+'</button>';
  }
  if(hasClip){
    actions += '<button type="button" class="ms-bulk-paste" style="flex:1;min-width:88px;padding:10px 12px;border-radius:12px;border:none;background:linear-gradient(135deg,#1d4ed8,#2563eb);color:#fff;font-weight:900;font-size:13px;cursor:pointer">📌 '+pasteLbl+(clipN?(' ('+clipN+')'):'')+'</button>';
  }
  actions += '<button type="button" class="ms-bulk-clear" style="padding:10px 12px;border-radius:12px;border:1px solid rgba(148,163,184,.35);background:rgba(255,255,255,.06);color:#e2e8f0;font-weight:800;font-size:13px;cursor:pointer">'+clearLbl+'</button>';

  // Shift palette (same codes as Schedule multi-select) — shown whenever days are selected
  var palette = '';
  if(n > 0){
    // v6.0.31: build from manager active work shifts (incl. A2/A3/B3…) + status legends
    var codes = [];
    try{
      var work = (typeof getActiveWorkShifts==='function' ? getActiveWorkShifts() : null) || [];
      work.forEach(function(s){
        if(!s || !s.code) return;
        var code = String(s.code).trim();
        var bg='#334155', fg='#fff';
        try{
          var cfg = (typeof getShiftConfigSync==='function' ? getShiftConfigSync() : null) || {};
          var cfgS = (cfg.shifts||[]).find(function(x){ return x && String(x.code||'').toUpperCase()===code.toUpperCase(); }) || s || {};
          var st = (typeof mpShiftStyle==='function' ? mpShiftStyle(code) : null) || {};
          bg = st.bg || cfgS.color || cfgS.bg || bg;
          fg = st.fg || cfgS.fg || cfgS.fontColor || fg;
        }catch(eSt){}
        codes.push({c:code, bg:bg, fg:fg, lab:code});
      });
    }catch(eW){}
    if(!codes.length){
      codes = [
        {c:'D', bg:'#f59e0b', fg:'#000'},
        {c:'N', bg:'#4f46e5', fg:'#fff'},
        {c:'A', bg:'#16a34a', fg:'#fff'},
        {c:'B', bg:'#db2777', fg:'#fff'},
        {c:'C', bg:'#0891b2', fg:'#fff'},
        {c:'G', bg:'#0c4a6e', fg:'#7dd3fc'}
      ];
    }
    // Status legends
    var statusList = [
      {c:'O', bg:'#334155', fg:'#94a3b8'},
      {c:'L', bg:'#be123c', fg:'#fda4af'},
      {c:'C/O', bg:'#713f12', fg:'#fde68a', lab:'CO'},
      {c:'HLF', bg:'#f97316', fg:'#fff', lab:'½'},
      {c:'Ab', bg:'#7f1d1d', fg:'#fca5a5'},
      {c:'H', bg:'#ea580c', fg:'#fff'},
      {c:'OD', bg:'#0d9488', fg:'#fff'},
      {c:'GP', bg:'#7c3aed', fg:'#fff'}
    ];
    var activeMap = null;
    try{
      var cfg = (typeof getShiftConfigSync==='function' ? getShiftConfigSync() : null) || {};
      if(cfg.shifts && cfg.shifts.length){
        activeMap = {};
        cfg.shifts.forEach(function(s){
          if(s && s.code) activeMap[String(s.code).toUpperCase()] = (s.active !== false);
        });
      }
    }catch(eCfg){}
    statusList.forEach(function(x){
      var u = String(x.c).toUpperCase();
      if(activeMap && activeMap[u] === false) return;
      if(codes.some(function(w){ return String(w.c).toUpperCase()===u; })) return;
      try{
        var st = (typeof mpShiftStyle==='function' ? mpShiftStyle(x.c) : null) || {};
        if(st.bg){ x.bg = st.bg; x.fg = st.fg || x.fg || '#fff'; }
      }catch(eSt){}
      codes.push(x);
    });
    codes.forEach(function(x){
      var lab = x.lab || x.c;
      var esc = String(x.c).replace(/'/g, "\\'");
      var bg = x.bg, fg = x.fg;
      try{
        var st2 = (typeof mpShiftStyle==='function' ? mpShiftStyle(x.c) : null) || {};
        if(st2.bg){ bg = st2.bg; fg = st2.fg || fg || '#fff'; }
      }catch(e2){}
      palette += '<button type="button" class="ms-bulk-shift" data-shift="'+esc+'" style="min-width:36px;height:36px;padding:0 8px;border-radius:10px;border:none;background:'+bg+' !important;color:'+fg+' !important;font-weight:900;font-size:13px;cursor:pointer">'+lab+'</button>';

    });
  }

  var hint = n > 0
    ? (typeof L==='function'
        ? L('शिफ्ट चुनें या Copy → Paste','Pick a shift code or Copy → Paste')
        : 'Pick a shift code or Copy → Paste')
    : (typeof L==='function' ? L('Paste से चुनी गई shifts लागू होंगी','Paste applies the copied shifts') : 'Paste applies the copied shifts');

  var safeTitle = (typeof escHtml==='function' ? escHtml(String(title||'')) : String(title||'').replace(/</g,'&lt;'));
  bar.innerHTML = '<div style="font-size:12px;font-weight:800;color:#fdba74;display:flex;align-items:center;justify-content:space-between;gap:8px">'
    + '<span>'+safeTitle+'</span>'
    + '<div style="display:flex;flex-wrap:wrap;gap:6px">'+actions+'</div>'
    + '</div>'
    + (palette ? ('<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center">'+palette+'</div>') : '')
    + '<div style="font-size:11px;color:#94a3b8;text-align:center">'+hint+'</div>';
  document.body.appendChild(bar);

  var copyBtn = bar.querySelector('.ms-bulk-copy');
  if(copyBtn){
    copyBtn.addEventListener('click', function(){
      try{
        if(typeof copySchedSelection==='function') copySchedSelection();
        else if(typeof _myShiftCopySelected==='function') _myShiftCopySelected();
      }catch(e){}
      setTimeout(function(){
        try{ _showMyShiftBulkBar(window._myShiftMultiEmp||'', empName||''); }catch(x){}
      }, 60);
    });
  }
  var pasteBtn = bar.querySelector('.ms-bulk-paste');
  if(pasteBtn){
    pasteBtn.addEventListener('click', function(){
      try{
        if(typeof pasteSchedSelection==='function') pasteSchedSelection();
        else toast(L('चिपकाना उपलब्ध नहीं','Paste unavailable'));
      }catch(e){ console.warn(e); }
    });
  }
  var clearBtn = bar.querySelector('.ms-bulk-clear');
  if(clearBtn){
    clearBtn.addEventListener('click', function(){ clearMyShiftMulti(); });
  }
  // Shift chips → apply to all selected days
  bar.querySelectorAll('.ms-bulk-shift').forEach(function(btn){
    btn.addEventListener('click', function(){
      var sh = btn.getAttribute('data-shift') || '';
      if(!sh) return;
      try{
        if(typeof applyMyShiftBulk==='function'){
          applyMyShiftBulk(empId || window._myShiftMultiEmp || '', empName || '', sh);
        }
      }catch(e){ console.warn('[myShift bulk shift]', e); }
    });
  });
}

function _myShiftCopySelected(){
  try{
    if(typeof copySchedSelection==='function'){ copySchedSelection(); return; }
  }catch(e){}
  try{
    var empId = window._myShiftMultiEmp;
    var dates = Array.from(window._myShiftMultiSel||[]).sort();
    if(!empId || !dates.length){
      toast(typeof L==='function'?L('कोई दिन चुना नहीं','No days selected'):'No days selected');
      return;
    }
    var flat = dates.map(function(d){
      try{
        var cell = document.querySelector('.ms-day[data-ms-date="'+d+'"][data-ms-empid="'+empId+'"]');
        return (cell && (cell.getAttribute('data-ms-shift')||cell.getAttribute('data-ms-sh'))) || '';
      }catch(e){ return ''; }
    });
    window._msClipboard = { matrix:[flat], empIds:[empId], dates:dates, flat:flat, count:flat.length, at:Date.now(), myShift:true };
    toast('📋 '+flat.length+(typeof L==='function'?L(' cells कॉपी',' cells copied'):' cells copied'));
  }catch(e){ console.warn(e); }
}

function clearMyShiftMulti(){
  window._myShiftMultiSel = new Set();
  _hideMyShiftBulkBar();
  try{ renderMyShift(); }catch(e){}
}

async function applyMyShiftBulk(empId, empName, shiftVal){
  const own = (typeof myEmp==='function') ? myEmp() : null;
  if(own && own.id && String(own.id)!=='undefined') { empId=own.id; empName=own.name||empName; }
  if(!empId || String(empId)==='undefined') { toast(L('❌ कर्मचारी रिकॉर्ड नहीं मिला','❌ Employee record not found')); return; }
  if(!canEditSchedule()){ toast(L('❌ Permission नहीं','❌ No permission')); return; }
  const dates = Array.from(window._myShiftMultiSel || []).sort();
  if(!dates.length){ toast(L('कोई दिन चुना नहीं','No days selected')); return; }
  if(shiftVal === 'L' && typeof openLeaveReasonModal === 'function'){
    try{
      window._myShiftPendingLeaveDates = dates.slice();
      window._myShiftPendingLeaveEmp = {id:empId, name:empName};
      // Open reason modal for first date; on confirm, apply L+reason to all pending dates
      openLeaveReasonModal(empId, empName, dates[0], 'L');
      return;
    }catch(e){ console.warn(e); }
  }
  // Batch staging must not launch one overlapping Firebase save per date.
  // Earlier behavior could clear other pending dates mid-loop and report false success.
  let n=0;
  window._msBulkCommit = true;
  try{
    for(const ds of dates){
      try{
        const emp = (typeof getEmps==='function'?getEmps():[]).find(x=>String(x.id)===String(empId));
        const cur = emp ? (getShift(emp, ds)||'') : '';
        if(typeof stageSingleShiftChange === 'function'){
          stageSingleShiftChange(empId, empName, ds, cur, shiftVal);
          n++;
        }
      }catch(e){ console.warn('bulk day', ds, e); }
    }
  }finally{ window._msBulkCommit = false; }
  window._myShiftMultiSel = new Set();
  _hideMyShiftBulkBar();
  if(!n){ toast(L('❌ कोई बदलाव तैयार नहीं हुआ','❌ No changes staged')); return; }
  try{ if(typeof _updateSaveBar==='function') _updateSaveBar(); }catch(e){}
  try{ renderMyShift(); }catch(e){}
  toast('📝 '+n+' '+L('दिन तैयार — नीचे Save दबाएँ','days staged — tap Save below'));
}


function monthlyTargetFor(employee,month) {
  const map=employee.targetHoursByMonth;
  const value=map?.[month] ?? map?.[month.replace('_','-')] ??
    (!Object.keys(map || {}).length ? (employee.targetHoursMonth ?? employee.monthlyTargetHours) : null);
  const hours=Number(value);
  return value!==null && value!==undefined && value!=='' && Number.isFinite(hours) && hours>=0 ? hours : null;
}
function canSetMonthlyTarget(employee) {
  return !!SESSION.authUid && (isAdmin() || isMgr() && (employee.id===SESSION.empObjId ||
    (employee.managerUid===SESSION.authUid && (employee.companyId || 'default')===(SESSION.companyId || 'default'))));
}
function monthHoursSummary(employee,month,total) {
  const scheduled=Math.round(total*100)/100;
  const target=monthlyTargetFor(employee,month);
  const n=value=>new Intl.NumberFormat(typeof mpLocale==='function'?mpLocale():'en-IN',{maximumFractionDigits:2}).format(value);
  const gap=target===null ? null : Math.round((scheduled-target)*100)/100;
  const outcome=gap===null ? L('लक्ष्य तय नहीं है','No target set') : gap===0 ? L('लक्ष्य पूरा','Target achieved') :
    gap>0 ? L('लक्ष्य से अधिक · +','Above target: +')+n(gap)+L(' घंटे',' h') :
      L('लक्ष्य तक शेष · ','Remaining to target: ')+n(-gap)+L(' घंटे',' h');
  const scheduledLabel=L('मासिक शेड्यूल घंटे','Monthly scheduled hours');
  const targetLabel=L('मासिक लक्ष्य घंटे','Monthly target hours');
  const targetText=target===null?'—':n(target)+L(' घंटे',' h');
  const input=canSetMonthlyTarget(employee) ?
    `<form class="mp-hours-form" data-employee="${escHtml(employee.id)}" data-month="${month}" onsubmit="event.preventDefault();mpSubmitMonthlyTarget(this)">
      <label>${targetLabel}<input name="hours" type="number" inputmode="numeric" min="0" max="744" step="1" required value="${target ?? ''}"></label>
      <button type="submit">${L('सहेजें','Save')}</button></form>` :
    `<div class="mp-hours-number"><span>${targetLabel}</span><strong>${targetText}</strong></div>`;
  return `<section class="mp-month-hours" data-hours="${scheduled}">
    <div class="mp-hours-row"><div class="mp-hours-number"><span>${scheduledLabel}</span><strong>${n(scheduled)}${L(' घंटे',' h')}</strong></div>${input}</div>
    ${target>0?`<progress aria-label="${L('लक्ष्य की ओर शेड्यूल की प्रगति','Scheduled hours toward target')}" max="${target}" value="${Math.min(target,scheduled)}"></progress>`:''}
    <div class="mp-hours-outcome" data-state="${gap===null?'none':gap<0?'remaining':'met'}">${outcome}</div>
    <div class="mp-hours-message" role="status"></div>
  </section>`;
}
const monthlyTargetSaving=new Set();
async function mpSubmitMonthlyTarget(form) {
  const id=form.dataset.employee, month=form.dataset.month, uid=SESSION.authUid;
  const input=form.elements.hours, button=form.querySelector('button');
  const panel=form.closest('.mp-month-hours'), status=panel.querySelector('[role=status]');
  const hours=input.valueAsNumber;
  const employee=(_cache.employees || []).find(row=>row.id===id) || (myEmp()?.id===id ? myEmp() : null);
  if (!employee || !canSetMonthlyTarget(employee) || monthlyTargetSaving.has(id) || !form.reportValidity()) return;
  if (!Number.isInteger(hours) || hours<0 || hours>744) return;
  const started=performance.now();
  monthlyTargetSaving.add(id);
  const original=button.textContent;
  button.disabled=true;input.readOnly=true;button.textContent=L('सहेज रहे हैं…','Saving…');status.textContent='';
  const feedback=performance.now();
  try {
    const result=await window._fbCall('writeEmployee',{monthlyTarget:{id,month,hours}});
    if(uid!==SESSION.authUid || result?.ok!==true || result.month!==month || result.hours!==hours) throw Error('Unconfirmed target');
    for (const row of [employee,...((_cache.employees || []).filter(item=>item.id===id))]) {
      row.targetHoursByMonth={...row.targetHoursByMonth,[month]:hours,[month.replace('_','-')]:hours};
    }
    if (panel.isConnected) {
      const holder=document.createElement('div');
      holder.innerHTML=monthHoursSummary(employee,month,Number(panel.dataset.hours));
      const next=holder.firstElementChild;
      panel.replaceWith(next);
      const note=next.querySelector('[role=status]');
      note.textContent=L('लक्ष्य सहेजा गया।','Target saved.');
      note.classList.add('mp-hours-confirmed');
      setTimeout(()=>{note.textContent='';note.classList.remove('mp-hours-confirmed');},2600);
    }
    window.MP_LAST_MONTHLY_TARGET_TIMING={feedbackMs:feedback-started,confirmedMs:performance.now()-started};
  } catch(_) {
    status.textContent=L('सहेजने की पुष्टि नहीं हुई। फिर कोशिश करें।','Could not confirm the save. Please try again.');
  } finally {
    monthlyTargetSaving.delete(id);
    button.disabled=false;input.readOnly=false;button.textContent=original;
  }
}
// Preview only shifts visible in the existing roster; this must not fetch or write.
function _myUpcomingShift(employee, now=new Date()) {
  const shifts=getActiveWorkShifts();
  const byCode=new Map(shifts.map(shift=>[String(shift.code).toUpperCase(),shift]));
  const workCodes=new Set(byCode.keys());
  const current=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12);
  const dateKey=d=>String(d.getFullYear())+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const timeOn=(day,raw)=>{
    const m=/^(\d{1,2}):(\d{2})$/.exec(String(raw||''));
    if(!m||+m[1]>23||+m[2]>59) return null;
    return new Date(day.getFullYear(),day.getMonth(),day.getDate(),+m[1],+m[2]);
  };
  for(let i=0;i<31;i++){
    const day=new Date(current.getFullYear(),current.getMonth(),current.getDate()+i,12);
    const date=dateKey(day);
    const codes=parseShiftWorkCodes(getShift(employee,date),workCodes);
    const candidates=codes.map(code=>({date,day,code,shift:byCode.get(code),start:timeOn(day,byCode.get(code)?.start)}))
      .filter(row=>!row.start||row.start>=now).sort((a,b)=>(a.start?.getTime()??Infinity)-(b.start?.getTime()??Infinity));
    if(candidates.length) return candidates[0];
  }
  return null;
}

function _myUpcomingShiftHtml(employee) {
  const user=window._fbAuth?.currentUser;
  if(!user?.uid || user.isAnonymous || user.uid!==SESSION.authUid || !SESSION.rosterLinked) return '';
  const row=isPendingMember()?null:_myUpcomingShift(employee);
  const locale=typeof mpLocale==='function'?mpLocale():'en-IN';
  const message=isPendingMember()
    ? L('प्रबंधक की स्वीकृति के बाद आपकी शिफ्ट यहाँ दिखेगी।','Your shift will appear here after manager approval.')
    : (_cache.schedules===null
      ? L('आपकी अनुसूची लोड हो रही है।','Loading your schedule.')
      : L('दिख रही अनुसूची में अगले 31 दिनों की कोई आगामी शिफ्ट दर्ज नहीं है।','No upcoming shift is listed in the next 31 days of the schedule shown.'));
  const content=row?`<strong data-next-shift-code="${escHtml(row.code)}">${escHtml(row.shift?.label||row.code)}</strong>
    <div><time datetime="${row.date}">${escHtml(row.day.toLocaleDateString(locale,{weekday:'short',month:'short',day:'numeric'}))}</time> ·
    ${row.start?escHtml(row.start.toLocaleTimeString(locale,{hour:'numeric',minute:'2-digit'})):L('शुरू होने का समय तय नहीं है','Start time not set')}</div>`
    : `<div>${message}</div>`;
  return `<section id="mpMyNextShift" class="mp-daily-card" aria-labelledby="mpNextShiftTitle"><h2 id="mpNextShiftTitle">${L('अगली शिफ्ट','Next shift')}</h2>${content}<div id="myShiftPendingReqs"></div></section>`;
}

function renderMyShift(){/*v6033 colour lock*/try{if(typeof _forceShiftBadgeColors==='function')_forceShiftBadgeColors();}catch(_e){}
  try{
    if(!_myShiftMonth) _myShiftMonth = new Date((typeof TODAY_STR!=='undefined'?TODAY_STR:new Date().toISOString().slice(0,10))+'T12:00:00');
    var _y = _myShiftMonth.getFullYear();
    var _m = _myShiftMonth.getMonth();
    var _mk = _y+'_'+String(_m+1).padStart(2,'0');
    // Always load/refresh this month from Firebase when month changes or after Excel
    if(typeof mpEnsureScheduleMonth==='function' && !window._wdEnsuringMonth){
      var need = window._msNeedSchedRefresh || window._msEnsuredMk !== _mk;
      if(need){
        window._wdEnsuringMonth = true;
        window._msNeedSchedRefresh = false;
        window._msEnsuredMk = _mk;
        mpEnsureScheduleMonth(_mk).then(function(){
          window._wdEnsuringMonth = false;
          try{ if(typeof _shiftResCache!=='undefined'&&_shiftResCache&&_shiftResCache.clear)_shiftResCache.clear(); }catch(e){}
          renderMyShift();
        }).catch(function(){ window._wdEnsuringMonth = false; });
      }
    }
  }catch(eEns){}

  const el = document.getElementById('myShiftContent');
  if(!el) return;
  const e = myEmp();
  if(!e || !e.id || String(e.id)==='undefined' || String(e.id)==='null'){ el.innerHTML='<div class="empty"><div class="empty-icon">👤</div><div class="empty-text">Employee identity unavailable. Refresh or contact admin; no shift will be saved to an invalid record.</div></div>'; return; }
  if(!_myShiftMonth) _myShiftMonth = new Date(TODAY_STR+'T12:00:00');
  const y = _myShiftMonth.getFullYear();
  const m = _myShiftMonth.getMonth();
  const first = new Date(y, m, 1);
  const daysInMonth = new Date(y, m+1, 0).getDate();
  const startDow = first.getDay(); // 0 Sun
  const monthName = first.toLocaleDateString((typeof mpLocale==='function'?mpLocale():'en-IN'),{month:'long',year:'numeric'});
  const canSelf = !isPendingMember(); // members can request change

  const shStyle = window.MP_SHIFT_COLORS || {};

  const timeLegend=typeof mpIsTimeLegendEnabled==='function' && mpIsTimeLegendEnabled();
  let scheduledHours=0;
  let cells = '';
  for(let i=0;i<startDow;i++) cells += '<div class="ms-day empty"></div>';
  for(let d=1;d<=daysInMonth;d++){
    const ds = y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
    const sh = getShift(e, ds) || '';
    const st = (typeof mpShiftStyle==='function' ? mpShiftStyle(sh) : (shStyle[sh]||{bg:'#1e293b',fg:'#94a3b8'}));
    const isToday = ds===TODAY_STR;
    const disp = cellDisp(sh) || '·';
    const nm = String(e.name||'').replace(/'/g,"\\'");
    const shEsc = String(sh).replace(/'/g,"\\'");
    const selected = !!(window._myShiftMultiSel && window._myShiftMultiEmp===e.id && window._myShiftMultiSel.has(ds));
    const cls = cellClass(sh);
    // v6.0.32: inline colours from manager shift / time-legend settings (not CSS class alone)
    let badgeStyle = '';
    try{
      if(sh && typeof mpShiftStyle==='function'){
        const st = mpShiftStyle(sh) || mpShiftStyle(disp) || {};
        if(st.bg) badgeStyle = 'background:'+st.bg+' !important;color:'+(st.fg||'#fff')+' !important;-webkit-text-fill-color:'+(st.fg||'#fff')+' !important;border-color:transparent;';
      }
    }catch(_st){}
    let hrsBadge = '';
    try{
      if(timeLegend && sh && typeof mpComputeDayHours==='function'){
        const h = mpComputeDayHours(e.id, ds, sh);
        scheduledHours+=h || 0;
        if(h>0){ const _hc=(typeof mpHoursColorForShift==='function'?mpHoursColorForShift(sh):'#16a34a'); hrsBadge = `<div class="ms-day-hrs" style="font-size:9px;font-weight:800;color:${_hc};margin-top:2px">${h}&nbsp;h</div>`; }
      }
    }catch(_h){}
    cells += `<div class="ms-day${isToday?' today':''}${selected?' ms-multi-on':''}" data-ms-date="${ds}" data-ms-shift="${sh}" data-ms-empid="${e.id}" data-ms-empname="${nm}" data-ms-sh="${shEsc}"
      style="cursor:${canSelf?'pointer':'default'};touch-action:none;user-select:none;${selected?'outline:2px solid #f97316;background:rgba(249,115,22,.12);':''}">
      <div class="ms-day-num">${d}</div>
      <div class="ms-day-sh shc ${cls}" style="${badgeStyle}">${disp}</div>
      ${hrsBadge}
    </div>`;
  }

  const hoursMonth=y+'_'+String(m+1).padStart(2,'0');
  const monthHrsBar=timeLegend ? monthHoursSummary(e,hoursMonth,scheduledHours) : '';

  // Shift mates today
  const todaySh = getShift(e, TODAY_STR);
  const allEmps = (typeof getEmps==='function'?getEmps():[]).filter(x=>x.status!=='resigned'&&x.status!=='left');
  const mates = allEmps.filter(emp=>{
    if(emp.id===e.id) return false;
    const s = getShift(emp, TODAY_STR);
    if(!todaySh||!s) return false;
    if(todaySh===s) return true;
    if(typeof parseShiftWorkCodes==='function'){
      const a=parseShiftWorkCodes(todaySh), b=parseShiftWorkCodes(s);
      return a.some(c=>b.includes(c));
    }
    return false;
  });

  el.innerHTML = `
  ${_myUpcomingShiftHtml(e) || '<div id="myShiftPendingReqs"></div>'}
  <div class="ms-dl-bar" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">
    <button type="button" onclick="openMyShiftRecordsPanel()" class="mp-download-action">📥 ${L('शिफ्ट विवरण डाउनलोड करें','Shift Details Download')}</button>
    <button type="button" onclick="openShiftCalendarDownload()" class="mp-download-action">📅 ${L('शिफ्ट कैलेंडर डाउनलोड करें','Shift Calendar Download')}</button>
  </div>
  <div id="myShiftDlPanel"></div>
  <div class="ms-cal-wrap">
    <div class="ms-cal-nav">
      <button type="button" class="ms-nav-btn" aria-label="${L('पिछला महीना','Previous month')}" onclick="_myShiftMonth=new Date(${y},${m}-1,1);renderMyShift()">‹</button>
      <div class="ms-cal-title">${monthName}</div>
      <button type="button" class="ms-nav-btn" aria-label="${L('अगला महीना','Next month')}" onclick="_myShiftMonth=new Date(${y},${m}+1,1);renderMyShift()">›</button>
    </div>
    <div class="ms-weekdays">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>'<div>'+x+'</div>').join('')}</div>
    <div class="ms-grid">${cells}</div>${monthHrsBar||""}
    <div class="ms-hint">${canEditSchedule()
      ? L('दिन पर टैप करें — यहीं save होगा (अपनी shift पर WhatsApp नहीं)','Tap a day to change shift — saves here (no WhatsApp for your own shift)')
      : L('दिन पर टैप करें — Manager approve करेगा तब schedule अपडेट होगा','Tap a day to request a shift change — your Manager will approve')}</div>
  </div>
  ${(function(){ try{ if(typeof mpCareerHistoryHtml==='function') return mpCareerHistoryHtml(e); }catch(ex){} return ''; })()}
  <div class="stitle" style="margin-top:18px">👥 ${L('आज के Shift Mates','Shift Mates Today')}</div>
  <div class="ms-mates">
    ${mates.length?mates.slice(0,30).map(emp=>`<div class="ms-mate-chip"><b>${escHtml(emp.name||'')}</b><span>${escHtml(emp.mc||emp.sec||'')}</span></div>`).join('')
      :`<div style="font-size:13px;color:var(--muted2);padding:8px">${L('आज आपकी shift पर कोई mate नहीं','No shift mates for your shift today')}</div>`}
  </div>`;

  if(document.body.classList.contains('mp-premium-manager')){
    const cal=el.querySelector('.ms-cal-wrap'), actions=el.querySelector('.ms-dl-bar'), panel=el.querySelector('#myShiftDlPanel');
    if(cal&&actions&&panel) cal.after(actions,panel);
  }

  window.MP_OFFLINE_MY_SHIFT?.mount(el);
  // Manager: select team member + their monthly calendar (edits → schedule + WhatsApp)
  try{
    const isMgrView = (typeof isMgr==='function' && isMgr()) || (typeof isAdmin==='function' && isAdmin()) || (typeof canEditSchedule==='function' && canEditSchedule() && SESSION.role==='manager');
    if(isMgrView){
      const team = allEmps.filter(x=>x && x.id !== e.id).slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'en',{sensitivity:'base'}));
      const selId = _myShiftViewEmpId && team.some(t=>t.id===_myShiftViewEmpId) ? _myShiftViewEmpId : '';
      const selEmp = selId ? team.find(t=>t.id===selId) : null;
      let opts = `<option value="">— ${L('सदस्य चुनें','Select member')} —</option>` + team.map(t=>{
        const lab = escHtml((t.name||'') + (t.empId||t.code ? (' · '+(t.empId||t.code)) : ''));
        return `<option value="${escHtml(t.id)}" ${t.id===selId?'selected':''}>${lab}</option>`;
      }).join('');
      let memberCal = '';
      if(selEmp){
        let memberScheduledHours=0;
        let mcells = '';
        for(let i=0;i<startDow;i++) mcells += '<div class="ms-day empty"></div>';
        for(let d=1;d<=daysInMonth;d++){
          const ds = y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
          const sh = getShift(selEmp, ds) || '';
          const isToday = ds===TODAY_STR;
          const disp = cellDisp(sh) || '·';
          const cls = cellClass(sh);
          const nm = String(selEmp.name||'').replace(/'/g,"\\'");
          const shEsc = String(sh).replace(/'/g,"\\'");
          const selected = (window._myShiftMultiSel && window._myShiftMultiSel.has(ds));
          let hrsLine = '';
          try{
            if(timeLegend && sh){
              const hh = (typeof mpComputeDayHours==='function') ? mpComputeDayHours(selEmp.id, ds, sh) : 0;
              memberScheduledHours+=hh || 0;
              if(hh){ const _hc=(typeof mpHoursColorForShift==='function'?mpHoursColorForShift(sh):'#16a34a'); hrsLine = `<div style="font-size:10px;font-weight:800;color:${_hc};margin-top:2px">${hh}&nbsp;h</div>`; }
            }
          }catch(_h){}
          mcells += `<div class="ms-day${isToday?' today':''}${selected?' ms-multi-on':''}" data-ms-date="${ds}" data-ms-shift="${sh}" data-ms-empid="${selEmp.id}" data-ms-empname="${nm}" data-ms-sh="${shEsc}"
            style="cursor:pointer;touch-action:none;user-select:none;${selected?'outline:2px solid #f97316;background:rgba(249,115,22,.12);':''}">
            <div class="ms-day-num">${d}</div>
            <div class="ms-day-sh shc ${cls}" style="${(function(){try{if(sh&&typeof mpShiftStyle==='function'){var st=mpShiftStyle(sh)||mpShiftStyle(disp)||{};if(st.bg)return 'background:'+st.bg+' !important;color:'+(st.fg||'#fff')+' !important;-webkit-text-fill-color:'+(st.fg||'#fff')+' !important;border-color:transparent;'}}catch(e){}return '';})()}">${disp}</div>
            ${hrsLine}
          </div>`;
        }
        const memberHrsBar=timeLegend ? monthHoursSummary(selEmp,hoursMonth,memberScheduledHours) : '';
        const _selCareer = (typeof mpCareerHistoryHtml==='function') ? mpCareerHistoryHtml(selEmp) : '';
        memberCal = `
        <div class="ms-cal-wrap" style="margin-top:10px;border-color:rgba(249,115,22,.35)">
          <div class="ms-cal-nav" style="margin-bottom:8px">
            <button type="button" class="ms-nav-btn" onclick="_myShiftMonth=new Date(${y},${m}-1,1);renderMyShift()" aria-label="Previous month">‹</button>
            <div class="ms-cal-title" style="color:#f97316">📅 ${escHtml(selEmp.name||'')} · ${monthName}</div>
            <button type="button" class="ms-nav-btn" onclick="_myShiftMonth=new Date(${y},${m}+1,1);renderMyShift()" aria-label="Next month">›</button>
          </div>
          <div class="ms-weekdays">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>'<div>'+x+'</div>').join('')}</div>
          <div class="ms-grid">${mcells}</div>
          ${memberHrsBar}
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center">
            <button type="button" onclick="toggleMyShiftMultiMode()" id="myShiftMultiBtn"
              style="padding:8px 12px;border-radius:10px;border:1.5px solid ${window._myShiftMultiMode?'#f97316':'var(--border2)'};background:${window._myShiftMultiMode?'rgba(249,115,22,.2)':'var(--card)'};color:${window._myShiftMultiMode?'#f97316':'var(--text)'};font-weight:800;font-size:12px;cursor:pointer">
              ${window._myShiftMultiMode?L('✕ Cancel Multi','✕ Cancel Multi'):L('☑️ Multi-Select','☑️ Multi-Select')}
            </button>
            <span class="ms-hint" style="margin:0">${window._myShiftMultiMode
              ? L('दिन टैप करें → Copy, फिर Paste','Tap days → Copy, then Paste')
              : L('दिन टैप करें → shift चुनें (Save से commit)','Tap a day → pick shift (then Save)')}</span>
          </div>
          ${_selCareer}
        </div>`;
      }
      el.innerHTML += `
      <div class="stitle" style="margin-top:22px">👥 ${L('सदस्य की Shift देखें / बदलें','View / edit member shift')}</div>
      <div style="margin:8px 0 12px">
        <label style="font-size:11px;font-weight:800;color:var(--muted2);display:block;margin-bottom:4px">${L('सदस्य','Member')}</label>
        <select id="myShiftMemberSel" onchange="setMyShiftViewEmp(this.value)"
          style="width:100%;padding:12px 14px;border-radius:12px;border:1.5px solid var(--border2);background:var(--card);color:var(--text);font-size:14px;font-weight:700">
          ${opts}
        </select>
      </div>
      ${memberCal}`;
    }
  }catch(mgrEx){ console.warn('[myShift member]', mgrEx); }

  // Show member's pending shift-change requests under calendar
  try{ _renderMyShiftPendingReqs(e.id); }catch(ex){}
  // Enable click-drag multi-select on calendar grids
  try{ bindMyShiftDragSelect(el); }catch(ex){}
}

async function _renderMyShiftPendingReqs(empObjId){
  const host = document.getElementById('myShiftPendingReqs');
  const uid=window._fbAuth?.currentUser?.uid;
  if(!host || !empObjId || !uid || uid!==SESSION.authUid) return;
  try{
    const data = await fbGet('shiftChangeRequests') || {};
    if(!host.isConnected || window._fbAuth?.currentUser?.uid!==uid || SESSION.authUid!==uid || myEmp()?.id!==empObjId) return;
    const mine = Object.values(data).filter(v=>v && v.empObjId===empObjId && v.status==='pending');
    if(!mine.length){ host.replaceChildren(); return; }
    host.innerHTML = `<div style="margin-top:12px;padding:12px;border-radius:12px;background:rgba(249,115,22,.1);border:1px solid rgba(249,115,22,.3)">
      <div style="font-size:13px;font-weight:800;color:#f97316;margin-bottom:8px">${L('⏳ Manager approval pending','⏳ Pending Manager approval')}</div>
      ${mine.map(v=>`<div style="font-size:12px;color:var(--text);margin:4px 0">${escHtml(String(v.date||''))}: <b>${escHtml(String(v.currentShift||'—'))}</b> → <b>${escHtml(String(v.newShift||''))}</b></div>`).join('')}
    </div>`;
  }catch(e){ host.innerHTML=''; }
}
let _myShiftMonth = null;





// ═══════════════════════════════════════════════════════════
// Access is resolved by the verified commercial entitlement.
// Tabs Home + My Shift always free; other tabs require payment or paidUntil in future
// ═══════════════════════════════════════════════════════════
window._paymentSettingsCache = window._paymentSettingsCache || null;
window._paymentSettingsAt = 0;





/** Colour for hours badge under a day — match Schedule legend colour for that shift */
function mpHoursColorForShift(sh){
  try{
    const code = String(sh||'').trim();
    if(!code) return '#16a34a';
    const cfg = (typeof getShiftConfigSync==='function' ? getShiftConfigSync() : null) || {};
    const shifts = cfg.shifts || [];
    const up = code.toUpperCase().replace(/\s+/g,'');
    for(let i=0;i<shifts.length;i++){
      const s = shifts[i];
      if(!s || !s.code) continue;
      if(String(s.code).toUpperCase().replace(/\s+/g,'')===up){
        if(s.color) return s.color;
        if(s.fg) return s.fg;
        if(s.bg) return s.bg;
      }
    }
    const map = {
      G:'#38bdf8', D:'#f59e0b', N:'#4f46e5', A:'#16a34a', B:'#db2777', C:'#0891b2',
      O:'#64748b', L:'#f43f5e', 'C/O':'#ca8a04', CO:'#ca8a04', H:'#ea580c',
      HLF:'#f59e0b', Ab:'#b91c1c', OD:'#0d9488', GP:'#7c3aed'
    };
    let key = up;
    try{ if(typeof normalizeShiftCode==='function') key = String(normalizeShiftCode(code)||up).toUpperCase(); }catch(e){}
    if(map[key]) return map[key];
    if(map[up]) return map[up];
    // v6.0.32: use manager Time legend colours for pure hour / T / "11 H" codes
    {
      const compact = code.replace(/\s+/g,'').toUpperCase();
      if(compact==='T' || compact==='HR' || /^T:?\d+(\.\d+)?H?$/i.test(compact) || /^\d+(\.\d+)?H$/i.test(compact)){
        try{
          const cfgT = (typeof getShiftConfigSync==='function' ? getShiftConfigSync() : null) || {};
          if(cfgT.timeLegendFg) return cfgT.timeLegendFg;
          if(cfgT.timeLegendBg) return cfgT.timeLegendBg;
        }catch(eT){}
        return '#f97316';
      }
    }
    return '#16a34a';
  }catch(e){ return '#16a34a'; }
}
try{ window.mpHoursColorForShift = mpHoursColorForShift; }catch(e){}


