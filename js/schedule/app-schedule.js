function _mpEmpEditableById(empId){try{if(typeof _canEditEmpSchedule!=="function")return!!(typeof canEditSchedule==="function"&&canEditSchedule());var emp=null;try{emp=(typeof getEmps==="function"?getEmps():[]).find(function(e){return e&&e.id===empId;});}catch(x){}if(!emp)try{emp=((_cache&&_cache.employees)||[]).find(function(e){return e&&e.id===empId;});}catch(x){}return emp?!!_canEditEmpSchedule(emp):!!(typeof canEditSchedule==="function"&&canEditSchedule());}catch(e){return!!(typeof canEditSchedule==="function"&&canEditSchedule());}}
let _schedExtendedDesktop=false;
let schedOff=_schedDefaultOff(),schedSec="ALL",schedSubMulti=[],_customRangeActive=!1,_customDateFrom="",_customDateTo="";let _scheduleRangeOwner=null;
const _scheduleRangeRosters=new WeakSet();
function _scheduleRangeScope(){
  const user=window._fbAuth?.currentUser;
  if(!user?.uid || user.isAnonymous || SESSION.authUid!==user.uid) return null;
  return JSON.stringify([user.uid,SESSION.role,isAdmin()?SESSION.viewCompanyId||'ALL':SESSION.companyId||'']);
}
function _rememberScheduleRange(){
  _scheduleRangeOwner=_scheduleRangeScope();
  if(_scheduleRangeOwner){
    _scheduleRangeRosters.add(_cache);
  }
}
function _ownsScheduleRange(){
  return Boolean(_scheduleRangeOwner && _scheduleRangeOwner===_scheduleRangeScope() && _scheduleRangeRosters.has(_cache));
}
function _clearScheduleRange(){
  schedOff=_schedDefaultOff();
  _customRangeActive=false;
  _customDateFrom=_customDateTo='';
  _scheduleRangeOwner=null;
  const resetBtn=document.getElementById('resetRangeBtn');
  if(resetBtn) resetBtn.style.display='none';
}
function _prepareScheduleNavigation(){
  if(!_customRangeActive || !_ownsScheduleRange()) _clearScheduleRange();
}
function openCustomRange(){
try{
  const _L = (typeof L==='function') ? L : (hi,en)=> (typeof _lang!=='undefined'&&_lang&&_lang!=='hi'?(en||hi):hi);
  const t = document.getElementById('customRangeTitle');
  if(t) t.textContent = '🗓️ '+_L('कस्टम तारीख सीमा','Custom Date Range');
  const q30=document.getElementById('qr_30'); if(q30) q30.textContent=_L('30 दिन','30 days');
  const q90=document.getElementById('qr_90'); if(q90) q90.textContent=_L('3 महीने','3 months');
  const q180=document.getElementById('qr_180'); if(q180) q180.textContent=_L('6 महीने','6 months');
  const q365=document.getElementById('qr_365'); if(q365) q365.textContent=_L('1 साल','1 year');
  const fl=document.getElementById('customRangeFromLabel'); if(fl) fl.textContent=_L('शुरू की तारीख (Date A)','START DATE (DATE A)');
  const tl=document.getElementById('customRangeToLabel'); if(tl) tl.textContent=_L('अंत की तारीख (Date B)','END DATE (DATE B)');
  const ab=document.getElementById('customRangeApplyBtn'); if(ab) ab.textContent='✅ '+_L('लागू करें','Apply');
  const cb=document.getElementById('customRangeCancelBtn'); if(cb) cb.textContent=_L('रद्द करें','Cancel');
}catch(e){}
if(_customRangeActive&&_customDateFrom&&_customDateTo)document.getElementById("customDateFrom").value=_customDateFrom,document.getElementById("customDateTo").value=_customDateTo;else{const cur0=addDays(TODAY_STR,schedOff),cur1=addDays(TODAY_STR,schedOff+_schedDayCount()-1);document.getElementById("customDateFrom").value=cur0,document.getElementById("customDateTo").value=cur1}const minDate="1980-01-01",maxDate=addDays(TODAY_STR,1095);document.getElementById("customDateFrom").min=minDate,document.getElementById("customDateFrom").max=maxDate,document.getElementById("customDateTo").min=minDate,document.getElementById("customDateTo").max=maxDate,document.getElementById("customRangeOverlay").classList.add("open"),document.querySelectorAll(".qr-btn").forEach(b=>{b.style.background="var(--card)",b.style.color="var(--muted2)",b.style.borderColor="var(--border2)",b.style.fontWeight="700"})}function closeCustomRange(){document.getElementById("customRangeOverlay").classList.remove("open")}function _quickRange(days){const from=addDays(TODAY_STR,-(days-1));document.getElementById("customDateFrom").value=from,document.getElementById("customDateTo").value=TODAY_STR,document.querySelectorAll(".qr-btn").forEach(b=>{const active=b.id==="qr_"+days;b.style.background=active?"var(--m1)":"var(--card)",b.style.color=active?"#fff":"var(--muted2)",b.style.borderColor=active?"var(--m1)":"var(--border2)",b.style.fontWeight=active?"800":"700"})}function applyCustomRange(){const f=document.getElementById("customDateFrom").value,t=document.getElementById("customDateTo").value;f&&t?f>t?toast(L("⚠️ शुरू की तारीख अंत से पहले होनी चाहिए","⚠️ Start date must be before end date")):Math.round((new Date(t)-new Date(f))/864e5)+1>7500?toast("function"==typeof L?L("⚠️ रेंज बहुत लंबी है — छोटा करें","⚠️ Range too long — please shorten"):"⚠️ Range too long"):(_customRangeActive=!0,_customDateFrom=f,_customDateTo=t,_rememberScheduleRange(),document.getElementById("resetRangeBtn").style.display="",closeCustomRange(),renderSchedule()):toast(L("⚠️ कृपया दोनों तारीखें चुनें","⚠️ Please select both dates"))}function resetCustomRange(){_clearScheduleRange();renderSchedule()}function downloadScheduleExcelTemplate(){return window.MP_ROSTER_EXCEL.saveTemplate().catch(error=>toast(error.message));}
try{window.downloadScheduleExcelTemplate=downloadScheduleExcelTemplate}catch(e){}function openExcelUpload(){
  var sr="";try{sr=String(SESSION.role||"").toLowerCase();}catch(e){}
  var ok=(typeof isAdmin==="function"&&isAdmin())||(sr==="manager"&&typeof isMgr==="function"&&isMgr());
  if(!ok){try{toast(L("❌ केवल प्रबंधक Upload कर सकता है","❌ Only Manager can upload schedule"));}catch(e){}return;}
  document.getElementById("excelUploadOverlay").classList.add("open"),document.getElementById("excelUploadStatus").style.display="none"
}function closeExcelUpload(){document.getElementById("excelUploadOverlay").classList.remove("open")}try{window.openExcelUpload=openExcelUpload,window.closeExcelUpload=closeExcelUpload,window.handleExcelFile=handleExcelFile}catch(e){}function handleExcelDrop(e){e.preventDefault(),document.getElementById("excelUploadDropZone").style.borderColor="var(--border2)";const file=e.dataTransfer.files[0];file&&handleExcelFile(file)}
/** v6.0.30 / v6.0.44 — confirm before Excel overwrites existing schedule months.
 *  memberList: [{name, mobile, empCode}], months: ['2026_09', ...]
 *  Returns Promise<boolean>
 */



function handleExcelFile(file){return window.openRosterWorkbook(file);}
let _smsSettings={apiKey:"",enabled:!1};async function loadSmsSettings(){try{const s=await fbGet("smsSettings");s&&(_smsSettings={apiKey:s.apiKey||"",enabled:!0===s.enabled})}catch(e){}}async function saveSmsSettings(){const key=document.getElementById("smsApiKey").value.trim(),enabled=document.getElementById("smsEnabled").checked;if(key){_smsSettings={apiKey:key,enabled:enabled};try{await fbSet("smsSettings",{apiKey:key,enabled:enabled}),closeSmsSettings(),toast(L("✅ SMS Settings save हो गई","✅ SMS Settings saved"))}catch(e){toast(L("❌ सहेजने में त्रुटि: ","❌ Save error: ")+(e.message||e))}}else toast(L("⚠️ API Key खाली है","⚠️ API Key is empty"))}function openSmsSettings(){loadSmsSettings().then(()=>{document.getElementById("smsApiKey").value=_smsSettings.apiKey||"",document.getElementById("smsEnabled").checked=_smsSettings.enabled,document.getElementById("smsTestStatus").style.display="none",document.getElementById("smsSettingsOverlay").classList.add("open")})}function closeSmsSettings(){document.getElementById("smsSettingsOverlay").classList.remove("open")}async function testSmsApi(){const key=document.getElementById("smsApiKey").value.trim(),phone=document.getElementById("smsTestPhone").value.trim(),statusEl=document.getElementById("smsTestStatus");if(!key)return void toast(L("⚠️ पहले API Key डालें","⚠️ Enter API Key first"));if(!phone||10!==phone.length)return void toast(L("⚠️ सही 10 अंक का नंबर डालें","⚠️ Enter a valid 10-digit number"));statusEl.style.display="block",statusEl.style.background="rgba(251,191,36,.08)",statusEl.style.border="1px solid rgba(251,191,36,.3)",statusEl.style.color="var(--day)",statusEl.textContent="⏳ Test SMS भेजा जा रहा है...";const result=await sendFast2Sms(key,phone,"Man Power Test: SMS notification system सही काम कर रहा है! ✅");result.ok?(statusEl.style.background="rgba(34,197,94,.08)",statusEl.style.border="1px solid rgba(34,197,94,.3)",statusEl.style.color="var(--green)",statusEl.textContent="✅ Test SMS सफलतापूर्वक भेजा गया!"):(statusEl.style.background="rgba(244,63,94,.08)",statusEl.style.border="1px solid rgba(244,63,94,.3)",statusEl.style.color="var(--lv)",statusEl.textContent="❌ Error: "+(result.error||"Unknown error"))}async function sendFast2Sms(apiKey,phone,message){try{const result=await window._fbCall("sendSms",{phone:phone,message:message});return result.data&&result.data.success?{ok:!0}:{ok:!1,error:"Server SMS failed"}}catch(cfErr){if(console.warn("[sendSms] Cloud Function error, trying direct:",cfErr.message),!apiKey)return{ok:!1,error:"SMS service unavailable"};try{const url=`https://www.fast2sms.com/dev/bulkV2?authorization=${encodeURIComponent(apiKey)}&route=q&message=${encodeURIComponent(message)}&flash=0&numbers=${phone}`,resp=await fetch(url,{method:"GET"}),data=await resp.json();return!0===data.return||200===data.status_code?{ok:!0}:{ok:!1,error:(data.message||JSON.stringify(data)).substring(0,80)}}catch(e){return{ok:!1,error:e.message}}}}function buildShiftSms(empName,date,shift){const shiftLabel={D:"Day Shift (7AM-7PM)",N:"Night Shift (7PM-7AM)",A:"A Shift",B:"B Shift",C:"C Shift",O:"Weekly Off",L:"Leave",G:"General Shift","C/O":"Compensatory Off",HLF:"Half Day",Ab:"Absent"}[shift]||shift;return`Man Power MP System:\nPriy ${empName},\nAapki ${new Date(date).toLocaleDateString("function"==typeof mpLocale?mpLocale():"en-IN",{day:"numeric",month:"short",year:"numeric"})} ki shift update hui:\n${shiftLabel}\nKoi sawal ho to supervisor se mile.\n-Man Power System`}async function sendShiftSms(empId,date,newShift){}function syncStickyTop(){try{const hdr=document.querySelector(".hdr")||document.getElementById("appHdr"),h=hdr?hdr.offsetHeight:56;document.documentElement.style.setProperty("--hdr-height",h+"px");const nav=document.querySelector(".nav");let navH=0;if(nav){const st=window.getComputedStyle(nav);"none"!==st.display&&"hidden"!==st.visibility&&(navH=nav.offsetHeight||0)}document.documentElement.style.setProperty("--nav-height",navH+"px");const stickyHdr=document.getElementById("schedStickyHdr"),sh=stickyHdr?stickyHdr.offsetHeight:48;document.documentElement.style.setProperty("--sched-sticky-h",sh+"px");const stickTop=h+navH;document.documentElement.style.setProperty("--sched-stick-top",stickTop+"px"),stickyHdr&&(stickyHdr.style.position="sticky",stickyHdr.style.top=stickTop+"px",stickyHdr.style.zIndex="40",stickyHdr.style.background=getComputedStyle(document.body).getPropertyValue("--bg2")||"var(--bg2)");const dateWrap=document.getElementById("schedDateHdrWrap");dateWrap&&(dateWrap.style.position="relative",dateWrap.style.top="auto",dateWrap.style.zIndex="1"),document.querySelectorAll(".sched-tbl th").forEach(th=>{th.style.top=stickTop+"px"})}catch(e){console.warn("[syncStickyTop]",e)}}let _schedResizeTimer=null,_lastSchedDayCount=0;function _onSchedLayoutChange(){syncStickyTop(),clearTimeout(_schedResizeTimer),_schedResizeTimer=setTimeout(()=>{try{const n="function"==typeof _schedDayCount?_schedDayCount():11,tab=document.getElementById("tab-schedule");tab&&tab.classList.contains("on")&&(n!==_lastSchedDayCount||_syncScheduleDailyLayout.narrow!==_schedIsMobile())&&"function"==typeof renderSchedule?(_lastSchedDayCount=n,renderSchedule()):(_alignSchedColumns(),syncStickyTop())}catch(e){try{_alignSchedColumns(),syncStickyTop()}catch(x){}}},180)}window.addEventListener("resize",_onSchedLayoutChange),window.addEventListener("orientationchange",()=>{try{_unlockOrientation()}catch(e){}setTimeout(_onSchedLayoutChange,100),setTimeout(_onSchedLayoutChange,300),setTimeout(_onSchedLayoutChange,700),setTimeout(()=>{try{document.documentElement.style.width="100%",window.dispatchEvent(new Event("resize"))}catch(e){}},400)}),window.visualViewport&&window.visualViewport.addEventListener("resize",()=>{clearTimeout(window._vvTimer),window._vvTimer=setTimeout(()=>{try{_onSchedLayoutChange()}catch(e){}},200)}),document.addEventListener("DOMContentLoaded",syncStickyTop),setTimeout(syncStickyTop,500);let _msActive=!1,_msDragging=!1,_msSelected=new Set,_msDragStartCell=null,_msLongPressTimer=null;try{window._msSelected=_msSelected;window._msActive=!1;window._msDragging=!1}catch(_e){}try{window._msSelected=_msSelected;window._msActive=!1;window._msDragging=!1}catch(_e){}function setSchedEditMode(on){on=!("function"==typeof canEditSchedule&&!canEditSchedule()),window._schedEditMode=!!on;const v=document.getElementById("schModeView"),e=document.getElementById("schModeEdit"),hint=document.getElementById("schedEditHint");if(v&&v.classList.toggle("on",!on),e&&e.classList.toggle("on",!!on),hint&&(hint.style.display=on?"block":"none"),!on&&"function"==typeof clearMultiSelect)try{clearMultiSelect()}catch(x){}"function"==typeof renderSchedule&&renderSchedule()}function closeSchedMoreMenu(){const m=document.getElementById("schedMoreMenu");m&&(m.style.display="none")}try{window.setSchedEditMode=setSchedEditMode,window.toggleSchedMoreMenu=toggleSchedMoreMenu,window.closeSchedMoreMenu=closeSchedMoreMenu}catch(e){}function handleSchedCellClick(td,empId,empName,date,origSh){if(canEditSchedule()&&_mpEmpEditableById(empId)){const sh=origSh||td&&td.getAttribute("data-origsh")||"";const isTimeOnly=(typeof mpIsTimeOnlyShiftCode==="function"&&mpIsTimeOnlyShiftCode(sh))||/^T([:\-_].*)?$/i.test(String(sh||""))||/^\d+(\.\d+)?H$/i.test(String(sh||""));const isInfoSh=(["L","CO","C/O","OD","Ab","HLF"].includes(sh)||(typeof isHalfDayShift==="function"&&isHalfDayShift(sh))||isTimeOnly);if(isTimeOnly&&typeof showShiftInfo==="function"){showShiftInfo(empId,empName,date,sh);return}if(!window._schedEditMode&&!_msActive){if(isInfoSh&&"function"==typeof showShiftInfo)showShiftInfo(empId,empName,date,sh);else try{toast(L("शिफ्ट बदलने के लिए Edit मोड चुनें","Switch to Edit to change shifts"))}catch(e){}return}if(_msActive)_msToggleCell(td,empId,date);else if(typeof selectSchedCellForKeyboard==="function")selectSchedCellForKeyboard(td,empId,empName,date,origSh);else editShiftCell(empId,empName,date,origSh)}}function handleSchedCellDblClick(td,empId,empName,date,origSh){if(!canEditSchedule()||!_mpEmpEditableById(empId))return;if(!window._schedEditMode&&!_msActive)return;if(_msActive)return;if(typeof editShiftCell==="function")editShiftCell(empId,empName,date,origSh)}function showShiftInfo(empId,empName,date,shiftVal){const fmtD=new Date(date).toLocaleDateString("function"==typeof mpLocale?mpLocale():"en-IN",{day:"numeric",month:"short",year:"numeric",weekday:"long"}),leaves=getLeaves().filter(l=>l.empId===empId&&"rejected"!==l.status&&l.from<=date&&l.to>=date),leave=leaves.length?leaves[0]:null;getOverrides()[empId+"_"+date];let compOffInfo=null;if("CO"===shiftVal||"C/O"===shiftVal){const coLeave=getLeaves().find(l=>l.empId===empId&&l.from<=date&&l.to>=date&&(l.leaveType||"").match(/C-Off|Comp|CO/i));coLeave&&(compOffInfo=coLeave)}let reasonHtml="";
  // Half Day detail from code or shiftCellMeta cache
  try{
    if((typeof isHalfDayShift==="function"&&isHalfDayShift(shiftVal))||String(shiftVal).toUpperCase().indexOf("HLF")===0||String(shiftVal).indexOf("½")===0){
      var halfOf=(typeof parseHlfHalfOf==="function"?parseHlfHalfOf(shiftVal):"")||"";
      var metaKey=empId+"_"+date;
      var meta=null;
      try{ meta=(_cache&&_cache.shiftCellMeta&&_cache.shiftCellMeta[metaKey])||null; }catch(e){}
      if(meta&&meta.halfOf) halfOf=meta.halfOf;
      var halfLabel=halfOf;
      try{
        var cfg=(typeof getShiftConfigSync==="function"?getShiftConfigSync():{})||{};
        var found=(cfg.shifts||[]).find(function(s){return s&&String(s.code).toUpperCase()===String(halfOf).toUpperCase();});
        if(found) halfLabel=(found.label||halfOf)+(found.start&&found.end?(" "+found.start+"–"+found.end):"");
      }catch(e){}
      reasonHtml+=`<div style="margin-top:12px;padding:12px 14px;background:rgba(249,115,22,.1);border-left:3px solid #f97316;border-radius:0 10px 10px 0">
        <div style="font-size:11px;color:#f97316;font-weight:800;margin-bottom:4px">½ Half Day</div>
        <div style="font-size:14px;color:var(--text);font-weight:700;line-height:1.5">${halfOf?("Shift: <b>"+String(halfLabel).replace(/</g,"&lt;")+"</b> (½)"):"Half Day"}</div>
        ${meta&&meta.markedBy?`<div style="margin-top:6px;font-size:12px;color:var(--muted2)">👤 Marked by: <b>${String(meta.markedBy).replace(/</g,"&lt;")}</b></div>`:""}
        ${meta&&meta.updatedAt?`<div style="margin-top:4px;font-size:11px;color:var(--muted)">🕐 ${new Date(meta.updatedAt).toLocaleString()}</div>`:""}
      </div>`;
    }
  }catch(e){}
  leave&&leave.reason?(reasonHtml+=`<div style="margin-top:12px;padding:12px 14px;background:rgba(244,63,94,.08);border-left:3px solid var(--lv);border-radius:0 10px 10px 0">\n      <div style="font-size:11px;color:var(--lv);font-weight:800;margin-bottom:4px">📝 कारण (Reason)</div>\n      <div style="font-size:14px;color:var(--text);font-weight:600;line-height:1.5">${escHtml(leave.reason)}</div>\n    </div>`,leave.leaveType&&(reasonHtml+=`<div style="margin-top:8px;font-size:12px;color:var(--muted2)">🏷️ प्रकार: <b style="color:var(--day)">${escHtml(leave.leaveType)}</b></div>`),leave.coffDate&&(reasonHtml+=`<div style="margin-top:4px;font-size:12px;color:var(--muted2)">📅 Shift Date: <b style="color:var(--m1)">${leave.coffDate}</b></div>`),leave.markedBy&&(reasonHtml+=`<div style="margin-top:4px;font-size:12px;color:var(--muted2)">👤 Marked by: <b>${escHtml(leave.markedBy)}</b></div>`),leave.appliedAt&&(reasonHtml+=`<div style="margin-top:4px;font-size:11px;color:var(--muted)">🕐 ${new Date(leave.appliedAt).toLocaleString("function"==typeof mpLocale?mpLocale():"en-IN")}</div>`),leave.attachment&&(reasonHtml+=`<div style="margin-top:8px"><img src="${leave.attachment}" style="max-width:100%;max-height:200px;border-radius:10px;border:1px solid var(--border2);cursor:pointer" onclick="window.open(this.src,'_blank')"></div>`)):compOffInfo&&compOffInfo.reason?(reasonHtml+=`<div style="margin-top:12px;padding:12px 14px;background:rgba(250,204,21,.08);border-left:3px solid var(--co);border-radius:0 10px 10px 0">\n      <div style="font-size:11px;color:var(--co);font-weight:800;margin-bottom:4px">📝 C-Off कारण</div>\n      <div style="font-size:14px;color:var(--text);font-weight:600;line-height:1.5">${escHtml(compOffInfo.reason)}</div>\n    </div>`,compOffInfo.coffDate&&(reasonHtml+=`<div style="margin-top:4px;font-size:12px;color:var(--muted2)">📅 Shift Date: <b style="color:var(--m1)">${compOffInfo.coffDate}</b></div>`)):reasonHtml+='<div style="margin-top:12px;padding:10px 14px;background:rgba(148,163,184,.08);border-radius:10px;text-align:center">\n      <div style="font-size:13px;color:var(--muted2)">📝 कोई कारण उपलब्ध नहीं है</div>\n    </div>'; try{if(typeof mpDetailHoursHtml==='function'){var _hh=mpDetailHoursHtml(empId,date,shiftVal);if(_hh)reasonHtml+=_hh;}}catch(_e){}
  var _isTime=(typeof mpIsTimeOnlyShiftCode==='function'&&mpIsTimeOnlyShiftCode(shiftVal))||/^T([:\-_].*)?$/i.test(String(shiftVal||''))||/^\d+(\.\d+)?H$/i.test(String(shiftVal||''));
  var _titleMap={D:"Day Shift",N:"Night Shift",A:"A Shift",B:"B Shift",C:"C Shift",O:"Weekly Off",L:"Leave",G:"General Shift","C/O":"Comp Off",CO:"Comp Off",HLF:"Half Day",Ab:"Absent",GP:"Gate Pass",H:"Holiday",OD:"Other Dept",T:"Work time"};
  var _title=_isTime?(typeof L==='function'?L('कार्य समय विवरण','Work time details'):'Work time details'):(_titleMap[shiftVal]||_titleMap[String(shiftVal).split(/[:\-_]/)[0]]||shiftVal);
  var _changeBtn=_isTime||["L","CO","C/O","OD","Ab","HLF"].includes(shiftVal)||(typeof isHalfDayShift==='function'&&isHalfDayShift(shiftVal))
    ?`<button class="big-btn" style="margin-top:14px" onclick="closeModal();window._forceShiftPicker=true;if(typeof editShiftCell==='function')editShiftCell('${empId}','${String(empName||'').replace(/'/g,"\\'")}','${date}','${String(shiftVal||'').replace(/'/g,"\\'")}')">${typeof L==='function'?L('शिफ्ट बदलें','Change shift'):'Change shift'}</button>`
    :'';
  var _editTimeBtn=_isTime
    ?`<button class="big-btn" style="margin-top:8px;background:#f97316" onclick="closeModal();setTimeout(function(){try{if(typeof _mpOpenTimeLegendStep==='function')_mpOpenTimeLegendStep('${empId}','${String(empName||'').replace(/'/g,"\\'")}','${date}','${String(shiftVal||'').replace(/'/g,"\\'")}','${String(shiftVal||'').replace(/'/g,"\\'")}',{_timeOnly:true});}catch(e){}},40)">${typeof L==='function'?L('समय संपादित करें','Edit times'):'Edit times'}</button>`
    :'';
  openModal(`<div class="modal-handle"></div>
    <div style="text-align:center;padding:8px 0 4px">
      ${(typeof mpShiftBadgeHtml==="function")?mpShiftBadgeHtml(shiftVal,{w:44,h:36,fs:18,extraStyle:"margin:0 auto 8px"}):("<div class=\"shc "+cellClass(shiftVal)+"\" style=\"width:44px;height:36px;font-size:18px;margin:0 auto 8px\">"+cellDisp(shiftVal)+"</div>")}
      <div class="modal-title" style="margin-bottom:2px">${_title}</div>
      <div style="font-size:16px;font-weight:800;color:var(--text)">${escHtml(empName)}</div>
      <div style="font-size:13px;color:var(--muted2);margin-top:2px">${fmtD}</div>
    </div>
    ${reasonHtml}
    ${_changeBtn}
    ${_editTimeBtn}
    <button class="cancel-btn" style="margin-top:12px" onclick="closeModal()">${L("बंद करें","Close")}</button>`)}function _msOnTouchStart(e){if(!(typeof canEditSchedule==="function"?canEditSchedule():isAdminOrMgr()))return;const td=e.target.closest("td[data-empid]");if(!td)return;const t0=e.touches&&e.touches[0];_msTouchStartX=t0?t0.clientX:0;_msTouchStartY=t0?t0.clientY:0;_msTouchScrollCancel=!1;_msDragStartCell=td;_msLongPressTimer=setTimeout(()=>{if(_msTouchScrollCancel)return;navigator.vibrate&&navigator.vibrate(40),_msActive=!0,window._msActive=!0,_msDragging=!0,_msSelected.clear(),_msToggleCell(td,td.dataset.empid,td.dataset.date)},450)}function _msOnTouchMove(e){const touch=e.touches&&e.touches[0];if(touch){const dy=Math.abs(touch.clientY-(_msTouchStartY||0)),dx=Math.abs(touch.clientX-(_msTouchStartX||0));if(!_msDragging&&dy>12&&dy>dx*1.15){_msTouchScrollCancel=!0;clearTimeout(_msLongPressTimer);return}}if(!_msDragging)return void clearTimeout(_msLongPressTimer);e.preventDefault();if(!touch)return;const el=document.elementFromPoint(touch.clientX,touch.clientY);if(!el)return;const td=el.closest("td[data-empid]");td&&!_msSelected.has(td.dataset.empid+"|"+td.dataset.date)&&_msToggleCell(td,td.dataset.empid,td.dataset.date)}function _msOnTouchEnd(e){clearTimeout(_msLongPressTimer),_msDragging=!1,_msActive&&0===_msSelected.size&&(_msActive=!1,window._msActive=!1)}function _msToggleCell(td,empId,date){const key=empId+"|"+date;_msSelected.has(key)?(_msSelected.delete(key),td.classList.remove("cell-selected")):(_msSelected.add(key),td.classList.add("cell-selected")),_msUpdateBar()}function _msUpdateBar(){const bar=document.getElementById("multiSelectBar"),cnt=document.getElementById("msCount");if(!bar)return;if(0===_msSelected.size||!_msActive)return void(bar.style.display="none");bar.style.display="flex",cnt&&(cnt.textContent=_msSelected.size+" "+(typeof L==="function"?L("cell चुने","cell"+(_msSelected.size>1?"s":"")+" selected"):("cell"+(_msSelected.size>1?"s":"")+" selected"))),"function"==typeof _updateMultiSelectShiftButtons&&_updateMultiSelectShiftButtons();try{_positionMultiSelectBar(bar)}catch(e){bar.style.left="50%",bar.style.right="auto",bar.style.bottom="100px",bar.style.top="auto",bar.style.transform="translateX(-50%)"}}function _positionMultiSelectBar(bar){if(!bar)return;const GAP=10,MARGIN=8;let minT=1/0,minL=1/0,maxB=0,maxR=0,found=0;try{_msSelected.forEach(function(key){const p=String(key).split("|");if(p.length<2)return;const td=document.querySelector('td[data-empid="'+p[0]+'"][data-date="'+p[1]+'"]');if(!td)return;const r=td.getBoundingClientRect();if(!r||r.width<1)return;found++;minT=Math.min(minT,r.top);minL=Math.min(minL,r.left);maxB=Math.max(maxB,r.bottom);maxR=Math.max(maxR,r.right)})}catch(e){}const vw=window.innerWidth||360,vh=window.innerHeight||640;bar.style.position="fixed";bar.style.zIndex="320";const clock=document.querySelector("#schedTbl .sched-hrs-th")?.getBoundingClientRect();
const visibleClock=clock && clock.bottom>0 && clock.top<vh && clock.left>2*MARGIN;
bar.style.maxWidth=visibleClock?Math.min(420,clock.left-2*MARGIN)+"px":"min(96vw,420px)";bar.style.visibility="hidden";bar.style.display="flex";const bh=bar.offsetHeight||120,bw=Math.min(bar.offsetWidth||300,vw-2*MARGIN);let top,left;if(found){const spaceBelow=vh-maxB-GAP,spaceAbove=minT-GAP;const preferBelow=spaceBelow>=bh+MARGIN||spaceBelow>=spaceAbove;if(preferBelow&&spaceBelow>=bh*.5){top=Math.min(maxB+GAP,vh-bh-MARGIN)}else if(spaceAbove>=bh*.5){top=Math.max(MARGIN,minT-bh-GAP)}else{top=Math.max(MARGIN,Math.min(maxB+GAP,vh-bh-MARGIN))}left=(minL+maxR)/2-bw/2}else{top=vh-bh-100;left=vw/2-bw/2}left=Math.max(MARGIN,Math.min(left,vw-bw-MARGIN));top=Math.max(MARGIN,Math.min(top,vh-bh-MARGIN));const saveBar=document.getElementById("schedSaveBar");if(saveBar&&saveBar.offsetParent&&"none"!==saveBar.style.display){const sr=saveBar.getBoundingClientRect();if(top+bh>sr.top-8)top=Math.max(MARGIN,sr.top-bh-GAP)}
if(visibleClock && top<clock.bottom && top+bh>clock.top)left=Math.min(left,clock.left-bw-MARGIN);
bar.style.left=Math.round(left)+"px";bar.style.top=Math.round(top)+"px";bar.style.bottom="auto";bar.style.right="auto";bar.style.transform="none";bar.style.visibility="visible"}
try{if(!window._msPosListeners){window._msPosListeners=1;window.addEventListener("scroll",function(){try{if(typeof _msActive!=="undefined"&&_msActive&&_msSelected&&_msSelected.size){var b=document.getElementById("multiSelectBar");b&&typeof _positionMultiSelectBar==="function"&&_positionMultiSelectBar(b)}}catch(e){}},true);window.addEventListener("resize",function(){try{if(typeof _msActive!=="undefined"&&_msActive&&_msSelected&&_msSelected.size){var b=document.getElementById("multiSelectBar");b&&typeof _positionMultiSelectBar==="function"&&_positionMultiSelectBar(b)}}catch(e){}})}}catch(e){}
function clearMultiSelect(){_msActive=!1,window._msActive=!1,_msDragging=!1;const keys=_msSelected.size;_msSelected.clear();const bar=document.getElementById("multiSelectBar");bar&&(bar.style.display="none",bar.style.pointerEvents="none");const btn=document.getElementById("msToggleBtn");btn&&(btn.classList.remove("ms-on"),btn.style.background="rgba(167,139,250,.06)",btn.style.borderColor="rgba(167,139,250,.4)",btn.textContent=L("☑️ Multi-Select","☑️ Multi-Select"));const clearCells=()=>{try{const root=document.getElementById("schedTbl")||document,nodes=root.querySelectorAll("td.cell-selected");root.classList&&root.classList.add("ms-clearing");for(let i=0;i<nodes.length;i++)nodes[i].classList.remove("cell-selected");root.classList&&root.classList.remove("ms-clearing")}catch(e){try{document.querySelectorAll(".cell-selected").forEach(td=>td.classList.remove("cell-selected"))}catch(x){}}bar&&(bar.style.pointerEvents="")};keys>12&&"function"==typeof requestAnimationFrame?requestAnimationFrame(()=>{requestAnimationFrame(clearCells)}):clearCells()}function _updateMultiSelectShiftButtons(){try{
  const host=document.getElementById("msShiftChips");
  if(!host)return;
  const cfg=("function"==typeof getShiftConfigSync?getShiftConfigSync():{})||{};
  const byCode={};
  (cfg.shifts||[]).forEach(s=>{if(s&&s.code)byCode[String(s.code).toUpperCase()]=s;});
  // Work shifts: prefer getActiveWorkShifts (includes customs A2/A3/B3…)
  let work=[];
  try{if(typeof getActiveWorkShifts==="function")work=getActiveWorkShifts()||[];}catch(e){}
  if(!work.length){
    // fallback standard actives
    ["D","N","G","A","B","C"].forEach(c=>{
      const s=byCode[c];
      if(!s||s.active!==false)work.push({code:c});
    });
  }
  // Status legends (respect active ticks when present in config)
  const STATUS=[
    {code:"O",lab:"O",bg:"#334155",fg:"#94a3b8"},
    {code:"L",lab:"L",bg:"#be123c",fg:"#fda4af"},
    {code:"C/O",lab:"CO",bg:"#713f12",fg:"#fde68a"},
    {code:"HLF",lab:"½",bg:"#f97316",fg:"#fff"},
    {code:"Ab",lab:"Ab",bg:"#7f1d1d",fg:"#fca5a5"},
    {code:"H",lab:"H",bg:"#ea580c",fg:"#fff"},
    {code:"OD",lab:"OD",bg:"#0d9488",fg:"#fff"},
    {code:"GP",lab:"GP",bg:"#7c3aed",fg:"#fff"}
  ];
  const statusActive=function(code){
    const u=String(code).toUpperCase();
    const s=byCode[u]||byCode[u==="C/O"?"CO":u];
    if(s&&s.active===false)return false;
    // if status legends toggle exists, respect it; else show
    return true;
  };
  const chips=[];
  work.forEach(function(s){
    const code=String(s.code||"").trim();
    if(!code)return;
    const cfgS = byCode[code.toUpperCase()] || s || {};
    let bg="#334155",fg="#fff";
    try{
      // Match schedule legend resolution: mpShiftStyle then raw manager colour
      const st=(typeof mpShiftStyle==="function"?mpShiftStyle(code):null)||{};
      bg = st.bg || cfgS.color || cfgS.bg || bg;
      fg = st.fg || cfgS.fg || cfgS.fontColor || fg;
    }catch(e){}
    const lab=code.length>3?code.slice(0,3):code;
    chips.push('<button type="button" class="ms-btn" data-shift="'+code.replace(/"/g,"&quot;")+'" style="background:'+bg+' !important;color:'+fg+' !important;font-weight:800" onclick="applyMultiShift(\''+code.replace(/'/g,"\\'")+'\')">'+lab+'</button>');
  });
  STATUS.forEach(function(item){
    if(!statusActive(item.code))return;
    if(work.some(w=>String(w.code).toUpperCase()===String(item.code).toUpperCase()))return;
    let bg=item.bg, fg=item.fg;
    try{
      const st=(typeof mpShiftStyle==="function"?mpShiftStyle(item.code):null)||{};
      const cfgS=byCode[String(item.code).toUpperCase()]||byCode[(item.code==="C/O"?"CO":"")]||{};
      bg = st.bg || cfgS.color || cfgS.bg || bg;
      fg = st.fg || cfgS.fg || cfgS.fontColor || fg;
    }catch(e){}
    chips.push('<button type="button" class="ms-btn" data-shift="'+item.code+'" style="background:'+bg+' !important;color:'+fg+' !important;font-weight:800;font-size:'+(item.lab.length>2?"10px":"inherit")+'" onclick="applyMultiShift(\''+item.code+'\')">'+item.lab+'</button>');
  });
  host.innerHTML=chips.join("");
  try{if(typeof _forceShiftBadgeColors==="function")_forceShiftBadgeColors();}catch(_lc){}
}catch(e){console.warn("[ms shift filter]",e)}}function toggleSelectMode(){if(!canEditSchedule())return void toast(L("❌ अनुसूची संपादन की अनुमति नहीं है","❌ No schedule edit permission"));if(_msActive)return void clearMultiSelect();_msActive=!0,window._msActive=!0;const btn=document.getElementById("msToggleBtn");btn&&(btn.classList.add("ms-on"),btn.style.background="rgba(167,139,250,.35)",btn.style.borderColor="#a78bfa",btn.textContent=L("✕ Cancel Select","✕ Cancel Select")),toast(L('☑️ चयन मोड चालू — सेल टैप करें, फिर शिफ्ट चुनें','☑️ Select Mode ON — tap cells, then choose shift')),_updateMultiSelectShiftButtons(),_msAttachEvents()}function applyMultiShift(shiftVal){canEditSchedule()?_msSelected.size&&("L"!==shiftVal?_msCommit(shiftVal,null):_msBulkLeaveReason(shiftVal)):toast(L("❌ अनुसूची संपादन की अनुमति नहीं है","❌ No schedule edit permission"))}async function _msBulkLeaveReason(shiftVal){try{if(typeof prefetchLeaveQuotaForChips==="function")await prefetchLeaveQuotaForChips()}catch(e){}try{window._msLeaveSnapshot=[...(_msSelected||[])];}catch(e){window._msLeaveSnapshot=[];}const count=(window._msLeaveSnapshot&&window._msLeaveSnapshot.length)||_msSelected.size;openModal(`<div class="modal-handle"></div>\n    <div class="modal-title">🌴 Leave का कारण</div>\n    <div style="text-align:center;padding:4px 0 12px;font-size:13px;color:var(--muted2)">${count} ${L("दिनों के लिए Leave mark होगी","day(s) will be marked as Leave")}</div>\n    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px" id="blrChips">\n      ${((typeof getManagerLeaveTypeLabels==="function"?getManagerLeaveTypeLabels():["Casual Leave (CL)","Sick Leave (SL)","Emergency Leave","Earned Leave (EL)","Personal Work","Family Function","Medical","Bereavement"])).map(r=>`<button type="button" onclick="selectBLRChip(this,'${r}')"\n        style="padding:7px 12px;border-radius:20px;border:1.5px solid var(--border2);\n        background:var(--card);color:var(--muted2);font-size:12px;font-weight:700;\n        cursor:pointer;font-family:inherit;white-space:nowrap">${r}</button>`).join("")}\n    </div>\n    <div class="field" style="margin-bottom:4px">\n      <label for="lv_reason" style="color:var(--text)">${L("कारण * (अनिवार्य)","Reason * (required)")}</label>\n      <textarea id="blrText" rows="2"\n        style="width:100%;padding:10px;background:var(--card);border:2px solid rgba(244,63,94,.3);\n        border-radius:10px;color:var(--text);font-size:14px;font-family:inherit;resize:none;outline:none"\n        placeholder="${L("Leave का कारण लिखें...","Write leave reason...")}"\n        oninput="this.style.borderColor=this.value.trim()?'var(--border2)':'rgba(244,63,94,.3)'"></textarea>\n    </div>\n    <div class="field" style="margin-bottom:4px">\n      <label style="color:var(--muted2);font-size:12px">📎 Document / Photo (Optional)</label>\n      <div id="blrImgPreview" style="margin-bottom:6px"></div>\n      <div style="display:flex;gap:6px">\n        <button type="button" onclick="document.getElementById('blrCamInput').click()"\n          style="flex:1;padding:10px;border:1.5px dashed var(--border2);border-radius:10px;\n          background:transparent;color:var(--muted2);font-size:12px;font-weight:700;cursor:pointer;font-family:inherit">\n          📸 Camera\n        </button>\n        <button type="button" onclick="document.getElementById('blrFileInput').click()"\n          style="flex:1;padding:10px;border:1.5px dashed var(--border2);border-radius:10px;\n          background:transparent;color:var(--muted2);font-size:12px;font-weight:700;cursor:pointer;font-family:inherit">\n          🖼️ Gallery/File\n        </button>\n      </div>\n      <input type="file" id="blrCamInput" accept="image/*" capture="environment" style="display:none" onchange="previewLeaveImg(this,'blrImgPreview')">\n      <input type="file" id="blrFileInput" accept="image/*,.pdf" style="display:none" onchange="previewLeaveImg(this,'blrImgPreview')">\n    </div>\n    <button class="submit-btn" style="margin-top:10px" onclick="confirmBulkLeave()">✅ ${L("Leave Mark करें","Mark Leave")} (${count} ${L("दिन","days")})</button>\n    <button class="cancel-btn" onclick="closeModal()">${L("रद्द करें","Cancel")}</button>`)}function selectBLRChip(btn,reason){document.querySelectorAll("#blrChips button").forEach(b=>{b.style.background="var(--card)",b.style.color="var(--muted2)",b.style.borderColor="var(--border2)"}),btn.style.background="rgba(244,63,94,.12)",btn.style.color="var(--lv)",btn.style.borderColor="var(--lv)";const ta=document.getElementById("blrText");ta&&(ta.value=reason,ta.style.borderColor="var(--border2)")}function confirmBulkLeave(){const reason=(document.getElementById("blrText")||{}).value?.trim();if(!reason){const ta=document.getElementById("blrText");return ta&&(ta.style.borderColor="var(--lv)",ta.focus()),void toast(L("⚠️ कारण लिखना अनिवार्य है","⚠️ Reason is required"))}const attachment=_leaveImgBase64||null;_leaveImgBase64=null;try{if((!_msSelected||!_msSelected.size)&&window._msLeaveSnapshot&&window._msLeaveSnapshot.length){window._msLeaveSnapshot.forEach(k=>{try{_msSelected.add(k)}catch(e){}});}}catch(e){}closeModal();_msCommit("L",reason,attachment)}function _msCommit(shiftVal,leaveReason,attachment){if(!canEditSchedule())return toast(L("❌ अनुसूची संपादन की अनुमति नहीं है","❌ No schedule edit permission")),void clearMultiSelect();try{if(typeof _mpEmpEditableById==="function"&&_msSelected&&_msSelected.size){var _keep=new Set();_msSelected.forEach(function(k){var id=String(k).split("|")[0];if(_mpEmpEditableById(id))_keep.add(k);});_msSelected=_keep;if(!_msSelected.size)return toast(L("❌ Parent team view-only — edit अधिकार नहीं","❌ Parent team view-only — no edit rights")),void clearMultiSelect();}}catch(_fe){}
try{if(typeof beginSchedUndoBatch==="function")beginSchedUndoBatch();if(typeof pushSchedUndoSnapshot==="function")pushSchedUndoSnapshot()}catch(e){}
let cells=[...(_msSelected||[])];
if(!cells.length&&window._msLeaveSnapshot&&window._msLeaveSnapshot.length)cells=[...window._msLeaveSnapshot];
window._msLeaveSnapshot=null;
let applied=0;
const emps=(typeof getEmps==="function"?getEmps():[])||[];
const findEmp=function(id){const s=String(id||"");return emps.find(e=>e&&(String(e.id)===s||String(e.empId||"")===s||String(e.empCode||"")===s))};
window._msBulkCommit=true;
try{
for(const key of cells){
  const parts=String(key).split("|");
  const empId=parts[0],date=parts[1];
  if(!empId||!date)continue;
  const emp=findEmp(empId);
  if(!emp){console.warn("[msCommit] Employee record unavailable");continue}
  const resolvedId=emp.id||empId;
  const origSh=(typeof getShift==="function"?getShift(emp,date):"")||"";
  try{
    if(typeof stageSingleShiftChange==="function")stageSingleShiftChange(resolvedId,emp.name,date,origSh,shiftVal,shiftVal==="L"&&leaveReason?{leaveType:"Admin Marked",reason:leaveReason,...(attachment&&applied===0?{attachment}: {})}:null);
    applied++;
  }catch(err){console.warn("[msCommit] stage",err)}

}
}finally{window._msBulkCommit=false}
try{clearMultiSelect()}catch(e){}
try{if(typeof endSchedUndoBatch==="function")endSchedUndoBatch()}catch(e){}
const label=(typeof cellDisp==="function"?cellDisp(shiftVal):shiftVal)||shiftVal;
toast(L("✅ ","✅ ")+applied+L(" cells में "," cells set to ")+" "+label);
if(applied>0&&typeof _updateSaveBar==="function")try{_updateSaveBar()}catch(e){}
}function _msAttachEvents(){const tbl=document.getElementById("schedTbl");tbl&&!tbl._msEventsAttached&&(tbl._msEventsAttached=!0,tbl.addEventListener("touchstart",_msOnTouchStart,{passive:!0}),tbl.addEventListener("touchmove",_msOnTouchMove,{passive:!1}),tbl.addEventListener("touchend",_msOnTouchEnd,{passive:!0}),tbl.addEventListener("mousedown",_msOnMouseDown),tbl.addEventListener("mousemove",_msOnMouseMove),tbl.addEventListener("mouseup",_msOnMouseUp),tbl.addEventListener("mouseleave",_msOnMouseUp),tbl.addEventListener("click",_msOnClick,!0))}let _msDragMouseActive=!1,_msDragStartX=0,_msDragStartY=0,_msDragStartTd=null,_msDragOccurred=!1;const _MS_DRAG_THRESHOLD=6;function _msOnMouseDown(e){if(0!==e.button)return;const td=e.target.closest("td[data-empid]");if(td&&(typeof canEditSchedule==="function"?canEditSchedule():isAdminOrMgr())){if(_msActive)return _msDragMouseActive=!0,_msDragOccurred=!1,_msDragStartX=e.clientX,_msDragStartY=e.clientY,_msDragStartTd=td,_msToggleCell(td,td.dataset.empid,td.dataset.date),void e.preventDefault();_msDragStartX=e.clientX,_msDragStartY=e.clientY,_msDragStartTd=td,_msDragOccurred=!1,_msDragMouseActive=!1}}function _msOnMouseMove(e){if(!_msDragStartTd)return;if(_msActive&&_msDragMouseActive){const td=e.target.closest("td[data-empid]");if(td){const key=td.dataset.empid+"|"+td.dataset.date;_msSelected.has(key)||_msToggleCell(td,td.dataset.empid,td.dataset.date)}return}if(_msDragMouseActive)return;const dx=Math.abs(e.clientX-_msDragStartX),dy=Math.abs(e.clientY-_msDragStartY);if(dx<_MS_DRAG_THRESHOLD&&dy<_MS_DRAG_THRESHOLD)return;if(!(typeof canEditSchedule==="function"?canEditSchedule():isAdminOrMgr()))return;_msDragOccurred=!0,_msDragMouseActive=!0,_msActive=!0,window._msActive=!0,_msSelected.clear();const btn=document.getElementById("msToggleBtn");btn&&(btn.style.background="rgba(167,139,250,.25)",btn.style.borderColor="#a78bfa",btn.textContent="✕ Cancel Select"),_msToggleCell(_msDragStartTd,_msDragStartTd.dataset.empid,_msDragStartTd.dataset.date);const cur=e.target.closest("td[data-empid]");if(cur&&cur!==_msDragStartTd){const key=cur.dataset.empid+"|"+cur.dataset.date;_msSelected.has(key)||_msToggleCell(cur,cur.dataset.empid,cur.dataset.date)}e.preventDefault()}function _msOnMouseUp(e){_msDragMouseActive=!1,_msDragStartTd=null,_msActive&&0===_msSelected.size&&(_msActive=!1,window._msActive=!1)}function _msOnClick(e){_msDragOccurred&&(_msDragOccurred=!1,e.stopImmediatePropagation(),e.preventDefault())}function _schedEcolWidth(){try{const w=window.innerWidth||360;return w<360?90:w<=640?104:w<=900?128:Math.min(260,Math.max(176,Math.round(w*.16)))}catch(e){return 86}}function _schedIsMobile(){return (window.innerWidth||360)<=768}function _schedBackDays(){return !_schedIsMobile()&&_schedExtendedDesktop?5:0}function _schedAheadDays(){return !_schedIsMobile()&&_schedExtendedDesktop?30:6}function _schedDayCount(){try{return _schedBackDays()+1+_schedAheadDays()}catch(e){return 21}}function _schedDefaultOff(){return -_schedBackDays()||0}function moveW(n){if(_customRangeActive&&_customDateFrom&&_customDateTo)return;const _d1=new Date(TODAY_STR+"T00:00:00");_d1.setFullYear(_d1.getFullYear()-1);const _d2=new Date(TODAY_STR+"T00:00:00");_d2.setFullYear(_d2.getFullYear()+1);const SCHED_MIN=_d1.toISOString().split("T")[0],SCHED_MAX=_d2.toISOString().split("T")[0],proposed=schedOff+n,firstDay=addDays(TODAY_STR,proposed),_span=("function"==typeof _schedDayCount?_schedDayCount():21)-1;if(!(addDays(TODAY_STR,proposed+_span)<SCHED_MIN||firstDay>SCHED_MAX)){if(firstDay<SCHED_MIN){const minDate=new Date(SCHED_MIN+"T00:00:00"),todayDate=new Date(TODAY_STR+"T00:00:00");schedOff=Math.ceil((minDate-todayDate)/864e5)}else schedOff=proposed;renderSchedule()}}function setSchedSec(s,el){const code=String(s||"ALL");if("ALL"===code||code.startsWith("CAT:"))schedSec=code,schedSubMulti=[];else if(code.startsWith("SEC:")||code.startsWith("MC:")||code.startsWith("RESP:")||code.startsWith("DESIG:")||code.startsWith("EMP:")){const prefix=code.startsWith("SEC:")?"SEC:":code.startsWith("MC:")?"MC:":code.startsWith("RESP:")?"RESP:":code.startsWith("DESIG:")?"DESIG:":"EMP:";schedSec="SEC:"===prefix?"CAT:section":"MC:"===prefix?"CAT:machine":"RESP:"===prefix?"CAT:responsibility":"DESIG:"===prefix?"CAT:designation":"CAT:name",schedSubMulti=(schedSubMulti||[]).filter(x=>String(x).startsWith(prefix));const idx=schedSubMulti.indexOf(code);idx>=0?schedSubMulti.splice(idx,1):schedSubMulti.push(code)}else schedSec=code,schedSubMulti=[];_renderSchedFilterChips(schedSec),renderSchedule(),setTimeout(syncStickyTop,80)}function renderScheduleLegend(emps,dates){const el=document.getElementById("schedLegend");if(!el)return;const cfg=getShiftConfigSync();let cfgShifts=cfg.shifts&&cfg.shifts.length?cfg.shifts.filter(function(s){return !s||s.active!==false;}).slice():[{code:"D",label:"Day Shift",start:"07:00",end:"19:00",active:!0},{code:"N",label:"Night Shift",start:"19:00",end:"07:00",active:!0},{code:"G",label:"General Shift",start:"08:00",end:"20:00",active:!0},{code:"A",label:"A Shift",active:!1},{code:"B",label:"B Shift",active:!1},{code:"C",label:"C Shift",active:!1}];cfgShifts=cfgShifts.filter(s=>!(!s||!s.code)&&!1!==s.active);const roster=emps||getSchedFilteredEmps().filter(e=>"resigned"!==e.status);let dateList=dates;if(!dateList||!dateList.length)if(_customRangeActive&&_customDateFrom&&_customDateTo){dateList=[];const d=new Date(_customDateFrom),e=new Date(_customDateTo);let cur=new Date(d);for(;cur<=e;)dateList.push(cur.toISOString().split("T")[0]),cur.setDate(cur.getDate()+1)}else dateList=Array.from({length:_schedDayCount()},(_,i)=>addDays(TODAY_STR,schedOff+i));const used=new Set;roster.forEach(emp=>{dateList.forEach(d=>{let sh=getShift(emp,d);"CO"===sh&&(sh="C/O"),sh&&used.add(String(sh))})});let html="";
/* v3.1.8 force G from config into cfgShifts before legend HTML */
try{
  var _allSh=(cfg&&cfg.shifts)||[];
  var _gLive=_allSh.find(function(s){return s&&String(s.code||"").toUpperCase()==="G";});
  var _gObj=_gLive
    ? {code:"G",label:(_gLive.label&&String(_gLive.label).trim())||"General Shift",start:_gLive.start||_gLive.startTime||_gLive.from||"08:00",end:_gLive.end||_gLive.endTime||_gLive.to||"20:00",active:!1!==_gLive.active}
    : {code:"G",label:"General Shift",start:"08:00",end:"20:00",active:!0};
  var _gi=cfgShifts.findIndex(function(s){return s&&String(s.code||"").toUpperCase()==="G";});
  if(_gi>=0) cfgShifts[_gi]=Object.assign({},cfgShifts[_gi],_gObj);
  else if(used.has("G")||used.has("g")||!0===_gObj.active) cfgShifts.push(_gObj);
}catch(_ge){}
cfgShifts.forEach(s=>{const code="function"==typeof normalizeShiftCode?normalizeShiftCode(s.code,s.label):String(s.code||"").toUpperCase(),codeU=String(code||"").toUpperCase();if(s&&s.active===false)return;if(used.size&&!used.has(codeU)&&!used.has(code)&&!used.has(s.code)&&!used.has(String(s.code||"").toUpperCase())&&s.active!==true&&!["D","N","A","B","C","G"].includes(codeU))return;const _st=s.start||s.startTime||s.from||"",_en=s.end||s.endTime||s.to||"",time=(_st&&_en)?` ${_st}–${_en}`:(String(code||"").toUpperCase()==="G"?" 08:00–20:00":""),label=(s.label&&String(s.label).trim())||(String(code||"").toUpperCase()==="G"?"General Shift":code);const _legSt=(typeof mpShiftStyle==="function"?mpShiftStyle(code):null)||{};
const _legBg=_legSt.bg||(s.color||s.bg)||"";
const _legFg=_legSt.fg||s.fg||s.fontColor||"#fff";
const _legStyle=_legBg?(`background:${_legBg} !important;color:${_legFg} !important;border-color:transparent`):"";
html+=`<div class="leg"><span class="shc ${cellClass(code)}" data-no-i18n="1" style="${_legStyle}">${cellDisp(code)}</span> ${escHtml(label)}<small class="legend-duration">${escHtml(time.trim())}</small></div>`});const _enLeg="undefined"!=typeof _lang&&"hi"!==_lang,_Lleg=(hi,en)=>"function"==typeof L?L(hi,en):_enLeg?en:hi;const _shownLeg=new Set();cfgShifts.forEach(s=>{const c=String(s&&s.code||"").toUpperCase();if(c)_shownLeg.add(c);if(c==="C/O")_shownLeg.add("CO");});[{code:"O",label:_Lleg("छुट्टी","Weekly Off"),cls:"O"},{code:"L",label:_Lleg("लीव","Leave"),cls:"L"},{code:"C/O",label:"C-Off",cls:"CO",alt:["CO"]},{code:"HLF",label:_Lleg("आधा दिन","Half Day"),cls:"HLF"},{code:"Ab",label:_Lleg("अनुपस्थित","Absent"),cls:"Ab"},{code:"H",label:_Lleg("हॉलिडे","Holiday"),cls:"H"},{code:"OD",label:_Lleg("अन्य विभाग","Other Dept"),cls:"OD"}].forEach(item=>{if(_shownLeg.has(String(item.code).toUpperCase())||(item.alt||[]).some(a=>_shownLeg.has(String(a).toUpperCase())))return;if(!used.has(item.code)&&!(item.alt||[]).some(a=>used.has(a)))return;const disp="C/O"===item.code?"CO":"HLF"===item.code?"½":item.code;const _stSt=(typeof mpShiftStyle==="function"?mpShiftStyle(item.code):null)||{};const _stBg=_stSt.bg||"";const _stFg=_stSt.fg||"#fff";const _stStyle=_stBg?(`background:${_stBg} !important;color:${_stFg} !important;border-color:transparent`):"";html+=`<div class="leg"><span class="shc ${item.cls}" style="${_stStyle}">${disp}</span>${escHtml(item.label)}</div>`}),el.innerHTML=html}function _woffRank(emp){try{const w=String(emp&&emp.woff||"").toUpperCase().slice(0,3);if("undefined"!=typeof WOFF_DOW&&void 0!==WOFF_DOW[w])return WOFF_DOW[w];const map={SUN:0,MON:1,TUE:2,WED:3,THU:4,FRI:5,SAT:6};return void 0!==map[w]?map[w]:99}catch(e){return 99}}function _sortByName(a,b){return String(a.name||"").localeCompare(String(b.name||""),void 0,{sensitivity:"base"})}function _sortSecRespWoffName(a,b){const ra=String(("function"==typeof getEmpResp?getEmpResp(a):"")||a.resp||a.responsibility||"").toLowerCase(),rb=String(("function"==typeof getEmpResp?getEmpResp(b):"")||b.resp||b.responsibility||"").toLowerCase();if(ra!==rb)return ra.localeCompare(rb);const wa=_woffRank(a),wb=_woffRank(b);return wa!==wb?wa-wb:_sortByName(a,b)}function _sortWoffThenName(a,b){const wa=_woffRank(a),wb=_woffRank(b);return wa!==wb?wa-wb:_sortByName(a,b)}function _schedGroupMode(){const s=String(schedSec||"ALL");return"ALL"===s||"CAT:section"===s||s.startsWith("SEC:")?"section":"CAT:machine"===s||s.startsWith("MC:")?"machine":"CAT:responsibility"===s||s.startsWith("RESP:")?"responsibility":"CAT:designation"===s||s.startsWith("DESIG:")?"designation":"CAT:name"===s||s.startsWith("EMP:")?"section":"section"}function _buildSchedDisplayGroups(allEmps){const mode=_schedGroupMode(),colors=["#f97316","#38bdf8","#a855f7","#16a34a","#db2777","#0891b2","#eab308","#6366f1","#14b8a6","#f43f5e"],icon={section:"🏭",machine:"⚙️",responsibility:"🎯",designation:"💼"}[mode]||"📋",modeLabel=(_lang,{section:L("विभाग","DEPARTMENT"),machine:L("मशीन","MACHINE"),responsibility:L("ज़िम्मेदारी","RESPONSIBILITY"),designation:L("पदनाम","DESIGNATION")}[mode]||mode.toUpperCase()),valMap=new Map;(allEmps||[]).forEach(e=>{const v=_empGroupKey(e,mode);if(!v)return;const k=_normLabelKey(v);valMap.set(k,_preferLabel(valMap.get(k),_empGroupLabel(e,mode)||v))});let vals=Array.from(valMap.values()).sort((a,b)=>a.localeCompare(b,"en",{sensitivity:"base"}));const s=String(schedSec||""),multi=Array.isArray(schedSubMulti)?schedSubMulti.filter(Boolean):[];if(multi.length){const want=new Set;multi.forEach(code=>{const c=String(code);c.startsWith("SEC:")?want.add(_normLabelKey(c.slice(4))):c.startsWith("MC:")?want.add(_normLabelKey(c.slice(3))):c.startsWith("RESP:")?want.add(_normLabelKey(c.slice(5))):c.startsWith("DESIG:")&&want.add(_normLabelKey(c.slice(6)))}),vals=vals.filter(v=>want.has(_normLabelKey(v))||want.has(_normSecKey(v)))}else{if(s.startsWith("SEC:")){const nl=_normLabelKey(s.slice(4));vals=vals.filter(v=>_normLabelKey(v)===nl||_normSecKey(v)===_normSecKey(s.slice(4)))}if(s.startsWith("MC:")){const nl=_normLabelKey(s.slice(3));vals=vals.filter(v=>_normLabelKey(v)===nl||_normSecKey(v)===_normSecKey(s.slice(3)))}if(s.startsWith("RESP:")){const nl=_normLabelKey(s.slice(5));vals=vals.filter(v=>_normLabelKey(v)===nl)}if(s.startsWith("DESIG:")){const nl=_normLabelKey(s.slice(6));vals=vals.filter(v=>_normLabelKey(v)===nl)}}const groups=[];vals.length?vals.forEach((val,i)=>{groups.push({key:mode+"_"+i,name:String(val),label:icon+" "+String(val).toUpperCase()+" — "+modeLabel,color:colors[i%colors.length],filter:e=>{const k=_empGroupKey(e,mode);return("section"===mode||"machine"===mode)&&(k===val||_normSecKey(k)===_normSecKey(val))||_normLabelKey(k)===_normLabelKey(val)},sort:"section"===mode?_sortSecRespWoffName:_sortWoffThenName})}):groups.push({key:"all",name:L("टीम","Team"),label:icon+" "+L("टीम","TEAM")+" — "+modeLabel,color:"#94a3b8",filter:e=>!0,sort:"section"===mode?_sortSecRespWoffName:_sortWoffThenName});const inAny=new Set;return groups.forEach(g=>{(allEmps||[]).filter(g.filter).forEach(e=>inAny.add(e.id))}),(allEmps||[]).filter(e=>!inAny.has(e.id)).length&&groups.push({key:"dyn_none",name:L("अवर्गीकृत / अन्य","Unassigned / Other"),label:"👤 "+L("अवर्गीकृत / अन्य","Unassigned / Other"),color:"#64748b",filter:e=>!inAny.has(e.id),sort:"section"===mode?_sortSecRespWoffName:_sortWoffThenName}),groups}function _alignSchedColumns(){
  const table=document.getElementById('schedTbl');
  const wrap=document.getElementById('schedWrap');
  if(!table?.tHead || !wrap)return;
  const months=Array.from(table.tHead.querySelectorAll('th[colspan]'));
  const days=months.reduce((n,month)=>n+month.colSpan,0);
  if(!days)return;
  const employeeWidth=_schedEcolWidth();
  const hoursWidth=table.tHead.querySelector('.sched-hrs-th')?54:0;
  const dayMinimum=window.innerWidth>=901?34:42;
  // Reserve room for single-line month labels, including one-day month groups.
  const monthWidths=months.map(month=>Math.max(76,month.colSpan*dayMinimum));
  const minimum=employeeWidth+hoursWidth+monthWidths.reduce((sum,width)=>sum+width,0);
  const extra=Math.max(0,wrap.clientWidth-minimum);
  const widths=[employeeWidth];
  let day=0;
  months.forEach((month,index)=>{
    for(let i=0;i<month.colSpan;i++,day++){
      // Differences between integer boundaries distribute the spare pixels exactly once.
      const boundary=n=>Math.round(n*monthWidths[index]/month.colSpan);
      const surplus=n=>Math.round(n*extra/days);
      widths.push(boundary(i+1)-boundary(i)+surplus(day+1)-surplus(day));
    }
  });
  if(hoursWidth)widths.push(hoursWidth);
  table.classList.toggle('mp-single-month-week',days<=7 && months.length===1);
  let group=table.querySelector('colgroup');
  if(!group){group=document.createElement('colgroup');table.prepend(group);}
  group.innerHTML=widths.map(width=>'<col style="width:'+width+'px">').join('');
  table.style.width=widths.reduce((sum,width)=>sum+width,0)+'px';
  syncScheduleScrollCue();
  if(!wrap._schedWidthObserver && typeof ResizeObserver==='function'){
    let previous=wrap.clientWidth;
    wrap._schedWidthObserver=new ResizeObserver(()=>{
      if(wrap.clientWidth===previous)return;
      previous=wrap.clientWidth;
      _alignSchedColumns();
    });
    wrap._schedWidthObserver.observe(wrap);
  }
}
function scheduleEmployeeCode(employee) {
  const code = String(employee.empId || '').trim();
  return code === employee.id && /^[-][A-Za-z0-9_-]{19}$/.test(code) ? '' : code;
}
function scheduleRosterGroupLabel(group) {
  const name=escHtml(group.name||group.label||'');
  return `<button type="button" class="sec-row-lbl sched-group-label" data-no-i18n="1" title="${name}" onclick="showScheduleGroupName(this)">${name}</button>`;
}
function showScheduleGroupName(button) {
  const name=escHtml(button.textContent||'');
  const close=escHtml(L('बंद करें','Close'));
  const heading=escHtml(L('समूह का नाम','Group name'));
  openModal(`<div class="modal-title">${heading}</div><p class="sched-group-full-name" data-no-i18n="1">${name}</p><button type="button" class="sched-admin-btn" onclick="closeModal()">${close}</button>`);
}
let _scheduleMobileHours=false;
function _scheduleHoursConfigured() {
  return typeof mpIsTimeLegendEnabled==='function' && mpIsTimeLegendEnabled();
}
function scheduleHoursVisible() {
  return _scheduleHoursConfigured() && (!_schedIsMobile()||_scheduleMobileHours);
}
function _syncScheduleHoursToggle() {
  const button=document.getElementById('schedHoursToggle');
  const wrap=document.getElementById('schedWrap');
  if(!button||!wrap) return;
  button.hidden=!_schedIsMobile()||!_scheduleHoursConfigured();
  button.textContent=L('घंटे','Hours');
  button.setAttribute('aria-pressed',String(!button.hidden&&scheduleHoursVisible()));
  button.title=L('काम के घंटे दिखाएँ या छिपाएँ','Show or hide work hours');
}
function toggleScheduleHours() {
  if(!_schedIsMobile()||!_scheduleHoursConfigured()) return;
  _scheduleMobileHours=!_scheduleMobileHours;
  renderSchedule();
}
function syncScheduleScrollCue() {
  const wrap=document.getElementById('schedWrap');
  const cue=document.getElementById('schedScrollCue');
  if(!wrap||!cue||!wrap.clientWidth) return;
  const width=wrap.clientWidth+'px';
  if(wrap.style.getPropertyValue('--sched-visible-width')!==width) wrap.style.setProperty('--sched-visible-width',width);
  cue.hidden=wrap.scrollWidth<=wrap.clientWidth+1;
  cue.textContent=L('↔ और तारीखें देखने के लिए स्वाइप या स्क्रॉल करें','↔ Swipe or scroll for more dates');
  if(cue.hidden) wrap.removeAttribute('aria-describedby');
  else wrap.setAttribute('aria-describedby','schedScrollCue');
}
function toggleScheduleWideRange(){
  if(_schedIsMobile() || !_schedExtendedDesktop && _customRangeActive) return;
  _schedExtendedDesktop=!_schedExtendedDesktop;
  _clearScheduleRange();
  renderSchedule();
}
function setScheduleQuickFilter(field,value){
  if(field!=='section' && field!=='machine') return;
  if(field==='machine' && !canEditSchedule()) return;
  if(!value){ setSchedSec('ALL'); return; }
  if(!_teamFieldValues(field).includes(value)) return;
  // Match the existing single-selection and grouping semantics.
  schedSubMulti=[];
  setSchedSec((field==='section'?'SEC:':'MC:')+value);
}
function toggleSchedulePremiumFilters(){
  const button=document.getElementById('mpSchedFiltersToggle');
  if(!button) return;
  button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true'));
  setTimeout(syncStickyTop,0);
}
function _syncScheduleQuickFilters(){
  const moreFilters=document.getElementById('mpSchedFiltersToggle');
  if(moreFilters) moreFilters.textContent=L('अन्य फ़िल्टर','Filters');
  const fields=[
    ['section','mpSchedDepartment','mpSchedDepartmentLabel','विभाग','Department','सभी विभाग','All departments','SEC:'],
    ['machine','mpSchedMachine','mpSchedMachineLabel','मशीन','Machine','सभी मशीनें','All machines','MC:']
  ];
  const machine=document.getElementById('mpSchedMachineField');
  if(machine) machine.hidden=!canEditSchedule();
  for(const [field,id,label,hi,en,allHi,allEn,prefix] of fields){
    const select=document.getElementById(id);
    if(!select) continue;
    document.getElementById(label).textContent=L(hi,en);
    const selected=schedSubMulti.length===1?schedSubMulti[0]:schedSubMulti.length?'':schedSec;
    const value=String(selected).startsWith(prefix)?String(selected).slice(prefix.length):'';
    const options=(field==='machine' && !canEditSchedule())?[]:_teamFieldValues(field);
    const labelAll=L(allHi,allEn);
    const signature=JSON.stringify([labelAll,options]);
    if(select.dataset.optionSignature!==signature){
      select.replaceChildren(new Option(labelAll,''),...options.map(x=>new Option(x,x)));
      select.dataset.optionSignature=signature;
    }
    select.value=options.includes(value)?value:'';
  }
}
function _syncSchedulePremiumLabels(){
  const title=document.getElementById('mpSchedTitle');
  if(title) title.textContent=L('शेड्यूल','Schedule');
  const plant=document.getElementById('mpSchedPlant');
  if(plant){
    const activeCompany=document.querySelector('#companySwitchSel option:checked');
    const display=isAdmin() ? (activeCompany?.value!=='ALL' ? (activeCompany?.textContent||'').replace(/^🏢\s*|\s*\(\d+\)$/gu,'') : '') : (SESSION.companyName||SESSION.company||'');
    plant.textContent=typeof display==='string'?display.trim():'';
    plant.hidden=!plant.textContent;
  }
  const expanded=document.getElementById('mpSchedWideRange');
  if(expanded){
    expanded.textContent=_schedExtendedDesktop?L('सप्ताह','Week'):L('36 दिन','36 days');
    expanded.setAttribute('aria-pressed',String(_schedExtendedDesktop));
    expanded.hidden=_customRangeActive;
  }
  const builder=document.getElementById('mpSchedBuildDesktop');
  if(builder){
    builder.textContent=L('शेड्यूल बनाएं','Auto Create Schedule');
    builder.hidden=!(isAdmin() || String(SESSION.role||'').toLowerCase()==='manager' && isMgr());
  }
}
function _syncScheduleDailyLayout(){
  _syncSchedulePremiumLabels();
  _syncScheduleQuickFilters();
  if(_customRangeActive && _scheduleRangeOwner && !_ownsScheduleRange()) _clearScheduleRange();
  const narrow=_schedIsMobile();
  const prior=_syncScheduleDailyLayout.narrow;
  if(narrow!==prior){
    if(typeof prior==='boolean' && !_customRangeActive && schedOff===(prior||!_schedExtendedDesktop?0:-5)) schedOff=_schedDefaultOff();
    const toggle=document.getElementById('schedDailyToolsToggle');
    if(toggle) toggle.setAttribute('aria-expanded','false');
  }
  _syncScheduleDailyLayout.narrow=narrow;
  const toggle=document.getElementById('schedDailyToolsToggle');
  if(toggle) toggle.textContent=L('शेड्यूल टूल','Schedule tools');
  const key=document.getElementById('schedShiftKeyLabel');
  if(key) key.textContent=L('शिफ्ट संकेत','Shift key');
  _syncScheduleHoursToggle();
}
function toggleScheduleDailyTools(){
  const toggle=document.getElementById('schedDailyToolsToggle');
  if(!toggle) return;
  const expanded=toggle.getAttribute('aria-expanded')==='true';
  toggle.setAttribute('aria-expanded',String(!expanded));
  if(expanded && typeof closeSchedMoreMenu==='function') closeSchedMoreMenu();
  setTimeout(syncStickyTop,60);
}
function renderScheduleStaffingKey(hiddenRows, dates, machine, hasWarnings) {
  const panel = document.getElementById('schedStaffingKey');
  if (!panel) return;
  panel.hidden = !hasWarnings && !hiddenRows.length;
  if (panel.hidden) { panel.open=false; panel.replaceChildren(); return; }
  const summary=document.createElement('summary');
  summary.textContent=machine?L('चुनी मशीन की शिफ्ट गिनती','Selected machine shift counts'):L('रोस्टर शिफ्ट गिनती','Roster shift counts');
  const note=document.createElement('p');
  note.textContent=L('⚠ न्यूनतम से कम · ? खाली सेल जाँचें · 0 · योजना नहीं बनी। मशीन कवरेज में मशीन के हिसाब से सहेजे गए न्यूनतम दिखते हैं।',
    '⚠ Below minimum · ? Review unfilled cells · 0 with a dot: Not planned. Machine coverage lists configured minimums by machine.');
  panel.replaceChildren(summary,note);
  if (!hiddenRows.length) return;
  const intro=document.createElement('p');
  intro.textContent=L('इन शिफ्टों में कोई सदस्य तय नहीं है; उनकी गिनती की पंक्तियाँ छिपी हैं।','These shifts have no assignments in this view, so their count rows are hidden.');
  const list=document.createElement('ul');
  const labels=[['short',L('न्यूनतम से कम','Below minimum')],['review',L('खाली सेल जाँचें','Review unfilled cells')],['unplanned',L('योजना नहीं बनी','Not planned')]];
  for (const row of hiddenRows) {
    const item=document.createElement('li');
    const counts=labels.map(([state,label])=>[label,row.states.reduce((n,v)=>n+(v===state),0)]);
    const breakdown=counts.filter(([,count])=>count).map(([label,count])=>label+': '+count);
    item.textContent=row.label+' · '+L('न्यूनतम','Minimum')+' '+row.minimum+(breakdown.length?' · '+breakdown.join(' · '):'');
    list.append(item);
  }
  panel.append(intro,list);
}
// Opt-in timing verification, not a data fetch or a change to the rendered grid.
function _startupSchedulePainted(table,dates,dateCells,employees){
  if(!table||_cache.schedules===null||_cache.employees===null||!dates.length)return false;
  const headers=[...table.querySelectorAll('thead .sched-date-th[data-date-col]')];
  if(headers.length!==dates.length||!headers.every((th,i)=>th.dataset.dateCol===String(i)&&
      th.dataset.schedDate===dates[i]&&th.children.length>=2&&
      th.children[0].textContent.trim()===String(dateCells[i].day)&&
      th.children[1].textContent.trim()===String(dateCells[i].date)))return false;
  const expected=new Map();
  for(const e of employees)for(const d of dates){
    // A pending edit is not an authoritative initial roster comparison.
    if(_pendingShiftChanges[e.id+'__'+d])return false;
    const value=getShift(e,d);
    expected.set(e.id+'_'+d,String(cellDisp(value)||'').trim());
  }
  const cells=[...table.querySelectorAll('td[data-cellkey]')];
  if(cells.length!==expected.size)return false;
  for(const td of cells){
    const key=td.dataset.cellkey,badge=td.querySelector('.shc');
    if(!expected.has(key)||!badge||badge.textContent.trim()!==expected.get(key))return false;
    expected.delete(key);
  }
  return expected.size===0;
}
function renderSchedule(){_syncScheduleDailyLayout();/*v6033 colour lock*/try{if(typeof _forceShiftBadgeColors==='function')_forceShiftBadgeColors();}catch(_e){}try{if(typeof schedSec!=="undefined"&&(String(schedSec).startsWith("EMP:")||String(schedSec)==="CAT:name")){schedSec="ALL";try{schedSubMulti=[]}catch(e){}}}catch(_nf){}try{window._schedJoinSanitized||"function"!=typeof sanitizeSchedulesBeforeJoining||(window._schedJoinSanitized=!0,sanitizeSchedulesBeforeJoining({persist:!1}))}catch(e){}try{if(window.innerWidth<=640){let s=document.getElementById("mpMobileSchedLock");s||(s=document.createElement("style"),s.id="mpMobileSchedLock",document.head.appendChild(s)),s.textContent='\n        .sched-tbl { table-layout:fixed !important; }\n\n\n        .sched-tbl td { padding:2px 0 !important; box-sizing:border-box !important; }\n        .sched-tbl td.ecol, .sched-tbl th.ecol {\n          min-width:86px !important; max-width:96px !important; width:86px !important;\n          padding:4px 4px !important; box-sizing:border-box !important;\n        }\n        .sched-tbl td:not(.ecol), .sched-tbl th:not(.ecol) {\n          \n          padding:2px 0 !important; box-sizing:border-box !important;\n        }\n        .sched-tbl .shc, .sched-tbl span.shc, .sched-tbl .shc.shc-sm {\n          width:22px !important; height:20px !important; min-width:22px !important;\n          font-size:10px !important; border-radius:4px !important;\n          margin:0 auto !important; display:inline-flex !important;\n          align-items:center !important; justify-content:center !important;\n        }\n        #schedDateHdr, #schedMonthHdr { box-sizing:border-box !important; }\n        #schedDateHdr > div {\n          flex:none !important;\n          \n          padding:3px 0 !important; margin:0 !important;\n          box-sizing:border-box !important; overflow:hidden !important;\n        }\n        /* Today: same width — only inset highlight (no grow) */\n        #schedDateHdr > div[data-today-col="1"] {\n          \n          background:rgba(249,115,22,.35) !important;\n          border:none !important;\n          box-shadow:inset 0 0 0 2px #f97316 !important;\n          border-radius:4px !important;\n        }\n        .sched-tbl td.sched-today-col {\n          background:rgba(249,115,22,.18) !important;\n          box-shadow:inset 0 0 0 1.5px rgba(249,115,22,.75) !important;\n        }\n      '}}catch(e){}_renderSchedFilterChips(schedSec);const _d1=new Date(TODAY_STR+"T00:00:00");_d1.setFullYear(_d1.getFullYear()-1);const _d2=new Date(TODAY_STR+"T00:00:00");_d2.setFullYear(_d2.getFullYear()+1);const SCHED_MIN=_d1.toISOString().split("T")[0],SCHED_MAX=_d2.toISOString().split("T")[0];let dates;if(_customRangeActive&&_customDateFrom&&_customDateTo){const d=new Date(_customDateFrom),e=new Date(_customDateTo);dates=[];let cur=new Date(d);for(;cur<=e;)dates.push(cur.toISOString().split("T")[0]),cur.setDate(cur.getDate()+1)}else dates=Array.from({length:_schedDayCount()},(_,i)=>addDays(TODAY_STR,schedOff+i));const prevBtn=document.querySelector('.nav-btn[onclick="moveW(-7)"]'),nextBtn=document.querySelector('.nav-btn[onclick="moveW(7)"]');const fixedRange=Boolean(_customRangeActive&&_customDateFrom&&_customDateTo),firstYear=dates[0].slice(0,4),lastYear=dates[dates.length-1].slice(0,4);[[prevBtn,dates[0]<=SCHED_MIN],[nextBtn,dates[dates.length-1]>=SCHED_MAX]].forEach(([btn,limit])=>{if(btn){btn.disabled=fixedRange||limit;btn.style.opacity=btn.disabled?"0.4":"1"}});const clearRangeBtn=document.getElementById("resetRangeBtn");if(clearRangeBtn){const text=L("कस्टम तारीख सीमा हटाएँ","Clear custom range");clearRangeBtn.setAttribute("aria-label",text);clearRangeBtn.title=text;clearRangeBtn.textContent=L("हटाएँ","Clear");}document.getElementById("schedLbl").textContent=`${fmtShort(dates[0])}${firstYear!==lastYear?" "+firstYear:""} – ${fmtShort(dates[dates.length-1])} ${lastYear}`;const allEmps=getSchedFilteredEmps().filter(e=>e&&"resigned"!==e.status&&"left"!==e.status&&"left_team"!==e.status&&"removed"!==e.status);try{renderScheduleLegend(allEmps,dates)}catch(e){}try{_lastSchedDayCount=dates.length}catch(e){}const DISPLAY_ORDER=_buildSchedDisplayGroups(allEmps),_emptyFutureCols=new Set;try{dates.forEach((d,di)=>{if(d<=TODAY_STR)return;let any=!1;for(const emp of allEmps){const sh=getShift(emp,d);if(sh&&String(sh).trim()){any=!0;break}}any||_emptyFutureCols.add(di)})}catch(e){}const dateCellsHtml=dates.map(d=>{const dO=new Date(d),isT=d===TODAY_STR;return{isT:isT,bg:isT?"rgba(249,115,22,.18)":"var(--card2)",col:isT?"#ffffff":"#f8fafc",colSub:isT?"#ffedd5":"#cbd5e1",day:DAYS_EN[dO.getDay()],date:dO.getDate(),month:dO.getMonth(),year:dO.getFullYear()}});try{const _ext=document.getElementById("schedDateHdrWrap");_ext&&(_ext.style.display="none");const _stk=document.getElementById("schedHdrStack");_stk&&(_stk.style.display="none")}catch(e){}const _hrsColOn=scheduleHoursVisible(),_monthGroups=[];dateCellsHtml.forEach((c,i)=>{const key=c.year+"-"+c.month;_monthGroups.length&&_monthGroups[_monthGroups.length-1].key===key||_monthGroups.push({key:key,month:c.month,year:c.year,span:0}),_monthGroups[_monthGroups.length-1].span++});const MONTHS_SHORT_H=["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"],MONTH_COLORS_H=["#3b82f6","#8b5cf6","#10b981","#f59e0b","#ef4444","#06b6d4","#f97316","#84cc16","#ec4899","#14b8a6","#a855f7","#eab308"];const compactWeek=dates.length<=7&&_monthGroups.length===1;
const hoursLabel=L("कुल काम के घंटे","Total worked hours");
const hoursHeader=(rowspan='')=>`<th class="sched-hrs-th" scope="col"${rowspan} title="${hoursLabel}" aria-label="${hoursLabel}">
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false" style="display:block;margin:0 auto"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
</th>`;
// The month strip is hidden in compact weeks; its rowspan cell would be hidden too.
let thead=`<thead class="sched-thead-sticky">\n    <tr class="sched-month-row">\n      <th class="ecol sched-month-th" style="background:#0a1628"></th>\n      ${_monthGroups.map(g=>{const color=MONTH_COLORS_H[g.month%12],monthLabel=_lang==="hi"?new Intl.DateTimeFormat("hi-IN",{month:"short"}).format(new Date(g.year,g.month,1)):MONTHS_SHORT_H[g.month],yearLabel=String(g.year),label=monthLabel+" "+yearLabel;return`<th class="sched-month-th" colspan="${g.span}" style="background:#0a1628;color:${color};font-family:system-ui,sans-serif;font-size:10px;font-weight:800;text-align:center;padding:2px;border-right:1px solid rgba(255,255,255,.18);min-height:30px;line-height:1.05;text-shadow:0 1px 2px rgba(0,0,0,.5)" title="${label}" aria-label="${label}"><span class="sched-month-label" style="background:rgba(255,255,255,.14);border:1px solid ${color};color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.8)"><span class="sched-month-name">${monthLabel}</span><span class="sched-month-year">${yearLabel}</span></span></th>`}).join("")}${_hrsColOn&&!compactWeek?hoursHeader(' rowspan="2"'):''}\n    </tr>\n    <tr class="sched-date-row">\n      <th class="ecol mp-roster-employee-heading" scope="col" style="background:#1e293b">${L("कर्मचारी","Employee")}</th>\n      ${dateCellsHtml.map((c,i)=>{const emptyCls=_emptyFutureCols.has(i)?" sched-empty-col":"",todayCls=c.isT?" sched-today-col":"",bg=c.isT?"rgba(249,115,22,.32)":"#1c2d42",shadow=c.isT?"box-shadow:inset 0 0 0 2px #f97316;":"";return`<th class="sched-date-th${todayCls}${emptyCls}" data-date-col="${i}" data-sched-date="${dates[i]}" style="box-sizing:border-box;text-align:center;padding:4px 0;background:${bg};${shadow}border-right:1px solid rgba(255,255,255,.08)">\n      <div style="font-family:'Barlow Condensed',sans-serif;font-size:9px;font-weight:800;color:${c.colSub};line-height:1.1">${c.day}</div>\n      <div style="font-family:'Barlow Condensed',sans-serif;font-size:13px;font-weight:900;color:${c.col};line-height:1.15">${c.date}</div>\n    </th>`}).join("")}${_hrsColOn&&compactWeek?hoursHeader():''}\n    </tr>\n  </thead>`,tbody="<tbody>";DISPLAY_ORDER.forEach(group=>{const members=allEmps.filter(group.filter).sort(group.sort);members.length&&(tbody+=`<tr class="sec-row"><td colspan="${dates.length+1}">${scheduleRosterGroupLabel(group)}</td>${_hrsColOn?'<td class="sched-hrs-col"></td>':""}</tr>`,members.forEach(emp=>{const isMe=(function(){try{if(!emp||!SESSION)return!1;if(SESSION.empObjId&&emp.id&&emp.id===SESSION.empObjId)return!0;if(SESSION.empId&&emp.empId&&String(SESSION.empId)===String(emp.empId))return!0;const sm=String(SESSION.mobile||"").replace(/\D/g,"").slice(-10);const em=String(emp.phone||emp.mobile||"").replace(/\D/g,"").slice(-10);return sm.length===10&&em.length===10&&sm===em;}catch(e){return!1;}})(),isMain="main"===getEmpRole(emp).role;tbody+=`<tr class="${isMe?"my-row":""}${isMain?" main-op-row":""}">\n        <td class="ecol" title="${escHtml(String(emp.name||"").replace(/"/g,"&quot;"))} · ${escHtml(scheduleEmployeeCode(emp))}"\n          onclick="event.stopPropagation();showEmpNameFull('${escHtml(String(emp.name||"").replace(/\\/g,"\\\\").replace(/'/g,"\\'"))}','${escHtml(scheduleEmployeeCode(emp).replace(/'/g,"\\'"))}','${escHtml(String(emp.sec||emp.mc||"").replace(/'/g,"\\'"))}')">\n          <div class="emp-nm" style="${isMain?"font-weight:900;":""}" title="${escHtml(String(emp.name||"").replace(/"/g,"&quot;"))}">\n            ${isMain?"⭐ ":""}${escHtml(emp.name)}${isMe?' <span class="you-tag">'+(typeof L==='function'?L('आप','You'):'You')+'</span>':""}\n          </div>\n          <div class="emp-id">${escHtml(scheduleEmployeeCode(emp))}</div>\n        </td>\n        ${dates.map(d=>{const pendingKey=emp.id+"__"+d,pending=_pendingShiftChanges[pendingKey],sh=pending?pending.newShift:getShift(emp,d),origSh=getShift(emp,d),isT=d===TODAY_STR,isRealloc=!(!getOverrides()[emp.id+"_"+d]||"L"===getOverrides()[emp.id+"_"+d]),_mob="undefined"!=typeof window&&window.innerWidth<=640,_bw=_mob?22:28,_bh=_mob?20:24,_bfs=_mob?11:12,_todayCls=(isT?"sched-today-col":"")+(_emptyFutureCols.has(dates.indexOf(d))?" sched-empty-col":""),_todayBg=isT?"background:rgba(249,115,22,.16);box-shadow:inset 0 0 0 1.5px rgba(249,115,22,.7);":"",clickable=canEditSchedule()?`class="${_todayCls}" data-empid="${emp.id}" data-empname="${escHtml(emp.name)}" data-date="${d}" data-origsh="${origSh}" style="cursor:pointer;${_todayBg}" onclick="handleSchedCellClick(this,'${emp.id}','${escHtml(emp.name)}','${d}','${origSh}')" ondblclick="handleSchedCellDblClick(this,'${emp.id}','${escHtml(emp.name)}','${d}','${origSh}')"`:(["L","CO","C/O","OD","Ab","HLF"].includes(sh)||(typeof isHalfDayShift==="function"&&isHalfDayShift(sh)))?`class="${_todayCls}" style="cursor:pointer;${_todayBg}" onclick="showShiftInfo('${emp.id}','${escHtml(emp.name.replace(/'/g,"'"))}','${d}','${sh}')"`:`class="${_todayCls}" style="${_todayBg}"`;return pending?`<td ${clickable} data-cellkey="${emp.id}_${d}" data-pending="${pendingKey}" data-orig-shift="${origSh}">\n              ${mpShiftBadgeHtml(sh,{w:_bw,h:_bh,fs:_bfs,extraStyle:"outline:2px solid var(--m1);border-radius:4px;box-shadow:0 0 6px rgba(249,115,22,.5)"})}\n              ${(function(){try{if(!_hrsColOn)return"";if(!sh)return"";var h=(typeof mpComputeDayHours==="function")?mpComputeDayHours(emp.id,d,sh):0;if(!h)return"";var meta=(typeof MPWorkHours!=="undefined"&&MPWorkHours.getDayMeta)?MPWorkHours.getDayMeta(emp.id,d):null;var custom=meta&&((meta.segments&&meta.segments.length)||meta.hours!=null);var _hrc='#22c55e';try{if(typeof mpHoursColorForShift==='function')_hrc=mpHoursColorForShift(sh)||_hrc;else if(typeof mpShiftStyle==='function'){var _st=mpShiftStyle(sh);if(_st&&_st.fg)_hrc=_st.fg;}if(custom){var _cfg=(typeof getShiftConfigSync==='function'?getShiftConfigSync():null)||{};_hrc=_cfg.timeLegendFg||_cfg.timeLegendBg||'#f97316';}}catch(_e){}return '<div class="sched-shift-hours" style="font-size:8px;font-weight:900;text-align:center;line-height:1.1;margin-top:1px;color:'+_hrc+'">'+h+'h</div>';}catch(e){return""}})()}\n              ${canEditSchedule()?'<div style="font-size:7px;color:var(--m1);text-align:center;line-height:1;margin-top:1px;font-weight:900">NEW</div>':""}\n            </td>`:`<td ${clickable} data-cellkey="${emp.id}_${d}">\n            ${mpShiftBadgeHtml(sh,{w:_bw,h:_bh,fs:_bfs,extraStyle:isRealloc?"outline:2px solid rgba(163,230,53,.5);border-radius:4px;":""})}\n            ${(function(){try{if(!_hrsColOn)return"";if(!sh)return"";var h=(typeof mpComputeDayHours==="function")?mpComputeDayHours(emp.id,d,sh):0;if(!h)return"";var meta=(typeof MPWorkHours!=="undefined"&&MPWorkHours.getDayMeta)?MPWorkHours.getDayMeta(emp.id,d):null;var custom=meta&&((meta.segments&&meta.segments.length)||meta.hours!=null);var _hrc='#22c55e';try{if(typeof mpHoursColorForShift==='function')_hrc=mpHoursColorForShift(sh)||_hrc;else if(typeof mpShiftStyle==='function'){var _st=mpShiftStyle(sh);if(_st&&_st.fg)_hrc=_st.fg;}if(custom){var _cfg=(typeof getShiftConfigSync==='function'?getShiftConfigSync():null)||{};_hrc=_cfg.timeLegendFg||_cfg.timeLegendBg||'#f97316';}}catch(_e){}return '<div class="sched-shift-hours" style="font-size:8px;font-weight:900;text-align:center;line-height:1.1;margin-top:1px;color:'+_hrc+'">'+h+'h</div>';}catch(e){return""}})()}\n          </td>`}).join("")}${_hrsColOn?(function(){try{let tot=0;dates.forEach(function(d){var pendingKey=emp.id+"__"+d,pending=_pendingShiftChanges[pendingKey],sh=pending?pending.newShift:getShift(emp,d);if(sh&&typeof mpComputeDayHours==="function")tot+=Number(mpComputeDayHours(emp.id,d,sh))||0;});var show=Math.round(tot*10)/10;return '<td class="sched-hrs-col" style="text-align:center;font-weight:900;font-size:12px;color:#4ade80;background:#0f172a;border-left:2px solid rgba(34,197,94,.55);position:sticky;right:0;z-index:3;box-shadow:-4px 0 8px rgba(0,0,0,.35)" title="Total worked hours">'+show+'h</td>';}catch(e){return '<td class="sched-hrs-col" style="text-align:center;font-weight:900;color:#94a3b8;background:#0f172a;border-left:2px solid rgba(34,197,94,.4);position:sticky;right:0;z-index:3">—</td>';}})():""}\n      </tr>`}))});const _thresh=(function(){const sc=String(typeof schedSec!=="undefined"?schedSec:"");if(sc.startsWith("MC:")){const name=sc.slice(3),cfg=getShiftConfigSync(),map=(cfg.minByField&&cfg.minByField.machine)||{},key=Object.keys(map).find(k=>k.toLowerCase()===name.toLowerCase()),v=Number(key===undefined?0:map[key]);return Number.isFinite(v)&&v>0?v:0;}return getMinStaffForFilter();})(),summaryStyles="font-family:Barlow Condensed,sans-serif;font-weight:800;font-size:10px;text-align:center;padding:3px 0;white-space:nowrap;overflow:hidden;",_cfgFull=getShiftConfigSync();const _cfgShiftsForSummary=getActiveWorkShifts();
const scheduleWorkCodes=new Set(_cfgShiftsForSummary.map(shift=>String(shift.code).toUpperCase()));
const scheduleCounts=dates.map(date=>{
  const counts=new Map();
  let planned=false, unfilled=false;
  for (const employee of allEmps) {
    const shift=getShift(employee,date);
    if (String(shift||"").trim()) planned=true; else unfilled=true;
    const work=parseShiftWorkCodes(shift,scheduleWorkCodes);
    const status=_normShiftCode(shift);
    for (const code of work.length ? work : ['O','L','C/O','H','Ab','GP','OD','HLF'].includes(status) ? [status] : []) {
      counts.set(code,(counts.get(code)||0)+1);
    }
  }
  return {counts,planned,unfilled};
});
const summaryScope=String(typeof schedSec==='undefined'?'ALL':schedSec);
const allSummaryScope=summaryScope==='ALL'&&!(Array.isArray(schedSubMulti)&&schedSubMulti.length);
const _shiftRowColorMap={D:{clr:"#f59e0b",bg:"rgba(245,158,11,.06)",icon:"☀️"},N:{clr:"#4f46e5",bg:"rgba(79,70,229,.06)",icon:"🌙"},A:{clr:"#16a34a",bg:"rgba(22,163,74,.08)",icon:"🅰️"},B:{clr:"#db2777",bg:"rgba(219,39,119,.08)",icon:"🅱️"},C:{clr:"#0891b2",bg:"rgba(8,145,178,.08)",icon:"©️"},G:{clr:"#2563eb",bg:"rgba(37,99,235,.10)",icon:"🔵"}},_shiftRowColors=[{clr:"#f59e0b",bg:"rgba(245,158,11,.06)",icon:"☀️"},{clr:"#4f46e5",bg:"rgba(79,70,229,.06)",icon:"🌙"},{clr:"#16a34a",bg:"rgba(22,163,74,.08)",icon:"🅰️"},{clr:"#db2777",bg:"rgba(219,39,119,.08)",icon:"🅱️"},{clr:"#0891b2",bg:"rgba(8,145,178,.08)",icon:"©️"}];let _workRowIdx=0;
const hiddenStaffing=[];
const selectedMachine=summaryScope.startsWith('MC:');
function staffingCellState(count, minimum, day) {
  if (!minimum || count>=minimum) return '';
  if (!day.planned) return 'unplanned';
  return day.unfilled?'review':'short';
}
function staffingLabel(state) {
  return state==='short'?L('न्यूनतम से कम','Below minimum'):
    state==='review'?L('खाली सेल जाँचें','Review unfilled cells'):L('योजना नहीं बनी','Not planned');
}
_cfgShiftsForSummary.forEach((s,i)=>{
  const code=String(s.code).toUpperCase();
  const dayCounts=scheduleCounts.map(day=>day.counts.get(code)||0);
  const minimum=selectedMachine ? machineShiftMinimum(_cfgFull,summaryScope.slice(3),code) :
    code==='G' ? (allSummaryScope ? Math.max(0,Number(_cfgFull.minGeneralTotal)||0) : 0) : _thresh;
  const states=dayCounts.map((count,i)=>staffingCellState(count,minimum,scheduleCounts[i]));
  if (!dayCounts.some(Boolean)) {
    if (minimum && allEmps.length) hiddenStaffing.push({label:s.label||code,minimum,states});
    return;
  }
  const preset=_shiftRowColorMap[code]||_shiftRowColors[i%_shiftRowColors.length];
  const rawColor=String(s.bg||s.color||'');
  const colorSet=/^#[0-9a-f]{3,8}$/i.test(rawColor) ? {...preset,clr:rawColor} : preset;
  tbody+=`<tr class="coverage-row" data-count-shift="${escHtml(code)}"${0===_workRowIdx?' style="border-top:2px solid var(--border2)"':''}>
    <td class="ecol" style="font-size:10px;font-weight:800;color:${_saveBadgeText('#0f172a',colorSet.clr)};padding:4px 6px;white-space:nowrap">${colorSet.icon} ${escHtml(s.label||s.code)}</td>
    ${dayCounts.map((cnt,di)=>{
      const state=states[di];
      if (!state) return `<td style="${summaryStyles}color:${colorSet.clr};background:${colorSet.bg}">${cnt}</td>`;
      const label=staffingLabel(state)+' · '+cnt+' / '+minimum+' '+L('आवश्यक','required');
      const visible=state==='short'?`⚠ ${cnt}/${minimum}`:state==='review'?`${cnt} ?`:cnt+' ·';
      return `<td class="mp-staffing-cell${state==='short'?' coverage-short':''}" data-staffing-state="${state}" style="${summaryStyles}" title="${escHtml(label)}" aria-label="${escHtml(label)}">${visible}</td>`;
    }).join('')}${_hrsColOn?'<td class="sched-hrs-col" style="background:#0f172a;border-left:2px solid rgba(34,197,94,.4);position:sticky;right:0;z-index:3"></td>':''}
  </tr>`;
  _workRowIdx++;
});const _statusDefs="function"==typeof _scheduleStatusLegendDefs?_scheduleStatusLegendDefs():[],_workCodesShown=new Set(_cfgShiftsForSummary.map(s=>String(s.code||"").toUpperCase()));_statusDefs.forEach(def=>{const code=def.code;if(_workCodesShown.has(String(code).toUpperCase())&&"G"!==code)return;if(_workCodesShown.has(String(code).toUpperCase()))return;const dayCounts=scheduleCounts.map(day=>day.counts.get(code)||0);dayCounts.some(n=>n>0)&&(tbody+=`<tr class="coverage-row">\n      <td class="ecol" style="font-size:10px;font-weight:800;color:${def.clr};padding:4px 6px;white-space:nowrap">${def.icon||""} ${escHtml(def.label)}</td>\n      ${dayCounts.map(cnt=>`<td style="${summaryStyles}color:${def.clr};background:${def.bg}">${cnt||"—"}</td>`).join("")}${_hrsColOn?`<td class="sched-hrs-col" style="background:${def.bg};border-left:2px solid rgba(34,197,94,.2)"></td>`:""}\n    </tr>`)}),_cfgShiftsForSummary.map(s=>s.code),_statusDefs.map(d=>d.code).filter(c=>!_workCodesShown.has(String(c).toUpperCase())),tbody+=`<tr class="count-total" style="border-top:1.5px solid var(--border2)">\n    <td class="ecol" style="font-size:10px;font-weight:900;color:#22c55e;padding:5px 6px;white-space:nowrap;background:rgba(34,197,94,.08)">👥 Total</td>\n    ${dates.map(d=>{let sum=0;return allEmps.forEach(e=>{const sh=getShift(e,d);sh&&String(sh).trim()&&sum++}),`<td style="${summaryStyles}color:#22c55e;background:rgba(34,197,94,.08);font-size:14px">${sum||"—"}</td>`}).join("")}${_hrsColOn?`<td class="sched-hrs-col" style="background:#0f172a;border-left:2px solid rgba(34,197,94,.55);font-weight:900;color:#4ade80;text-align:center;font-size:11px;position:sticky;right:0;z-index:3">HR</td>`:""}\n  </tr>`,tbody+="</tbody>",document.getElementById("schedTbl").innerHTML=thead+tbody;try{typeof enhanceScheduleA11y=="function"&&enhanceScheduleA11y()}catch(_a11y){};try{"undefined"!=typeof _lang&&"hi"!==_lang&&"function"==typeof _translateDOM&&setTimeout(_translateDOM,50)}catch(e){}_alignSchedColumns();
_updateSaveBar();syncStickyTop();
const wrap=document.getElementById("schedWrap");
const todayIndex=dates.indexOf(TODAY_STR);
if(wrap && todayIndex>0){
  const th=document.querySelector('#schedTbl .sched-date-row').cells[Math.max(0,todayIndex-2)+1];
  wrap.scrollLeft=Math.max(0,th.offsetLeft-_schedEcolWidth());
}
try { window.MPScheduleCoverage?.render(dates,summaryScope,schedSubMulti); } catch (error) { console.warn('Machine coverage could not render',error); }
if (typeof syncScheduleScrollCue==='function') syncScheduleScrollCue();
renderScheduleStaffingKey(hiddenStaffing,dates,selectedMachine,!!document.querySelector('#schedTbl .mp-staffing-cell'));
renderShiftTrends(allEmps,dates),clearMultiSelect(),setTimeout(_msAttachEvents,100);
if(window.MPStartupTrace){
 const table=document.getElementById('schedTbl');
 window.MPStartupTrace.schedule(_startupSchedulePainted(table,dates,dateCellsHtml,allEmps));
}
}document.addEventListener("keydown",e=>{"Escape"===e.key&&_msActive&&clearMultiSelect()});let _trendSortCol="name",_trendSortDir="asc",_trendBarMetric="L",_trendSectionOpen=!1,_barSectionOpen=!1;function toggleTrendSection(which){let dates;if("trends"===which&&(_trendSectionOpen=!_trendSectionOpen),"bar"===which&&(_barSectionOpen=!_barSectionOpen),_customRangeActive&&_customDateFrom&&_customDateTo){const d=new Date(_customDateFrom),e=new Date(_customDateTo);dates=[];let cur=new Date(d);for(;cur<=e;)dates.push(cur.toISOString().split("T")[0]),cur.setDate(cur.getDate()+1)}else dates=Array.from({length:_schedDayCount()},(_,i)=>addDays(TODAY_STR,schedOff+i));renderShiftTrends(getSchedFilteredEmps().filter(e=>e&&"resigned"!==e.status&&"left"!==e.status&&"left_team"!==e.status&&"removed"!==e.status),dates)}
async function downloadShiftTrendsExcel(){
  try{
    const data=window._lastTrendExport;
    if(!data||!data.cols||!data.rows||!data.rows.length){
      try{toast(typeof L==="function"?L("⚠️ कोई ट्रेंड डेटा नहीं","⚠️ No trend data"):"⚠️ No trend data")}catch(e){}
      return;
    }
    try{toast(typeof L==="function"?L("⬇️ Trend Excel…","⬇️ Trend Excel…"):"⬇️ Trend Excel…")}catch(e){}
    if(typeof ensureXlsx==="function"){try{await ensureXlsx()}catch(e){}}
    if(typeof XLSX==="undefined"){
      try{toast(L('❌ एक्सेल लाइब्रेरी लोड नहीं हुई','❌ Excel library not loaded'))}catch(e){}
      return;
    }
    const headers=["Name","Emp ID"].concat(data.cols.map(c=>c.label||c.key));
    const aoa=[headers];
    data.rows.forEach(r=>{
      const row=[r.name||"",r.empId||""];
      data.cols.forEach(c=>{const v=r.counts&&r.counts[c.key];row.push(v>0?v:c.important?0:"")});
      aoa.push(row);
    });
    // totals row
    const tot=["TOTAL",""];
    data.cols.forEach(c=>{let s=0;data.rows.forEach(r=>{s+=(r.counts&&r.counts[c.key])||0});tot.push(s||(c.important?0:""))});
    aoa.push(tot);
    const ws=XLSX.utils.aoa_to_sheet(aoa);
    const wb=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,ws,"Shift Trends");
    const safe=data.dateStart && data.dateEnd ? data.dateStart+"_to_"+data.dateEnd : "trends";
    XLSX.writeFile(wb,"ManPower_Shift_Trends_"+safe+".xlsx");
    try{toast(typeof L==="function"?L("✅ Trend Excel डाउनलोड हो गया","✅ Trend Excel downloaded"):"✅ Trend Excel downloaded")}catch(e){}
  }catch(err){
    console.error("downloadShiftTrendsExcel",err);
    try{toast(L("❌ ","❌ ")+(err&&err.message||err))}catch(e){}
  }
}
try{window.downloadShiftTrendsExcel=downloadShiftTrendsExcel}catch(e){}
/** Trend counts describe saved shifts in the current Schedule dates and filter. */
function _scheduleTrendData(emps, dates) {
  const config=getShiftConfigSync() || {};
  const statuses=[
    {key:'Ab',label:L('अनुपस्थित','Absent'),important:true},
    {key:'L',label:L('छुट्टी','Leave'),important:true},
    {key:'O',label:'O'}, {key:'C/O',label:'C/O'}, {key:'GP',label:'GP'},
    {key:'HLF',label:'½'}, {key:'H',label:'H'}, {key:'OD',label:'OD'}
  ];
  const statusKeys=new Set(statuses.map(col=>col.key));
  const workCols=new Map();
  const seenInactive=new Set();
  const workCode=raw=>{
    const code=String(raw||'').trim().toUpperCase();
    return {DAY:'D',NIGHT:'N',GENERAL:'G',GEN:'G'}[code] || code;
  };
  const addWork=raw=>{
    const code=workCode(raw);
    if (/^[A-Z0-9][A-Z0-9/-]{0,5}$/.test(code) && !statusKeys.has(_normShiftCode(code)) && !workCols.has(code)) {
      workCols.set(code,{key:code,label:code});
    }
  };
  const shifts=(config.shifts || []).filter(s=>s?.code);
  shifts.forEach(s=>{if (s.active===false) seenInactive.add(workCode(s.code));});
  _discoverAllShiftCodes(emps,shifts).forEach(s=>{if (s?.active!==false && !seenInactive.has(workCode(s?.code))) addWork(s?.code);});
  // A saved custom shift still counts when it exists only in this date range, not legacy employee.ms.
  const schedules=emps.map(emp=>({emp,dayShifts:dates.map(d=>getShift(emp,d))}));
  schedules.forEach(({dayShifts})=>dayShifts.forEach(shift=>{
    if (!seenInactive.has(workCode(shift))) addWork(shift);
  }));
  const codes=new Set(workCols.keys());
  const totals=Object.create(null);
  const rows=schedules.map(({emp,dayShifts})=>{
    const counts=Object.create(null);
    dayShifts.forEach(shift=>{
      const normal=normalizeShiftCode(shift);
      const status=_normShiftCode(normal);
      // Count only explicitly marked absences, never unplanned, off, or on leave.
      const keys=statusKeys.has(status) ? [status] : parseShiftWorkCodes(shift,codes);
      keys.forEach(key=>{counts[key]=(counts[key]||0)+1;totals[key]=(totals[key]||0)+1;});
    });
    return {emp,counts};
  });
  const work=[...workCols.values()];
  const cols=[...statuses.slice(0,2),...work.filter(c=>totals[c.key] || work.length<=3),
    ...statuses.slice(2).filter(c=>totals[c.key])];
  return {cols,rows,totals};
}

function renderShiftTrends(emps,dates) {
  const el=document.getElementById('shiftTrendsSection');
  if (!el) return;
  const keepScroll=el.querySelector('.trends-wrap')?.scrollLeft || 0;
  const focused=el.contains(document.activeElement) ? document.activeElement.dataset : {};
  const focusRole=focused.trendToggle ?? (focused.trendSort && 'sort') ?? (focused.trendMetric && 'metric');
  const focusValue=focused.trendToggle || focused.trendSort || focused.trendMetric;
  el._trendResize?.disconnect();
  window._lastTrendExport=null;
  if (!emps?.length || !dates?.length) { el.replaceChildren(); return; }
  const data=_scheduleTrendData(emps,dates);
  const {cols,rows,totals}=data;
  const dateStart=dates[0],dateEnd=dates.at(-1);
  const rangeLabel=`${fmtShort(dateStart)} – ${fmtShort(dateEnd)} (${dates.length} ${L('दिन','days')})`;
  window._lastTrendExport={cols:cols.map(({key,label,important})=>({key,label,important})),
    rangeLabel,dateStart,dateEnd,dateCount:dates.length};

  if (_trendSortCol!=='name' && !cols.some(c=>c.key===_trendSortCol)) {_trendSortCol='name';_trendSortDir='asc';}
  const direction=_trendSortDir==='asc' ? 1 : -1;
  const nameOrder=(a,b)=>String(a.emp.name||'').localeCompare(String(b.emp.name||''));
  rows.sort((a,b)=>_trendSortCol==='name' ? direction*nameOrder(a,b)
    : direction*((a.counts[_trendSortCol]||0)-(b.counts[_trendSortCol]||0)) || nameOrder(a,b));
  // Preserve spreadsheet row ordering after trend sorts.
  window._lastTrendExport.rows=rows.map(r=>({name:r.emp.name||'',empId:scheduleEmployeeCode(r.emp),counts:{...r.counts}}));

  const header=c=>{
    const active=_trendSortCol===c.key;
    const order=active ? ` aria-sort="${direction===1?'ascending':'descending'}"` : '';
    return `<th scope="col"${order}><button type="button" data-trend-sort="${escHtml(c.key)}">${escHtml(c.label)}${active ? ` <span aria-hidden="true">${direction===1?'↑':'↓'}</span>` : ''}</button></th>`;
  };
  const tableRows=rows.map(r=>{
    const name=escHtml(r.emp.name||'');
    return `<tr><th scope="row" title="${name}"><span>${name}</span></th>${cols.map(c=>{
      const count=r.counts[c.key]||0;
      return `<td class="${count?'trend-count':'trend-count trend-zero'}">${count}</td>`;
    }).join('')}</tr>`;
  }).join('');
  const metrics=[
    {key:'Ab',label:L('अनुपस्थित','Absent'),color:'#ef4444',empty:L('कोई अनुपस्थिति दर्ज नहीं है।','No recorded absences.')},
    {key:'L',label:L('छुट्टी','Leave'),color:'#ec4899',empty:L('कोई छुट्टी दर्ज नहीं है।','No recorded leave.')},
    {key:'HLF',label:L('आधा दिन','Half day'),color:'#d97706'},
    {key:'O',label:L('साप्ताहिक अवकाश','Weekly off'),color:'#8b5cf6'},
    {key:'OD',label:'OD',color:'#0d9488'},
    ...cols.filter(c=>!['Ab','L','HLF','O','OD','C/O','GP','H'].includes(c.key))
      .map(c=>({key:c.key,label:c.key,color:'#2563eb'}))
  ].filter(m=>m.key==='Ab'||m.key==='L'||totals[m.key]);
  const chosen=metrics.find(m=>m.key===_trendBarMetric)||metrics[0];
  _trendBarMetric=chosen.key;
  const barRows=rows.slice().sort((a,b)=>(b.counts[chosen.key]||0)-(a.counts[chosen.key]||0)||nameOrder(a,b));
  const max=Math.max(1,...barRows.map(r=>r.counts[chosen.key]||0));
  const barHtml=barRows.map(r=>{
    const value=r.counts[chosen.key]||0,name=escHtml(r.emp.name||'');
    return `<div class="trend-bar-row" data-val="${value}"><span class="trend-bar-name" title="${name}">${name}</span><span class="trend-bar-track" aria-hidden="true"><span style="width:${Math.round(100*value/max)}%;background:${chosen.color}"></span></span><span class="trend-bar-value">${value}</span></div>`;
  }).join('');
  const emptyMessage=totals[chosen.key] ? '' : chosen.empty || L('इन तारीखों में कोई रिकॉर्ड नहीं है।','No entries in these dates.');
  const arrow=open=>open?'▼':'▶';
  el.innerHTML=`
    <section class="mp-trend-card">
      <button type="button" class="mp-trend-heading" data-trend-toggle="trends" aria-controls="trendTableBody" aria-expanded="${_trendSectionOpen}">
        <span><span aria-hidden="true">${arrow(_trendSectionOpen)}</span> ${L('शिफ्ट रुझान','Shift Trends')}</span>
        <span class="mp-trend-meta">${escHtml(rangeLabel)}</span>
      </button>
      <div id="trendTableBody" class="mp-trend-body"${_trendSectionOpen?'':' hidden'}>
        <p id="trendScrollHint" class="mp-trend-hint" hidden>${L('अधिक कॉलम के लिए बाएँ या दाएँ स्वाइप करें।','Swipe sideways for more columns.')} <span aria-hidden="true">↔</span></p>
        <div class="trends-wrap" tabindex="0" role="region" aria-label="${L('शिफ्ट रुझान तालिका','Shift Trends table')}">
          <table class="trends-tbl" style="--trend-other-count:${Math.max(0,cols.length-2)}">
            <colgroup><col class="trend-col-name"><col class="trend-col-status"><col class="trend-col-status">${cols.slice(2).map(()=>'<col class="trend-col-count">').join('')}</colgroup>
            <thead><tr>${header({key:'name',label:L('कर्मचारी','Employee')})}${cols.map(header).join('')}</tr></thead>
            <tbody>${tableRows}</tbody>
          </table>
        </div>
        <p class="mp-trend-hint">${L('क्रम बदलने के लिए कॉलम शीर्षक चुनें।','Select a column heading to sort.')}</p>
        <div class="mp-trend-export"><button type="button" onclick="downloadShiftTrendsExcel()" class="mp-trend-excel-btn">⬇️ ${L('ट्रेंड Excel डाउनलोड','Download Trend Excel')}</button></div>
      </div>
    </section>
    <section class="mp-trend-card" id="trendBarChartBox" data-metric="${escHtml(chosen.key)}" data-date-start="${escHtml(dateStart)}" data-date-end="${escHtml(dateEnd)}">
      <button type="button" class="mp-trend-heading" data-trend-toggle="bar" aria-controls="trendBarBody" aria-expanded="${_barSectionOpen}">
        <span><span aria-hidden="true">${arrow(_barSectionOpen)}</span> ${L('कर्मचारी बार चार्ट','Employee Bar Chart')}</span>
        <span class="mp-trend-meta">${escHtml(rangeLabel)}</span>
      </button>
      <div id="trendBarBody" class="mp-trend-body"${_barSectionOpen?'':' hidden'}>
        <div class="mp-trend-bar-controls">
          <div class="mp-trend-metrics" role="group" aria-label="${L('चार्ट माप','Chart metric')}">
            ${metrics.map(m=>`<button type="button" data-trend-metric="${escHtml(m.key)}" aria-pressed="${m.key===chosen.key}">${escHtml(m.label)}</button>`).join('')}
          </div>
          <button type="button" class="mp-trend-png" onclick="downloadTrendBar()">⬇️ ${L('PNG सहेजें','Save PNG')}</button>
        </div>
        <p class="mp-trend-hint trend-bar-empty"${emptyMessage?'':' hidden'}>${escHtml(emptyMessage)}</p>
        <div id="trendBarChartBars">${barHtml}</div>
      </div>
    </section>`;
  const viewport=el.querySelector('.trends-wrap');
  const hint=el.querySelector('#trendScrollHint');
  const updateOverflow=()=>{
    const overflow=viewport.scrollWidth>viewport.clientWidth+1;
    hint.hidden=!overflow;
    if (overflow) viewport.setAttribute('aria-describedby',hint.id);
    else viewport.removeAttribute('aria-describedby');
  };
  viewport.scrollLeft=keepScroll;
  updateOverflow();
  if (typeof ResizeObserver==='function') {
    el._trendResize=new ResizeObserver(updateOverflow);
    el._trendResize.observe(viewport);
  }
  el.querySelectorAll('[data-trend-toggle]').forEach(btn=>btn.addEventListener('click',()=>{
    if (btn.dataset.trendToggle==='trends') _trendSectionOpen=!_trendSectionOpen;
    else _barSectionOpen=!_barSectionOpen;
    renderShiftTrends(emps,dates);
  }));
  el.querySelectorAll('[data-trend-sort]').forEach(btn=>btn.addEventListener('click',()=>sortTrends(btn.dataset.trendSort,emps,dates)));
  el.querySelectorAll('[data-trend-metric]').forEach(btn=>btn.addEventListener('click',()=>setTrendBar(btn.dataset.trendMetric,emps,dates)));
  if (focusRole && focusValue) {
    const attr='data-trend-'+(focusRole==='sort'||focusRole==='metric'?focusRole:'toggle');
    [...el.querySelectorAll(`[${attr}]`)].find(node=>node.getAttribute(attr)===focusValue)?.focus({preventScroll:true});
  }
}
function sortTrends(col,emps,dates) {
  _trendSortDir=_trendSortCol===col ? (_trendSortDir==='asc'?'desc':'asc') : (col==='name'?'asc':'desc');
  _trendSortCol=col;
  renderShiftTrends(emps,dates);
}
function setTrendBar(metric,emps,dates) {
  _trendBarMetric=metric;
  renderShiftTrends(emps,dates);
}
async function downloadTrendBar() {
  const box=document.getElementById('trendBarChartBox');
  if (!box) { toast(L('चार्ट नहीं मिला','Chart not found')); return; }
  const btn=box.querySelector('.mp-trend-png');
  const {metric,dateStart,dateEnd}=box.dataset;
  const metricLabel=box.querySelector('[data-trend-metric][aria-pressed="true"]')?.textContent || metric;
  const name=`ShiftTrend_${{L:'Leave',Ab:'Absent',HLF:'HalfDay',O:'Off'}[metric]||metric}_${dateStart}_to_${dateEnd}.png`;
  const clone=box.cloneNode(true),body=clone.querySelector('#trendBarBody');
  body.hidden=false;
  clone.querySelectorAll('.mp-trend-heading,.mp-trend-bar-controls').forEach(n=>n.remove());
  clone.removeAttribute('id');
  clone.querySelector('#trendBarBody').removeAttribute('id');
  clone.querySelector('#trendBarChartBars').removeAttribute('id');
  const wrapper=document.createElement('div');
  const cardBg=getComputedStyle(box).getPropertyValue('--card').trim()||'#1a2232';
  wrapper.className='mp-trend-print';
  wrapper.style.background=cardBg;
  wrapper.innerHTML=`<header><img src="vkslogo512.png" alt="" width="48" height="48"><div><strong>ManPower · ${escHtml(metricLabel)}</strong><div>${escHtml(dateStart)} – ${escHtml(dateEnd)}</div><div>VKS Tech · vkstech.com</div></div></header>`;
  wrapper.appendChild(clone);
  document.body.appendChild(wrapper);
  if(btn) btn.disabled=true;
  try {
    await Promise.all([ensureHtml2Canvas(),Promise.race([wrapper.querySelector('img').decode().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,2000))])]);
    const canvas=await html2canvas(wrapper,{backgroundColor:cardBg,scale:2,useCORS:true,logging:false});
    const link=document.createElement('a');link.download=name;link.href=canvas.toDataURL('image/png');link.click();
    toast(L('चार्ट सहेजा: ','Chart saved: ')+name);
  } catch(e) {
    toast(L('डाउनलोड विफल: ','Download failed: ')+(e.message||e));
  } finally {
    if(btn) btn.disabled=false;
    wrapper.remove();
  }
}
let _lvFilter="all";
function selectFilterButton(button) {
  for (const item of button.parentElement.querySelectorAll('.chip')) {
    item.classList.toggle('on', item === button);
    item.setAttribute('aria-pressed', String(item === button));
  }
}
function setLF(f,el){_lvFilter=f,selectFilterButton(el),renderLeaves()}function updateLeaveFilterCounts(){try{const all=("function"==typeof getLeaves?getLeaves():[])||[],mine="function"==typeof isAdmin&&isAdmin()||"function"==typeof isMgr&&isMgr()?all:all.filter(l=>{const id=SESSION&&(SESSION.empObjId||SESSION.empId||"");return!id||l.empId===id||l.empObjId===id||l.empName===SESSION.name}),n={all:mine.length,pending:mine.filter(l=>"pending"===l.status).length,approved:mine.filter(l=>"approved"===l.status).length,rejected:mine.filter(l=>"rejected"===l.status).length},set=(id,v)=>{const el=document.getElementById(id);el&&(el.textContent=String(v))};set("lfCountAll",n.all),set("lfCountPending",n.pending),set("lfCountApproved",n.approved),set("lfCountRejected",n.rejected)}catch(e){}}function openLeaveDownloadPanel(){const existing=document.getElementById("leaveDownloadPanel");if(existing)return void(existing.style.display="none"===existing.style.display?"block":"none");const host=document.getElementById("leaveList");if(!host)return;const panel=document.createElement("div");panel.id="leaveDownloadPanel",panel.style.cssText="background:var(--panel);border:1px solid var(--border2);border-radius:12px;padding:12px;margin-bottom:12px","undefined"!=typeof _lang&&_lang,panel.innerHTML=`\n    <div style="font-size:13px;font-weight:900;margin-bottom:8px">📥 ${"function"==typeof L?L("रिकॉर्ड डाउनलोड","Download records"):"Download records"}</div>\n    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">\n      <div>\n        <label style="font-size:10px;color:var(--muted2);font-weight:700">${"function"==typeof L?L("प्रकार","Type"):"Type"}</label>\n        <select id="ldType" class="inp-field" style="width:100%;margin-top:4px">\n          <option value="leaves_all">All Leaves</option>\n          <option value="leaves_approved">Approved Leaves</option>\n          <option value="leaves_pending">Pending Leaves</option>\n          <option value="coff">C-Off / Comp Off</option>\n        </select>\n      </div>\n      <div>\n        <label style="font-size:10px;color:var(--muted2);font-weight:700">${"function"==typeof L?L("से","From"):"From"}</label>\n        <input type="date" id="ldFrom" class="inp-field" style="width:100%;margin-top:4px">\n      </div>\n      <div>\n        <label style="font-size:10px;color:var(--muted2);font-weight:700">${"function"==typeof L?L("तक","To"):"To"}</label>\n        <input type="date" id="ldTo" class="inp-field" style="width:100%;margin-top:4px">\n      </div>\n      <div style="display:flex;align-items:flex-end">\n        <button type="button" onclick="downloadLeaveOrShiftRecords()" class="submit-btn" style="width:100%;padding:10px;border-radius:10px;font-weight:800;border:none;cursor:pointer;background:linear-gradient(135deg,#ea580c,#c2410c);color:#fff">\n          📥 Download Excel\n        </button>\n      </div>\n    </div>\n    <div style="font-size:10px;color:var(--muted2)">${"function"==typeof L?L("आपके अपने रिकॉर्ड · तारीख चुनें · प्रकार चुनें","Your own records · pick type & dates"):"Your records · pick type & dates"}</div>\n  `,host.parentNode.insertBefore(panel,host);try{const now=new Date,y=now.getFullYear(),m=now.getMonth(),from=new Date(y,m,1),to=new Date(y,m+1,0),iso=d=>d.toISOString().slice(0,10);document.getElementById("ldFrom").value=iso(from),document.getElementById("ldTo").value=iso(to)}catch(e){}}async function downloadLeaveOrShiftRecords(){const type=(document.getElementById("ldType")||{}).value||"leaves_all",from=(document.getElementById("ldFrom")||{}).value||"",to=(document.getElementById("ldTo")||{}).value||"";if(!from||!to)return void toast(L("⚠️ From / To date चुनें","⚠️ Select From / To dates"));if(from>to)return void toast(L("⚠️ From date, To से पहले हो","⚠️ From date must be before To"));const myId=SESSION.empObjId||SESSION.empId||"",myName=SESSION.name||"Member",myMobile=String(SESSION.mobile||"").replace(/\D/g,"").slice(-10),genAt=(new Date).toLocaleString("en-IN"),rows=[];let sheetTitle="Records";if(type.startsWith("leaves")||"coff"===type){let list=("function"==typeof getLeaves?getLeaves():[])||[];list=list.filter(l=>{if(!l)return!1;const ids=[String(l.empId||""),String(l.empObjId||"")];return!(!myId||!ids.includes(String(myId))&&!ids.includes(String(SESSION.empId||"")))||!(!l.empName||!SESSION.name||String(l.empName).toLowerCase()!==String(SESSION.name).toLowerCase())}),"leaves_approved"===type&&(list=list.filter(l=>"approved"===l.status)),"leaves_pending"===type&&(list=list.filter(l=>"pending"===l.status)),"coff"===type&&(list=list.filter(l=>{const t=String(l.leaveType||l.type||"");return/C-?Off|Comp|CO/i.test(t)||"CO"===l.type})),list=list.filter(l=>{const f=String(l.from||"").slice(0,10),t2=String(l.to||l.from||"").slice(0,10);return!!f&&f<=to&&t2>=from}),list.sort((a,b)=>String(a.from).localeCompare(String(b.from))),sheetTitle="coff"===type?"C-Off":"Leaves",rows.push(["Man Power App — "+sheetTitle+" Report"]),rows.push(["VKS Tech — Technology is power"]),rows.push(["Member",myName,"Mobile",myMobile]),rows.push(["From",from,"To",to,"Generated",genAt]),rows.push([]),rows.push(["#","Type","Status","From","To","Days","Reason","C-Off / Shift Date","Applied On"]),list.forEach((l,i)=>{rows.push([i+1,l.leaveType||l.type||"Leave",l.status||"",l.from||"",l.to||l.from||"",l.days||"",l.reason||"",l.coffDate||"",(l.appliedAt||l.createdAt||"").toString().slice(0,16)])}),list.length||rows.push(["—","No records in range"])}else{const emp=("function"==typeof myEmp?myEmp():null)||(getEmps()||[]).find(e=>e.id===SESSION.empObjId||e.empId===SESSION.empId);if(!emp)return void toast(L("⚠️ Employee profile नहीं मिला","⚠️ Employee profile not found"));const want=type.replace("shift_","");sheetTitle="Shifts_"+want,rows.push(["Man Power App — Shift History"]),rows.push(["VKS Tech — Technology is power"]),rows.push(["Member",emp.name||myName,"Code",emp.empId||"","Mobile",myMobile]),rows.push(["Filter","all"===want?"All codes":want,"From",from,"To",to]),rows.push(["Generated",genAt]),rows.push([]),rows.push(["#","Date","Day","Shift Code","Meaning"]);const meaning={D:"Day",N:"Night",A:"A",B:"B",C:"C",O:"Weekly Off",L:"Leave","C/O":"Comp Off",CO:"Comp Off",H:"Holiday",Ab:"Absent",G:"General",GP:"Gate Pass",HLF:"Half Day",OD:"Other Dept"};let n=0;const cur=new Date(from+"T12:00:00"),end=new Date(to+"T12:00:00");for(;cur<=end;){const ymd=cur.toISOString().slice(0,10);let sh="";try{sh="function"==typeof getShift?String(getShift(emp,ymd)||""):""}catch(e){}const code=sh,up=code.toUpperCase();let match=!1;if(match="all"===want?!!code:"CO"===want?"C/O"===up||"CO"===up||"C-OFF"===up:"Ab"===want?"function"==typeof _isAbsentShift?_isAbsentShift(code):/^Ab/i.test(code):up===want.toUpperCase()||code===want,match){n++;const day=cur.toLocaleDateString("en-IN",{weekday:"short"});rows.push([n,ymd,day,code||"—",meaning[code]||meaning[up]||""])}cur.setDate(cur.getDate()+1)}n||rows.push(["—","No matching shifts in range"])}const fileBase="ManPower_"+sheetTitle+"_"+from+"_to_"+to;try{try{await _ensureXlsxLib()}catch(e){}if(window.XLSX){const ws=XLSX.utils.aoa_to_sheet(rows),wb=XLSX.utils.book_new();return XLSX.utils.book_append_sheet(wb,ws,sheetTitle.slice(0,31)),XLSX.writeFile(wb,fileBase+".xlsx"),void toast(L('📤 एक्सेल डाउनलोड हुआ','📤 Excel downloaded'))}}catch(e){console.warn(e)}const csv=rows.map(r=>r.map(c=>{const s=String(null==c?"":c);return/[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}).join(",")).join("\n"),blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}),a=document.createElement("a");a.href=URL.createObjectURL(blob),a.download=fileBase+".csv",a.click(),toast(L('📤 सीएसवी डाउनलोड हुआ','📤 CSV downloaded'))}// Read-only overlap hints use the already-authorized roster and leave snapshot.
function _buildLeaveOverlapHints(leaves, emps){
  const byId = new Map(emps.filter(e=>e?.id).map(e=>[String(e.id),e]));
  const byCode = new Map();
  for(const emp of emps){
    const code = String(emp?.empId || '').trim();
    if(code) byCode.set(code,byCode.has(code) ? null : emp);
  }
  const employeeFor = leave => {
    const id = String(leave.empObjId || leave.empId || '').trim();
    return leave.empObjId ? byId.get(id) : byId.get(id) || byCode.get(id);
  };
  const validRange = row => /^\d{4}-\d{2}-\d{2}$/.test(row?.from) &&
    /^\d{4}-\d{2}-\d{2}$/.test(row?.to) && row.from <= row.to;
  const groupKey = emp => {
    const department = emp && (emp.section || emp.sec);
    return emp?.companyId && emp.managerUid && department ? JSON.stringify([emp.companyId,emp.managerUid,department]) : '';
  };
  const byGroup = new Map();
  for(const leave of leaves){
    if(leave?.status !== 'approved' || !validRange(leave) || [true,'true',1].includes(leave.credit)) continue;
    const emp=employeeFor(leave), group=groupKey(emp);
    if(!group || !emp.name || (leave.autoGenerated && (leave.type==='CO' || /C-?Off|Comp/i.test(String(leave.leaveType||''))) &&
        /Holiday list|worked on|double.?shift|C-Off \+1/i.test(String(leave.reason||'')))) continue;
    if (!byGroup.has(group)) byGroup.set(group,[]);
    byGroup.get(group).push({leave,emp});
  }
  return leave => {
    if(leave?.status!=='pending' || !validRange(leave)) return '';
    const emp=employeeFor(leave), group=byGroup.get(groupKey(emp));
    if(!group) return '';
    const matches = new Map();
    for (const item of group) {
      if(item.emp.id !== emp.id && item.leave.from <= leave.to && item.leave.to >= leave.from) matches.set(item.emp.id,item.emp.name);
    }
    if(!matches.size) return '';
    const names = Array.from(matches.values()).slice(0,5).map(escHtml).join(', ');
    const extra = Math.max(0,matches.size-5);
    return `<p class="card-sub people-leave-impact" data-leave-overlap><strong>${L('इन तारीखों में विभाग में स्वीकृत छुट्टी पर:','Also on approved leave in this department during these dates:')}</strong> ${names}${extra ? ' '+L('और '+extra,'and '+extra+' more') : ''}</p>`;
  };
}
function renderLeaves(){try{updateLeaveFilterCounts()}catch(e){}const leaves=getLeaves(),canApprove=isAdmin()||canApproveLeave(),overlap=canApprove?_buildLeaveOverlapHints(leaves,getEmps()):()=>'';let list=leaves.filter(l=>!!canApprove||l.empId===SESSION.empObjId||"approved"===l.status||"rejected"===l.status);"all"!==_lvFilter&&(list=list.filter(l=>l.status===_lvFilter)),list.sort((a,b)=>new Date(b.from)-new Date(a.from)),document.getElementById("leaveList").innerHTML=list.length?list.map(l=>{const s=SEC[l.section]||SEC.M1,ra=l.reallocations&&l.reallocations.length?`<div style="background:var(--bg2);border:1px solid rgba(163,230,53,.2);border-radius:10px;padding:10px;margin-top:10px">\n      <div style="font-size:10px;font-weight:700;color:var(--sup);margin-bottom:6px;text-transform:uppercase;letter-spacing:1px">${L("🔄 शिफ्ट पुनर्आवंटन","🔄 Shift reallocation")}</div>\n      ${l.reallocations.map(r=>`<div style="display:flex;justify-content:space-between;font-size:11px;padding:4px 0;border-bottom:1px solid var(--border)"><span style="color:var(--muted2)">${fmtShort(r.date)}</span><span style="font-weight:700">${r.coveredBy}</span><span style="color:var(--sup)">${r.fromShift}→${r.toShift}</span></div>`).join("")}\n    </div>`:"";return`<div class="card">\n      <div class="card-row">\n        <div class="card-ico" style="background:var(--daybg)">📅</div>\n        <div class="card-body">\n          <div class="card-name">${escHtml(l.empName)}${(()=>{const c=l.empCode||l.empNo||"";if(c)return` <span style="font-size:12px;font-weight:700;color:var(--muted2)">· #${escHtml(String(c))}</span>`;const emp=(getEmps()||[]).find(e=>e.id===l.empId||e.empId===l.empId),code=emp&&emp.empId?emp.empId:"";return code?` <span style="font-size:12px;font-weight:700;color:var(--muted2)">· #${escHtml(String(code))}</span>`:""})()}</div>\n          <div class="card-tags"><span class="badge ${escHtml(l.section)}">${("function"==typeof secName?secName(l.section):null)||s.label||(typeof secName==='function'?secName(l.section||''):(s.label||s.hi||l.section||''))}</span><span class="badge ${l.status}">${{pending:L("⏳ प्रतीक्षा","⏳ Pending"),approved:L("✅ मंजूर","✅ Approved"),rejected:L("❌ अस्वीकार","❌ Rejected")}[l.status]}</span></div>\n          <div class="card-sub" style="margin-top:6px">${l.leaveType||L("छुट्टी","Leave")} · <b>${l.days}</b> ${L("दिन","days")}${l.coffDate?` · <span style="color:#f97316;font-weight:700">📅 Shift: ${l.coffDate}</span>`:""}</div>\n          <div class="card-meta people-leave-dates">${fmtDate(l.from)}${l.from!==l.to?" → "+fmtDate(l.to):""}</div>
          ${overlap(l)}\n          ${l.reason?`<div style="margin-top:6px;padding:7px 10px;background:var(--card2);border-left:3px solid var(--day);border-radius:0 8px 8px 0;font-size:12px;color:var(--text);font-weight:600">📝 ${escHtml(l.reason)}</div>`:`<div style="margin-top:4px;font-size:11px;color:var(--lv);font-weight:600">⚠️ ${L("कारण नहीं दिया गया","No reason given")}</div>`}\n        </div>\n      </div>${ra}\n      ${(()=>{const k=l._key||l.id||"";return canApproveLeave()?"pending"===l.status?`<div class="action-row">\n        <button type="button" class="act-btn approve" data-leave-key="${k}" onclick="event.stopPropagation();actLeave(this.getAttribute('data-leave-key')||'','approved')">✅ Approve</button>\n        <button type="button" class="act-btn reject"  data-leave-key="${k}" onclick="event.stopPropagation();actLeave(this.getAttribute('data-leave-key')||'','rejected')">❌ Reject</button>\n        <button type="button" class="act-btn edit" data-leave-key="${k}" onclick="event.stopPropagation();openEditLeaveForm(this.getAttribute('data-leave-key')||'')">✏️ Edit</button>\n        <button type="button" class="act-btn reject" data-leave-key="${k}" onclick="event.stopPropagation();deleteLeaveRecord(this.getAttribute('data-leave-key')||'')">🗑️ Delete</button>\n      </div>`:"approved"===l.status?`<div class="action-row">\n        <button type="button" class="act-btn edit" data-leave-key="${k}" onclick="event.stopPropagation();openEditLeaveForm(this.getAttribute('data-leave-key')||'')">✏️ Edit</button>\n        <button type="button" class="act-btn reject" data-leave-key="${k}" onclick="event.stopPropagation();deleteLeaveRecord(this.getAttribute('data-leave-key')||'')">🗑️ Delete</button>\n      </div>`:"":""})()}\n    </div>`}).join(""):`<div class="empty"><div class="empty-icon">🌴</div><div class="empty-text">${L("कोई छुट्टी आवेदन नहीं","No leave applications")}</div></div>`}function openLeaveForm(){
  const emps=getEmps(),me=myEmp();
  const empOptions=isAdmin()?emps.map(e=>`<option value="${e.id}">${escHtml(e.name)} (${escHtml(e.empId||"—")})</option>`).join(""):`<option value="${me?.id||""}">${escHtml(me?.name||SESSION.name)}</option>`;
  // Leave types from manager quota settings (custom types included)
  let typeOpts=[{value:"Casual Leave",code:"CL",label:L("CL — आकस्मिक अवकाश","CL — Casual Leave")},{value:"Sick Leave",code:"SL",label:L("SL — बीमारी का अवकाश","SL — Sick Leave")},{value:"Emergency Leave",code:"EML",label:L("EML — आपातकालीन अवकाश","EML — Emergency Leave")},{value:"Earned Leave",code:"EL",label:L("EL — अर्जित अवकाश","EL — Earned Leave")},{value:"C-Off",code:"CO",label:L("C-Off — प्रतिपूरक अवकाश","C-Off — Compensatory Off")}];
  try{
    const qKey='leaveQuotas/'+((typeof myShiftConfigKey==='function'&&myShiftConfigKey())||(typeof _normMobileKey==='function'&&_normMobileKey(SESSION.managerId||SESSION.mobile))||'default');
    // sync cache if available
    const cached=(typeof _cache!=='undefined'&&_cache.leaveQuotas)||null;
    const q=cached||null;
    if(q && typeof q==='object'){
      const baseCodes={CL:true,SL:true,EL:true,CO:true,other:true,yearStart:true,yearEnd:true,custom:true};
      // if a standard type has 0 quota and was explicitly set, still show it (quota 0 means available but 0 days)
      // Custom leave types stored as extra keys or q.custom array
      if(Array.isArray(q.custom)){
        q.custom.forEach(ct=>{
          if(ct&&ct.name) typeOpts.push({value:ct.name,code:ct.code||ct.name,label:ct.name+(ct.days!=null?(' ('+ct.days+')'):'')});
        });
      }
      Object.keys(q).forEach(k=>{
        if(baseCodes[k]) return;
        if(typeof q[k]==='number' || (q[k]&&typeof q[k]==='object'&&q[k].days!=null)){
          const days=typeof q[k]==='number'?q[k]:q[k].days;
          const name=(q[k]&&q[k].name)||k;
          if(!typeOpts.some(t=>t.value===name||t.code===k))
            typeOpts.push({value:name,code:k,label:name+(days!=null?(' — '+days+' days/yr'):'')});
        }
      });
    }
  }catch(e){}
  // Also try live async load into select after open
  openModal(`<div class="modal-handle"></div>
  <div class="modal-title">🌴 ${L("छुट्टी आवेदन","Leave Applications")}</div>
  <div class="field"><label for="lv_emp">${L("कर्मचारी","Employee")}</label>
    <select id="lv_emp">${empOptions}</select></div>
  <div class="field"><label for="lv_type">${L("छुट्टी का प्रकार","Leave Type")}</label>
    <select id="lv_type" onchange="onLvTypeChange(this)">
      ${typeOpts.map(t=>`<option value="${escHtml(t.value)}">${escHtml(t.label)}</option>`).join("")}
    </select></div>
  <div id="lv_el_info" style="display:none;margin:-4px 0 10px;padding:9px 12px;background:rgba(34,197,94,.08);border:1px solid rgba(34,197,94,.25);border-radius:9px">
    <span style="font-size:12px;color:var(--green);font-weight:700">📊 EL Balance: </span>
    <span id="lv_el_bal" style="font-size:12px;color:var(--text);font-weight:700"></span>
  </div>
  <div id="coff_block" style="display:none">
    <div class="field" style="background:linear-gradient(135deg,rgba(249,115,22,0.12),rgba(168,85,247,0.08));border:1.5px solid #f97316;border-radius:12px;padding:12px 14px;margin-bottom:4px">
      <label for="lv_coffdate" style="color:var(--text);font-weight:800">${L("किस तारीख को काम किया था?","Date worked for Comp-Off")}</label>
      <input type="date" id="lv_coffdate" value="${TODAY_STR}" style="width:100%;padding:10px;background:var(--card);border:1.5px solid var(--border2);border-radius:8px;color:var(--text);font-size:14px;margin-top:6px">
    </div>
  </div>
  <div class="grid2">
    <div class="field"><label for="lv_from">${L("से तारीख","From Date")}</label><input type="date" id="lv_from" value="${TODAY_STR}"></div>
    <div class="field"><label for="lv_to">${L("तक तारीख","To Date")}</label><input type="date" id="lv_to" value="${TODAY_STR}"></div>
  </div>
  <div class="field">
    <label for="lv_reason" style="color:var(--text)">${L("कारण * (अनिवार्य)","Reason * (required)")}</label>
    <div id="lv_reason_chips" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px"></div>
    <textarea id="lv_reason" placeholder="${L("छुट्टी का कारण लिखें... (अनिवार्य)","Leave reason... (required)")}" style="border-color:rgba(244,63,94,.3)" oninput="this.style.borderColor=this.value.trim()?'var(--border2)':'rgba(244,63,94,.3)'"></textarea>
  </div>
  <div class="modal-sticky-actions" style="display:flex;flex-direction:column;gap:8px;margin-top:12px">
  <button class="submit-btn" data-enter-action onclick="submitLeave()">📤 ${L("आवेदन भेजें","Send Application")}</button>
  <button class="cancel-btn" onclick="closeModal()">${L("रद्द करें","Cancel")}</button>
  </div>`);
  // async: merge custom types from Firebase quotas
  (async()=>{
    try{
      const key='leaveQuotas/'+((typeof myShiftConfigKey==='function'&&myShiftConfigKey())||(typeof _normMobileKey==='function'&&_normMobileKey(SESSION.managerId||SESSION.mobile))||'default');
      const q=await fbGet(key);
      if(!q) return;
      const sel=document.getElementById('lv_type'); if(!sel) return;
      const existing=new Set([...sel.options].map(o=>o.value));
      const baseKeys={CL:1,SL:1,EL:1,CO:1,other:1,yearStart:1,yearEnd:1,custom:1};
      if(Array.isArray(q.custom)){
        q.custom.forEach(ct=>{
          if(ct&&ct.name&&!existing.has(ct.name)){
            const opt=document.createElement('option');
            opt.value=ct.name; opt.textContent=ct.name+(ct.days!=null?(' — '+ct.days+' days/yr'):'');
            sel.appendChild(opt); existing.add(ct.name);
          }
        });
      }
      Object.keys(q).forEach(k=>{
        if(baseKeys[k]) return;
        const days=typeof q[k]==='number'?q[k]:(q[k]&&q[k].days);
        const name=(q[k]&&q[k].name)||k;
        if(existing.has(name)) return;
        const opt=document.createElement('option');
        opt.value=name; opt.textContent=name+(days!=null?(' — '+days+' days/yr'):'');
        sel.appendChild(opt);
      });
    }catch(e){}
  })();
  setTimeout(()=>{onLvTypeChange(document.getElementById("lv_type"))},50);
}
function onLvTypeChange(sel){
  const v=sel?sel.value:(document.getElementById("lv_type")||{}).value;
  const coffBlock=document.getElementById("coff_block");
  coffBlock&&(coffBlock.style.display="C-Off"===v?"block":"none");
  const elInfo=document.getElementById("lv_el_info");
  if(elInfo&&"Earned Leave"===v){
    const empId=(document.getElementById("lv_emp")||{}).value||"";
    const used=getLeaves().filter(l=>l.empId===empId&&"Earned Leave"===l.leaveType&&"rejected"!==l.status).reduce((s,l)=>s+(l.days||1),0);
    document.getElementById("lv_el_bal").textContent=used+" used · "+(20-used)+" available / 20 max";
    elInfo.style.display="block";
  }else elInfo&&(elInfo.style.display="none");
  const en=(typeof _lang!=='undefined'&&_lang&&_lang!=='hi');
  const chipsMap={
    "Sick Leave": en?["Fever","Cold / Cough","Stomach pain","Injury","Hospital Visit","Doctor Appointment","Family Member Sick"]:["बुखार / Fever","सर्दी-खाँसी","पेट दर्द","चोट / Injury","Hospital Visit","Doctor Appointment","Family Member Sick"],
    "Casual Leave": en?["Personal work","Home work","Going out","Wedding","Family event","Rest / Fatigue","Other Personal Work"]:["व्यक्तिगत कार्य","घर का काम","बाहर जाना है","शादी समारोह","पारिवारिक कार्यक्रम","थकान / Rest","Other Personal Work"],
    "Emergency Leave": en?["Home emergency","Family illness","Accident","Sudden travel","Bereavement","Emergency Medical"]:["घर में आपातकाल","परिवार की बीमारी","दुर्घटना","अचानक यात्रा","मृत्यु / Bereavement","Emergency Medical"],
    "Earned Leave": en?["Annual leave","Going home","Long travel","Meet family","Festival","Marriage"]:["वार्षिक छुट्टी","घर जाना है","लंबी यात्रा","परिवार से मिलना","त्योहार","शादी / Marriage"],
    "C-Off": en?["Did extra shift","Duty on W-Off","Worked on holiday","Emergency duty"]:["Extra shift की थी","W-Off पर duty","Holiday पर काम","Emergency duty"]
  };
  const chips=chipsMap[v]||(en?["Personal reason","Family reason","Other"]:["व्यक्तिगत कारण","पारिवारिक कारण","Other"]);
  const chipsEl=document.getElementById("lv_reason_chips");
  chipsEl&&(chipsEl.innerHTML=chips.map(r=>`<button type="button" onclick="selectLeaveReason(this,'${String(r).replace(/'/g,"\\'")}')"
      style="padding:7px 12px;border-radius:20px;border:1.5px solid var(--border2);
      background:var(--card);color:var(--muted2);font-size:12px;font-weight:700;
      cursor:pointer;font-family:inherit;transition:all .15s;white-space:nowrap">${r}</button>`).join(""));
}
function selectLeaveReason(btn,reason){
  document.querySelectorAll("#lv_reason_chips button").forEach(b=>{b.style.background="var(--card)",b.style.color="var(--muted2)",b.style.borderColor="var(--border2)"});
  btn.style.background="rgba(249,115,22,.12)",btn.style.color="var(--m1)",btn.style.borderColor="var(--m1)";
  const ta=document.getElementById("lv_reason");
  ta&&(ta.value=reason,ta.style.borderColor="var(--border2)");
}
async function submitLeave(){const empId=document.getElementById("lv_emp").value,from=document.getElementById("lv_from").value,to=document.getElementById("lv_to").value,type=document.getElementById("lv_type").value,reason=document.getElementById("lv_reason").value.trim();if(!empId||!from||!to)return void toast(L("सभी जानकारी भरें","Fill in all details"));if(!reason){const ta=document.getElementById("lv_reason");return ta&&(ta.style.borderColor="var(--lv)",ta.focus()),void toast(L("⚠️ कारण लिखना अनिवार्य है","⚠️ Reason is required"))}const emp=getEmps().find(e=>e.id===empId);if(!emp)return void toast(L("कर्मचारी नहीं मिला","Employee not found"));const days=dateRange(from,to).length,coffDateEl=document.getElementById("lv_coffdate"),coffDate="C-Off"===type&&coffDateEl?coffDateEl.value:null;if("C-Off"===type&&!coffDate)return void toast(L("⚠️ C-Off के लिए Shift Date जरूरी है","⚠️ Shift date is required for C-Off"));const newDates=dateRange(from,to),existingLvs=getLeaves().filter(l=>l.empId===empId&&"rejected"!==l.status);for(const el of existingLvs){const exDates=dateRange(el.from,el.to),clash=newDates.filter(d=>exDates.includes(d));if(clash.length){const clashStr=clash.map(d=>new Date(d+"T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short"})).join(", ");return void toast(L("⚠️ Duplicate Leave! इन dates पर पहले से application है: ","⚠️ Duplicate leave! Already applied for: ")+clashStr)}}if("Earned Leave"===type){const usedEL=getLeaves().filter(l=>l.empId===empId&&"Earned Leave"===l.leaveType&&"rejected"!==l.status).reduce((s,l)=>s+(l.days||1),0);if(usedEL+days>20)return void toast(L("⚠️ EL Limit पार! Available: ","⚠️ EL limit exceeded! Available: ")+(20-usedEL)+L(" दिन"," days"))}const key=await fbPush("leaves",{empId:emp.id,empName:emp.name,empCode:emp.empId||"",section:emp.sec,from:from,to:to,days:days,leaveType:type,reason:reason,coffDate:coffDate||null,status:"pending",appliedAt:(new Date).toISOString(),reallocations:[]});await fbUpdate(`leaves/${key}`,{_key:key}),closeModal(),toast(L("✅ छुट्टी आवेदन भेज दिया गया!","✅ Leave application submitted!"));try{const mgrId=emp.managerId||SESSION.managerId||"",datesStr=from===to?from:from+" → "+to;await _notifyMappedManagerAfterMemberAction("leave",{managerId:mgrId,empObjId:emp.id,name:emp.name,dates:datesStr,date:from,leaveType:type,reason:reason,days:days,reqKey:key,notifBody:(emp.name||"")+" · "+datesStr+" · "+(type||"Leave")})}catch(e){console.warn("[leave notify mgr]",e)}}async function actLeave(key,status){if(!canApproveLeave())return void toast(L("❌ अवकाश स्वीकृति की अनुमति नहीं है","❌ No leave approve permission"));if(!(key=String(key||"").trim())||"undefined"===key||"null"===key)try{const snap=await fbGet("leaves");_cache.leaves=_normalizeLeavesSnap(snap);const pending=(getLeaves()||[]).filter(l=>"pending"===l.status);1===pending.length&&(key=pending[0]._key||pending[0].id||"")}catch(e){}if(!key||"undefined"===key||"null"===key){toast(L("❌ Leave key missing — app data refresh हो रहा है, 2 सेकंड बाद Approve फिर दबाएँ","❌ Leave key missing — data refreshing, try Approve again in 2 seconds"));try{const snap=await fbGet("leaves");_cache.leaves=_normalizeLeavesSnap(snap),"function"==typeof renderPending&&renderPending()}catch(e){}return}try{if("function"==typeof _ensureWriteAuth&&!await _ensureWriteAuth())return void toast(L("❌ Phone ओटीपी सत्यापन करें — फिर Approve दबाएँ","❌ Verify phone OTP — then press Approve"))}catch(e){return void toast(L("❌ प्रमाणीकरण: ","❌ Auth: ")+(e.message||e))}let leave=(getLeaves()||[]).find(l=>l&&(l._key===key||l.id===key));if(!leave)try{const remote=await fbGet("leaves/"+key);remote&&(leave={...remote,_key:key})}catch(e){}if(leave)try{if("approved"===status){let suggestion=null;try{suggestion=checkShiftCoverage(leave)}catch(e){suggestion=null}if(suggestion&&suggestion.length)return void showWarnModal(leave,suggestion,key);await approveLeave(key,leave,[])}else{await fbUpdate("leaves/"+key,{status:"rejected",rejectedAt:(new Date).toISOString(),rejectedBy:SESSION.name||""});try{if(_cache.leaves){const ix=_cache.leaves.findIndex(l=>l._key===key||l.id===key);ix>=0&&(_cache.leaves[ix].status="rejected")}}catch(e){}toast(L('❌ अवकाश अस्वीकृत','❌ Leave rejected'));try{"function"==typeof renderPending&&renderPending()}catch(e){}try{"function"==typeof renderLeaves&&renderLeaves()}catch(e){}}}catch(err){console.error("[actLeave]",err),toast(L("❌ Approve failed: ","❌ Approve failed: ")+(err.message||err.code||err)+L(" — Phone OTP + rules check करें"," — verify Phone OTP + rules"))}else toast(L("❌ Leave record नहीं मिला: ","❌ Leave record not found: ")+key)}function openEditLeaveForm(key){if(!canApproveLeave())return void toast(L("❌ अवकाश संपादन की अनुमति नहीं है","❌ No leave edit permission"));key=String(key||"").trim();const leave=(getLeaves()||[]).find(l=>l&&(l._key===key||l.id===key));if(!leave)return void toast(L("❌ Leave record नहीं मिला","❌ Leave record not found"));const typeOpts=["Casual Leave","Sick Leave","Emergency Leave","Earned Leave","C-Off"].map(t=>`<option value="${t}" ${leave.leaveType===t?"selected":""}>${t}</option>`).join("");openModal(`<div class="modal-handle"></div>\n  <div class="modal-title">✏️ Edit Leave — ${escHtml(leave.empName||"")}</div>\n  <div style="font-size:12px;color:var(--muted2);margin:-6px 0 12px">Status: <b style="color:var(--text)">${leave.status}</b> · Manager / authorized only</div>\n  <div class="field"><label>Leave Type</label>\n    <select id="elv_type">${typeOpts}</select></div>\n  <div class="grid2">\n    <div class="field"><label>From</label><input type="date" id="elv_from" value="${leave.from||""}"></div>\n    <div class="field"><label>To</label><input type="date" id="elv_to" value="${leave.to||""}"></div>\n  </div>\n  <div class="field" id="elv_coff_wrap" style="${"C-Off"===leave.leaveType?"":"display:none"}">\n    <label>C-Off Shift Date</label>\n    <input type="date" id="elv_coffdate" value="${leave.coffDate||""}">\n  </div>\n  <div class="field"><label>Reason</label>\n    <textarea id="elv_reason" rows="3" style="width:100%;padding:10px;border-radius:10px;border:1.5px solid var(--border2);background:var(--card);color:var(--text);font-family:inherit;font-size:13px;resize:vertical">${escHtml(leave.reason||"")}</textarea>\n  </div>\n  <button class="submit-btn" onclick="saveEditedLeave('${key}')">💾 Save Changes</button>\n  <button type="button" onclick="closeModal()" style="width:100%;margin-top:8px;padding:12px;border-radius:12px;border:1px solid var(--border2);background:transparent;color:var(--muted2);font-weight:700;cursor:pointer">Cancel</button>\n  <script>\n    (function(){\n      var sel=document.getElementById('elv_type');\n      if(sel) sel.onchange=function(){\n        var w=document.getElementById('elv_coff_wrap');\n        if(w) w.style.display = this.value==='C-Off' ? '' : 'none';\n      };\n    })();\n  <\/script>`)}async function saveEditedLeave(key){if(!canApproveLeave())return void toast(L("❌ अवकाश संपादन की अनुमति नहीं है","❌ No leave edit permission"));key=String(key||"").trim();const from=(document.getElementById("elv_from")||{}).value,to=(document.getElementById("elv_to")||{}).value,leaveType=(document.getElementById("elv_type")||{}).value,reason=((document.getElementById("elv_reason")||{}).value||"").trim(),coffDate=(document.getElementById("elv_coffdate")||{}).value||null;if(!from||!to)return void toast(L("तारीख भरें","Enter dates"));if(!reason)return void toast(L("⚠️ कारण जरूरी है","⚠️ Reason is required"));if(new Date(to)<new Date(from))return void toast(L("❌ To date From से पहले नहीं हो सकती","❌ To date cannot be before From"));if("C-Off"===leaveType&&!coffDate)return void toast(L("⚠️ C-Off के लिए Shift Date जरूरी","⚠️ Shift date is required for C-Off"));const days=dateRange(from,to).length;try{if("function"==typeof _ensureWriteAuth&&!await _ensureWriteAuth())return void toast(L("❌ Phone ओटीपी सत्यापन करें","❌ Verify phone OTP"))}catch(e){return void toast(L("❌ प्रमाणीकरण: ","❌ Auth: ")+(e.message||e))}try{const patch={from:from,to:to,days:days,leaveType:leaveType,reason:reason,coffDate:"C-Off"===leaveType?coffDate:null,editedAt:(new Date).toISOString(),editedBy:SESSION.name||""};await fbUpdate("leaves/"+key,patch);try{if(_cache.leaves){const ix=_cache.leaves.findIndex(l=>l._key===key||l.id===key);ix>=0&&Object.assign(_cache.leaves[ix],patch)}}catch(e){}closeModal(),toast(L('✅ अवकाश अपडेट','✅ Leave updated'));try{"function"==typeof renderLeaves&&renderLeaves()}catch(e){}try{"function"==typeof renderPending&&renderPending()}catch(e){}try{"function"==typeof renderSchedule&&renderSchedule()}catch(e){}}catch(err){console.error("[saveEditedLeave]",err),toast(L("❌ अपडेट विफल: ","❌ Update failed: ")+(err.message||err.code||err))}}async function deleteLeaveRecord(key){if(!canApproveLeave())return void toast(L("❌ अवकाश हटाने की अनुमति नहीं है","❌ No leave delete permission"));key=String(key||"").trim();const leave=(getLeaves()||[]).find(l=>l&&(l._key===key||l.id===key));if(leave){if(await confirmModal("🗑️ Delete Leave",(leave.empName||"")+" · "+fmtDate(leave.from)+(leave.from!==leave.to?" → "+fmtDate(leave.to):"")+"\n"+(leave.leaveType||"")+" · "+leave.status+"\n\nDelete this leave permanently?","🗑️ Delete","Cancel","act-btn reject")){try{if("function"==typeof _ensureWriteAuth&&!await _ensureWriteAuth())return void toast(L("❌ Phone ओटीपी सत्यापन करें","❌ Verify phone OTP"))}catch(e){return void toast(L("❌ प्रमाणीकरण: ","❌ Auth: ")+(e.message||e))}try{await fbRemove("leaves/"+key);try{_cache.leaves&&(_cache.leaves=_cache.leaves.filter(l=>!(l._key===key||l.id===key)))}catch(e){}toast(L('🗑️ अवकाश हटाया','🗑️ Leave deleted'));try{"function"==typeof renderLeaves&&renderLeaves()}catch(e){}try{"function"==typeof renderPending&&renderPending()}catch(e){}try{"function"==typeof renderSchedule&&renderSchedule()}catch(e){}}catch(err){console.error("[deleteLeaveRecord]",err),toast(L("❌ हटाना विफल: ","❌ Delete failed: ")+(err.message||err.code||err))}}}else toast(L("❌ Leave record नहीं मिला","❌ Leave record not found"))}function checkShiftCoverage(leave){const emps=getEmps(),suggestions=[];return dateRange(leave.from,leave.to).forEach(d=>{const emp=emps.find(e=>e.id===leave.empId);if(!emp)return;const sh=getShift(emp,d);if(!["D","N"].includes(sh))return;const secType=SEC[emp.sec]?.type;if(!secType||"sup"===secType||"mgr"===secType)return;const min="metalliser"===secType?CFG.minShift.metalliser:CFG.minShift.slitter;if(emps.filter(e=>e.sec===emp.sec&&e.id!==emp.id).filter(e=>getShift(e,d)===sh).length<min){const supervisor=findBestSupervisor(secType,sh,d,emps);supervisor?suggestions.push({date:d,shift:sh,supervisor:supervisor,section:emp.sec,secType:secType}):suggestions.push({date:d,shift:sh,supervisor:null,section:emp.sec,secType:secType})}}),suggestions.length>0?suggestions:null}function findBestSupervisor(secType,shift,date,emps){const candidates=[];Object.entries(SUP_COVERAGE).forEach(([name,cfg])=>{if(!cfg.covers.includes(secType))return;const sup=emps.find(e=>e.name===name);if(!sup)return;const supShift=getShift(sup,date);if("O"!==supShift&&"L"!==supShift&&"C/O"!==supShift&&"CO"!==supShift)if(supShift!==shift){if("D"===supShift||"N"===supShift){const prevDate=addDays(date,-1);return void(getShift(sup,prevDate)!==shift&&supShift===shift||candidates.push({sup:sup,cfg:cfg,currentShift:supShift,burden:2}))}"G"!==supShift&&"GP"!==supShift||candidates.push({sup:sup,cfg:cfg,currentShift:supShift,burden:1})}else candidates.push({sup:sup,cfg:cfg,currentShift:supShift,burden:0})}),candidates.sort((a,b)=>a.burden!==b.burden?a.burden-b.burden:a.cfg.priority-b.cfg.priority);const best=candidates.find(c=>c.burden<=1)||candidates[0];return best&&(best.sup._suggestedFromShift=best.currentShift,best.sup._burden=best.burden),best?.sup||null}function showWarnModal(leave,suggestions,leaveKey){const validSuggestions=suggestions.filter(s=>s.supervisor),html=`<div class="modal-handle"></div>\n  <div class="warn-header"><div class="warn-icon">⚠️</div><div><div class="warn-title">शिफ्ट में कमी</div><div style="font-size:12px;color:var(--muted2)">${escHtml(leave.empName)} की छुट्टी मंजूर करने से</div></div></div>\n  <div style="font-size:13px;color:var(--text);margin-bottom:12px">नीचे दी गई तारीखों में मैनपावर कम हो जाएगा:</div>\n  ${suggestions.map(s=>`<div class="card" style="margin-bottom:8px">\n    <div style="font-size:13px;font-weight:700;color:var(--lv)">${fmtDate(s.date)} · ${"D"===s.shift?"दिन":"रात"} शिफ्ट</div>\n    <div style="font-size:12px;color:var(--muted2);margin-top:4px">${secName(s.section)} में न्यूनतम से कम होगा</div>\n    ${s.supervisor?`<div class="suggestion-card">\n      <div class="suggestion-name">💡 सुझाव: ${escHtml(s.supervisor.name)}</div>\n      <div class="suggestion-reason">${0===s.supervisor._burden?"✅ पहले से "+("D"===s.shift?"दिन":"रात")+" शिफ्ट में हैं — कोई extra burden नहीं":1===s.supervisor._burden?"🟡 General shift में हैं — "+("D"===s.shift?"दिन":"रात")+" शिफ्ट में लगाया जा सकता है":"⚠️ "+("N"===s.supervisor._suggestedFromShift?"रात":"दिन")+" शिफ्ट में हैं — shift change होगी, confirm करें"}</div>\n    </div>`:'<div style="font-size:12px;color:var(--lv);padding:8px 0">⚠️ कोई उपलब्ध Supervisor नहीं</div>'}\n  </div>`).join("")}\n  <div class="action-row" style="margin-top:14px">\n    <button class="act-btn approve" onclick="confirmApproveLeave('${leaveKey}')">✅ फिर भी मंजूर करें${validSuggestions.length>0?" + Supervisor लगाएं":""}</button>\n    <button class="act-btn reject" onclick="closeWarnModal()">${L("रद्द करें","Cancel")}</button>\n  </div>`;document.getElementById("warnBody").innerHTML=html,document.getElementById("warnOverlay").classList.add("open"),document.getElementById("warnOverlay").onclick=closeWarnModal,document.getElementById("warnBody").onclick=e=>e.stopPropagation()}function closeWarnModal(){document.getElementById("warnOverlay").classList.remove("open")}async function confirmApproveLeave(leaveKey){closeWarnModal();const leave=getLeaves().find(l=>l._key===leaveKey);if(!leave)return;const suggestions=checkShiftCoverage(leave)||[];await approveLeave(leaveKey,leave,suggestions)}async function approveLeave(leaveKey,leave,suggestions){if(suggestions=suggestions||[],!(leaveKey=String(leaveKey||leave._key||"").trim()))return void toast(L('❌ अवकाश कुंजी अनुपलब्ध','❌ Leave key missing'));try{if("function"==typeof _ensureWriteAuth&&!await _ensureWriteAuth())return void toast(L('❌ फ़ोन सत्यापन आवश्यक','❌ Phone verify required'))}catch(e){}const reallocations=suggestions.filter(s=>s&&s.supervisor).map(s=>({date:s.date,coveredBy:s.supervisor.name,coveredById:s.supervisor.id,toShift:s.shift}));try{await window._fbCall('approveLeave',{key:leaveKey,coverage:reallocations});_cache.overrides=await fbGet('overrides')||{};try{if(_cache.leaves){const ix=_cache.leaves.findIndex(l=>l._key===leaveKey||l.id===leaveKey);ix>=0&&(_cache.leaves[ix].status="approved")}}catch(e){}toast(L('✅ अवकाश स्वीकृत — अनुसूची अपडेट','✅ Leave approved — schedule updated'));try{"function"==typeof renderPending&&renderPending()}catch(e){}try{"function"==typeof renderLeaves&&renderLeaves()}catch(e){}try{"function"==typeof renderSchedule&&renderSchedule()}catch(e){}try{"function"==typeof renderDeviceTransferRequests&&renderDeviceTransferRequests()}catch(e){}}catch(err){return console.error("[approveLeave]",err),void toast(L("❌ सहेजना विफल: ","❌ Save failed: ")+(err.message||err.code||err))}try{const emp=getEmps().find(e=>e.id===leave.empId||e.empId===leave.empId);if(emp&&emp.phone&&10===emp.phone.length){const fromFmt=new Date(leave.from).toLocaleDateString("function"==typeof mpLocale?mpLocale():"en-IN",{day:"numeric",month:"short",year:"numeric"}),toFmt=new Date(leave.to).toLocaleDateString("function"==typeof mpLocale?mpLocale():"en-IN",{day:"numeric",month:"short",year:"numeric"}),days=dateRange(leave.from,leave.to).length,leaveTypeLabel="CL"===leave.type?"Casual Leave":"SL"===leave.type?"Sick Leave":"EL"===leave.type?"Earned Leave":leave.type||"Leave";let datesStr=fromFmt+(leave.from!==leave.to?" → "+toFmt:"")+" ("+days+"d)";leave.reason&&(datesStr+="\n"+leave.reason),reallocations.length>0&&(datesStr+="\n",reallocations.forEach(r=>{const rFmt=new Date(r.date).toLocaleDateString("function"==typeof mpLocale?mpLocale():"en-IN",{day:"numeric",month:"short"});datesStr+="• "+rFmt+": "+r.coveredBy+"\n"}));let waMsg="function"==typeof buildWAForEmp?buildWAForEmp("waLeaveApproved",emp,{dates:datesStr,reason:leaveTypeLabel||""}):"✅ Leave approved\n"+datesStr;"function"==typeof _appendWaAppLink&&(waMsg=_appendWaAppLink(waMsg)),setTimeout(()=>{openWA(emp.phone,waMsg)},400)}}catch(waErr){console.warn("[Leave WA] error:",waErr)}try{await pushShiftNotification(leave.empId,leave.empName||"",leave.from,"","LEAVE_APPROVED",SESSION.name||"Admin")}catch(e){}renderAll()}const RESIGN_REASONS=[
{v:"new_job",hi:"🏢 नई नौकरी मिल गई",en:"🏢 Got New Job"},
{v:"personal",hi:"👤 व्यक्तिगत कारण",en:"👤 Personal Reason"},
{v:"health",hi:"🏥 स्वास्थ्य कारण",en:"🏥 Health Issue"},
{v:"family",hi:"👨‍👩‍👧 पारिवारिक कारण",en:"👨‍👩‍👧 Family Reason"},
{v:"education",hi:"📚 पढ़ाई / Higher Education",en:"📚 Higher Education"},
{v:"relocation",hi:"🚚 शहर बदलना",en:"🚚 Relocation"},
{v:"salary",hi:"💰 वेतन असंतोष",en:"💰 Salary Issue"},
{v:"work_environment",hi:"🏭 कार्य वातावरण",en:"🏭 Work Environment"},
{v:"terminated",hi:"⚠️ सेवा समाप्ति",en:"⚠️ Terminated by Company"},
{v:"absconding",hi:"🚫 बिना सूचना गया",en:"🚫 Absconding"},
{v:"other",hi:"📋 अन्य",en:"📋 Other"}
];
function openResignationForm(){const emps=getEmps().filter(e=>"resigned"!==e.status),me=myEmp(),empOptions=isAdmin()||isMgr()?emps.map(e=>`<option value="${e.id}">${escHtml(e.name)} (${escHtml(e.empId||"—")} · ${secName(e.sec)})</option>`).join(""):`<option value="${me?.id||""}">${escHtml(me?.name||SESSION.name)}</option>`,reasonOptions=RESIGN_REASONS.map(r=>{const lab=(typeof _lang!=='undefined'&&_lang&&_lang!=='hi')?(r.en||r.hi||r.label):(r.hi||r.en||r.label);return `<option value="${r.v}">${escHtml(lab)}</option>`;}).join("");openModal(`<div class="modal-handle"></div>\n  <div style="text-align:center;margin-bottom:14px">\n    <div style="font-size:40px;margin-bottom:6px">📝</div>\n    <div class="modal-title" style="margin-bottom:4px">${L("Resignation / त्यागपत्र","Resignation")}</div>\n    <div style="font-size:14px;color:var(--lv);font-weight:700">⚠️ ${L("यह कार्रवाई अपरिवर्तनीय है","This action is irreversible")}</div>\n  </div>\n  \n  <div class="field"><label>${L("कर्मचारी का नाम","Employee Name")}</label>\n    <select id="res_emp">${empOptions}</select></div>\n  \n  <div class="field"><label>${L("Resignation का कारण","Reason for Resignation")}</label>\n    <select id="res_reason">${reasonOptions}</select></div>\n  \n  <div class="field"><label>${L("अंतिम कार्य दिवस","Last Working Day")}</label>\n    <input type="date" id="res_lastday" value="${addDays(TODAY_STR,30)}"></div>\n  \n  <div class="field"><label>${L("विवरण / टिप्पणी (Optional)","Description / Note (Optional)")}</label>\n    <textarea id="res_notes" placeholder="${L("कोई अतिरिक्त जानकारी...","Any additional info...")}"></textarea></div>\n  \n  <div class="field">\n    <label>${L("📸 Offer Letter / Resignation Letter Upload करें (Optional)","📸 Upload Offer Letter / Resignation Letter (Optional)")}</label>\n    <div id="res_img_preview" style="display:none;margin-bottom:8px;border-radius:10px;overflow:hidden;max-height:200px;position:relative">\n      <img id="res_img_thumb" style="width:100%;max-height:200px;object-fit:cover;border-radius:10px" src="">\n      <button onclick="clearResignImg()" style="position:absolute;top:6px;right:6px;background:rgba(0,0,0,.7);border:none;color:#fff;border-radius:50%;width:26px;height:26px;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center">✕</button>\n    </div>\n    <label for="res_img_input" style="display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.06);border:1.5px dashed rgba(255,255,255,.2);border-radius:10px;padding:14px;cursor:pointer;color:var(--muted2);font-size:14px;font-weight:600">\n      ${L("📷 Photo चुनें या यहाँ tap करें","📷 Choose PHOTO or TAP here")}\n      <input type="file" id="res_img_input" accept="image/*" style="display:none" onchange="previewResignImg(this)">\n    </label>\n  </div>\n  \n  <button class="submit-btn" style="background:linear-gradient(135deg,var(--lv),#9f1239);box-shadow:0 4px 20px rgba(244,63,94,.3)" onclick="submitResignation()">\n    ${L("📤 Resignation भेजें","📤 Send Resignation")}\n  </button>\n  <button class="cancel-btn" onclick="closeModal()">${L("रद्द करें","Cancel")}</button>`)}function previewResignImg(input){const file=input.files[0];if(!file)return;if(file.size>10485760)return toast(L("⚠️ फोटो 10MB से छोटी होनी चाहिए","⚠️ Photo must be under 10MB")),void(input.value="");const reader=new FileReader;reader.onload=e=>{document.getElementById("res_img_thumb").src=e.target.result,document.getElementById("res_img_preview").style.display="block"},reader.readAsDataURL(file)}function clearResignImg(){document.getElementById("res_img_thumb").src="",document.getElementById("res_img_preview").style.display="none",document.getElementById("res_img_input").value=""}async function submitResignation(){const empId=document.getElementById("res_emp").value,reason=document.getElementById("res_reason").value,lastDay=document.getElementById("res_lastday").value,notes=document.getElementById("res_notes").value;if(!empId)return void toast(L("कर्मचारी चुनें","Select employee"));if(!reason)return void toast(L("कारण चुनें","Select reason"));if(!lastDay)return void toast(L("अंतिम दिन चुनें","Select last day"));const emp=getEmps().find(e=>e.id===empId);if(!emp)return void toast(L("कर्मचारी नहीं मिला","Employee not found"));try{const existingRes=await fbGet("resignations");if(existingRes){const dup=Object.values(existingRes).find(r=>!(r.empId!==empId&&r.empObjId!==empId&&r.empCode!==emp.empId||"pending"!==r.status&&"approved"!==r.status));if(dup){const msg="pending"===dup.status?L("⚠️ इस कर्मचारी का resignation पहले से pending है","⚠️ Resignation already pending for this employee"):L("⚠️ इस कर्मचारी का resignation पहले से approved है","⚠️ Resignation already approved for this employee");return void toast(msg)}}}catch(e){console.warn("[resignation] duplicate check:",e.message)}let imgData=null;const imgInput=document.getElementById("res_img_input");if(imgInput&&imgInput.files&&imgInput.files[0]){imgData=await new Promise(res=>{const reader=new FileReader;reader.onload=e=>res(e.target.result),reader.readAsDataURL(imgInput.files[0])});try{imgData=await compressImage(imgData,800,.6)}catch(e){}}const reasonLabel=RESIGN_REASONS.find(r=>r.v===reason)?.label||reason,resObj={empId:empId,empObjId:emp.id,empName:emp.name,empCode:emp.empId,section:emp.sec,designation:emp.designation||"",reason:reason,reasonLabel:reasonLabel,lastWorkingDay:lastDay,notes:notes||"",status:"pending",submittedBy:SESSION.name,submittedById:SESSION.empObjId||"admin",submittedAt:(new Date).toISOString(),managerId:(typeof _normMobileKey==='function'?_normMobileKey(emp.managerId||SESSION.managerId||SESSION.mobile||''):String(emp.managerId||SESSION.mobile||'').replace(/\D/g,'').slice(-10)),companyId:SESSION.companyId||emp.companyId||''};imgData&&(resObj.photo=imgData);try{const key=await fbPush("resignations",resObj);await fbUpdate("resignations/"+key,{_key:key}),closeModal(),toast(L("📝 Resignation request भेज दी गई!","📝 Resignation request submitted!"));try{await notifyAdmin("📝 Resignation Request",emp.name+" ("+emp.empId+") ने resignation भेजा — "+reasonLabel)}catch(e){}renderResignations()}catch(e){toast(L("❌ त्रुटि: ","❌ Error: ")+(e.message||e))}}function renderResignations(){const el=document.getElementById("resignList");el&&fbGet("resignations").then(data=>{let list=data?Object.values(data):[];
if(typeof isAdmin==='function'&&isAdmin()){
  // admin: all
}else if(typeof isMgr==='function'&&isMgr()){
  const ids=typeof _teamEmpIdSet==='function'?_teamEmpIdSet():new Set((typeof getEmps==='function'?getEmps():[]).map(e=>e&&e.id).filter(Boolean));
  const myKey=typeof _normMobileKey==='function'?_normMobileKey(SESSION.mobile||''):'';
  list=list.filter(r=>{
    if(!r)return false;
    if(r.empId&&(ids.has(r.empId)||ids.has(String(r.empId))))return true;
    if(r.submittedById&&(ids.has(r.submittedById)||r.submittedById===SESSION.empObjId))return true;
    if(r.managerId&&myKey&&(String(r.managerId)===myKey||(typeof _normMobileKey==='function'&&_normMobileKey(r.managerId)===myKey)))return true;
    if(r.empId===SESSION.empObjId||r.submittedById===SESSION.empObjId)return true;
    return false;
  });
}else{
  list=list.filter(r=>r.empId===SESSION.empObjId||r.submittedById===SESSION.empObjId);
}
list.sort((a,b)=>new Date(b.submittedAt||0)-new Date(a.submittedAt||0)),list.length?el.innerHTML='<div class="stitle" style="margin-top:14px">📝 Resignation Requests</div>'+list.map(r=>{const secInfo=SEC[r.section]||SEC.M1,statusMap={pending:L("⏳ प्रतीक्षा","⏳ Pending"),approved:L("✅ स्वीकार","✅ Accepted"),rejected:L("❌ अस्वीकार","❌ Rejected")},statusColor={pending:"var(--day)",approved:"var(--green)",rejected:"var(--lv)"}[r.status]||"var(--muted)",fmtLwd=r.lastWorkingDay?new Date(r.lastWorkingDay).toLocaleDateString("function"==typeof mpLocale?mpLocale():"en-IN",{day:"numeric",month:"short",year:"numeric"}):"—";return`<div class="card" style="border-left:3px solid var(--lv)">\n        <div class="card-row">\n          <div class="card-ico" style="background:var(--lvbg)">📝</div>\n          <div class="card-body">\n            <div class="card-name" style="color:var(--lv)">${escHtml(r.empName)}</div>\n            <div style="font-size:14px;color:var(--muted2);margin-top:2px">${escHtml(r.empCode||"")} · ${("function"==typeof secName?secName(r.section):null)||secInfo.label||secInfo.hi||""} · ${escHtml(r.designation||"")}</div>\n            <div class="card-tags" style="margin-top:6px">\n              <span class="badge ${escHtml(r.section)}">${("function"==typeof secName?secName(r.section):null)||secInfo.label||secInfo.hi||""}</span>\n              <span style="display:inline-flex;align-items:center;padding:3px 10px;border-radius:5px;font-size:13px;font-weight:700;background:var(--lvbg);color:var(--lv)">RESIGNATION</span>\n              <span style="display:inline-flex;align-items:center;padding:3px 10px;border-radius:5px;font-size:13px;font-weight:700;color:${statusColor}">${statusMap[r.status]||r.status}</span>\n            </div>\n            <div style="margin-top:8px;background:rgba(244,63,94,.05);border:1px solid rgba(244,63,94,.18);border-radius:8px;padding:10px">\n              <div style="font-size:12px;font-weight:800;color:var(--lv);text-transform:uppercase;letter-spacing:1px;margin-bottom:5px">📋 कारण</div>\n              <div style="font-size:14px;color:var(--text)">${escHtml(r.reasonLabel||r.reason)}</div>\n              ${r.notes?`<div style="font-size:13px;color:var(--muted2);margin-top:4px">${escHtml(r.notes)}</div>`:""}\n            </div>\n            <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:8px;font-size:13px;color:var(--muted2)">\n              <span>📅 Last Day: <b style="color:#fff">${fmtLwd}</b></span>\n              <span>📝 By: ${escHtml(r.submittedBy||"")}</span>\n              <span>${new Date(r.submittedAt).toLocaleDateString("function"==typeof mpLocale?mpLocale():"en-IN",{day:"numeric",month:"short"})}</span>\n            </div>\n            ${r.photo?`<div style="margin-top:8px;border-radius:10px;overflow:hidden;cursor:pointer" onclick="viewResignPhoto(this)">\n              <img src="${r.photo}" style="width:100%;max-height:180px;object-fit:cover;border-radius:10px;display:block">\n            </div>`:""}\n          </div>\n        </div>\n        ${(isAdmin()||isMgr())&&"pending"===r.status?`<div class="action-row" style="margin-top:10px;display:flex;gap:8px">\n          <button class="act-btn approve" onclick="approveResignation('${r._key}')">${L("✅ Accept करें","✅ Accept")}</button>\n          <button class="act-btn reject" onclick="rejectResignation('${r._key}')">❌ Reject करें</button>\n        </div>`:""}\n        ${"approved"===r.status?`<div style="background:rgba(34,197,94,.08);border:1px solid rgba(34,197,94,.2);border-radius:8px;padding:10px;margin-top:8px">\n          <div style="font-size:14px;color:var(--green);font-weight:700">✅ Resignation approved — शेड्यूल से हटाया गया</div>\n          ${r.relievingDate?`<div style="font-size:13px;color:var(--muted2);margin-top:4px">📅 Relieving Date: <b style="color:#fff">${new Date(r.relievingDate).toLocaleDateString("function"==typeof mpLocale?mpLocale():"en-IN",{day:"numeric",month:"short",year:"numeric"})}</b></div>`:""}\n          ${r.managerRemark?`<div style="font-size:13px;color:var(--muted2);margin-top:4px">📝 Remark: <b style="color:#fff">${escHtml(r.managerRemark)}</b></div>`:""}\n          ${r.approvedBy?`<div style="font-size:12px;color:var(--muted);margin-top:4px">By: ${escHtml(r.approvedBy)}</div>`:""}\n        </div>`:""}\n      </div>`}).join(""):el.innerHTML=""}).catch(()=>{el.innerHTML=""})}function viewResignPhoto(el){const img=el.querySelector("img");img&&openModal(`<div class="modal-handle"></div>\n    <div style="text-align:center;padding:10px 0">\n      <img src="${img.src}" style="width:100%;border-radius:10px;max-height:70vh;object-fit:contain">\n    </div>\n    <button class="cancel-btn" onclick="closeModal()">${L("बंद करें","Close")}</button>`)}const RELIEVING_CHECKLIST=[{id:"id_card",icon:"🪪",labelHi:"ID Card / Access Card वापस लिया",labelEn:"ID Card / Access Card returned",get label(){return (typeof _lang!=="undefined"&&_lang&&_lang!=="hi")?this.labelEn:this.labelHi;},sub:"Company ID card, gate pass"},{id:"uniform",icon:"👔",labelHi:"Uniform / PPE वापस लिया",labelEn:"Uniform / PPE returned",get label(){return (typeof _lang!=="undefined"&&_lang&&_lang!=="hi")?this.labelEn:this.labelHi;},sub:"Safety shoes, helmet, gloves, uniform"},{id:"tools",icon:"🔧",labelHi:"Tools / Equipment वापस लिए",labelEn:"Tools / Equipment returned",get label(){return (typeof _lang!=="undefined"&&_lang&&_lang!=="hi")?this.labelEn:this.labelHi;},sub:"Company tools, keys, instruments"},{id:"locker",icon:"🗄️",labelHi:"Locker खाली करवाया",labelEn:"Locker cleared",get label(){return (typeof _lang!=="undefined"&&_lang&&_lang!=="hi")?this.labelEn:this.labelHi;},sub:"Personal locker cleared"},{id:"handover",icon:"📋",labelHi:"Work Handover पूरा हुआ",labelEn:"Work handover completed",get label(){return (typeof _lang!=="undefined"&&_lang&&_lang!=="hi")?this.labelEn:this.labelHi;},sub:"Shift duties, pending tasks handed over"},{id:"documents",icon:"📄",labelHi:"Documents जमा किए / दिए",labelEn:"Documents collected / issued",get label(){return (typeof _lang!=="undefined"&&_lang&&_lang!=="hi")?this.labelEn:this.labelHi;},sub:"Experience letter, salary slip, form 16"},{id:"salary_clear",icon:"💰",label:"Salary / Dues Clear",sub:"Pending salary, overtime, bonus settled"},{id:"notice_served",icon:"📅",labelHi:"Notice Period पूरा किया",labelEn:"Notice period completed",get label(){return (typeof _lang!=="undefined"&&_lang&&_lang!=="hi")?this.labelEn:this.labelHi;},sub:"30 days notice or notice pay adjusted"},{id:"no_damage",icon:"✅",labelHi:"Company Property में कोई नुकसान नहीं",labelEn:"No damage to company property",get label(){return (typeof _lang!=="undefined"&&_lang&&_lang!=="hi")?this.labelEn:this.labelHi;},sub:"No damage to machines, tools, property"},{id:"exit_interview",icon:"🗣️",labelHi:"Exit Interview / Feedback लिया",labelEn:"Exit interview / feedback taken",get label(){return (typeof _lang!=="undefined"&&_lang&&_lang!=="hi")?this.labelEn:this.labelHi;},sub:"Final feedback taken from employee"}];async function approveResignation(key){try{const res=await fbGet("resignations/"+key);if(!res)return void toast(L("❌ Record नहीं मिला","❌ Record not found"));const reasonLabel=res.reasonLabel||res.reason||"",fmtLwd=res.lastWorkingDay?new Date(res.lastWorkingDay).toLocaleDateString("function"==typeof mpLocale?mpLocale():"en-IN",{day:"numeric",month:"short",year:"numeric"}):"—",checklistHtml=RELIEVING_CHECKLIST.map(c=>`\n      <label style="display:flex;align-items:flex-start;gap:12px;padding:12px;background:var(--card);\n        border:1.5px solid var(--border2);border-radius:12px;margin-bottom:8px;cursor:pointer;\n        transition:all .15s" onclick="this.style.borderColor=this.querySelector('input').checked?'rgba(34,197,94,.5)':'var(--border2)';this.style.background=this.querySelector('input').checked?'rgba(34,197,94,.06)':'var(--card)';_checkRelievingProgress()">\n        <input type="checkbox" id="rlv_${c.id}" value="${c.id}" \n          style="width:24px;height:24px;min-width:24px;accent-color:var(--green);cursor:pointer;margin-top:2px"\n          onchange="this.parentElement.style.borderColor=this.checked?'rgba(34,197,94,.5)':'var(--border2)';this.parentElement.style.background=this.checked?'rgba(34,197,94,.06)':'var(--card)';_checkRelievingProgress()">\n        <div style="flex:1">\n          <div style="font-size:16px;font-weight:800;color:#fff">${c.icon} ${escHtml(c.label)}</div>\n          <div style="font-size:13px;color:var(--muted2);margin-top:2px">${c.sub}</div>\n        </div>\n      </label>`).join("");openModal(`<div class="modal-handle"></div>\n      <div style="text-align:center;margin-bottom:12px">\n        <div style="font-size:36px;margin-bottom:6px">📋</div>\n        <div class="modal-title" style="margin-bottom:4px">Relieving Checklist</div>\n        <div style="font-size:14px;color:var(--muted2)">Approve करने से पहले verify करें</div>\n      </div>\n      \n      <div style="background:var(--panel);border:1px solid rgba(244,63,94,.3);border-radius:14px;padding:14px;margin-bottom:14px">\n        <div style="display:flex;align-items:center;gap:10px">\n          <div style="font-size:28px">👤</div>\n          <div>\n            <div style="font-size:18px;font-weight:900;color:var(--lv)">${escHtml(res.empName)}</div>\n            <div style="font-size:13px;color:var(--muted2)">${escHtml(res.empCode||"")} · ${escHtml(reasonLabel)}</div>\n            <div style="font-size:13px;color:var(--muted2)">Last Day: <b style="color:#fff">${fmtLwd}</b></div>\n          </div>\n        </div>\n      </div>\n      \n      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">\n        <div style="font-size:15px;font-weight:800;color:#fff">✅ Checklist Items</div>\n        <div id="rlvProgress" style="font-size:14px;font-weight:900;color:var(--muted)">0/${RELIEVING_CHECKLIST.length}</div>\n      </div>\n      \n      <div style="background:var(--panel);border:1px solid var(--border2);border-radius:14px;padding:14px;margin-bottom:12px">\n        <div class="field" style="margin-bottom:10px">\n          <label style="color:var(--green);font-weight:800">📅 Relieving Date (बदल सकते हैं)</label>\n          <input type="date" id="rlv_relieve_date" value="${res.lastWorkingDay||TODAY_STR}" style="width:100%;padding:14px;background:var(--card);border:2px solid rgba(34,197,94,.3);border-radius:10px;color:#fff;font-size:18px;outline:none">\n        </div>\n        <div class="field" style="margin-bottom:0">\n          <label style="color:var(--green);font-weight:800">📝 Manager Remark</label>\n          <select id="rlv_remark" onchange="if(this.value==='custom')document.getElementById('rlv_remark_custom').style.display='block'" style="width:100%;padding:14px;background:var(--card);border:2px solid rgba(34,197,94,.3);border-radius:10px;color:#fff;font-size:16px;outline:none;appearance:none">\n            <option value="Relieved as per Policy">✅ Relieved as per Policy</option>\n            <option value="Relieved with immediate effect">⚡ Relieved with immediate effect</option>\n            <option value="Relieved — Notice period waived">📋 Relieved — Notice period waived</option>\n            <option value="Relieved — Notice period served">📅 Relieved — Notice period served</option>\n            <option value="Terminated as per company policy">⚠️ Terminated as per company policy</option>\n            <option value="Absconding — No dues cleared">🚫 Absconding — No dues cleared</option>\n            <option value="custom">✏️ Custom remark लिखें...</option>\n          </select>\n          <textarea id="rlv_remark_custom" style="display:none;width:100%;margin-top:8px;padding:12px;background:var(--card);border:2px solid var(--border2);border-radius:10px;color:#fff;font-size:15px;outline:none;resize:none;height:70px;font-family:inherit" placeholder="अपना remark लिखें..."></textarea>\n        </div>\n      </div>\n      \n      <div style="max-height:45vh;overflow-y:auto;margin-bottom:14px">\n        ${checklistHtml}\n      </div>\n      \n      <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">\n        <label style="display:flex;align-items:center;gap:8px;cursor:pointer">\n          <input type="checkbox" id="rlv_select_all" onchange="_toggleAllRelieving(this.checked)" \n            style="width:20px;height:20px;accent-color:var(--m1);cursor:pointer">\n          <span style="font-size:14px;font-weight:700;color:var(--m1)">सब Select करें</span>\n        </label>\n      </div>\n      \n      <div id="rlvNote" style="display:none;background:rgba(251,191,36,.08);border:1px solid rgba(251,191,36,.3);border-radius:10px;padding:10px;margin-bottom:10px;font-size:13px;color:var(--day);text-align:center">\n        ⚠️ कुछ items unchecked हैं — फिर भी approve कर सकते हैं\n      </div>\n      \n      <button id="rlvApproveBtn" class="submit-btn" style="background:linear-gradient(135deg,var(--green),#15803d);box-shadow:0 4px 20px rgba(34,197,94,.3);opacity:.4;pointer-events:none" onclick="confirmRelievingApproval('${key}')">\n        ✅ Approve & Remove from Schedule\n      </button>\n      <button class="cancel-btn" onclick="closeModal()">${L("रद्द करें","Cancel")}</button>`)}catch(e){toast(L("❌ त्रुटि: ","❌ Error: ")+(e.message||e))}}function _checkRelievingProgress(){const total=RELIEVING_CHECKLIST.length,checked=RELIEVING_CHECKLIST.filter(c=>document.getElementById("rlv_"+c.id)?.checked).length,progEl=document.getElementById("rlvProgress"),btn=document.getElementById("rlvApproveBtn"),note=document.getElementById("rlvNote");progEl&&(progEl.textContent=checked+"/"+total,progEl.style.color=checked===total?"var(--green)":checked>0?"var(--day)":"var(--muted)"),btn&&(checked>=3?(btn.style.opacity="1",btn.style.pointerEvents="auto"):(btn.style.opacity=".4",btn.style.pointerEvents="none")),note&&(note.style.display=checked>=3&&checked<total?"block":"none")}function _toggleAllRelieving(checked){RELIEVING_CHECKLIST.forEach(c=>{const cb=document.getElementById("rlv_"+c.id);cb&&(cb.checked=checked,cb.parentElement.style.borderColor=checked?"rgba(34,197,94,.5)":"var(--border2)",cb.parentElement.style.background=checked?"rgba(34,197,94,.06)":"var(--card)")}),_checkRelievingProgress()}async function confirmRelievingApproval(key){const checkedItems=RELIEVING_CHECKLIST.filter(c=>document.getElementById("rlv_"+c.id)?.checked).map(c=>c.id),uncheckedItems=RELIEVING_CHECKLIST.filter(c=>!document.getElementById("rlv_"+c.id)?.checked).map(c=>c.label),relieveDate=document.getElementById("rlv_relieve_date")?.value||TODAY_STR,remarkSelect=document.getElementById("rlv_remark")?.value||"",remarkCustom=document.getElementById("rlv_remark_custom")?.value||"",remark="custom"===remarkSelect?remarkCustom:remarkSelect;if(uncheckedItems.length>0){const list=uncheckedItems.map(u=>`• ${u}`).join("<br>");if(!await confirmModal(`${uncheckedItems.length} Items Incomplete हैं`,`नीचे दिए items अभी complete नहीं हैं:<br><br><span style="font-size:12px;color:var(--lv)">${list}</span><br><br>फिर भी Approve करें?`,"✅ हाँ, Approve करें","← वापस जाएं"))return}try{const res=await fbGet("resignations/"+key);if(!res)return void toast(L("❌ Record नहीं मिला","❌ Record not found"));await fbUpdate("resignations/"+key,{status:"approved",approvedBy:SESSION.name,approvedAt:(new Date).toISOString(),relievingDate:relieveDate,managerRemark:remark,relievingChecklist:checkedItems,relievingPending:uncheckedItems.length>0?uncheckedItems:null});const emp=getEmps().find(e=>e.id===res.empId);emp&&await fbUpdate("employees/"+emp.id,{status:"resigned"});const leftRecord={id:"left_"+res.empCode,empId:res.empCode,name:res.empName,designation:res.designation||"",phone:"",mc:emp?.mc||"",sec:res.section,joiningDate:emp?.joiningDate||"",leftAt:new Date(relieveDate||Date.now()).toISOString(),leftReason:"terminated"===res.reason?"terminated":"resigned",leftStatusNote:remark||(res.reasonLabel||res.reason)+" — "+(new Date).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}),replacedBy:"",approvedBy:SESSION.name,relievingChecklist:checkedItems,managerRemark:remark};await fbSet("leftEmployees/left_"+res.empCode,leftRecord);try{await pushShiftNotification(res.empId,res.empName,relieveDate||TODAY_STR,"","RESIGNED",SESSION.name)}catch(e){}closeModal(),toast(L("✅ Resignation approved — ","✅ Resignation approved — ")+res.empName+L(" शेड्यूल से हटाया गया"," removed from schedule")),renderResignations(),renderAll()}catch(e){toast(L("❌ त्रुटि: ","❌ Error: ")+(e.message||e))}}async function rejectResignation(key){if(await confirmModal("Resignation Reject करें?","क्या आप यह Resignation REJECT करना चाहते हैं?","❌ हाँ, Reject करें","वापस जाएं"))try{await fbUpdate("resignations/"+key,{status:"rejected",rejectedBy:SESSION.name,rejectedAt:(new Date).toISOString()}),toast(L('❌ त्यागपत्र अस्वीकृत','❌ Resignation rejected')),renderResignations()}catch(e){toast(L("❌ त्रुटि: ","❌ Error: ")+(e.message||e))}}let _rfFilter=null;function setRF(f,el){_rfFilter=f,selectFilterButton(el),renderReports()}function _buildNcrCards(){return NCR_DATA.map(n=>{const involvedIds=n.names.map(nm=>NCR_NAME_MAP[nm]).filter(Boolean),firstEmp=getEmps().find(e=>involvedIds.includes(e.id)),section=firstEmp?.sec||"M1",displayNames=n.names.filter(nm=>NCR_NAME_MAP[nm]).join(", ")||n.names.join(", ")||"—";return{_key:"ncr_"+n.ncr,_isLegacy:!0,type:"ncr",status:"approved",date:n.date,aboutName:displayNames,empName:displayNames,section:section,description:n.reason,reportedByName:"Quality Dept",ncrNum:n.ncr,involvedNames:n.names}})}function renderReports(){try{const _el=document.getElementById("pageTitleReports");if(_el)_el.textContent=L("रिपोर्ट","Reports")}catch(e){}const canReviewNcr=isAdmin()||canManageReports(),pendingChip=document.getElementById('pendingNcrChip');
if(pendingChip){pendingChip.hidden=!canReviewNcr;pendingChip.style.display=canReviewNcr?'':'none';}
if(_rfFilter===null || (_rfFilter==='pending_ncr' && !canReviewNcr)){
  _rfFilter=SESSION.role==='manager'?'all':'imp_info';
  const firstChip=document.getElementById(_rfFilter==='all'?'mpAllReportsChip':'mpReportNoticesChip');
  if(firstChip)selectFilterButton(firstChip);
}
if("od"===_rfFilter)return void renderODRecords();let fbList=getReports();
// Admin: all. Manager: team (already scoped in getReports). Member: own + approved notices
if(!(typeof isAdmin==='function'&&isAdmin()) && !(typeof isMgr==='function'&&isMgr())){
  fbList=fbList.filter(r=>"approved"===r.status||r.reportedById===SESSION.empObjId||r.type==='imp_info');
}const fbNcrNums=new Set(fbList.filter(r=>"ncr"===r.type&&r.ncrNum).map(r=>String(r.ncrNum))),filteredLegacy=[].filter(n=>!fbNcrNums.has(String(n.ncrNum)));let list=[...fbList,...filteredLegacy];list=_rfFilter==="all"?list.filter(r=>r.type!=="imp_info"):_rfFilter==="pending_ncr"?list.filter(r=>r.type==="ncr"&&r.status==="pending"):_rfFilter==="warning"?list.filter(r=>r.type==="warning"||r.type==="indiscipline"):list.filter(r=>r.type===_rfFilter),list.sort((a,b)=>{const da=new Date(a.date);return new Date(b.date)-da});const badge=document.getElementById("reportTotalBadge");if(badge){const isEn="undefined"!=typeof _lang&&"hi"!==_lang;if("imp_info"===_rfFilter)badge.textContent=L(`कुल ${list.length} सूचना`,`${list.length} notice(s)`),badge.style.color="#38bdf8";else{const ncrCount=list.filter(r=>"ncr"===r.type).length;badge.textContent=L(`कुल ${list.length} रिपोर्ट · ${ncrCount} NCR`,`${list.length} reports · ${ncrCount} NCR`),badge.style.color="#f87171"}}const rt_ncr=REPORT_TYPES.ncr;document.getElementById("reportList").innerHTML=list.length?list.map(r=>{const rt=REPORT_TYPES[r.type]||rt_ncr,isNCR="ncr"===r.type,isLegacy=r._isLegacy,ncrLabel=isNCR&&r.ncrNum?`<span style="background:rgba(244,63,94,.2);color:var(--lv);font-size:10px;font-weight:900;padding:2px 8px;border-radius:5px;flex-shrink:0">NCR #${r.ncrNum}</span>`:"",nameDisplay=isLegacy&&r.involvedNames?.length>1?`<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">\n          ${r.involvedNames.map(nm=>`<span style="background:rgba(244,63,94,.12);color:var(--lv);border:1px solid rgba(244,63,94,.25);border-radius:5px;padding:2px 8px;font-size:11px;font-weight:700">${nm}</span>`).join("")}\n        </div>`:`<div class="card-name" style="color:#fff;font-size:15px">${escHtml("function"==typeof escHtml?escHtml(r.title||r.aboutName||r.empName||""):r.title||r.aboutName||r.empName||"")}</div>`;return`<div class="card" style="border-left:3px solid ${rt.color}${isLegacy?";border-left-width:4px":""}">\n      <div class="card-row">\n        <div class="card-ico" style="background:${rt.bg}">${rt.ico}</div>\n        <div class="card-body">\n          ${nameDisplay}\n          <div class="card-tags" style="margin-top:5px;gap:5px">\n            <span class="badge ${escHtml(r.section||"M1")}">${secName(r.section)||"—"}</span>\n            <span style="display:inline-flex;align-items:center;padding:3px 10px;border-radius:5px;font-size:11px;font-weight:700;background:${rt.bg};color:${rt.color}">${escHtml(rt.label)}</span>\n            ${ncrLabel}\n            ${isLegacy?`<span class="badge approved">✅ ${L("दर्ज","Filed")}</span>`:`<span class="badge ${r.status}">${({pending:L("⏳ प्रतीक्षा","⏳ Pending"),approved:L("✅ मंजूर","✅ Approved"),rejected:L("❌ अस्वीकार","❌ Rejected")})[r.status]||r.status}</span>`}\n          </div>\n          <div style="margin-top:8px;background:${"imp_info"===r.type?"rgba(56,189,248,.08)":"rgba(244,63,94,.05)"};border:1px solid ${"imp_info"===r.type?"rgba(56,189,248,.25)":"rgba(244,63,94,.18)"};border-radius:8px;padding:10px">\n            <div style="font-size:10px;font-weight:800;color:${"imp_info"===r.type?"#38bdf8":"var(--lv)"};text-transform:uppercase;letter-spacing:1px;margin-bottom:5px">${"imp_info"===r.type?L("📢 सूचना","📢 Notice"):isNCR?L("⚠️ NCR विवरण","⚠️ NCR details"):L("विवरण","Details")}</div>\n            <div style="font-size:13px;color:var(--text);line-height:1.6">${"function"==typeof escHtml?escHtml(r.description||"—"):r.description||"—"}</div>\n          </div>\n          <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:8px;align-items:center">\n            <span style="font-size:11px;color:var(--muted2)">📅 ${fmtDate(r.date)}</span>\n            <span style="font-size:11px;color:var(--muted2)">📝 ${r.reportedByName||"Quality Dept"}</span>\n          </div>\n          ${r.photoUrl||r.photo?`<div class="rpt-photo-wrap" style="margin-top:10px;border-radius:12px;overflow:hidden;cursor:pointer;border:1px solid var(--border2);background:rgba(0,0,0,.15)" onclick="viewReportPhoto(this)">\n            <img class="rpt-photo" ${mpMediaAttr(r.photoUrl||r.photo)} alt="Report photo" style="width:100%;height:auto;max-height:none;object-fit:contain;display:block;border-radius:12px" loading="lazy">\n          </div>`:""}\n        </div>\n      </div>\n      ${!isAdmin()&&!canManageReports()||isLegacy||"pending"!==r.status?"":`<div class="action-row">\n        <button class="act-btn approve" onclick="actReport('${r._key}','approved')">✅ ${L('मंजूर','Approve')}</button>\n        <button class="act-btn reject"  onclick="actReport('${r._key}','rejected')">❌ ${L('अस्वीकार','Reject')}</button>\n      </div>`}\n      ${isAdminOrMgr()&&!isLegacy&&r._key?`<div style="margin-top:8px;text-align:right">\n        <button onclick="deleteReport('${r._key}','${escHtml((r.empName||r.aboutName||"").replace(/'/g,"\\'"))}')"\n          style="background:none;border:1px solid rgba(244,63,94,.3);border-radius:8px;padding:6px 14px;\n          color:var(--lv);font-size:12px;font-weight:700;cursor:pointer;font-family:inherit">\n          🗑️ Delete\n        </button>\n      </div>`:""}\n    </div>`}).join(""):("undefined"!=typeof _lang&&_lang,"imp_info"===_rfFilter?`<div class="empty" style="padding:28px 16px">\n        <div class="empty-icon">📢</div>\n        <div class="empty-text">${L("कोई महत्वपूर्ण सूचना नहीं","No important notices yet")}</div>\n        <div style="font-size:12px;color:var(--muted2);margin-top:8px;line-height:1.5;max-width:280px;margin-left:auto;margin-right:auto">\n          ${L("कोई भी टीम सूचना पोस्ट कर सकता है — फोटो वैकल्पिक।","Anyone can post a team notice with optional photo.")}\n        </div>\n        <button type="button" onclick="openImpInfoForm()" class="action-primary" style="margin-top:16px;display:inline-flex">📢 ${L("सूचना पोस्ट करें","Post notice")}</button>\n      </div>`:'<div class="empty"><div class="empty-icon">📋</div><div class="empty-text">'+(_rfFilter==="pending_ncr"?L("समीक्षा के लिए कोई NCR नहीं","No NCRs awaiting review"):L("कोई रिपोर्ट नहीं","No reports"))+"</div></div>")}async function renderODRecords(){if(!isAdminOrMgr())return void(document.getElementById("reportList").innerHTML='<div class="empty"><div class="empty-icon">🔒</div><div class="empty-text">OD रिकॉर्ड केवल प्रबंधक/Admin देख सकते हैं</div></div>');const el=document.getElementById("reportList");el.innerHTML='<div style="text-align:center;padding:20px;color:var(--muted2)">⏳ OD रिकॉर्ड लोड हो रहे हैं...</div>';try{const allReports=await fbGet("reports");if(!allReports)return void(el.innerHTML='<div class="empty"><div class="empty-icon">🔄</div><div class="empty-text">कोई OD रिकॉर्ड नहीं</div></div>');const records=Object.values(allReports).filter(r=>"od"===r.type);if(!records.length)return void(el.innerHTML='<div class="empty"><div class="empty-icon">🔄</div><div class="empty-text">कोई OD रिकॉर्ड नहीं</div></div>');const byEmp={};records.forEach(r=>{const key=r.empId||r.empName||"Unknown";byEmp[key]||(byEmp[key]={name:r.empName||"—",records:[]}),byEmp[key].records.push(r)}),Object.values(byEmp).forEach(g=>g.records.sort((a,b)=>new Date(b.date)-new Date(a.date)));let html=`<div style="margin-bottom:12px;background:rgba(13,148,136,.08);border:1px solid rgba(13,148,136,.25);border-radius:12px;padding:12px;font-size:12px;color:var(--muted2)">\n      🔄 <b style="color:#0d9488">कुल ${records.length} OD</b> · ${Object.keys(byEmp).length} कर्मचारी\n    </div>`;Object.entries(byEmp).sort((a,b)=>b[1].records.length-a[1].records.length).forEach(([empId,group])=>{const count=group.records.length,emp=getEmps().find(e=>e.id===empId),mc=emp?.mc||emp?.sec||"—";html+=`<div class="card" style="border-left:3px solid #0d9488;margin-bottom:10px">\n        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;cursor:pointer" onclick="this.nextElementSibling.style.display=this.nextElementSibling.style.display==='none'?'block':'none'">\n          <div style="display:flex;align-items:center;gap:10px">\n            <div style="width:38px;height:38px;border-radius:9px;background:rgba(13,148,136,.15);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:900;color:#0d9488">OD</div>\n            <div>\n              <div style="font-size:15px;font-weight:800;color:#fff">${escHtml(group.name)}</div>\n              <div style="font-size:11px;color:var(--muted2)">${mc} · ${escHtml(emp?.empId||"")}</div>\n            </div>\n          </div>\n          <div style="text-align:right">\n            <div style="font-family:'Barlow Condensed',sans-serif;font-size:26px;font-weight:900;color:#0d9488">${count}</div>\n            <div style="font-size:9px;color:var(--muted);font-weight:700">ODs ▼</div>\n          </div>\n        </div>\n        <div style="display:none">\n          ${group.records.map(r=>`\n            <div style="display:flex;gap:10px;padding:8px 0;border-top:1px solid var(--border);align-items:flex-start">\n              <div style="min-width:70px">\n                <div style="font-size:11px;font-weight:700;color:#fff">${new Date(r.date).toLocaleDateString("function"==typeof mpLocale?mpLocale():"en-IN",{day:"numeric",month:"short"})}</div>\n                <div style="font-size:9px;color:var(--muted)">${new Date(r.date).toLocaleDateString("en",{weekday:"short"})}</div>\n              </div>\n              <div style="flex:1">\n                <div style="font-size:12px;font-weight:800;color:#0d9488">→ ${escHtml(r.toDept||"—")}</div>\n                ${r.reason?`<div style="font-size:11px;color:var(--muted2);margin-top:2px">${escHtml(r.reason)}</div>`:""}\n              </div>\n              <div style="font-size:9px;color:var(--muted);text-align:right;white-space:nowrap">by ${escHtml(r.markedBy||"—")}</div>\n            </div>`).join("")}\n        </div>\n      </div>`}),el.innerHTML=html}catch(e){el.innerHTML='<div style="color:var(--lv);padding:12px">❌ Error: '+e.message+"</div>"}}function openReportForm(){const empOptions=getEmps().map(e=>`<option value="${e.id}|${escHtml(e.name)}|${escHtml(e.sec)}">${escHtml(e.name)} (${secName(e.sec)})</option>`).join("");openModal(`<div class="modal-handle"></div>\n  <div class="modal-title">📋 ${L("रिपोर्ट दर्ज करें","File Report")}</div>\n  <div class="field"><label>${L("रिपोर्ट किसके बारे में","Report About Whom")}</label>\n    <select id="rpt_about">${empOptions}</select></div>\n  <div class="field"><label>${L("रिपोर्ट का प्रकार","Report Type")}</label>\n    <select id="rpt_type">\n      <option value="ncr">⚠️ ${L("NCR रिपोर्ट","NCR Report")}</option>\n      <option value="absent">📵 ${L("अनुपस्थिति","Absence")}</option>\n      <option value="warning">⚡ ${L("चेतावनी / अनुशासनहीनता","Warning / Discipline")}</option>\n      <option value="appreciation">🌟 ${L("प्रशंसा / तारीफ","Appreciation")}</option>\n    </select></div>\n  <div class="field"><label>${L("तारीख","Date")}</label><input type="date" id="rpt_date" value="${TODAY_STR}"></div>\n  <div class="field"><label>${L("विवरण","Details")}</label>\n    <textarea id="rpt_desc" placeholder="${L("पूरी जानकारी लिखें... (मशीन नंबर, क्या हुआ, कब हुआ)","Write full details... (Machine no., what happened, when)")}"></textarea></div>\n  <div class="field">\n    <label>${L("📸 फोटो अपलोड करें (Optional, max 10MB)","📸 Upload Photo (Optional, max 10MB)")}</label>\n    <div id="rpt_img_preview" style="display:none;margin-bottom:8px;border-radius:10px;overflow:hidden;max-height:200px;position:relative">\n      <img id="rpt_img_thumb" style="width:100%;max-height:200px;object-fit:cover;border-radius:10px" src="">\n      <button onclick="clearReportImg()" style="position:absolute;top:6px;right:6px;background:rgba(0,0,0,.7);border:none;color:#fff;border-radius:50%;width:26px;height:26px;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center">✕</button>\n    </div>\n    <div style="display:flex;gap:6px">\n      <button type="button" onclick="document.getElementById('rpt_cam_input').click()"\n        style="flex:1;padding:12px;border:1.5px dashed rgba(255,255,255,.2);border-radius:10px;\n        background:rgba(255,255,255,.06);color:var(--muted2);font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">\n        ${L("📸 Camera से लें","📸 Take with Camera")}\n      </button>\n      <button type="button" onclick="document.getElementById('rpt_img_input').click()"\n        style="flex:1;padding:12px;border:1.5px dashed rgba(255,255,255,.2);border-radius:10px;\n        background:rgba(255,255,255,.06);color:var(--muted2);font-size:13px;font-weight:600;cursor:pointer;font-family:inherit">\n        ${L("🖼️ Gallery से चुनें","🖼️ Pick from Gallery")}\n      </button>\n    </div>\n    <input type="file" id="rpt_cam_input" accept="image/*" capture="environment" style="display:none" onchange="previewReportImg(this)">\n    <input type="file" id="rpt_img_input" accept="image/*" style="display:none" onchange="previewReportImg(this)">\n    <div id="rpt_img_size_err" style="color:#f43f5e;font-size:11px;margin-top:4px;display:none">${L("⚠️ फोटो 10MB से छोटी होनी चाहिए","⚠️ Photo must be under 10MB")}</div>\n  </div>\n  <button class="submit-btn" onclick="submitReport()">📤 ${L("रिपोर्ट भेजें","Send Report")}</button>\n  <button class="cancel-btn" onclick="closeModal()">${L("रद्द करें","Cancel")}</button>`)}function previewReportImg(input){const file=input.files[0];if(!file)return;const errEl=document.getElementById("rpt_img_size_err");if(file.size>10485760)return errEl.style.display="block",void(input.value="");errEl.style.display="none";const reader=new FileReader;reader.onload=e=>{document.getElementById("rpt_img_thumb").src=e.target.result,document.getElementById("rpt_img_preview").style.display="block"},reader.readAsDataURL(file)}function clearReportImg(){document.getElementById("rpt_img_thumb").src="",document.getElementById("rpt_img_preview").style.display="none";const gi=document.getElementById("rpt_img_input");gi&&(gi.value="");const ci=document.getElementById("rpt_cam_input");ci&&(ci.value="")}async function getReportImgBase64(){const input=document.getElementById("rpt_img_input"),camInput=document.getElementById("rpt_cam_input"),activeInput=camInput&&camInput.files&&camInput.files[0]?camInput:input&&input.files&&input.files[0]?input:null;return activeInput?new Promise(res=>{const reader=new FileReader;reader.onload=e=>res(e.target.result),reader.readAsDataURL(activeInput.files[0])}):null}let _reportSubmitting=!1;async function submitReport(){if(_reportSubmitting)return;_reportSubmitting=!0;const submitBtn=document.querySelector('.modal button[onclick*="submitReport"]');submitBtn&&(submitBtn.disabled=!0,submitBtn.style.opacity=".6",submitBtn.textContent="⏳ भेज रहे हैं...");try{const aboutVal=document.getElementById("rpt_about").value,[aboutId,aboutName,aboutSec]=aboutVal.split("|"),type=document.getElementById("rpt_type").value,date=document.getElementById("rpt_date").value,desc=document.getElementById("rpt_desc").value;if(!aboutId||!desc)return toast(L("सभी जानकारी भरें","Fill in all details")),_reportSubmitting=!1,void(submitBtn&&(submitBtn.disabled=!1,submitBtn.style.opacity="1",submitBtn.textContent=L("📤 रिपोर्ट भेजें","📤 Send Report")));myEmp();let imgData=await getReportImgBase64().catch(()=>null);if(imgData){try{imgData=await compressImage(imgData,800,.6)}catch(e){}if(imgData.length>5e5)return toast(L("⚠️ फोटो बहुत बड़ी है — कृपया छोटी फोटो लें","⚠️ Photo too large — please use a smaller one")),_reportSubmitting=!1,void(submitBtn&&(submitBtn.disabled=!1,submitBtn.style.opacity="1",submitBtn.textContent=L("📤 रिपोर्ट भेजें","📤 Send Report")))}const _rptMgr=(typeof _normMobileKey==="function"?_normMobileKey(SESSION.mobile||SESSION.uid||""):String(SESSION.mobile||"").replace(/\D/g,"").slice(-10));const reportObj={aboutId:aboutId,aboutName:aboutName,empName:aboutName,section:aboutSec,type:type,date:date,description:desc,status:"pending",reportedById:SESSION.empObjId||"admin",reportedByName:SESSION.name,managerId:_rptMgr||SESSION.managerId||"",companyId:SESSION.companyId||"",company:SESSION.company||"",submittedAt:(new Date).toISOString()};imgData&&(reportObj.photo=imgData);const key=await fbPush("reports",reportObj);await fbUpdate(`reports/${key}`,{_key:key}),closeModal(),toast(L("✅ रिपोर्ट भेज दी गई!","✅ Report submitted!"))}catch(e){toast(L("❌ त्रुटि: ","❌ Error: ")+(e.message||e)),submitBtn&&(submitBtn.disabled=!1,submitBtn.style.opacity="1",submitBtn.textContent=L("📤 रिपोर्ट भेजें","📤 Send Report"))}finally{_reportSubmitting=!1}}let _rptPhotoOpen=!1,_rptPhotoScrollY=0;function viewReportPhoto(el){try{const img=el&&"IMG"===el.tagName?el:el&&el.querySelector?el.querySelector("img"):null;if(!img||!img.src)return;openReportPhotoFullscreen(img.src)}catch(e){console.warn("[viewReportPhoto]",e)}}function openReportPhotoFullscreen(src){if(!src)return;_rptPhotoScrollY=window.scrollY||window.pageYOffset||0;let layer=document.getElementById("rptPhotoFs");layer||(layer=document.createElement("div"),layer.id="rptPhotoFs",layer.className="rpt-photo-fs",layer.innerHTML='\n      <button type="button" class="rpt-photo-fs-close" aria-label="Close" onclick="closeReportPhotoFullscreen()">✕</button>\n      <img class="rpt-photo-fs-img" alt="Full photo">\n      <div class="rpt-photo-fs-hint">Tap image or ✕ · or press Back</div>',layer.addEventListener("click",ev=>{(ev.target===layer||ev.target.classList.contains("rpt-photo-fs-hint"))&&closeReportPhotoFullscreen()}),document.body.appendChild(layer));const fsImg=layer.querySelector(".rpt-photo-fs-img");fsImg&&(fsImg.src=src,fsImg.onclick=e=>{e.stopPropagation(),closeReportPhotoFullscreen()}),layer.classList.add("open"),document.body.classList.add("rpt-photo-fs-lock"),_rptPhotoOpen=!0;try{history.state&&history.state.rptPhoto||history.pushState({rptPhoto:!0},"")}catch(e){}}function closeReportPhotoFullscreen(){const layer=document.getElementById("rptPhotoFs");layer&&layer.classList.remove("open"),document.body.classList.remove("rpt-photo-fs-lock");const wasOpen=_rptPhotoOpen;_rptPhotoOpen=!1;try{window.scrollTo(0,_rptPhotoScrollY||0)}catch(e){}try{wasOpen&&history.state&&history.state.rptPhoto&&history.back()}catch(e){}}async function actReport(key,status){canManageReports()||isAdmin()?(await fbUpdate(`reports/${key}`,{status:status,actionAt:(new Date).toISOString(),actionBy:SESSION.name}),toast("approved"===status?L("✅ रिपोर्ट मंजूर","✅ Report approved"):L("❌ रिपोर्ट अस्वीकार","❌ Report rejected")),renderAll()):toast(L("❌ रिपोर्ट की अनुमति नहीं है","❌ No report permission"))}async function deleteReport(key,name){if(isAdminOrMgr()){if(await confirmModal("Report Delete करें?",`<b>${name||"यह report"}</b> permanently delete होगी।<br>यह action undo नहीं होगी।`,L("🗑️ हाँ, Delete करें","🗑️ Yes, Delete"),L("रद्द करें","Cancel")))try{await fbRemove("reports/"+key),toast(L("🗑️ Report delete हो गई","🗑️ Report deleted")),renderReports()}catch(e){toast(L("❌ हटाना विफल: ","❌ Delete failed: ")+(e.message||e))}}else toast(L("❌ अनुमति नहीं है","❌ Permission denied"))}function openImpInfoForm(){"undefined"!=typeof _lang&&_lang,openModal(`<div class="modal-handle"></div>\n  <div style="text-align:center;margin-bottom:12px">\n    <div style="width:56px;height:56px;margin:0 auto 8px;border-radius:16px;background:linear-gradient(135deg,rgba(56,189,248,.25),rgba(99,102,241,.2));display:flex;align-items:center;justify-content:center;font-size:28px">📢</div>\n    <div class="modal-title" style="margin-bottom:4px">${L("महत्वपूर्ण जानकारी","Important Information")}</div>\n    <div style="font-size:13px;color:var(--muted2);line-height:1.4">${L("पूरी टीम के लिए सूचना पोस्ट करें","Share a notice with the whole team")}</div>\n  </div>\n  <div class="field"><label>📌 ${L("विषय","Title")} <span style="color:var(--lv)">*</span></label>\n    <input type="text" id="imp_title" maxlength="80" placeholder="${L("जैसे: गलत माल आया — स्टोर वापस करें","e.g. Wrong material received — return to store")}"\n      style="width:100%;padding:14px 16px;background:var(--card);border:2px solid var(--border2);border-radius:12px;color:var(--text);font-size:16px;outline:none;font-family:inherit;box-sizing:border-box"\n      oninput="const c=document.getElementById('imp_title_cnt');if(c)c.textContent=(this.value||'').length+'/80'">\n    <div id="imp_title_cnt" style="text-align:right;font-size:11px;color:var(--muted2);margin-top:4px">0/80</div>\n  </div>\n  <div class="field"><label>📋 ${L("पूरी जानकारी","Full details")} <span style="color:var(--lv)">*</span></label>\n    <textarea id="imp_desc" maxlength="1000" placeholder="${L("सभी जरूरी details यहाँ लिखें...","Write all important details…")}"\n      style="width:100%;padding:14px;background:var(--card);border:2px solid var(--border2);border-radius:12px;color:var(--text);font-size:15px;outline:none;resize:vertical;min-height:110px;font-family:inherit;box-sizing:border-box"\n      oninput="const c=document.getElementById('imp_desc_cnt');if(c)c.textContent=(this.value||'').length+'/1000'"></textarea>\n    <div id="imp_desc_cnt" style="text-align:right;font-size:11px;color:var(--muted2);margin-top:4px">0/1000</div>\n  </div>\n  <div class="field"><label>📅 ${L("तारीख","Date")}</label>\n    <input type="date" id="imp_date" value="${TODAY_STR}"\n      style="width:100%;padding:14px;background:var(--card);border:2px solid var(--border2);border-radius:12px;color:var(--text);font-size:16px;outline:none;box-sizing:border-box"></div>\n  <div class="field">\n    <label>📸 ${L("फोटो (वैकल्पिक)","Photo (optional)")}</label>\n    <div id="imp_img_preview" style="display:none;margin-bottom:8px;border-radius:12px;overflow:hidden;max-height:220px;position:relative;border:1px solid var(--border2)">\n      <img id="imp_img_thumb" style="width:100%;max-height:220px;object-fit:cover;display:block" src="" alt="">\n      <button type="button" onclick="clearImpImg()" aria-label="Remove photo"\n        style="position:absolute;top:8px;right:8px;background:rgba(0,0,0,.75);border:none;color:#fff;border-radius:50%;width:28px;height:28px;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center">✕</button>\n    </div>\n    <div style="display:flex;gap:8px">\n      <button type="button" onclick="document.getElementById('imp_cam_input').click()"\n        style="flex:1;padding:12px;border:1.5px dashed rgba(56,189,248,.4);border-radius:12px;\n        background:rgba(56,189,248,.08);color:#38bdf8;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit">\n        📸 ${L("कैमरा","Camera")}\n      </button>\n      <button type="button" onclick="document.getElementById('imp_img_input').click()"\n        style="flex:1;padding:12px;border:1.5px dashed rgba(56,189,248,.4);border-radius:12px;\n        background:rgba(56,189,248,.08);color:#38bdf8;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit">\n        🖼️ ${L("गैलरी","Gallery")}\n      </button>\n    </div>\n    <input type="file" id="imp_cam_input" accept="image/*" capture="environment" style="display:none" onchange="previewImpImg(this)">\n    <input type="file" id="imp_img_input" accept="image/*" style="display:none" onchange="previewImpImg(this)">\n  </div>\n  <button class="submit-btn" onclick="submitImpInfo()" style="background:linear-gradient(135deg,#0ea5e9,#6366f1)">📢 ${L("पोस्ट करें","Post")}</button>\n  <button class="cancel-btn" onclick="closeModal()">${L("रद्द करें","Cancel")}</button>`)}function clearImpImg(){try{const t=document.getElementById("imp_img_thumb");t&&(t.src="");const p=document.getElementById("imp_img_preview");p&&(p.style.display="none");const gi=document.getElementById("imp_img_input");gi&&(gi.value="");const ci=document.getElementById("imp_cam_input");ci&&(ci.value="")}catch(e){}}function previewImpImg(input){const file=input.files&&input.files[0];if(!file)return;if(file.size>10485760)return toast(L("⚠️ 10MB से छोटी फोटो चुनें","⚠️ Choose a photo under 10MB")),void(input.value="");const reader=new FileReader;reader.onload=e=>{const thumb=document.getElementById("imp_img_thumb"),prev=document.getElementById("imp_img_preview");thumb&&(thumb.src=e.target.result),prev&&(prev.style.display="block")},reader.readAsDataURL(file)}"undefined"==typeof window||window._rptPhotoPopBound||(window._rptPhotoPopBound=!0,window.addEventListener("popstate",function(){if(_rptPhotoOpen){const layer=document.getElementById("rptPhotoFs");layer&&layer.classList.remove("open"),document.body.classList.remove("rpt-photo-fs-lock"),_rptPhotoOpen=!1;try{window.scrollTo(0,_rptPhotoScrollY||0)}catch(e){}}}));let _impInfoSubmitting=!1;async function submitImpInfo(){if(_impInfoSubmitting)return;"undefined"!=typeof _lang&&_lang;const title=(document.getElementById("imp_title")?.value||"").trim().slice(0,80),desc=(document.getElementById("imp_desc")?.value||"").trim().slice(0,1e3),date=document.getElementById("imp_date")?.value||TODAY_STR;if(!title)return void toast(L("⚠️ विषय (Title) लिखें","⚠️ Enter a title"));if(!desc)return void toast(L("⚠️ जानकारी (Details) लिखें","⚠️ Enter details"));const submitBtn=document.querySelector('.modal button[onclick*="submitImpInfo"]');submitBtn&&(submitBtn.disabled=!0,submitBtn.style.opacity=".6",submitBtn.textContent=L("⏳ पोस्ट हो रहा है...","⏳ Posting…")),_impInfoSubmitting=!0;let photoUrl=null,localPreview=null;try{const imgInput=document.getElementById("imp_img_input"),camInput=document.getElementById("imp_cam_input"),activeImgInput=camInput&&camInput.files&&camInput.files[0]?camInput:imgInput&&imgInput.files&&imgInput.files[0]?imgInput:null;if(activeImgInput&&activeImgInput.files&&activeImgInput.files[0]){let imgData=await new Promise((res,rej)=>{const reader=new FileReader;reader.onload=e=>res(e.target.result),reader.onerror=rej,reader.readAsDataURL(activeImgInput.files[0])});try{imgData=await compressImage(imgData,1e3,.65)}catch(e){}localPreview=imgData;const path="reportPhotos/"+(window._fbAuth?.currentUser?.uid||"")+"/"+Date.now()+".jpg";if("function"==typeof window._fbUploadSelfie&&(photoUrl=await window._fbUploadSelfie(imgData,path)),!photoUrl&&imgData&&imgData.length>45e4)throw toast(L("⚠️ फोटो अपलोड नहीं हुई","⚠️ Photo too large / upload failed")),new Error("photo_upload_failed")}const _impMgr=(typeof _normMobileKey==="function"?_normMobileKey(SESSION&&(SESSION.mobile||SESSION.uid)||""):String(SESSION&&SESSION.mobile||"").replace(/\D/g,"").slice(-10));const reportObj={aboutId:"all",aboutName:L("सभी कर्मचारी","All team"),empName:title,title:title,section:"ALL",type:"imp_info",date:date,description:desc,status:"approved",reportedById:SESSION&&SESSION.empObjId||"user",reportedByName:SESSION&&SESSION.name||"User",managerId:_impMgr||(SESSION&&SESSION.managerId)||"",companyId:(SESSION&&SESSION.companyId)||"",company:(SESSION&&SESSION.company)||"",submittedAt:(new Date).toISOString()};photoUrl?reportObj.photoUrl=photoUrl:localPreview&&(reportObj.photo=localPreview);const key=await fbPush("reports",reportObj);await fbUpdate("reports/"+key,{_key:key}),reportObj._key=key;try{_cache.reports||(_cache.reports=[]),_cache.reports=[reportObj].concat(_cache.reports.filter(r=>r&&r._key!==key))}catch(e){}_rfFilter="imp_info";try{const chip=document.querySelector('#reportFilter .chip[onclick*="imp_info"]');chip&&selectFilterButton(chip)}catch(e){}closeModal(),toast(L("📢 Information पोस्ट हो गई!","📢 Notice posted!")),renderReports(),setTimeout(async()=>{try{const myId=SESSION&&SESSION.empObjId,activeEmps=getEmps().filter(e=>"resigned"!==e.status&&e.id!==myId).slice(0,80);for(const emp of activeEmps)try{await fbPush("userNotifications/"+emp.id,{title:"📢 "+title,body:desc.substring(0,100)+(desc.length>100?"...":""),read:!1,at:(new Date).toISOString(),changedBy:SESSION&&SESSION.name||"",type:"imp_info"})}catch(e){}}catch(e){}},50)}catch(e){const msg=e&&e.message?String(e.message):String(e);/permission|PERMISSION/i.test(msg)?toast(L("❌ अनुमति अस्वीकृत — Admin से reports rules अपडेट करवाएँ","❌ Permission denied — ask Admin to update reports rules")):"photo_upload_failed"!==msg&&toast("❌ "+L("Error: ","Error: ")+msg),submitBtn&&(submitBtn.disabled=!1,submitBtn.style.opacity="1",submitBtn.textContent=L("📢 पोस्ट करें","📢 Post"))}finally{_impInfoSubmitting=!1}}async function approveDevice(reqKey, empObjId, newDeviceId, empName) {
  const uid = _pendingUserUid();
  if (!uid || !isAdmin()) return;
  try {
    if (!await _ensureWriteAuth() || _pendingUserUid() !== uid || !isAdmin()) return;
    const rec = await fbGet('deviceChangeRequests/'+reqKey);
    if (_pendingUserUid() !== uid || !isAdmin() || rec?.status !== 'pending' ||
        !empObjId || !newDeviceId || rec.empObjId !== empObjId || rec.newDeviceId !== newDeviceId) {
      return toast(L('डिवाइस अनुरोध बदल गया।','The device request has changed.'));
    }
    await fbUpdate('deviceApprovals/'+empObjId, {
      approvedDeviceId:newDeviceId, approvedAt:new Date().toISOString(),
      validTill:new Date(Date.now()+31536e6).toISOString(),
      empName, approvedBy:SESSION.name
    });
    await fbUpdate('deviceChangeRequests/'+reqKey,{status:'approved'});
    toast(L('नया डिवाइस स्वीकृत','New device approved'));
    renderPendingDevices();
  } catch (_) { toast(L('डिवाइस स्वीकृत नहीं हो सका।','Could not approve the device.')); }
}
async function rejectDevice(reqKey) {
  const uid = _pendingUserUid();
  if (!uid || !isAdmin()) return;
  try {
    if (!await _ensureWriteAuth() || _pendingUserUid() !== uid || !isAdmin()) return;
    const rec = await fbGet('deviceChangeRequests/'+reqKey);
    if (_pendingUserUid() !== uid || !isAdmin() || rec?.status !== 'pending') {
      return toast(L('डिवाइस अनुरोध बदल गया।','The device request has changed.'));
    }
    await fbUpdate('deviceChangeRequests/'+reqKey,{status:'rejected'});
    toast(L('डिवाइस अनुरोध अस्वीकृत','Device request rejected'));
    renderPendingDevices();
  } catch (_) { toast(L('डिवाइस अनुरोध अस्वीकार नहीं हो सका।','Could not reject the device request.')); }
}
// [moved v6.0.53] Admin teams / approve / payment / delete → js/schedule/sched-admin-teams.js

function openMinManpowerCalc(){
  var sr="";try{sr=String(SESSION.role||"").toLowerCase();}catch(e){}
  var ok=(typeof isAdmin==="function"&&isAdmin())||(sr==="manager"&&typeof isMgr==="function"&&isMgr());
  if(!ok){try{toast(L("❌ केवल प्रबंधक","❌ Manager only"));}catch(e){}return;}

  try{
    if(typeof canEditSchedule==='function' && !canEditSchedule()){
      try{ toast(L('❌ अनुसूची की अनुमति नहीं है','❌ No schedule permission')); }catch(e){}
      return;
    }
  }catch(e){}
  _mpCalcState = _mpCalcDefaults();
  // If no machines from Excel, start with one blank row so UI is usable
  if(!_mpCalcState.machines.length){
    _mpCalcState.machines = [{ name: 'Line-1', count: 1, perShift: 2 }];
  }
  if(!_mpCalcState.designations.length){
    _mpCalcState.designations = [
      { name: 'Engineer', count: 0 },
      { name: 'Supervisor', count: 0 },
      { name: 'Operator', count: 0 }
    ];
  }
  _mpCalcRender();
}
try{ window.openMinManpowerCalc = openMinManpowerCalc; }catch(e){}

function _mpCalcRelief(){
  var st = _mpCalcState || {};
  var run = Math.max(1, Math.min(7, Number(st.runningDays)||7));
  var offs = Math.max(0, Math.min(run-1, Number(st.weeklyOffs)||0));
  var work = Math.max(1, run - offs);
  return run / work;
}

function _mpCalcTotals(){
  var st = _mpCalcState || {};
  var shifts = Math.max(1, Number(st.shifts)||1);
  var relief = _mpCalcRelief();
  var buf = 1 + (Math.max(0, Number(st.bufferPct)||0)/100);

  // Process: machine floor strength × shifts × relief × buffer
  var onDutyMachines = 0;
  (st.machines||[]).forEach(function(m){
    onDutyMachines += (Math.max(0, Number(m.count)||0) * Math.max(0, Number(m.perShift)||0));
  });
  var processMachines = Math.ceil(onDutyMachines * shifts * relief * buf);

  // Shared designations (engineers etc. not multiplied by machine count again)
  var onDutyDesig = 0;
  (st.designations||[]).forEach(function(d){
    onDutyDesig += Math.max(0, Number(d.count)||0);
  });
  var processDesig = Math.ceil(onDutyDesig * relief * buf);

  // Department extras (process support)
  var onDutyDept = 0;
  (st.departments||[]).forEach(function(d){
    onDutyDept += Math.max(0, Number(d.extra)||0);
  });
  var processDept = Math.ceil(onDutyDept * relief * buf);

  var processTotal = processMachines + processDesig + processDept;

  // Engineering team: base + per machine (all machine units)
  var machineUnits = 0;
  (st.machines||[]).forEach(function(m){ machineUnits += Math.max(0, Number(m.count)||0); });
  var engOnDuty = Math.max(0, Number(st.engBase)||0) + machineUnits * Math.max(0, Number(st.engPerMachine)||0);
  var engineeringTotal = Math.ceil(engOnDuty * relief * buf);

  var grand = processTotal + engineeringTotal;
  return {
    relief: relief,
    onDutyMachines: onDutyMachines,
    processMachines: processMachines,
    processDesig: processDesig,
    processDept: processDept,
    processTotal: processTotal,
    engOnDuty: engOnDuty,
    engineeringTotal: engineeringTotal,
    grand: grand,
    shifts: shifts,
    machineUnits: machineUnits
  };
}

function _mpCalcReadStep(){
  var st = _mpCalcState;
  if(!st) return;
  var step = st.step;
  var val = function(id){ var el=document.getElementById(id); return el ? el.value : ''; };
  var num = function(id){ var v=parseFloat(String(val(id)).replace(/,/g,'')); return isFinite(v)?v:0; };

  if(step===0){
    st.shifts = Math.max(1, Math.min(6, Math.round(num('mpW_shifts')||1)));
    st.weeklyOffs = Math.max(0, Math.min(6, num('mpW_offs')));
    st.runningDays = Math.max(1, Math.min(7, Math.round(num('mpW_run')||7)));
    st.bufferPct = Math.max(0, Math.min(50, num('mpW_buf')));
  } else if(step===1){
    st.machines = [];
    var i=0;
    while(document.getElementById('mpW_mcName_'+i)){
      var name = String(val('mpW_mcName_'+i)||'').trim() || ('Machine '+(i+1));
      st.machines.push({
        name: name,
        count: Math.max(0, num('mpW_mcCount_'+i)),
        perShift: Math.max(0, num('mpW_mcPer_'+i))
      });
      i++;
    }
  } else if(step===2){
    st.designations = [];
    var j=0;
    while(document.getElementById('mpW_dgName_'+j)){
      st.designations.push({
        name: String(val('mpW_dgName_'+j)||'').trim() || ('Role '+(j+1)),
        count: Math.max(0, num('mpW_dgCount_'+j))
      });
      j++;
    }
  } else if(step===3){
    st.departments = [];
    var k=0;
    while(document.getElementById('mpW_dpName_'+k)){
      st.departments.push({
        name: String(val('mpW_dpName_'+k)||'').trim() || ('Dept '+(k+1)),
        extra: Math.max(0, num('mpW_dpExtra_'+k))
      });
      k++;
    }
  } else if(step===4){
    st.engBase = Math.max(0, num('mpW_engBase'));
    st.engPerMachine = Math.max(0, num('mpW_engPer'));
  }
}

function _mpCalcAddMachine(){
  _mpCalcReadStep();
  _mpCalcState.machines.push({ name: '', count: 1, perShift: 1 });
  _mpCalcRender();
}
function _mpCalcAddDesig(){
  _mpCalcReadStep();
  _mpCalcState.designations.push({ name: '', count: 0 });
  _mpCalcRender();
}
function _mpCalcAddDept(){
  _mpCalcReadStep();
  _mpCalcState.departments.push({ name: '', extra: 0 });
  _mpCalcRender();
}
try{ window._mpCalcAddMachine=_mpCalcAddMachine; window._mpCalcAddDesig=_mpCalcAddDesig; window._mpCalcAddDept=_mpCalcAddDept; }catch(e){}

function _mpCalcGo(dir){
  _mpCalcReadStep();
  var st = _mpCalcState;
  if(!st) return;
  var next = st.step + (dir||0);
  if(next < 0) next = 0;
  if(next > 5) next = 5;
  st.step = next;
  _mpCalcRender();
}
try{ window._mpCalcGo = _mpCalcGo; }catch(e){}

function _mpCalcStepBar(step){
  var labels = [
    _mpT('प्लांट','Plant'),
    _mpT('मशीन','Machines'),
    _mpT('पद','Designation'),
    _mpT('विभाग','Department'),
    _mpT('इंजीनियरिंग','Engineering'),
    _mpT('सारांश','Summary')
  ];
  return '<ol class="mp-guide-steps">'+labels.map(function(label,index){
    return '<li'+(index===step?' aria-current="step"':'')+'>'+label+'</li>';
  }).join('')+'</ol>';
}

function _mpCalcRender(){
  var st = _mpCalcState;
  if(!st) return;
  var step = st.step;
  var T = _mpT;
  var body = '';

  if(step===0){
    body = '<div style="font-size:13px;font-weight:800;color:var(--text);margin-bottom:8px">'+T('1️⃣ प्लांट शिफ्ट व दिन','1️⃣ Plant shifts & days')+'</div>'+
      '<div style="font-size:12px;color:var(--muted2);margin-bottom:12px;line-height:1.5">'+T('पहले बताएँ प्लांट कैसे चलता है।','First tell us how the plant runs.')+'</div>'+
      '<div class="field"><label for="mpW_shifts">'+T('शिफ्ट / दिन *','Shifts per day *')+'</label>'+
      '<input class="inp-field" type="number" id="mpW_shifts" min="1" max="4" value="'+st.shifts+'" inputmode="numeric"></div>'+
      '<div class="field"><label for="mpW_offs">'+T('एक व्यक्ति के वीकली ऑफ (दिन/सप्ताह)','Weekly offs per person (days/week)')+'</label>'+
      '<input class="inp-field" type="number" id="mpW_offs" min="0" max="3" value="'+st.weeklyOffs+'" inputmode="numeric"></div>'+
      '<div class="field"><label for="mpW_run">'+T('कंपनी चलने वाले दिन / सप्ताह','Plant running days / week')+'</label>'+
      '<input class="inp-field" type="number" id="mpW_run" min="1" max="7" value="'+st.runningDays+'" inputmode="numeric"></div>'+
      '<div class="field"><label for="mpW_buf">'+T('लीव / अनुपस्थिति बफर %','Leave / absence buffer %')+'</label>'+
      '<input class="inp-field" type="number" id="mpW_buf" min="0" max="40" value="'+st.bufferPct+'" inputmode="numeric"></div>'+
      '<div style="font-size:11px;color:var(--muted2);margin-top:8px">'+T('रिलीफ फैक्टर = चलने वाले दिन ÷ (चलने वाले − ऑफ)','Relief factor = running days ÷ (running − offs)')+'</div>';
  }

  else if(step===1){
    body = '<div style="font-size:13px;font-weight:800;color:var(--text);margin-bottom:8px">'+T('2️⃣ मशीनें — प्रोसेस टीम','2️⃣ Machines — Process team')+'</div>'+
      '<div style="font-size:12px;color:var(--muted2);margin-bottom:10px;line-height:1.5">'+T('Excel से मशीन नाम लोड हुए। हर प्रकार की मशीन के लिए संख्या और प्रति शिफ्ट लोग भरें। कुछ मशीनों पर कम लोग लग सकते हैं।','Machine names loaded from your Excel. For each type enter how many machines and people needed per machine per shift.')+'</div>';
    st.machines.forEach(function(m,i){
      body += '<div style="padding:10px;border-radius:10px;border:1px solid var(--border2);background:var(--card2);margin-bottom:8px">'+
        '<label for="mpW_mcName_'+i+'">'+T('मशीन नाम','Machine name')+'</label>'+
        '<input class="inp-field" type="text" inputmode="text" id="mpW_mcName_'+i+'" value="'+String(m.name||'').replace(/"/g,'&quot;')+'" placeholder="'+T('मशीन नाम','Machine name')+'" style="margin-bottom:6px">'+
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+
        '<div><div style="font-size:10px;font-weight:700;color:var(--muted2);margin-bottom:4px">'+T('संख्या','Count')+'</div>'+
        '<input class="inp-field" type="number" id="mpW_mcCount_'+i+'" min="0" value="'+m.count+'" inputmode="numeric"></div>'+
        '<div><div style="font-size:10px;font-weight:700;color:var(--muted2);margin-bottom:4px">'+T('लोग / मशीन / शिफ्ट','People / machine / shift')+'</div>'+
        '<input class="inp-field" type="number" id="mpW_mcPer_'+i+'" min="0" value="'+m.perShift+'" inputmode="numeric"></div>'+
        '</div></div>';
    });
    body += '<button type="button" class="cancel-btn" style="margin-top:4px" onclick="_mpCalcAddMachine()">➕ '+T('मशीन जोड़ें','Add machine')+'</button>';
  }

  else if(step===2){
    body = '<div style="font-size:13px;font-weight:800;color:var(--text);margin-bottom:8px">'+T('3️⃣ पदनाम (Designation)','3️⃣ Designation')+'</div>'+
      '<div style="font-size:12px;color:var(--muted2);margin-bottom:10px;line-height:1.5">'+T('सभी मशीनों के लिए साझा पद — जैसे Engineer कम संख्या में पूरे प्लांट के लिए। यह प्रति मशीन नहीं, कुल ऑन-ड्यूटी संख्या है।','Shared roles for all machines — e.g. fewer Engineers for the whole plant. Enter total on-duty count (not per machine).')+'</div>';
    st.designations.forEach(function(d,i){
      body += '<div style="display:grid;grid-template-columns:1.4fr 0.8fr;gap:8px;margin-bottom:8px;align-items:end">'+
        '<div class="field" style="margin:0"><label style="font-size:11px">'+T('पद','Designation')+'</label>'+
        '<input class="inp-field" id="mpW_dgName_'+i+'" value="'+String(d.name||'').replace(/"/g,'&quot;')+'"></div>'+
        '<div class="field" style="margin:0"><label style="font-size:11px">'+T('ऑन-ड्यूटी','On-duty')+'</label>'+
        '<input class="inp-field" type="number" id="mpW_dgCount_'+i+'" min="0" value="'+d.count+'" inputmode="numeric"></div></div>';
    });
    body += '<button type="button" class="cancel-btn" onclick="_mpCalcAddDesig()">➕ '+T('पद जोड़ें','Add designation')+'</button>';
  }

  else if(step===3){
    body = '<div style="font-size:13px;font-weight:800;color:var(--text);margin-bottom:8px">'+T('4️⃣ विभाग (Department)','4️⃣ Department')+'</div>'+
      '<div style="font-size:12px;color:var(--muted2);margin-bottom:10px;line-height:1.5">'+T('Excel के विभाग। अगर किसी विभाग में मशीन के अलावा अतिरिक्त प्रोसेस लोग चाहिए (हेल्पर, चेकर…) तो यहाँ लिखें। 0 = अतिरिक्त नहीं।','Departments from Excel. Add extra process people beyond machines (helpers, checkers…). 0 = none extra.')+'</div>';
    if(!st.departments.length){
      st.departments = [{ name: T('जनरल','General'), extra: 0 }];
    }
    st.departments.forEach(function(d,i){
      body += '<div style="display:grid;grid-template-columns:1.4fr 0.8fr;gap:8px;margin-bottom:8px;align-items:end">'+
        '<div class="field" style="margin:0"><label style="font-size:11px">'+T('विभाग','Department')+'</label>'+
        '<input class="inp-field" id="mpW_dpName_'+i+'" value="'+String(d.name||'').replace(/"/g,'&quot;')+'"></div>'+
        '<div class="field" style="margin:0"><label style="font-size:11px">'+T('अतिरिक्त ऑन-ड्यूटी','Extra on-duty')+'</label>'+
        '<input class="inp-field" type="number" id="mpW_dpExtra_'+i+'" min="0" value="'+d.extra+'" inputmode="numeric"></div></div>';
    });
    body += '<button type="button" class="cancel-btn" onclick="_mpCalcAddDept()">➕ '+T('विभाग जोड़ें','Add department')+'</button>';
  }

  else if(step===4){
    var mu = 0;
    (st.machines||[]).forEach(function(m){ mu += Math.max(0, Number(m.count)||0); });
    body = '<div style="font-size:13px;font-weight:800;color:var(--text);margin-bottom:8px">'+T('5️⃣ इंजीनियरिंग टीम','5️⃣ Engineering team')+'</div>'+
      '<div style="font-size:12px;color:var(--muted2);margin-bottom:10px;line-height:1.5">'+T('प्रोसेस टीम के बाद — मेंटेनेंस / इंजीनियरिंग सपोर्ट सभी मशीनों के लिए।','After process team — maintenance / engineering support for all machines.')+'</div>'+
      '<div style="padding:10px;border-radius:10px;background:rgba(56,189,248,.08);border:1px solid rgba(56,189,248,.25);margin-bottom:12px;font-size:12px">'+
      T('कुल मशीन यूनिट (Excel/आपकी एंट्री)','Total machine units')+': <b>'+mu+'</b></div>'+
      '<div class="field"><label for="mpW_engBase">'+T('बेस इंजीनियरिंग ऑन-ड्यूटी (पूरे प्लांट)','Base engineering on-duty (whole plant)')+'</label>'+
      '<input class="inp-field" type="number" id="mpW_engBase" min="0" value="'+st.engBase+'" inputmode="numeric"></div>'+
      '<div class="field"><label for="mpW_engPer">'+T('प्रति मशीन अतिरिक्त इंजीनियरिंग','Extra engineering per machine unit')+'</label>'+
      '<input class="inp-field" type="number" id="mpW_engPer" min="0" step="0.1" value="'+st.engPerMachine+'" inputmode="decimal"></div>'+
      '<div style="font-size:11px;color:var(--muted2)">'+T('ऑन-ड्यूटी इंजीनियरिंग = बेस + (मशीन × प्रति मशीन)','On-duty engineering = base + (machines × per machine)')+'</div>';
  }

  else {
    var t = _mpCalcTotals();
    var gap = st.currentTeam ? (t.grand - st.currentTeam) : null;
    var gapHtml = '';
    if(st.currentTeam){
      var col = gap>0 ? '#f87171' : (gap<0 ? '#4ade80' : '#94a3b8');
      var gtxt = gap>0 ? T('टीम में '+gap+' कम','Short by '+gap) : (gap<0 ? T('टीम में '+(-gap)+' अतिरिक्त','Team has '+(-gap)+' extra') : T('टीम बराबर','Matches team'));
      gapHtml = '<div style="margin-top:10px;padding:10px;border-radius:10px;background:var(--card2);font-size:12px">'+
        T('वर्तमान टीम (Excel)','Current team (Excel)')+': <b>'+st.currentTeam+'</b> → <span style="color:'+col+';font-weight:800">'+gtxt+'</span></div>';
    }
    body = '<div style="font-size:13px;font-weight:800;color:var(--text);margin-bottom:10px">'+T('6️⃣ सारांश — न्यूनतम मैनपावर','6️⃣ Summary — Minimum manpower')+'</div>'+
      '<div style="padding:14px;border-radius:12px;border:1px solid rgba(249,115,22,.4);background:rgba(249,115,22,.1);margin-bottom:12px;text-align:center">'+
      '<div style="font-size:11px;font-weight:800;color:#fb923c;letter-spacing:.05em">'+T('कुल न्यूनतम','TOTAL MINIMUM')+'</div>'+
      '<div style="font-size:36px;font-weight:900;color:#fb923c;line-height:1.1">'+t.grand+'</div>'+
      '<div style="font-size:12px;color:var(--muted2)">'+T('लोग','people')+'</div></div>'+
      '<div style="display:grid;gap:8px;font-size:12px">'+
      '<div style="padding:10px;border-radius:10px;background:var(--card2);border:1px solid var(--border2)">'+
      '<b style="color:#4ade80">'+T('प्रोसेस टीम','Process team')+'</b>: <b>'+t.processTotal+'</b>'+
      '<div style="color:var(--muted2);margin-top:4px;font-size:11px">'+
      T('मशीन ऑपरेटर','Machine operators')+': '+t.processMachines+' · '+
      T('पदनाम','Designation')+': '+t.processDesig+' · '+
      T('विभाग अतिरिक्त','Dept extra')+': '+t.processDept+
      '</div></div>'+
      '<div style="padding:10px;border-radius:10px;background:var(--card2);border:1px solid var(--border2)">'+
      '<b style="color:#38bdf8">'+T('इंजीनियरिंग टीम','Engineering team')+'</b>: <b>'+t.engineeringTotal+'</b>'+
      '<div style="color:var(--muted2);margin-top:4px;font-size:11px">'+T('ऑन-ड्यूटी','On-duty')+': '+t.engOnDuty.toFixed(1)+'</div></div>'+
      '<div style="font-size:11px;color:var(--muted2);line-height:1.55">'+
      T('शिफ्ट','Shifts')+': <b>'+t.shifts+'</b> · '+
      T('रिलीफ','Relief')+': <b>'+t.relief.toFixed(3)+'</b> · '+
      T('मशीन यूनिट','Machine units')+': <b>'+t.machineUnits+'</b> · '+
      T('ऑन-ड्यूटी मशीन लोग','On-duty machine people')+': <b>'+t.onDutyMachines+'</b>'+
      '<br>'+T('फॉर्मूला','Formula')+': ceil(onDuty × shifts × relief × buffer) '+T('मशीनों के लिए; पद/इंजीनियरिंग पर shifts नहीं दोबारा','for machines; designation/engineering not × shifts again')+
      '</div></div>'+gapHtml;
  }

  var nav = '<div style="display:flex;gap:8px;margin-top:16px">';
  if(step>0){
    nav += '<button type="button" class="cancel-btn" style="flex:1" onclick="_mpCalcGo(-1)">← '+T('पीछे','Back')+'</button>';
  }
  if(step<5){
    nav += '<button type="button" class="submit-btn" style="flex:1.4;background:linear-gradient(135deg,#f97316,#ea580c)" onclick="_mpCalcGo(1)">'+T('आगे','Next')+' →</button>';
  } else {
    nav += '<button type="button" class="cancel-btn" style="flex:1" onclick="closeModal()">'+T('बंद करें','Close')+'</button>';
  }
  nav += '</div>';

  openModal('<div class="modal-handle"></div>'+
    '<div class="modal-title">🧮 '+T('न्यूनतम मैनपावर गाइड','Minimum Manpower Guide')+'</div>'+
    _mpCalcStepBar(step)+ body + nav);
}

try{ window._mpCalcRender = _mpCalcRender; window._mpCalcTotals = _mpCalcTotals; }catch(e){}


async function openHistoricalOverrideReview(cursor = null, query = '') {
  if (!isAdmin()) return;
  try {
    const result = await window._fbCall('readHistoricalOverrideReview', {cursor,query});
    const labels = {
      linked:L('सत्यापित लिंक','Reviewed link'), conflict:L('रिकॉर्ड में अंतर','Conflicting values'),
      archive:L('संग्रहीत कर्मचारी','Archived employee'), unresolved:L('सत्यापन बाकी','Needs review'),
      quarantined:L('समीक्षा के लिए अलग','Held for review'),
      approve:L('स्वीकृत','Approved'),quarantine:L('अलग रखा','Held'),rollback:L('पूर्ववत','Rolled back')
    };
    const counts = Object.entries(result.counts).map(([key,count])=>labels[key] + ' ' + count).join(' · ');
    const body = result.items.map((item,i)=>`
      <li class="identity-review-record">
        <strong>${escHtml(item.key)}</strong><br>
        ${labels[item.status]} · ${escHtml(item.shift || '')}
        ${item.employeeId ? ' · ' + escHtml(item.employeeId) : ''}
        ${item.suggestion ? '<p>' + L('संग्रह से सत्यापित कर्मचारी कुंजी','Verified archive predecessor') + ' · ' + escHtml(item.suggestion.employeeId) + '</p>' : ''}
        <details><summary>${L('पहचान की समीक्षा करें','Review identity')}</summary>
          <label>${L('कर्मचारी कुंजी','Employee key')}<input class="inp-field" data-employee value="${escHtml(item.employeeId || item.suggestion?.employeeId || '')}"></label>
          <label>${L('साक्ष्य या कारण','Evidence or reason')}<textarea class="inp-field" data-reason maxlength="300" rows="2"></textarea></label>
          <button type="button" data-action="approve" data-row="${i}">${L('लिंक स्वीकृत करें','Approve link')}</button>
          ${item.link ? '' : '<button type="button" data-action="quarantine" data-row="' + i + '">' + L('समीक्षा के लिए अलग रखें','Hold for review') + '</button>'}
          ${(item.audit || []).map(entry=>`<p>${escHtml(labels[entry.action] || entry.action)} · ${escHtml(entry.at)} · ${escHtml(entry.reason)}
            ${entry.canRollback ? '<button type="button" data-action="rollback" data-row="' + i + '">' + L('पूर्ववत करें','Roll back') + '</button>' : ''}</p>`).join('')}
          <p role="status" data-review-status></p>
        </details>
      </li>`).join('');
    openModal(`<div class="modal-handle"></div>
      <div class="modal-title">${L('ऐतिहासिक शिफ्ट रिकॉर्ड','Historical shift records')}</div>
      <form id="historicalReviewSearch"><label>${L('रिकॉर्ड या कर्मचारी कुंजी खोजें','Search record or employee key')}<input class="inp-field" name="query" value="${escHtml(query)}"></label>
        <button type="submit" class="cancel-btn">${L('खोजें','Search')}</button>
      </form>
      <p>${counts}</p>
      <ul id="historicalReviewList" class="identity-review-list">${body}</ul>
      ${result.next ? `<button id="historicalReviewNext" type="button" class="submit-btn">${L('अगले रिकॉर्ड','Next records')}</button>` : ''}
      <button type="button" class="cancel-btn" onclick="closeModal()">${L('बंद करें','Close')}</button>`);
    document.getElementById('historicalReviewSearch').onsubmit = event => {
      event.preventDefault();
      openHistoricalOverrideReview(null,event.currentTarget.elements.query.value);
    };
    if (result.next) document.getElementById('historicalReviewNext').onclick = () => openHistoricalOverrideReview(result.next,query);
    for (const button of document.querySelectorAll('#historicalReviewList [data-action]')) {
      button.onclick = async () => {
        const item = result.items[Number(button.dataset.row)];
        const record = button.closest('details');
        const status = record.querySelector('[data-review-status]');
        const reason = record.querySelector('[data-reason]').value.trim();
        if (reason.length < 8) { status.textContent=L('कम से कम आठ अक्षरों का कारण दें','Enter at least eight characters of evidence or reason'); return; }
        button.disabled = true;
        try {
          await window._fbCall('updateIdentityReview',{
            key:item.key,action:button.dataset.action,reason,
            employeeId:record.querySelector('[data-employee]').value.trim(),
            expectedShift:item.sourceValue ?? item.shift,expectedLink:item.link || null,
            expectedQuarantine:item.quarantine || null,auditId:item.audit?.find(entry=>entry.canRollback)?.id || null
          });
          await openHistoricalOverrideReview(cursor,query);
        } catch (error) { status.textContent=error.message; button.disabled=false; }
      };
    }
  } catch (error) {
    toast(L('ऐतिहासिक रिकॉर्ड नहीं खुले: ','Could not open historical records: ') + (error.message || ''));
  }
}

function putImportedExcelShift(months, month, employee, index, input) {
  if (input == null || String(input).trim() === '') return;
  const code = _normShiftCode(input);
  if (!code) throw new Error(L('एक्सेल शिफ्ट कोड अमान्य है','Invalid shift code in Excel'));
  const monthRows = months[month] ||= Object.create(null);
  const row = monthRows[employee] ||= Object.create(null);
  if (Object.hasOwn(row,index) && row[index] !== code) {
    throw new Error(L('एक कर्मचारी और तारीख के लिए अलग शिफ्ट मिलीं','Conflicting shifts for one employee and date'));
  }
  row[index] = code;
}


