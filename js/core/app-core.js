async function compressImage(base64,maxWidth,quality){return maxWidth=maxWidth||800,quality=quality||.6,new Promise(resolve=>{const img=new Image;img.onload=()=>{const canvas=document.createElement("canvas"),ratio=Math.min(maxWidth/img.width,maxWidth/img.height,1);canvas.width=img.width*ratio,canvas.height=img.height*ratio,canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);const compressed=canvas.toDataURL("image/jpeg",quality);resolve(compressed)},img.onerror=()=>resolve(base64),img.src=base64})}async function initAdminAuth(){try{await fbGet("adminAuth")||console.warn("[security] adminAuth missing in Firebase — admin login will fail until configured in Console")}catch(e){console.warn("[security] adminAuth check failed",e&&e.message)}}window._schedEditMode=!0;const CFG=Object.assign({license:{expiry:new Date(2026,11,31),warnDays:15,extendTo:new Date(2027,11,31)},adminCreds:[],supervisorInstructor:"MOHIT",minShift:{default:2},shiftLabels:{D:"Day (7AM-7PM)",N:"Night (7PM-7AM)",A:"A Shift",B:"B Shift",C:"C Shift",O:"Weekly Off",L:"Leave",G:"General","C/O":"Comp Off"},contactManagerName:"Manager",contactVivek:(window.MP_CONTACTS?.managerPhone||""),contactAdmin:(window.MP_CONTACTS?.supportPhone||""),hardAdminPhones:[],managerInviteCode:""},"undefined"!=typeof MP_CFG?MP_CFG:{});CFG.license&&(CFG.license.expiry instanceof Date||(CFG.license.expiry=new Date(CFG.license.expiry||"2026-12-31")),CFG.license.extendTo instanceof Date||(CFG.license.extendTo=new Date(CFG.license.extendTo||"2027-12-31")));const SEC={M1:{label:"Department M1",hi:"विभाग M1",color:"var(--m1)",bg:"var(--m1bg)",icon:"🏭",machine:"M-1",type:"metalliser"},M2:{label:"Department M2",hi:"विभाग M2",color:"var(--m2)",bg:"var(--m2bg)",icon:"🏭",machine:"M-2",type:"metalliser"},S1:{label:"Department S1",hi:"विभाग S1",color:"var(--s1)",bg:"var(--s1bg)",icon:"✂️",machine:"S-1",type:"slitter"},S2:{label:"Department S2",hi:"विभाग S2",color:"var(--s2)",bg:"var(--s2bg)",icon:"✂️",machine:"S-2",type:"slitter"},SUP:{label:"Supervisor",hi:"सुपरवाइज़र",color:"var(--sup)",bg:"var(--supbg)",icon:"👷",machine:"S.I.",type:"sup"},MGR:{label:"Manager",hi:"मैनेजर",color:"var(--mgr)",bg:"var(--mgrbg)",icon:"🎯",machine:"ALL",type:"mgr"}};function secName(sec){if(!sec)return"";const s=SEC[sec]||SEC[String(sec).toUpperCase()];if(s){const en=(typeof _lang!=="undefined"&&_lang&&_lang!=="hi");return en?(s.label||s.en||s.hi||sec):(s.hi||s.label||sec);}const key=sec.toString().trim().toUpperCase();return"MET"===key||"SLIT"===key?L("विभाग (सभी)","Department (All)"):"ALL"===key?L("सुपरवाइज़र","Supervisor"):sec}const _SEC_PALETTE=[{color:"#f97316",bg:"rgba(249,115,22,.12)"},{color:"#3b82f6",bg:"rgba(59,130,246,.12)"},{color:"#22c55e",bg:"rgba(34,197,94,.12)"},{color:"#a78bfa",bg:"rgba(167,139,250,.12)"},{color:"#f43f5e",bg:"rgba(244,63,94,.12)"},{color:"#14b8a6",bg:"rgba(20,184,166,.12)"},{color:"#eab308",bg:"rgba(234,179,8,.12)"},{color:"#6366f1",bg:"rgba(99,102,241,.12)"},{color:"#ec4899",bg:"rgba(236,72,153,.12)"},{color:"#0ea5e9",bg:"rgba(14,165,233,.12)"}];function _hashStr(s){let h=0;const str=String(s||"");for(let i=0;i<str.length;i++)h=(h<<5)-h+str.charCodeAt(i),h|=0;return Math.abs(h)}function getSectionMeta(sec){if(!sec)return{label:"",hi:"",color:"#94a3b8",bg:"rgba(148,163,184,.1)",icon:"👤",type:""};const key=String(sec).trim(),legacy=SEC[key]||SEC[key.toUpperCase()];if(legacy)return{label:legacy.label,hi:legacy.hi,color:legacy.color,bg:legacy.bg,icon:legacy.icon||"👤",type:legacy.type||""};const pal=_SEC_PALETTE[_hashStr(key)%_SEC_PALETTE.length],display=secName(key)||key,low=key.toLowerCase();let icon="🏭";return/warehouse|store|godown|inventory/.test(low)?icon="📦":/icu|ward|hospital|clinic|medical/.test(low)?icon="🏥":/office|admin|hr|accounts/.test(low)?icon="🏢":/line|assembly|production|pack/.test(low)?icon="⚙️":/quality|qa|qc|lab/.test(low)?icon="🔬":/dispatch|logistics|transport/.test(low)?icon="🚚":/kitchen|canteen|food/.test(low)?icon="🍳":/security|gate/.test(low)?icon="🛡️":/maintenance|utility|eng/.test(low)&&(icon="🔧"),{label:display,hi:display,color:pal.color,bg:pal.bg,icon:icon,type:"custom"}}const REPORT_TYPES={ncr:{ico:"⚠️",labelHi:"NCR रिपोर्ट",labelEn:"NCR Report",get label(){return (typeof _lang!=="undefined"&&_lang&&_lang!=="hi")?this.labelEn:this.labelHi;},color:"#f87171",bg:"rgba(239,68,68,.1)"},absent:{ico:"📵",labelHi:"अनुपस्थिति",labelEn:"Absence",get label(){return (typeof _lang!=="undefined"&&_lang&&_lang!=="hi")?this.labelEn:this.labelHi;},color:"var(--night)",bg:"rgba(129,140,248,.1)"},warning:{ico:"⚡",labelHi:"चेतावनी / अनुशासनहीनता",labelEn:"Warning / Discipline",get label(){return (typeof _lang!=="undefined"&&_lang&&_lang!=="hi")?this.labelEn:this.labelHi;},color:"var(--m1)",bg:"rgba(249,115,22,.1)"},indiscipline:{ico:"⚡",labelHi:"चेतावनी / अनुशासनहीनता",labelEn:"Warning / Discipline",get label(){return (typeof _lang!=="undefined"&&_lang&&_lang!=="hi")?this.labelEn:this.labelHi;},color:"var(--m1)",bg:"rgba(249,115,22,.1)"},appreciation:{ico:"🌟",labelHi:"प्रशंसा",labelEn:"Appreciation",get label(){return (typeof _lang!=="undefined"&&_lang&&_lang!=="hi")?this.labelEn:this.labelHi;},color:"var(--green)",bg:"rgba(34,197,94,.1)"},imp_info:{ico:"📢",labelHi:"Imp. Information",labelEn:"Imp. Information",get label(){return this.labelEn;},color:"#38bdf8",bg:"rgba(56,189,248,.1)"}},SUP_COVERAGE={},EMP_ROLES={};let _customEmpOrder={};function getEmpDisplayOrder(emp){if(void 0!==_customEmpOrder[emp.id])return _customEmpOrder[emp.id];const role=EMP_ROLES[emp.name];return role?10*role.order:990}let _customEmpRoles={};async function loadCustomEmpOrder(){try{const data=await fbGet("settings/empDisplayOrder");_customEmpOrder=data||{}}catch(e){_customEmpOrder={}}try{const rdata=await fbGet("settings/empRoleOverrides");_customEmpRoles=rdata||{}}catch(e){_customEmpRoles={}}}function getEmpRole(emp){return _customEmpRoles[emp.id]?{role:_customEmpRoles[emp.id],section:emp.sec,order:99}:EMP_ROLES[emp.name]||{role:"assist",section:emp.sec,order:99}}async function openEmpReorderPanel(){if(!isAdmin()&&!isMgr())return void toast(L('❌ केवल व्यवस्थापक','❌ Admin only'));await loadCustomEmpOrder();const GROUPS=[{key:"met_main",label:"⭐ Metalliser — Main Operators",color:"#f97316",filter:e=>["M1","M2"].includes(e.sec)&&"main"===getEmpRole(e).role},{key:"met_rel",label:"🔄 Metalliser — Relievers",color:"#fb923c",filter:e=>["M1","M2"].includes(e.sec)&&"reliever"===getEmpRole(e).role},{key:"met_asst",label:"🏭 Metalliser — Team",color:"#fdba74",filter:e=>["M1","M2"].includes(e.sec)&&("assist"===getEmpRole(e).role||!["main","reliever"].includes(getEmpRole(e).role))&&!["S1","S2","SUP","MGR"].includes(e.sec)},{key:"slit_main",label:"⭐ Slitter — Main Operators",color:"#38bdf8",filter:e=>["S1","S2"].includes(e.sec)&&"main"===getEmpRole(e).role},{key:"slit_rel",label:"🔄 Slitter — Relievers",color:"#7dd3fc",filter:e=>["S1","S2"].includes(e.sec)&&"slit_rel"===getEmpRole(e).role},{key:"slit_asst",label:"✂️ Slitter — Team",color:"#bae6fd",filter:e=>["S1","S2"].includes(e.sec)&&!["main","slit_rel"].includes(getEmpRole(e).role)},{key:"sup",label:"👷 Supervisors / Engineers",color:"#a78bfa",filter:e=>"SUP"===e.sec},{key:"mgr",label:"🎯 Manager",color:"#e879f9",filter:e=>{const k=_normSecKey(e.sec);return"MGR"===k||"MANAGER"===k}}],emps=getEmps().filter(e=>"resigned"!==e.status),_coveredSecs=new Set(["M1","M2","S1","S2","SUP","MGR"]);Array.from(new Set(emps.map(e=>e.sec).filter(s=>s&&!_coveredSecs.has(s)))).forEach(secVal=>{const meta=getSectionMeta(secVal);GROUPS.push({key:"dyn_"+secVal,label:(meta.icon||"🏭")+" "+(meta.hi||secVal),color:meta.color,filter:e=>e.sec===secVal})}),GROUPS.push({key:"dyn_none",label:"👤 "+L("अवर्गीकृत","Unassigned"),color:"#64748b",filter:e=>!e.sec});const MET_ROLES=[{v:"main",l:"⭐ Main Operator"},{v:"reliever",l:"🔄 Reliever"},{v:"assist",l:"🏭 Team Member"}],SLIT_ROLES=[{v:"main",l:"⭐ Main Operator"},{v:"slit_rel",l:"🔄 Reliever"},{v:"assist",l:"✂️ Team Member"}];let groupsHtml="";GROUPS.forEach(g=>{const members=emps.filter(g.filter).sort((a,b)=>getEmpDisplayOrder(a)-getEmpDisplayOrder(b));if(!members.length)return;const rowsHtml=members.map((emp,idx)=>{const ini=emp.name.split(" ").map(n=>n[0]).join("").substring(0,2),isFirst=0===idx,isLast=idx===members.length-1,isMet=["M1","M2"].includes(emp.sec),isSlit=["S1","S2"].includes(emp.sec),roleOptions=isMet?MET_ROLES:isSlit?SLIT_ROLES:null,currentRole=getEmpRole(emp).role,roleDropdown=roleOptions?`<select data-roleid="${emp.id}"\n          onchange="_roRoleChange('${emp.id}',this.value)"\n          style="font-size:11px;font-weight:700;border:1px solid var(--border2);\n                 border-radius:8px;padding:4px 6px;background:var(--card2);\n                 color:var(--text);cursor:pointer;max-width:130px;flex-shrink:0">\n          ${roleOptions.map(r=>`<option value="${r.v}"${currentRole===r.v?" selected":""}>${r.l}</option>`).join("")}\n        </select>`:"";return`<div class="_ro-row" data-empid="${emp.id}" data-group="${g.key}"\n        style="display:flex;align-items:center;gap:8px;padding:10px;\n               background:var(--card);border:1px solid var(--border);border-radius:11px;margin-bottom:6px">\n        <div style="display:flex;flex-direction:column;gap:3px;flex-shrink:0">\n          <button onclick="_roMove('${g.key}','${emp.id}',-1)"\n            style="width:32px;height:28px;border-radius:6px;border:1px solid var(--border2);\n                   background:${isFirst?"var(--card2)":"rgba(249,115,22,.15)"};\n                   color:${isFirst?"var(--muted)":"#f97316"};font-size:15px;cursor:pointer;\n                   display:flex;align-items:center;justify-content:center;font-weight:900"\n            ${isFirst?"disabled":""}>▲</button>\n          <button onclick="_roMove('${g.key}','${emp.id}',1)"\n            style="width:32px;height:28px;border-radius:6px;border:1px solid var(--border2);\n                   background:${isLast?"var(--card2)":"rgba(249,115,22,.15)"};\n                   color:${isLast?"var(--muted)":"#f97316"};font-size:15px;cursor:pointer;\n                   display:flex;align-items:center;justify-content:center;font-weight:900"\n            ${isLast?"disabled":""}>▼</button>\n        </div>\n        <div style="width:34px;height:34px;border-radius:9px;background:rgba(249,115,22,.15);\n             display:flex;align-items:center;justify-content:center;flex-shrink:0;\n             font-family:'Barlow Condensed',sans-serif;font-weight:900;font-size:13px;color:#fb923c">${ini}</div>\n        <div style="flex:1;min-width:0">\n          <div style="font-size:13px;font-weight:800;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escHtml(emp.name)}</div>\n          <div style="font-size:10px;color:var(--muted2)">${escHtml(emp.sec)} · ${escHtml(emp.empId||"")}</div>\n        </div>\n        ${roleDropdown}\n        <span style="font-size:12px;color:var(--muted);width:18px;text-align:center;flex-shrink:0">${idx+1}</span>\n      </div>`}).join("");groupsHtml+=`<div style="margin-bottom:18px">\n      <div style="font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:1.5px;\n           color:${g.color};margin-bottom:8px;display:flex;align-items:center;gap:8px">\n        ${escHtml(g.label)}<span style="flex:1;height:1px;background:var(--border)"></span>\n      </div>\n      <div id="roGroup_${g.key}">${rowsHtml}</div>\n    </div>`}),openModal(`<div class="modal-handle"></div>\n    <div style="display:flex;align-items:center;gap:10px;margin-bottom:4px">\n      <div style="font-size:26px">↕️</div>\n      <div>\n        <div style="font-size:17px;font-weight:900;color:var(--text)">${L("कर्मचारी क्रम व Group बदलें","Change employee order & Group")}</div>\n        <div style="font-size:11px;color:var(--muted2);margin-top:2px">▲▼ से क्रम बदलें • ${L("Dropdown से Group बदलें • फिर Save करें","Change order with ▲▼ • Group via dropdown • then Save")}</div>\n      </div>\n    </div>\n    <div style="max-height:62vh;overflow-y:auto;padding-right:2px">${groupsHtml}</div>\n    <div style="display:flex;gap:8px;margin-top:12px">\n      <button onclick="_roSaveOrder()" style="flex:1;padding:14px;border-radius:12px;border:none;\n        background:linear-gradient(135deg,#22c55e,#15803d);color:#fff;\n        font-family:'Noto Sans Devanagari',sans-serif;font-size:15px;font-weight:800;cursor:pointer">💾 ${L("Save करें","Save")}</button>\n      <button onclick="_roResetOrder()" style="padding:12px 14px;border-radius:12px;\n        border:1px solid rgba(244,63,94,.3);background:rgba(244,63,94,.08);color:var(--lv);\n        font-family:'Noto Sans Devanagari',sans-serif;font-size:13px;font-weight:700;cursor:pointer">🔄 Reset</button>\n      <button onclick="closeModal()" style="padding:12px 14px;border-radius:12px;\n        border:1px solid var(--border2);background:var(--card);color:var(--muted2);\n        font-family:'Noto Sans Devanagari',sans-serif;font-size:13px;font-weight:700;cursor:pointer">${L("रद्द","Cancel")}</button>\n    </div>`)}function _roRoleChange(empId,newRole){const emp=getEmps().find(e=>e.id===empId);if(!emp)return;const targetGroupKey=(["S1","S2"].includes(emp.sec)?{main:"slit_main",slit_rel:"slit_rel",assist:"slit_asst"}:{main:"met_main",reliever:"met_rel",assist:"met_asst"})[newRole];if(!targetGroupKey)return;const row=document.querySelector(`._ro-row[data-empid="${empId}"]`);if(!row)return;const currentGroupKey=row.dataset.group;if(currentGroupKey===targetGroupKey)return;const targetContainer=document.getElementById("roGroup_"+targetGroupKey);if(!targetContainer)return;const oldContainer=document.getElementById("roGroup_"+currentGroupKey);oldContainer&&_roRefreshButtons(oldContainer),row.dataset.group=targetGroupKey,targetContainer.appendChild(row),_roRefreshButtons(targetContainer),setTimeout(()=>row.scrollIntoView({behavior:"smooth",block:"nearest"}),50),toast("↕️ "+emp.name+" → "+targetGroupKey.replace("_"," "))}function _roMove(groupKey,empId,direction){const container=document.getElementById("roGroup_"+groupKey);if(!container)return;const rows=[...container.querySelectorAll("._ro-row")],idx=rows.findIndex(r=>r.dataset.empid===empId);if(-1===idx)return;const newIdx=idx+direction;newIdx<0||newIdx>=rows.length||(-1===direction?container.insertBefore(rows[idx],rows[newIdx]):container.insertBefore(rows[newIdx],rows[idx]),_roRefreshButtons(container))}function _roRefreshButtons(container){const rows=[...container.querySelectorAll("._ro-row")];rows.forEach((row,idx)=>{const isFirst=0===idx,isLast=idx===rows.length-1,btns=row.querySelectorAll("button");[btns[0],btns[1]].forEach((btn,bi)=>{if(!btn)return;const disabled=0===bi?isFirst:isLast;btn.disabled=disabled,btn.style.background=disabled?"var(--card2)":"rgba(249,115,22,.15)",btn.style.color=disabled?"var(--muted)":"#f97316"});const numEl=row.querySelector("span:last-of-type");numEl&&(numEl.textContent=idx+1)})}async function _roSaveOrder(){const newOrder={},newRoles={};let i=0;document.querySelectorAll('[id^="roGroup_"]').forEach(g=>{g.querySelectorAll("._ro-row").forEach(row=>{newOrder[row.dataset.empid]=i++;const sel=row.querySelector(`[data-roleid="${row.dataset.empid}"]`);sel&&(newRoles[row.dataset.empid]=sel.value)})});try{await fbSet("settings/empDisplayOrder",newOrder),await fbSet("settings/empRoleOverrides",Object.keys(newRoles).length?newRoles:null),_customEmpOrder=newOrder,_customEmpRoles=newRoles,closeModal(),toast(L("✅ क्रम & Group save हो गया! Schedule update हो रही है...","✅ Order & groups saved! Updating schedule...")),renderSchedule()}catch(e){toast(L("❌ सहेजना विफल: ","❌ Save failed: ")+(e.message||e))}}async function _roResetOrder(){if(await confirmModal(L("Default पर वापस जाएं?","Reset to default?"),L("Custom order और role assignments हट जाएंगे।<br>यह action undo नहीं होगी।","Custom order and role assignments will be removed.<br>This cannot be undone."),L("🔄 हाँ, Reset करें","🔄 Yes, Reset"),L("रद्द करें","Cancel")))try{await fbSet("settings/empDisplayOrder",null),await fbSet("settings/empRoleOverrides",null),_customEmpOrder={},_customEmpRoles={},closeModal(),toast(L("🔄 Default order restore हो गया","🔄 Default order restored")),renderSchedule()}catch(e){toast(L("❌ रीसेट विफल: ","❌ Reset failed: ")+(e.message||e))}}const DEFAULT_EMP=[],DEFAULT_LEFT_EMP=[],NCR_DATA=[],NCR_NAME_MAP={};function getNcrForEmp(empId){return[]}const DEFAULT_INSTRUCTIONS={safety:{title:"⛑️ सुरक्षा नियम",items:[{icon:"🥽",text:"PPE (दस्ताने, चश्मा, जूते) हमेशा पहनें",note:"मशीन पर काम करते समय अनिवार्य"},{icon:"📵",text:"मशीन के पास मोबाइल का उपयोग सख्त मना है",note:"पूरे प्रोडक्शन एरिया में"},{icon:"🚨",text:"किसी दुर्घटना में तुरंत Safety Team को सूचित करें",note:"तुरंत काम बंद करें"},{icon:"🔧",text:"खराब मशीन पर काम बंद करें, Supervisor को बताएं",note:"बिना मंजूरी मशीन न चलाएं"},{icon:"🧹",text:"काम खत्म होने पर जगह साफ रखें",note:"5S नियमों का पालन करें"}]},shift:{title:"⏰ शिफ्ट नियम",items:[{icon:"🌅",text:"दिन शिफ्ट: सुबह 7:00 बजे से शाम 7:00 बजे तक",note:"5 मिनट पहले पहुंचना जरूरी"},{icon:"🌙",text:"रात शिफ्ट: शाम 7:00 बजे से सुबह 7:00 बजे तक",note:"5 मिनट पहले पहुंचना जरूरी"},{icon:"🔄",text:"शिफ्ट बदलते समय हैंडओवर रिपोर्ट देना जरूरी",note:"अगली शिफ्ट को पूरी जानकारी दें"},{icon:"📋",text:"अनुपस्थिति होने पर 2 घंटे पहले Supervisor को बताएं",note:"बिना सूचना अनुपस्थिति मान्य नहीं"},{icon:"🏃",text:"समय पर न आने पर Half Day लगेगा",note:"15 मिनट देरी = Half Day"}]},leave:{title:"📅 छुट्टी नियम",items:[{icon:"✅",text:"पूरे साल में कुल 15 दिन की छुट्टी मिलती है",note:"CL + SL मिलाकर"},{icon:"📱",text:"Emergency में उसी दिन Application करें",note:'App में जाकर "छुट्टी आवेदन" करें'},{icon:"⏳",text:"Normal छुट्टी के लिए 1 दिन पहले Apply करें",note:"Manager की मंजूरी जरूरी"},{icon:"❌",text:"बिना Application छुट्टी पर गए तो वेतन कटेगा",note:"और Absent Report बनेगी"},{icon:"👨‍💼",text:"छुट्टी की मंजूरी "+(CFG&&CFG.contactManagerName||"Manager")+" देंगे",note:"App में Status देख सकते हैं"}]},ncr:{title:"⚠️ NCR प्रक्रिया",items:[{icon:"🔍",text:"कोई भी खराबी दिखे तो 24 घंटे के अंदर Report करें",note:'App में "रिपोर्ट दर्ज करें" पर जाएं'},{icon:"📞",text:"गंभीर खराबी हो तो तुरंत Safety Team को बताएं",note:"Supervisor को सूचित करें"},{icon:"📝",text:"NCR में मशीन नंबर, समस्या और फोटो जरूर डालें",note:"जितनी जानकारी देंगे उतनी जल्दी ठीक होगा"},{icon:"🚫",text:"खराब मशीन चलाते रहना सख्त मना है",note:"Supervisor को तुरंत बताएं"},{icon:"✔️",text:"NCR की मंजूरी के बाद ही मशीन दोबारा चलाएं",note:"Manager की अनुमति जरूरी"}]},machine:{title:"🏭 मशीन नियम",items:[{icon:"⚡",text:"Metalliser मशीन: बिना Training के ऑपरेट न करें",note:"M-1 और M-2 के लिए"},{icon:"✂️",text:"Slitter मशीन: Blade Change केवल Supervisor की निगरानी में",note:"S-1 और S-2 के लिए"},{icon:"🔒",text:"मशीन बंद करने से पहले Lock Out / Tag Out करें",note:"सुरक्षा के लिए जरूरी"},{icon:"🛢️",text:"Metalliser में Film Loading Supervisor को बताकर करें",note:"Quality के लिए"},{icon:"📊",text:"Production Log हर शिफ्ट में भरना जरूरी है",note:"Shift Handover में देंगे"}]},contact:{title:"📞 संपर्क सूत्र",emergency:[{name:""+(CFG&&CFG.contactManagerName||"Manager"),num:(CFG.contactVivek||""),role:"Production Manager"},{name:"Mr. GURU",num:(CFG.contactAdmin||""),role:"Customer Care"}]}};let TODAY_DATE=new Date,_waAppLinkCache=null;async function _loadWaAppLinkSettings(){try{const s=await fbGet("settings/waAppLink");return _waAppLinkCache=s||null,_waAppLinkCache}catch(e){return _waAppLinkCache}}function _getWaAppLinkSettingsSync(){const s=_waAppLinkCache||{},enabled=!1!==s.enabled,text=s.text&&String(s.text).trim()||"Check Complete Shift";let url=s.url&&String(s.url).trim()||"";if(!url)try{url=(window.location.origin+window.location.pathname).replace(/\/$/,"")||window.location.href.split("?")[0].split("#")[0]}catch(e){url=""}return{enabled:enabled,text:text,url:url}}function _appendWaAppLink(msg){try{const{enabled:enabled,text:text,url:url}=_getWaAppLinkSettingsSync();if(!enabled)return msg||"";const body=String(msg||"").replace(/\s+$/,"");const play=(typeof window!=="undefined"&&window.MP_PLAY_STORE_URL)||"https://play.google.com/store/apps/details?id=com.vkstech.manpower";let web=url||"";if(!web){try{web=(window.location.origin+window.location.pathname).replace(/\/$/,"")||"https://manpower.vkstech.com/app.html"}catch(e){web="https://manpower.vkstech.com/app.html"}}if(!/app\.html/i.test(web)&&/manpower\.vkstech\.com\/?$/i.test(web))web=web.replace(/\/?$/,"/app.html");const hasPlay=body.includes("play.google.com");const hasWeb=web&&body.includes(web);if(hasPlay&&hasWeb)return body;let footer="";if(!hasPlay)footer+="\n\n📲 *Android — Google Play*\n"+play;if(!hasWeb&&web)footer+="\n\n🍎💻 *iPhone / Windows — Open App*\n"+web;else if(!hasWeb)footer+="\n\n🍎💻 *iPhone / Windows — Open App*\nhttps://manpower.vkstech.com/app.html";return body+footer}catch(e){return msg||""}}function _isSelfEmployee(emp){if(!emp)return!1;try{if(SESSION.empObjId&&emp.id&&SESSION.empObjId===emp.id)return!0;if(SESSION.empId&&emp.empId&&String(SESSION.empId)===String(emp.empId))return!0;const mine=_normMobileKey(SESSION.mobile||SESSION.uid||""),theirs=_normMobileKey(emp.phone||emp.mobile||"");if(mine&&theirs&&mine.length>=10&&mine===theirs)return!0}catch(e){}return!1}function openWA(phone,text){const ph=String(phone||"").replace(/\D/g,"");if(!ph)return;const encoded=encodeURIComponent(text||""),web="https://wa.me/91"+ph+"?text="+encoded;try{const isAndroid=/android/i.test(navigator.userAgent);let opened=null;if(isAndroid){const intentUrl=`intent://send?phone=91${ph}&text=${encoded}#Intent;scheme=whatsapp;package=com.whatsapp;S.browser_fallback_url=${encodeURIComponent(web)};end`;try{opened=window.open(intentUrl,"_blank")}catch(e){}if(!opened)try{opened=window.open(web,"_blank")}catch(e){}}else try{opened=window.open(web,"_blank")}catch(e){}if(!opened)try{const tip=document.createElement("div");tip.id="waFallbackTip",tip.style.cssText="position:fixed;left:12px;right:12px;bottom:20px;z-index:99999;background:#0f172a;border:1px solid #22c55e;border-radius:12px;padding:12px 14px;color:#e2e8f0;font-size:13px;box-shadow:0 8px 24px rgba(0,0,0,.4)",tip.innerHTML='WhatsApp message ready — <a href="'+web+'" target="_blank" rel="noopener" style="color:#4ade80;font-weight:800">Tap to open WhatsApp</a> <button type="button" style="float:right;background:none;border:none;color:#94a3b8;font-size:16px;cursor:pointer" onclick="this.parentElement.remove()">✕</button>';const old=document.getElementById("waFallbackTip");old&&old.remove(),document.body.appendChild(tip),setTimeout(()=>{try{tip.remove()}catch(e){}},2e4)}catch(e){console.warn("[openWA] popup blocked",e)}}catch(e){console.warn("[openWA]",e)}}TODAY_DATE.setHours(0,0,0,0);let TODAY_STR=TODAY_DATE.getFullYear()+"-"+String(TODAY_DATE.getMonth()+1).padStart(2,"0")+"-"+String(TODAY_DATE.getDate()).padStart(2,"0");function _checkDateRollover(){try{const now=new Date,nowStr=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");if(nowStr===TODAY_STR){_syncStartupMonths();return}if(nowStr!==TODAY_STR&&(console.log("[rollover] date changed:",TODAY_STR,"→",nowStr),TODAY_DATE=new Date,TODAY_DATE.setHours(0,0,0,0),TODAY_STR=nowStr,_syncStartupMonths(),"function"==typeof renderAll))try{renderAll()}catch(e){console.error("[rollover] renderAll failed:",e)}}catch(e){console.error("[rollover] check failed:",e)}}setInterval(_checkDateRollover,6e4),document.addEventListener("visibilitychange",()=>{document.hidden||_checkDateRollover()});const DAYS=["रवि","सोम","मंगल","बुध","गुरु","शुक्र","शनि"],DAYS_EN=["SUN","MON","TUE","WED","THU","FRI","SAT"],MONTHS_SHORT=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];let _fbReady=!1,_cache={employees:null,leaves:null,reports:null,overrides:null,regRequests:null,instructions:null,schedules:null};function fbRef(path){return path}async function fbGet(path){const snap=await window._fbAccess("get",path);return snap.exists()?snap.val():null}async function fbSet(path,val){await window._fbAccess("set",path,val),updateSyncTime()}async function fbPush(path,val){const r=await window._fbAccess("push",path,val);return updateSyncTime(),r.key}async function fbUpdate(path,val){await window._fbAccess("update",path,val),updateSyncTime()}async function fbRemove(path){await window._fbAccess("remove",path),updateSyncTime()};try{window.fbGet=fbGet;window.fbSet=fbSet;window.fbPush=fbPush;window.fbUpdate=fbUpdate;window.fbRemove=fbRemove;}catch(_e){}const _fbListenUnsubs = Object.create(null);
function fbListen(path, callback) {
  _fbListenUnsubs[path]?.();
  let dispose, stopped = false;
  _fbListenUnsubs[path] = () => { stopped = true; dispose?.(); };
  Promise.resolve(window._fbAccess('onValue',path,snap => {
    if (stopped) return;
    try { callback(snap.exists() ? snap.val() : null); }
    catch (error) { console.warn('[fbListen]',path,error); }
  })).then(unsubscribe => {
    if (stopped) unsubscribe?.();
    else dispose = unsubscribe;
  }).catch(error => { if (!stopped) console.warn('[fbListen]',path,error); });
}
function _stopVerifiedRoster() {
  _partialStartupSchedule = null;
  _rosterReadGeneration++;
  for (const path of Object.keys(_fbListenUnsubs)) {
    _fbListenUnsubs[path]();
    delete _fbListenUnsubs[path];
  }
  _cache = {employees:null,leaves:null,reports:null,overrides:null,regRequests:null,instructions:null,schedules:null};
  window._cachedTodos = {};
  window.__mpIdTokenClaims = null;
  window._verifiedCommercialEntitlement = null;
  if (typeof _stopApprovalWatch === 'function') _stopApprovalWatch();
  if (typeof invalidateShiftCache === 'function') invalidateShiftCache();
  _preparedRoster = null;
  _preparedRosterUid = null;
  window._mpListenersStarted = false;
}
const APP_VERSION="undefined"!=typeof MP_CFG&&MP_CFG.APP_VERSION?MP_CFG.APP_VERSION:"6.39";function _unlockOrientation(){try{screen.orientation&&"function"==typeof screen.orientation.unlock&&screen.orientation.unlock()}catch(e){}try{"function"==typeof screen.unlockOrientation&&screen.unlockOrientation()}catch(e){}try{"function"==typeof screen.unlockOrientationWebkit&&screen.unlockOrientationWebkit()}catch(e){}}try{_unlockOrientation()}catch(e){}let _preparedRoster = null, _preparedRosterUid = null;
let _partialStartupSchedule = null;
let _rosterReadGeneration = 0;

// Home shows the previous 3 and next 14 days; this also includes the
// seven-day offline My Shift window, even across a month/year boundary.
function _startupScheduleMonths() {
  const [y,m,d] = TODAY_STR.split('-').map(Number);
  const base = new Date(y,m-1,d,12);
  const today = new Date();
  const months = new Set();
  for (const anchor of [base,today]) {
    for (const delta of [-3,0,14]) {
      const date = new Date(anchor.getFullYear(),anchor.getMonth(),anchor.getDate()+delta,12);
      months.add(date.getFullYear()+'_'+String(date.getMonth()+1).padStart(2,'0'));
    }
  }
  return [...months];
}
function _startupOwnsScope(scope) {
  return _partialStartupSchedule===scope && SESSION.authUid===scope.uid &&
    window._fbAuth?.currentUser?.uid===scope.uid && !window._mpLoggingOut;
}
function _needStartupHistory() { return !!_partialStartupSchedule; }
function _ensureStartupHistory() {
  const scope = _partialStartupSchedule;
  if (!scope) return Promise.resolve(true);
  if (!_startupOwnsScope(scope)) return Promise.resolve(false);
  if (!scope.loading) scope.loading = (async()=>{
    const value = await fbGet('schedules');
    if (!_startupOwnsScope(scope)) return false;
    for (const path of scope.paths) {
      _fbListenUnsubs[path]?.();
      delete _fbListenUnsubs[path];
    }
    _cache.schedules = value || {};
    _partialStartupSchedule = null;
    window._fbSeedRosterListeners?.({schedules:value});
    fbListen('schedules',_applyFullScheduleRoster);
    if (typeof invalidateShiftCache==='function') invalidateShiftCache();
    _refreshTabs(['home','schedule','myshift']);
    return true;
  })().finally(()=>{scope.loading=null;});
  return scope.loading;
}
function _startupMonthConfirmed(date) {
  const scope=_partialStartupSchedule;
  return !scope || scope.paths.includes('schedules/'+date.slice(0,7).replace('-','_'));
}
function _watchStartupMonth(scope,key) {
  fbListen('schedules/'+key,v=>{
    if (!_startupOwnsScope(scope)) return;
    const schedules={..._cache.schedules};
    if (v==null) delete schedules[key];
    else schedules[key]=v;
    _cache.schedules=schedules;
    if (typeof invalidateShiftCache==='function') invalidateShiftCache();
    _refreshTabs(['home','myshift']);
  });
}
function _syncStartupMonths() {
  const scope=_partialStartupSchedule;
  if (!scope || !_startupOwnsScope(scope)) return;
  for (const key of _startupScheduleMonths()) {
    const path='schedules/'+key;
    if (scope.paths.includes(path) || scope.pending.has(path)) continue;
    scope.pending.add(path);
    void fbGet(path).then(value=>{
      if (!_startupOwnsScope(scope)) return;
      scope.paths.push(path);
      if (value!=null) _cache.schedules={..._cache.schedules,[key]:value};
      window._fbSeedRosterListeners?.({[path]:value});
      _watchStartupMonth(scope,key);
      if (typeof invalidateShiftCache==='function') invalidateShiftCache();
      _refreshTabs(['home','myshift']);
    }).catch(()=>{}).finally(()=>scope.pending.delete(path));
  }
}
function _applyFullScheduleRoster(v) {
  const incoming = v || {};
  const guard = window._schedLocalGuard;
  if (guard?.until > Date.now() && Array.isArray(guard.months)) {
    const local = _cache.schedules || {};
    const visible = new Set((_cache.employees || []).map(row => row.id));
    _cache.schedules = {...incoming};
    for (const month of guard.months) {
      if (local[month]) _cache.schedules[month] = {...incoming[month],
        ...Object.fromEntries(Object.entries(local[month]).filter(([id]) => visible.has(id)))};
    }
  } else _cache.schedules = incoming;
  try{if(typeof invalidateShiftCache==="function")invalidateShiftCache()}catch(e){}
  _refreshTabs(["home","schedule","myshift"]);
}
function initData() {
  const uid = window._fbAuth?.currentUser?.uid;
  if (!uid || window._fbAuth.currentUser.isAnonymous || SESSION.authUid !== uid) return Promise.resolve(false);
  if (_preparedRoster && _preparedRosterUid === uid) return _preparedRoster;
  _preparedRosterUid = uid;
  _preparedRoster = loadVerifiedRoster(uid,{startup:true}).catch(error => {
    if (_preparedRosterUid === uid) _preparedRoster = null;
    throw error;
  });
  return _preparedRoster;
}
async function loadVerifiedRoster(uid,{startup=false}={}) {
const generation=++_rosterReadGeneration;
const mergeEmps=v=>{const fbEmps=v?Object.entries(v).filter(([key,e])=>e&&typeof e==='object').map(([key,e])=>({...e,id:(key==='undefined'||!e.id||String(e.id)==='undefined')?key:String(e.id),_key:key})):[];
// Preserve the real Firebase push-key manager-self row; never treat /employees/undefined as a valid employee.
const preferred=new Map();for(const e of fbEmps){const phone=String(e.phone||e.mobile||'').replace(/\D/g,'').slice(-10);const code=String(e.empId||e.code||'').trim().toUpperCase();const identity=phone&&code?phone+'|'+code:null;if(!identity)continue;const prev=preferred.get(identity);if(!prev||((prev._key==='undefined'&&e._key!=='undefined')||(!prev.isManagerSelf&&e.isManagerSelf&&e._key!=='undefined')))preferred.set(identity,e);}
const safeEmps=fbEmps.filter(e=>{if(e._key==='undefined'||!e.id||String(e.id)==='undefined')return false;const phone=String(e.phone||e.mobile||'').replace(/\D/g,'').slice(-10);const code=String(e.empId||e.code||'').trim().toUpperCase();const identity=phone&&code?phone+'|'+code:null;return !identity||preferred.get(identity)===e;});let muMap=_cache&&_cache.mobileUsers||null;return safeEmps.map(e=>{let out=e;if(!e.phone){const def=DEFAULT_EMP.find(d=>d.id===e.id);def&&def.phone&&(out={...e,phone:def.phone})}if(!(out.preferredLang||out.lang||out.language)&&muMap)try{const mob=String(out.phone||out.mobile||"").replace(/\D/g,"").slice(-10),mu=mob&&(muMap[mob]||muMap["+91"+mob]);mu&&(mu.preferredLang||mu.lang||mu.language)&&(out={...out,preferredLang:mu.preferredLang||mu.lang||mu.language})}catch(ex){}return out})};
const preview = startup && window.MP_STARTUP_SCOPE_PREVIEW === true && SESSION.role === 'manager';
let monthKeys = preview ? _startupScheduleMonths() : [];
const basePaths = ['employees','leaves','overrides','mobileUsers'];
const readPaths = () => [...basePaths,...(monthKeys.length ? monthKeys.map(k=>'schedules/'+k) : ['schedules'])];
let paths = readPaths();
let snapshots;
try {
  snapshots = await Promise.all(paths.map(path=>fbGet(path)));
} catch (error) {
  // Only fall back on a known unsupported scoped request, not permissions,
  // network errors or authentication.
  if (!monthKeys.length || !['functions/invalid-argument','functions/unimplemented'].includes(error?.code)) throw error;
  if (window._fbAuth?.currentUser?.uid !== uid || SESSION.authUid !== uid || generation !== _rosterReadGeneration) return false;
  monthKeys = [];
  paths = readPaths();
  snapshots = await Promise.all(paths.map(path=>fbGet(path)));
}
if (window._fbAuth?.currentUser?.uid !== uid || SESSION.authUid !== uid || _preparedRosterUid !== uid ||
    generation !== _rosterReadGeneration) return false;
const [employees,leaves,overrides,profiles,...scheduleReads] = snapshots;
const schedules = monthKeys.length ? Object.fromEntries(monthKeys
  .map((k,i)=>[k,scheduleReads[i]]).filter(([,value])=>value!=null)) : scheduleReads[0];
const oldScope = _partialStartupSchedule;
for (const path of oldScope?.paths || []) {
  _fbListenUnsubs[path]?.();
  delete _fbListenUnsubs[path];
}
if (monthKeys.length) {
  _fbListenUnsubs.schedules?.();
  delete _fbListenUnsubs.schedules;
}
_partialStartupSchedule = monthKeys.length ? {uid,paths:monthKeys.map(k=>'schedules/'+k),pending:new Set()} : null;
_cache.mobileUsers = profiles || {};
_cache.employees = mergeEmps(employees);
_cache.schedules = schedules || {};
_cache.leaves = _normalizeLeavesSnap(leaves);
_cache.overrides = overrides || {};
// Stage only from the complete, already-required, confirmed server snapshot; never from pending local edits.
if(window.MP_OFFLINE_MY_SHIFT && SESSION.empObjId){
  try{
    const current=_cache.employees.find(row=>row?.id===SESSION.empObjId);
    if(current)window.MP_OFFLINE_MY_SHIFT.capture(uid,{employee:current.id,status:current.status,schedules,overrides,
      leaves:_cache.leaves,codes:getActiveWorkShifts().map(row=>row.code)});
    else if(SESSION.rosterLinked)window.MP_OFFLINE_MY_SHIFT.invalidate();
  }catch(_){}
}
window._fbSeedRosterListeners?.(Object.fromEntries(paths.map((path,index) => [path,snapshots[index]])));
if (window._empLoadWatch) { clearTimeout(window._empLoadWatch); window._empLoadWatch = null; }
window._mpListenersStarted = true;
let _prevRegCount=0;fbListen("employees",v=>{window._empLoadWatch&&(clearTimeout(window._empLoadWatch),window._empLoadWatch=null),_cache.employees=mergeEmps(v);
  const owner=SESSION.rosterLinked&&SESSION.empObjId&&_cache.employees.find(row=>row.id===SESSION.empObjId);
  if(SESSION.rosterLinked&&SESSION.empObjId&&(!owner||/^(resigned|left|left_team|removed|revoked|inactive|rejected)$/i.test(owner.status||'')))window.MP_OFFLINE_MY_SHIFT?.invalidate();
  try{"function"==typeof invalidateShiftCache&&invalidateShiftCache()}catch(e){}_refreshTabs(['home','schedule','myshift','team'])});try{fbListen("mobileUsers",v=>{_cache.mobileUsers=v||{};try{_cache.employees&&_cache.employees.length&&(_cache.employees=_cache.employees.map(e=>{if(e.preferredLang||e.lang||e.language)return e;const mob=String(e.phone||e.mobile||"").replace(/\D/g,"").slice(-10),mu=mob&&(_cache.mobileUsers[mob]||_cache.mobileUsers["+91"+mob]);return mu&&(mu.preferredLang||mu.lang||mu.language)?{...e,preferredLang:mu.preferredLang||mu.lang||mu.language}:e}))}catch(ex){}})}catch(e){}(() => {
  const scope = _partialStartupSchedule;
  if (!scope) { fbListen('schedules',_applyFullScheduleRoster); return; }
  for (const key of monthKeys) _watchStartupMonth(scope,key);
})(),fbListen("leaves",v=>{_cache.leaves=_normalizeLeavesSnap(v);try{"function"==typeof invalidateShiftCache&&invalidateShiftCache(),"function"==typeof _rebuildLeaveIndex&&_rebuildLeaveIndex()}catch(e){}_refreshTabs(["home","leave","pending","schedule","myshift"])}),fbListen("overrides",v=>{_cache.overrides=v||{};try{"function"==typeof invalidateShiftCache&&invalidateShiftCache()}catch(e){}_refreshTabs(["home","schedule","myshift"])}),fbListen("reports",v=>{_cache.reports=v?Object.entries(v).map(([k,r])=>({...r,_key:r._key||k})):[],_refreshTabs(["reports","pending","home"])}),fbListen("settings",v=>{_cache.settings=v||{},_customEmpOrder=v&&v.empDisplayOrder?v.empDisplayOrder:{},_customEmpRoles=v&&v.empRoleOverrides?v.empRoleOverrides:{}}),fbListen("instructions",v=>{_cache.instructions=v||DEFAULT_INSTRUCTIONS}),setTimeout(()=>{if(window._fbAuth?.currentUser?.uid!==uid||SESSION.authUid!==uid)return;fbListen("regRequests",v=>{const list=v?Object.values(v):[];_cache.regRequests=list;const pendingNow=list.filter(r=>"pending"===r.status).length;if(isAdmin()&&pendingNow>_prevRegCount&&_prevRegCount>=0){const bell=document.getElementById("notifBtn");bell&&(bell.style.display="flex")}_prevRegCount=pendingNow,_refreshTabs(["pending"])});try{initLearnListeners()}catch(e){}},400);return true;}document.addEventListener("DOMContentLoaded",function(){try{_unlockOrientation()}catch(e){}try{"function"==typeof applyLoginLang?applyLoginLang():"function"==typeof applyLang&&applyLang()}catch(e){}}),window.addEventListener("load",function(){try{_unlockOrientation()}catch(e){}});let _refreshTabsTimer=null;
let _refreshTabsPending=null;
function _refreshTabs(tabs) {
  _refreshTabsPending=[...new Set([...(_refreshTabsPending||[]),...(tabs||['*'])])];
  if (_refreshTabsTimer || document.hidden) return;
  _refreshTabsTimer=setTimeout(()=>{
    _refreshTabsTimer=null;
    if (document.hidden) return;
    const wanted=_refreshTabsPending||['*'];
    _refreshTabsPending=null;
    const tab=typeof _currentTab==='undefined' ? 'home' : _currentTab;
    if (wanted.includes('*')||wanted.includes('pending')) {
      try { updatePendingBadge(); } catch (_) {}
    }
    if (!wanted.includes('*') && !wanted.includes(tab)) return;
    const render={schedule:window.renderSchedule,team:window.renderTeam,home:window.renderHome,myshift:window.renderMyShift,
      leave:window.renderLeaves,pending:window.renderPending}[tab];
    try { if(render) render(); else refreshAll(); } catch (error) { console.warn('[tab refresh]',error.message); }
  },280);
}
function _normCompanyId(s){return(s||"").toString().trim().toLowerCase().replace(/\s+/g," ")||"default"}function _companyMatchesView(companyId,viewCid){return !viewCid||viewCid==="ALL"||String(companyId||"default")===viewCid}function _sameCompany(a,b){return _normCompanyId(a)===_normCompanyId(b)}function myCompanyId(){return isAdmin()?SESSION.viewCompanyId||"ALL":SESSION.companyId?SESSION.companyId:"default"}function listAllCompanies(){
  const ids=new Set,labels={},empCounts={};
  const inactive=s=>{const x=String(s||"").toLowerCase();return x==="resigned"||x==="left"||x==="left_team"||x==="removed"||x==="rejected"||x==="revoked"};
  const addEmpCo=(rawId,rawLabel)=>{
    const cid=String(rawId||"default");
    if(!cid||cid==="all"||cid==="default")return;
    ids.add(cid);
    empCounts[cid]=(empCounts[cid]||0)+1;
    const lbl=String(rawLabel||rawId||"").trim();
    if(lbl){
      // Prefer longer / title-case label over lowercase stubs
      if(!labels[cid]||(lbl.length>String(labels[cid]).length)||(labels[cid]===labels[cid].toLowerCase()&&lbl!==lbl.toLowerCase()))
        labels[cid]=lbl;
    }
  };
  // Only ACTIVE employees drive the company list (no stale mobileUsers-only names)
  try{
    (_cache.employees||[]).forEach(e=>{
      if(!e||inactive(e.status))return;
      addEmpCo(e.companyId,e.companyLabel||e.company||e.companyId);
    });
  }catch(e){}
  // Approved managers with a company name but zero active employees: still show once so Admin can find them
  try{
    const scan=(_cache.mobileUsers&&typeof _cache.mobileUsers==="object"?_cache.mobileUsers:null)||{};
    Object.values(scan).forEach(u=>{
      if(!u||!u.company||inactive(u.status))return;
      if(u.role!=="manager"||u.status!=="approved")return;
      const cid=String(u.companyId||"default");
      if(!cid||cid==="all"||cid==="default")return;
      if((empCounts[cid]||0)>0){
        // Already have employees — only improve label
        const lbl=String(u.company||"").trim();
        if(lbl&&(!labels[cid]||lbl.length>String(labels[cid]).length))labels[cid]=lbl;
        return;
      }
      // Manager-only company with no active team members → skip (stale registration names)
    });
  }catch(e){}
  // Drop any id that ended with zero active employees
  return Array.from(ids).filter(cid=>(empCounts[cid]||0)>0).map(cid=>({
    id:cid,
    label:labels[cid]||cid,
    empCount:empCounts[cid]||0
  })).sort((a,b)=>a.label.localeCompare(b.label,void 0,{sensitivity:"base"}));
}function renderCompanySwitcher(){
  const row=document.getElementById("companySwitchRow"),sel=document.getElementById("companySwitchSel");
  if(!row||!sel)return;
  row.style.display="flex";
  const companies=listAllCompanies(),current=SESSION.viewCompanyId||"ALL";
  // If current selection is a stale company no longer listed, fall back to ALL
  if(current&&current!=="ALL"&&!companies.some(c=>c.id===current)){
    SESSION.viewCompanyId="ALL";
    try{saveSession()}catch(e){}
  }
  const cur=SESSION.viewCompanyId||"ALL";
  sel.innerHTML='<option value="ALL">🌐 '+L('सभी Companies (All)','All Companies')+'</option>'+companies.map(c=>{
    const n=c.empCount!=null?` (${c.empCount})`:"";
    return `<option value="${escAttr(c.id)}"${c.id===cur?" selected":""}>🏢 ${escHtml(c.label)}${n}</option>`;
  }).join("");
  sel.value=cur;
}function switchViewCompany(companyId){const raw=String(companyId||"").trim();const isAll=!raw||raw.toUpperCase()==="ALL";SESSION.viewCompanyId=isAll?"ALL":raw;if(SESSION.viewCompanyId==="default")SESSION.viewCompanyId="ALL";saveSession();try{if(typeof renderAdminTeamHierarchy==="function")renderAdminTeamHierarchy()}catch(e){}toast(SESSION.viewCompanyId==="ALL"?L("🌐 सभी Companies दिख रही हैं","🌐 Showing all companies"):L("🏢 अब सिर्फ इस Company का data दिख रहा है","🏢 Showing only this company")+" · "+SESSION.viewCompanyId);refreshAll()}function _normMobileKey(m){if("function"==typeof normMobileKey)return normMobileKey(m);if("undefined"!=typeof MP_UTILS&&MP_UTILS.normMobileKey)return MP_UTILS.normMobileKey(m);let d=(m||"").toString().replace(/[^0-9]/g,"");return d.length>=12&&d.startsWith("91")&&(d=d.slice(2)),d.length>10&&(d=d.slice(-10)),d}function getEmps(){const all=_cache.employees||[],activeOnly=list=>list.filter(e=>e&&"resigned"!==e.status&&"left"!==e.status&&"left_team"!==e.status&&"removed"!==e.status&&"revoked"!==e.status&&"individual"!==e.status);if(isAdmin()){const cid=SESSION.viewCompanyId||"ALL";const scoped="ALL"===cid?all:all.filter(e=>String(e.companyId||"default")===cid);return activeOnly(scoped)}if(SESSION.rosterLinked)return activeOnly(all);if("manager"===SESSION.role&&SESSION.mobile){
  // v6.0.7: demoted manager (worker under another mgr) should see that team, not "manager empty"
  try{
    const self=_findOwnEmployeeRecord&&_findOwnEmployeeRecord();
    if(self){
      const selfMob=_normMobileKey(SESSION.mobile||"");
      const mgrOf=_normMobileKey(self.managerId||self.managerMobile||"");
      const al=String(self.accessLevel||"").toLowerCase();
      const rl=String(self.role||"").toLowerCase();
      const workerish=(al==="worker"||al==="member"||rl==="member"||rl==="worker");
      if(workerish&&mgrOf&&selfMob&&mgrOf!==selfMob){
        // Fall through to member-style filter for this managerId
        SESSION._effectiveMemberMgrId=mgrOf;
        return activeOnly(all.filter(e=>_normMobileKey(e.managerId||e.managerMobile||"")===mgrOf||_normMobileKey(e.phone||e.mobile||"")===selfMob));
      }
    }
  }catch(ex){}
  const key=_normMobileKey(SESSION.mobile);
  const selfId=SESSION.empObjId||SESSION.employeeId||"";
  // v6.0.44: nested manager — still see parent team (view-only unless parent granted perms)
  let parentKey="";
  try{
    const self=_findOwnEmployeeRecord&&_findOwnEmployeeRecord();
    if(self){
      parentKey=_normMobileKey(self.parentManagerId||self.managerId||self.managerMobile||"");
      if(parentKey&&parentKey===key) parentKey=""; // self is root for this phone
    }
    if(!parentKey) parentKey=_normMobileKey(SESSION.parentManagerId||SESSION.managerId||"");
    if(parentKey&&parentKey===key) parentKey="";
  }catch(ex){}
  const filtered = activeOnly(all.filter(e=>{
    if(!e) return false;
    const mid=_normMobileKey(e.managerId||e.managerMobile||"");
    // Direct reports under this manager
    if(mid&&mid===key) return true;
    // Parent manager's team (view; edit gated by _canEditEmpSchedule)
    if(parentKey&&mid&&mid===parentKey) return true;
    // Manager's own employee row (profile / my shift)
    const ePhone=_normMobileKey(e.phone||e.mobile||"");
    if(ePhone&&ePhone===key) return true;
    if(selfId&&e.id===selfId) return true;
    return false;
  }));
  // Strong de-dup: one row per mobile (primary identity) and per Emp ID
  const seenMob = new Set(), seenCode = new Set(), out = [];
  for(const e of filtered){
    const m = _normMobileKey(e.phone||e.mobile||'');
    const c = String(e.empId||e.code||'').trim().toUpperCase();
    if(m && m.length===10){
      if(seenMob.has(m)) continue;
      seenMob.add(m);
    }
    if(c){
      if(seenCode.has(c)) continue;
      seenCode.add(c);
    }
    out.push(e);
  }
  return out;
}if("member"===SESSION.role){
if("left"===SESSION.status||"left_team"===SESSION.status||"individual"===SESSION.status||"revoked"===SESSION.status||"rejected"===SESSION.status){const self=_findOwnEmployeeRecord();return self?[self]:[]}
// Pending lock only when NO delegated rights — editors must see full team for Schedule
let _elevated=!1;
try{const e=_myEmployeeRecord(),raw=e&&e.perms||{};_elevated=!!(raw.schedule||raw.leave||raw.reports||raw.pending)}catch(ex){}
if(!_elevated&&(SESSION.pendingApproval||"pending"===SESSION.status)){const self=_findOwnEmployeeRecord();return self?[self]:[]}
if(SESSION.managerId)return activeOnly(all.filter(e=>e.managerId===SESSION.managerId));const self=_findOwnEmployeeRecord();return self?[self]:[]}const cid=myCompanyId();return"ALL"===cid?all:all.filter(e=>String(e.companyId||"default")===cid)}function _findOwnEmployeeRecord(){
 const all=(_cache.employees||[]).filter(e=>e&&e.id&&String(e.id)!=='undefined'&&e._key!=='undefined');
 if(SESSION.rosterLinked) return all.find(e=>e.id===SESSION.empObjId) || null;
 const mobile=_normMobileKey(SESSION.mobile||'');
 const ownPhone=e=>mobile&&_normMobileKey(e.phone||e.mobile||'')===mobile;
 const uid=String(SESSION.memberUid||SESSION.empObjId||'');
 // A verified mobile match wins over stale session employee IDs, but ambiguous matches are not guessed.
 if(mobile){
  const matches=all.filter(ownPhone);
  if(matches.length){
   const self=matches.filter(e=>e.isManagerSelf===true);
   const pool=self.length?self:matches;
   if(pool.length===1){const found=pool[0];SESSION.memberUid=String(found._key||found.id);SESSION.empObjId=String(found.id);return found;}
   const exact=pool.find(e=>String(e._key||e.id)===uid);
   if(exact){SESSION.memberUid=String(exact._key||exact.id);SESSION.empObjId=String(exact.id);return exact;}
   console.warn('[identity] Multiple employee records for logged-in mobile; manual reconciliation required');return null;
  }
 }
 if(uid&&uid!=='undefined'&&uid!=='null'){
  const exact=all.find(e=>String(e._key||e.id)===uid);
  if(exact&&(!mobile||!_normMobileKey(exact.phone||exact.mobile||'')||ownPhone(exact))){SESSION.memberUid=String(exact._key||exact.id);SESSION.empObjId=String(exact.id);return exact;}
 }
 // Never resolve a person's account by employee code alone: codes can be reused across companies.
 return null;
}function _findPhoneConflict(phone,excludeEmpId,excludeEmpCode){
  const key=_normMobileKey(phone);
  if(!key||key.length!==10) return null;
  const myMgr=(typeof SESSION!=='undefined'&&SESSION.role==='manager'&&SESSION.mobile)?_normMobileKey(SESSION.mobile):null;
  // Scan FULL employee cache (not only current team via getEmps) so other managers/teams are detected
  const all=(_cache&&_cache.employees)||[];
  const _deadStatus=new Set(['resigned','removed','revoked','deleted','cleared_on_delete']);
  let hit=null;
  for(const e of all){
    if(!e) continue;
    const st=String(e.status||'').toLowerCase();
    if(_deadStatus.has(st)) continue;
    if(e.forceFreshLogin===true) continue; // deleted account — treat as free number
    if(excludeEmpId&&e.id===excludeEmpId) continue;
    if(excludeEmpCode&&e.empId&&String(e.empId).trim().toUpperCase()===String(excludeEmpCode).trim().toUpperCase()) continue;
    if(_normMobileKey(e.phone||e.mobile||'')!==key) continue;
    const eMgr=_normMobileKey(e.managerId||'');
    const isMgr=String(e.role||'').toLowerCase()==='manager'||String(e.accessLevel||'').toLowerCase()==='manager'||!!e.isTeamManager;
    const otherTeam=!!(myMgr&&eMgr&&eMgr!==myMgr)||!!(myMgr&&!eMgr&&isMgr)||!!(myMgr&&eMgr===myMgr&&e.id!==excludeEmpId&&false);
    hit={emp:e,otherTeam:!!(myMgr&&((eMgr&&eMgr!==myMgr)||(isMgr&&eMgr!==myMgr)||(!eMgr&&isMgr))),isManager:isMgr,managerId:eMgr||null};
    break;
  }
  // Also check mobileUsers registry
  try{
    const mu=(_cache&&_cache.mobileUsers)||{};
    const muRec=mu[key]||mu['+91'+key]||mu['91'+key]||null;
    const muDead = muRec && (
      _deadStatus.has(String(muRec.status||'').toLowerCase()) ||
      _deadStatus.has(String(muRec.role||'').toLowerCase()) ||
      muRec.forceFreshLogin === true
    );
    if(muRec && muDead){
      // Tombstone / deleted account — number is free to re-register
    }else if(muRec&&!hit){
      hit={emp:{id:muRec.empObjId||null,name:muRec.name||muRec.displayName||key,phone:key,role:muRec.role||'member',managerId:muRec.managerId||null,status:muRec.status},otherTeam:true,isManager:String(muRec.role||'').toLowerCase()==='manager',managerId:_normMobileKey(muRec.managerId||'')||null,fromMobileUsers:true};
    }else if(muRec&&hit){
      hit.isManager=hit.isManager||String(muRec.role||'').toLowerCase()==='manager';
      if(!hit.managerId) hit.managerId=_normMobileKey(muRec.managerId||'')||null;
    }
  }catch(ex){}
  if(!hit) return null;
  // Classify for transfer UI
  let kind='member';
  if(hit.isManager){
    // manager with team if any emp has managerId === this phone
    const teamCount=all.filter(x=>x&&_normMobileKey(x.managerId||'')===key&&x.status!=='resigned'&&_normMobileKey(x.phone||x.mobile||'')!==key).length;
    kind=teamCount>0?'manager_with_team':'manager_solo';
  }else if(hit.managerId&&myMgr&&hit.managerId!==myMgr){
    kind='member_other_team';
  }else if(hit.managerId&&myMgr&&hit.managerId===myMgr){
    kind='member_same_team';
  }else{
    kind='member';
  }
  // v6.0.60: pending join under this manager → not a hard conflict for roster add
  try{
    const st=String((hit.emp&&hit.emp.status)||hit.status||'').toLowerCase();
    if(st==='pending' && myMgr && (hit.managerId===myMgr || _normMobileKey((hit.emp&&hit.emp.managerId)||'')===myMgr)){
      kind='pending_same_manager';
    }
  }catch(_pk){}
  hit.kind=kind;
  hit.otherTeam=hit.otherTeam||kind==='member_other_team'||kind==='manager_with_team'||kind==='manager_solo';
  return hit;
}function myShiftConfigKey(companyIdOverride){if(isAdmin()){const cid=companyIdOverride||SESSION.viewCompanyId;return cid&&"ALL"!==cid?"company:"+cid:null}return"manager"===SESSION.role&&SESSION.authUid?"mgruid:"+SESSION.authUid:"manager"===SESSION.role&&SESSION.mobile?"mgr:"+_normMobileKey(SESSION.mobile):"member"===SESSION.role&&SESSION.managerUid?"mgruid:"+SESSION.managerUid:"member"===SESSION.role&&SESSION.managerId?"mgr:"+SESSION.managerId:"company:"+myCompanyId()}function getDefaultShiftConfig(){return _defaultShiftConfig()}function _defaultShiftConfig(){return{shiftCount:4,shifts:[{code:"D",label:"Day Shift",start:"07:00",end:"19:00",active:!1},{code:"N",label:"Night Shift",start:"19:00",end:"07:00",active:!1},{code:"G",label:"General Shift",start:"08:00",end:"20:00",active:!0},{code:"A",label:"A Shift",start:"06:00",end:"14:00",active:!0},{code:"B",label:"B Shift",start:"14:00",end:"22:00",active:!0},{code:"C",label:"C Shift",start:"22:00",end:"06:00",active:!0}],minAll:4,minMet:5,minSlit:3,minSup:2,minBySec:{},minByField:{section:{},machine:{},responsibility:{},designation:{}},minFieldActive:{section:!0,machine:!1,responsibility:!1,designation:!1},autoRotationMode:"plant",hideSummaryDN:!1,hideSummaryABC:!1,waShiftTemplate:"🔔 *Man Power — Shift Update*\n\nनमस्ते *{name}*,\n\nआपकी shift में बदलाव हुआ है:\n{changes}\n\nकोई सवाल हो तो प्रबंधक से संपर्क करें।\n_— {manager}_",waLeaveTemplate:"🏖️ *Man Power — Leave*\n_{date}_\n\nनमस्ते *{name}*,\n\nआपकी *Leave* mark की गई है:\n{dates}\n\nकृपया duty के अनुसार वापसी सुनिश्चित करें।\n_— {manager}_",waAbsentTemplate:"⚠️ *Man Power — Absent (अनुशासनहीनता)*\n_{date}_\n\n*ध्यान दें {name}*,\n\nआप *बिना अनुमति / बिना सूचना* अनुपस्थित (Absent) चिह्नित किए गए हैं:\n{dates}\n\nयह *अनुशासनहीन व्यवहार* माना जाता है।\n• बिना अनुमति duty छोड़ना गंभीर उल्लंघन है\n• वेतन कटौती / NCR / अनुशासनात्मक कार्रवाई हो सकती है\n• दोबारा ऐसा होने पर सख्त कार्रवाई की जाएगी\n\nतुरंत प्रबंधक से संपर्क करें।\n_— {manager}_",waGPTemplate:"🪪 *Man Power — Gate Pass*\n_{date}_\n\nनमस्ते *{name}*,\n\nआपको *Gate Pass (GP)* दिया गया है:\n{dates}\n\n📌 *नियम:* एक महीने में अधिकतम *{gpMax}* Gate Pass ही अनुमत हैं।\nइस महीने आपके GP: *{gpCount}/{gpMax}*\n\nअधिक GP के लिए Manager की विशेष अनुमति आवश्यक है।\n_— {manager}_",waHolidayTemplate:"🎉 *Man Power — Holiday*\n_{date}_\n\nनमस्ते *{name}*,\n\nनिम्न तिथि(याँ) *Holiday* चिह्नित की गई हैं:\n{dates}\n\nशुभ अवकाश!\n_— {manager}_",waCOffTemplate:"🔄 *Man Power — C-Off*\n_{date}_\n\nनमस्ते *{name}*,\n\nआपको *Compensatory Off (C-Off)* दिया गया है।\n\n📅 *C-Off Date:* {coffDate}\n📝 *कारण:* {reason}\n\nयह आपकी approved C-Off balance में जोड़ दिया गया है।\n_— {manager}_",gpMaxPerMonth:2,waNotifyOnSave:!0,waShiftEnabled:!0,waLeaveEnabled:!0,waAbsentEnabled:!0,waGPEnabled:!0,waHolidayEnabled:!0,waCOffEnabled:!0,waMemberLeaveToMgrEnabled:!0,waMemberShiftToMgrEnabled:!0,waMemberLeaveToMgrTemplate:"🏖️ *Leave Request*\n\n*Employee:* {name}\n*Dates:* {dates}\n*Type:* {leaveType}\n*Reason:* {reason}\n*Days:* {days}\n\nPlease open Man Power → Pending to Approve/Reject.\n_— sent via Man Power_",waMemberShiftToMgrTemplate:"📅 *Shift Change Request*\n\n*Employee:* {name}\n*Date:* {date}\n*From:* {currentShift}\n*To:* {newShift}\n\nPlease open Man Power → Pending to Approve/Reject.\n_— sent via Man Power_",metallisers:["M1","M2"],slitters:["S1","S2"],updatedAt:null}}function getActiveRotationCodes(){
  try{
    if(typeof getActiveWorkShifts==="function"){
      var ws=getActiveWorkShifts().map(function(s){return String(s.code).toUpperCase();});
      // Prefer D/N/A/B/C order first then customs
      var std=["D","N","A","B","C"], out=[];
      std.forEach(function(c){ if(ws.indexOf(c)>=0) out.push(c); });
      ws.forEach(function(c){ if(out.indexOf(c)<0 && c!=="G") out.push(c); });
      if(out.length) return out;
    }
  }catch(e){}
  var cfg=getShiftConfigSync()||{};
  var work=(cfg.shifts||[]).filter(function(s){return s&&s.code&&s.active!==false;}).map(function(s){return String(s.code).toUpperCase();}).filter(function(c){return ["D","N","A","B","C"].indexOf(c)>=0;});
  if(!work.length) work=["D","N"];
  return work;
}function parseShiftWorkCodes(shift, workingCodes) {
  const raw=String(shift || '').trim().toUpperCase().replace(/\s+/g,'');
  const status=/^(?:O|OFF|WO|W\/OFF|WEEKLYOFF|W|L|LV|LEAVE|CL|SL|EL|CO|C\/O|C-OFF|COMPOFF|COMP|AB|ABS|ABSENT|HLF|HALF|½|1\/2|H|HOLIDAY|OD|GP|GATEPASS|REST)$/;
  if (!raw || status.test(raw)) return [];
  const configured = workingCodes || new Set((typeof getActiveWorkShifts==='function' ? getActiveWorkShifts() :
    ['A','B','C','D','N','G'].map(code=>({code}))).map(row=>String(row.code).toUpperCase()));
  const aliases={DAY:'D',NIGHT:'N',GENERAL:'G',GEN:'G'};
  const code=Object.hasOwn(aliases,raw) ? aliases[raw] : raw;
  if (configured.has(code)) return [code];
  const parts=/[+\/&,]/.test(code) ? code.split(/[+\/&,]+/) : /^[DNABC]{2}$/.test(code) ? [...code] : [];
  return [...new Set(parts.filter(part=>configured.has(part) && !status.test(part)))];
}
function shiftCountsToward(shift,code,workingCodes) {
  const wanted=String(code).trim().toUpperCase();
  if (['O','L','C/O','CO','H','AB','GP','OD','HLF'].includes(wanted)) return String(shift).trim().toUpperCase()===wanted;
  return parseShiftWorkCodes(shift,workingCodes).includes(wanted);
}
function machineShiftMinimum(cfg,machine,shift) {
  const find = (map,name) => Object.entries(map || {}).find(([key])=>key.trim().toLowerCase()===String(name).trim().toLowerCase())?.[1];
  const byMachine = find(cfg?.minByField?.machine,machine);
  const specific = find(find(cfg?.minByMachineShift,machine),shift) ??
    (byMachine && typeof byMachine==='object' ? find(byMachine,shift) : undefined);
  const minimum = specific ?? (String(shift).toUpperCase()!=='G' && typeof byMachine!=='object' ? byMachine : 0);
  return Math.max(0,Number(minimum) || 0);
}
function isPresentOnRoster(sh){if(!sh)return!1;const u=String(sh).toUpperCase();return!["O","L","AB","H","C/O","CO",""].includes(u)}function getMinStaffForFilter(){
  const cfg=getShiftConfigSync(),
    n=(v,fallback)=>{const x=Number(v);return isFinite(x)&&x>=0?x:fallback},
    byField=cfg.minByField&&"object"==typeof cfg.minByField?cfg.minByField:{},
    active=cfg.minFieldActive&&"object"==typeof cfg.minFieldActive?cfg.minFieldActive:{section:!0,machine:!1,responsibility:!1,designation:!1},
    kindOn=kind=>"section"===kind?!1!==active.section:!!active[kind],
    s=String(schedSec||"ALL"),
    pickFieldMin=(kind,val)=>{
      if(!kindOn(kind))return null;
      const map=byField[kind]||{};
      if(null!=val&&null!=map[val]&&isFinite(Number(map[val])))return Math.max(0,Number(map[val]));
      const want=String(val||"").toLowerCase();
      for(const k of Object.keys(map))
        if(String(k).toLowerCase()===want&&isFinite(Number(map[k])))return Math.max(0,Number(map[k]));
      return null;
    },
    maxOfKind=kind=>{
      if(!kindOn(kind))return 0;
      const map=byField[kind]||{}, vals=[];
      Object.values(map).forEach(x=>{const num=Number(x);isFinite(num)&&num>0&&vals.push(num)});
      return vals.length?Math.max(...vals):0;
    },
    multi=Array.isArray(typeof schedSubMulti!=="undefined"?schedSubMulti:null)?schedSubMulti.filter(Boolean):[],
    minsFromMulti=prefix=>{
      const vals=[];
      multi.forEach(code=>{
        const c=String(code);
        if(!c.startsWith(prefix))return;
        const val=c.slice(prefix.length);
        const kind=prefix==="SEC:"?"section":prefix==="MC:"?"machine":prefix==="RESP:"?"responsibility":prefix==="DESIG:"?"designation":null;
        if(!kind)return;
        const m=pickFieldMin(kind,val);
        if(null!=m&&m>0)vals.push(m);
      });
      return vals.length?Math.max(...vals):null; // null = no specific chip mins
    };

  // Specific secondary chip: SEC:Wireless / MC:CCTV / RESP:Operation / DESIG:…
  if(s.startsWith("SEC:")){const m=pickFieldMin("section",s.slice(4));return null!=m?m:0}
  if(s.startsWith("MC:")){const machine=s.slice(3),map=byField.machine||{};const k=Object.keys(map).find(x=>String(x).trim().toLowerCase()===machine.trim().toLowerCase());const m=k===undefined?0:Number(map[k]);return Number.isFinite(m)&&m>0?m:0}
  if(s.startsWith("RESP:")){const m=pickFieldMin("responsibility",s.slice(5));return null!=m?m:0}
  if(s.startsWith("DESIG:")){const m=pickFieldMin("designation",s.slice(6));return null!=m?m:0}

  // Category chip only: Department / Machines / Responsibility / Designation
  // → use ONLY that field's mins (not max across other fields like Responsibility while on Department)
  if(s==="CAT:section"||s==="CAT:machine"||s==="CAT:responsibility"||s==="CAT:designation"){
    const prefix=s==="CAT:section"?"SEC:":s==="CAT:machine"?"MC:":s==="CAT:responsibility"?"RESP:":"DESIG:";
    const kind=s==="CAT:section"?"section":s==="CAT:machine"?"machine":s==="CAT:responsibility"?"responsibility":"designation";
    if(!kindOn(kind))return 0; // this field toggled OFF in Shift & Min Staff → no highlights
    const fromMulti=minsFromMulti(prefix);
    if(null!=fromMulti)return fromMulti; // specific chips under this category
    return maxOfKind(kind); // all values of this field only
  }

  // ALL chip: use only "Default (All filter overview)" = cfg.minAll
  // Do NOT take max of Department/Machine/Responsibility mins (those apply on their own chips)
  if("ALL"===s){
    return n(cfg.minAll,0);
  }
  // Other CAT:* already handled above; leftover CAT: safety
  if(s.startsWith("CAT:")){
    return 0;
  }

  // Fallback: treat bare name as section/machine label
  let m=pickFieldMin("section",s);
  return null!=m?m:(m=pickFieldMin("machine",s),null!=m?m:(m=pickFieldMin("section",String(s).replace(/-/g,"")),null!=m?m:n(cfg.minAll,0)));
}function getShiftConfigSync(){const key=myShiftConfigKey();if(key&&_shiftConfigCache[key])try{const fixed=_canonicalizeShiftConfig(_shiftConfigCache[key]);return _shiftConfigCache[key]=fixed,fixed}catch(e){return _shiftConfigCache[key]}return _defaultShiftConfig()}async function _resolveManagerPhone(managerId){const mid=String(managerId||"").trim();if(!mid)return"";const norm=p=>String(p||"").replace(/\D/g,"").slice(-10);try{const emp=("function"==typeof getEmps?getEmps():[]).find(e=>e&&(e.id===mid||e.empId===mid||e.empObjId===mid));if(emp){const ph=norm(emp.phone||emp.mobile);if(10===ph.length)return ph}}catch(e){}try{const rec=await fbGet("employees/"+mid);if(rec){const ph=norm(rec.phone||rec.mobile);if(10===ph.length)return ph}}catch(e){}try{const allMu=await fbGet("mobileUsers")||{};for(const[mobKey,u]of Object.entries(allMu))if(u&&"manager"===u.role&&(u.empObjId===mid||u.employeeId===mid||mobKey===_normMobileKey(mid)||_normMobileKey(u.mobile||"")===_normMobileKey(mid)||String(u.uid||"")===mid)){const ph=norm(u.mobile||mobKey);if(10===ph.length)return ph}}catch(e){}const asPh=norm(mid);return 10===asPh.length?asPh:""}async function _loadMgrShiftCfgForMember(managerId){const def="function"==typeof _defaultShiftConfig?_defaultShiftConfig():{},keys=[];try{if("function"==typeof myShiftConfigKey){const k=myShiftConfigKey();k&&keys.push(k)}}catch(e){}if(managerId){keys.push("mgr:"+managerId);try{keys.push("mgr:"+_normMobileKey(managerId))}catch(e){}}for(const key of keys)if(key)try{const safe=String(key).replace(/[:.#$\[\]]/g,"_"),rec=await fbGet("shiftConfigs/"+safe);if(rec&&"object"==typeof rec)return{...def,...rec}}catch(e){}try{const sync="function"==typeof getShiftConfigSync?getShiftConfigSync():null;if(sync)return{...def,...sync}}catch(e){}return def}async function _notifyMappedManagerAfterMemberAction(type,payload){const managerId=(payload=payload||{}).managerId||SESSION.managerId||myEmp()&&myEmp().managerId||"";if(managerId){if(!payload.skipInApp)try{const notif={type:"leave"===type?"leave_request":"shift_change_request",title:"leave"===type?L("🏖️ छुट्टी आवेदन","🏖️ Leave request"):L("📅 Shift बदलने का अनुरोध","📅 Shift change request"),body:payload.notifBody||payload.name||"",read:!1,at:(new Date).toISOString(),managerId:String(managerId),empObjId:payload.empObjId||SESSION.empObjId||"",reqKey:payload.reqKey||""},targets=new Set([String(managerId)]);try{const allMu=await fbGet("mobileUsers")||{};Object.entries(allMu).forEach(([mobKey,u])=>{if(!u||"manager"!==u.role||"approved"!==u.status)return;const mid=String(managerId);(u.empObjId===mid||u.employeeId===mid||mobKey===_normMobileKey(mid)||"function"==typeof _normMobileKey&&_normMobileKey(u.mobile||"")===_normMobileKey(mid))&&(targets.add(mobKey),u.empObjId&&targets.add(u.empObjId),u.mobile&&targets.add(_normMobileKey(u.mobile)))})}catch(e){}for(const t of targets)if(t)try{await fbPush("userNotifications/"+t,notif)}catch(e){}}catch(e){console.warn("[member→mgr in-app]",e)}try{const cfg=await _loadMgrShiftCfgForMember(managerId);if(!("leave"===type?!1!==cfg.waMemberLeaveToMgrEnabled:!1!==cfg.waMemberShiftToMgrEnabled))return void toast(L("✅ सेव — Manager को app में सूचना (इस type का WhatsApp बंद है)","✅ Saved — Manager notified in app (WhatsApp off for this type)"));const phone=await _resolveManagerPhone(managerId);if(!phone||10!==phone.length)return void toast(L("✅ सेव — Manager का WhatsApp नंबर नहीं (app सूचना गई)","✅ Saved — Manager has no mobile for WhatsApp (in-app sent)"));_defaultShiftConfig();const msg=((s,map)=>{let out=String(s||"");return Object.keys(map).forEach(k=>{out=out.replace(new RegExp("\\{"+k+"\\}","g"),null==map[k]?"":String(map[k]))}),out})("leave"===type?getWATemplate("waMemberLeaveToMgrTemplate",cfg.waMemberLeaveToMgrTemplate):getWATemplate("waMemberShiftToMgrTemplate",cfg.waMemberShiftToMgrTemplate),{name:payload.name||SESSION.name||"",dates:payload.dates||payload.date||"",date:payload.date||"",leaveType:payload.leaveType||"",reason:payload.reason||"",days:null!=payload.days?payload.days:"",currentShift:payload.currentShift||"",newShift:payload.newShift||"",manager:payload.managerName||"Manager"});"function"==typeof openWA?openWA(phone,msg):window.open("https://wa.me/91"+phone+"?text="+encodeURIComponent(msg),"_blank"),toast(L("📲 WhatsApp खुला — Manager को भेजें","📲 WhatsApp opened — send to Manager"))}catch(e){console.warn("[member→mgr WA]",e)}}else console.warn("[member→mgr] no managerId")}function warmShiftConfigCache(){getShiftConfig().catch(()=>{})}function getSchedFilteredEmps(){const all=getEmps();if(!schedSec||"ALL"===schedSec)return all;const multi=Array.isArray(schedSubMulti)?schedSubMulti.filter(Boolean):[];if(multi.length)return all.filter(e=>multi.some(code=>{const c=String(code);if(c.startsWith("SEC:")){const v=c.slice(4),sec="function"==typeof getEmpSection?getEmpSection(e):e.section||e.sec||"";return sec===v||_normSecKey(sec)===_normSecKey(v)||_normLabelKey(sec)===_normLabelKey(v)||String(e.sec||"")===v||_normSecKey(e.sec)===_normSecKey(v)}if(c.startsWith("MC:")){const v=c.slice(3),m=String(e.mc||e.machine||("function"==typeof getEmpMachine?getEmpMachine(e):"")||"");return m===v||_normSecKey(m)===_normSecKey(v)||_normLabelKey(m)===_normLabelKey(v)}if(c.startsWith("RESP:")){const v=c.slice(5);return _normLabelKey(e.resp||e.responsibility||"")===_normLabelKey(v)}if(c.startsWith("DESIG:")){const v=c.slice(6);return _normLabelKey(e.designation||"")===_normLabelKey(v)}if(c.startsWith("EMP:")){const id=c.slice(4);return e.id===id||String(e.empId||"")===id||String(e.code||"")===id}return!1}));if(String(schedSec).startsWith("CAT:"))return all;if(String(schedSec).startsWith("SEC:")){const v=String(schedSec).slice(4),nv=_normSecKey(v),nl=_normLabelKey(v);return all.filter(e=>{const sec=getEmpSection(e);return sec===v||_normSecKey(sec)===nv||_normLabelKey(sec)===nl||String(e.sec||"")===v||_normSecKey(e.sec)===nv||_normLabelKey(e.sec)===nl})}if(String(schedSec).startsWith("MC:")){const v=String(schedSec).slice(3),nl=_normLabelKey(v);return all.filter(e=>{const m=String(e.mc||e.machine||getEmpMachine(e)||"");return m===v||_normSecKey(m)===_normSecKey(v)||_normLabelKey(m)===nl})}if(String(schedSec).startsWith("RESP:")){const nl=_normLabelKey(String(schedSec).slice(5));return all.filter(e=>_normLabelKey(e.resp||e.responsibility||"")===nl)}if(String(schedSec).startsWith("DESIG:")){const nl=_normLabelKey(String(schedSec).slice(6));return all.filter(e=>_normLabelKey(e.designation||"")===nl)}if(String(schedSec).startsWith("EMP:")){const id=String(schedSec).slice(4);return all.filter(e=>e.id===id||String(e.empId||"")===id||String(e.code||"")===id)}return"M12"===schedSec?all.filter(e=>"M1"===e.sec||"M2"===e.sec):"S12"===schedSec?all.filter(e=>"S1"===e.sec||"S2"===e.sec):"GRP:supervisor"===schedSec?all.filter(e=>{const k=_normSecKey(e.sec);return"SUP"===k||"ALL"===k}):"GRP:manager"===schedSec?all.filter(e=>{const k=_normSecKey(e.sec);return"MGR"===k||"MANAGER"===k}):all.filter(e=>e.sec===schedSec||String(e.mc||"")===schedSec)}function _isMachineLikeValue(v){const s=String(v||"").trim();if(!s)return!1;if(/^(M|S)\s*[-]?\s*[12]\s*([&+/and]+\s*[12])?$/i.test(s))return!0;if(/^(M|S)\s*1\s*&\s*2$/i.test(s))return!0;if(/^all$/i.test(s))return!0;const k=s.toUpperCase().replace(/[^A-Z0-9&]/g,"");return!!["M1","M2","M12","M1M2","M1AND2","M1&2","S1","S2","S12","S1S2","S1AND2","S1&2"].includes(k)}function getEmpSection(e){if(!e)return"";let raw=String(e.section||"").trim();return raw||(raw=String(e.sec||"").trim()),raw?"function"==typeof _isMachineLikeValue&&_isMachineLikeValue(raw)?"":raw:""}function getEmpMachine(e){return e?String(e.mc||e.machine||"").trim():""}function getEmpResp(e){return e?String(e.resp||e.responsibility||"").trim():""}function _normLabelKey(s){return String(s||"").trim().toLowerCase().replace(/\s+/g," ")}function _fieldDisplayLabel(val){return null==val||""===val?"":String(val).trim()}function _preferLabel(a,b){if(!a)return b||"";if(!b)return a;const score=s=>{let sc=0;return/[A-Z]/.test(s)&&(sc+=2),s.length>0&&s[0]===s[0].toUpperCase()&&(sc+=1),s!==s.toLowerCase()&&s!==s.toUpperCase()&&(sc+=2),sc};return score(a)>=score(b)?a:b}function _teamFieldValues(field){const map=new Map;return(getEmps()||[]).forEach(e=>{let v="";if("section"===field?(v=getEmpSection(e),v&&_isMachineLikeValue(v)&&(v="")):"machine"===field?v=getEmpMachine(e):"responsibility"===field?v=getEmpResp(e):"designation"===field&&(v=String(e.designation||"").trim()),v=String(v||"").trim(),!v)return;const k=_normLabelKey(v);map.set(k,_preferLabel(map.get(k),v))}),Array.from(map.values()).sort((a,b)=>a.localeCompare(b,"en",{sensitivity:"base"}))}function _normSecKey(s){return(s||"").toString().toUpperCase().replace(/[^A-Z0-9]/g,"")}function _buildMachineChips(kind){const cfg=getShiftConfigSync(),emps=getEmps(),primary=[{code:"ALL",label:L("सभी","All")}],secondary=[],metKeys=new Set((cfg.metallisers||[]).map(_normSecKey)),slitKeys=new Set((cfg.slitters||[]).map(_normSecKey)),allSecs=Array.from(new Set(emps.map(e=>e.sec).filter(Boolean))),metPoolSecs=allSecs.filter(s=>"MET"===_normSecKey(s)),slitPoolSecs=allSecs.filter(s=>"SLIT"===_normSecKey(s)),supSecs=allSecs.filter(s=>{const k=_normSecKey(s);return"SUP"===k||"ALL"===k}),mgrSecs=allSecs.filter(s=>{const k=_normSecKey(s);return"MGR"===k||"MANAGER"===k}),metMachineSecs=allSecs.filter(s=>metKeys.has(_normSecKey(s))&&"MET"!==_normSecKey(s)),slitMachineSecs=allSecs.filter(s=>slitKeys.has(_normSecKey(s))&&"SLIT"!==_normSecKey(s)),known=new Set([...metPoolSecs,...slitPoolSecs,...supSecs,...mgrSecs,...metMachineSecs,...slitMachineSecs]),otherSecs=allSecs.filter(s=>!known.has(s));if((metPoolSecs.length||metMachineSecs.length)&&primary.push({code:"GRP:metalliser",label:L("विभाग ग्रुप","Department Group")}),(slitPoolSecs.length||slitMachineSecs.length)&&primary.push({code:"GRP:slitter",label:L("विभाग ग्रुप 2","Department Group 2")}),supSecs.length&&primary.push({code:"GRP:supervisor",label:L("सुपरवाइज़र","Supervisor")}),mgrSecs.length&&primary.push({code:"GRP:manager",label:L("मैनेजर","Manager")}),metMachineSecs.sort().forEach(s=>secondary.push({code:s,label:secName(s)||s})),slitMachineSecs.sort().forEach(s=>secondary.push({code:s,label:secName(s)||s})),otherSecs.forEach(s=>secondary.push({code:s,label:secName(s)||s})),"team"===kind){const all=[...primary];return secondary.forEach(c=>{all.some(x=>x.code===c.code)||all.push(c)}),all}return{primary:primary,secondary:secondary}}function _buildTeamSectionChips(){const primary=[{code:"ALL",label:"function"==typeof L?L("सभी","All"):"All"}];return("function"==typeof _teamFieldValues?_teamFieldValues("section"):[]).forEach(v=>{v&&primary.push({code:v,label:v})}),primary}function _toggleTeamFold(hdr){try{const box=hdr&&hdr.parentElement;if(!box)return;const body=box.querySelector(":scope > .team-fold-body"),chev=hdr.querySelector(".team-fold-chev");if(!body)return;const open="none"!==body.style.display;body.style.display=open?"none":"block",chev&&(chev.textContent=open?"▶":"▼"),box.setAttribute("data-open",open?"0":"1")}catch(e){}}function _renderDynamicChips(containerId,chips,activeCode,clickFnName){const el=document.getElementById(containerId);if(!el)return;const list=Array.isArray(chips)?chips:chips.primary||[];el.innerHTML=list.map(c=>`<div class="chip${c.code===activeCode?" on":""}" onclick="${clickFnName}('${escAttr(String(c.code||"").replace(/'/g,""))}',this)">${escHtml(c.label)}</div>`).join("")}function _renderSchedFilterChips(activeCode){const canEdit="function"!=typeof canEditSchedule||canEditSchedule(),secEl=document.getElementById("schedFilterSecondary"),primaryEl=document.getElementById("schedFilter");if(!canEdit){if(primaryEl&&_renderDynamicChips("schedFilter",[{code:"ALL",label:L("सभी","All")}],(String(activeCode||""),"ALL"),"setSchedSec"),secEl){const list=("function"==typeof _teamFieldValues?_teamFieldValues("section"):[]).map(v=>({code:"SEC:"+v,label:v}));list.length?(secEl.style.display="flex",secEl.innerHTML=list.map(c=>{const codeEsc=String(c.code).replace(/\\/g,"\\\\").replace(/'/g,"\\'");return'<div class="chip chip-sm'+("undefined"!=typeof schedSubMulti&&(schedSubMulti||[]).includes(c.code)||String(activeCode)===c.code?" on":"")+'" onclick="setSchedSec(\''+codeEsc+"',this)\">"+String(c.label).replace(/</g,"&lt;")+"</div>"}).join("")):(secEl.style.display="none",secEl.innerHTML="")}try{if("undefined"!=typeof schedSec){const s=String(schedSec||"");(s.startsWith("CAT:machine")||s.startsWith("MC:")||s.startsWith("CAT:responsibility")||s.startsWith("RESP:")||s.startsWith("CAT:designation")||s.startsWith("DESIG:"))&&(schedSec="CAT:section")}}catch(e){}return}const primary=[{code:"ALL",label:L("सभी","All")},{code:"CAT:section",label:(typeof L==="function"?L("विभाग","Department"):"Department")},{code:"CAT:machine",label:L("मशीन","Machines")},{code:"CAT:designation",label:L("पदनाम","Designation")},{code:"CAT:responsibility",label:L("ज़िम्मेदारी","Responsibility")}];let primaryActive=activeCode||"ALL";if(String(activeCode).startsWith("SEC:")?primaryActive="CAT:section":String(activeCode).startsWith("MC:")?primaryActive="CAT:machine":String(activeCode).startsWith("RESP:")?primaryActive="CAT:responsibility":String(activeCode).startsWith("DESIG:")&&(primaryActive="CAT:designation"),_renderDynamicChips("schedFilter",primary,primaryActive,"setSchedSec"),!secEl)return;let list=[];const act=String(activeCode||"");"CAT:section"===act||act.startsWith("SEC:")?list=_teamFieldValues("section").map(v=>({code:"SEC:"+v,label:v})):"CAT:machine"===act||act.startsWith("MC:")?list=_teamFieldValues("machine").map(v=>({code:"MC:"+v,label:v})):"CAT:responsibility"===act||act.startsWith("RESP:")?list=_teamFieldValues("responsibility").map(v=>({code:"RESP:"+v,label:v})):("CAT:designation"===act||act.startsWith("DESIG:"))&&(list=_teamFieldValues("designation").map(v=>({code:"DESIG:"+v,label:v}))),list.length?(secEl.style.display="flex",secEl.innerHTML=list.map(c=>{const codeEsc=String(c.code).replace(/\\/g,"\\\\").replace(/'/g,"\\'");return'<div class="chip chip-sm'+((schedSubMulti||[]).includes(c.code)?" on":"")+'" onclick="setSchedSec(\''+codeEsc+"',this)\">"+String(c.label).replace(/</g,"&lt;")+"</div>"}).join("")):(secEl.style.display="none",secEl.innerHTML="")}function toggleSchedMoreMenu(force){const menu=document.getElementById("schedMoreMenu"),btn=document.getElementById("schedMoreBtn");if(!menu)return;const open=!1!==force&&(!0===force||"none"===menu.style.display);menu.style.display=open?"block":"none",btn&&btn.setAttribute("aria-expanded",open?"true":"false")}function _mpSchedShortcuts(e){document.getElementById("tab-schedule")&&document.getElementById("tab-schedule").classList.contains("on")&&(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||("n"!==e.key||e.ctrlKey||e.metaKey||"function"!=typeof openScheduleBuilder||"function"!=typeof canEditSchedule||!canEditSchedule()||openScheduleBuilder(),"p"!==e.key&&"P"!==e.key||e.ctrlKey||e.metaKey||"function"!=typeof printSched||printSched()))}document.addEventListener("click",function(e){const wrap=document.getElementById("schedMoreWrap");if(wrap&&!wrap.contains(e.target))try{toggleSchedMoreMenu(!1)}catch(x){}}),document.addEventListener("keydown",_mpSchedShortcuts);let _shiftConfigCache={};const MP_NON_WORK_SHIFT=/^(?:O|OFF|WO|W\/OFF|WEEKLYOFF|W|L|LV|LEAVE|CL|SL|EL|CO|C\/O|C-OFF|COFF|COMPOFF|COMP|AB|ABS|ABSENT|HLF|HALF|½|1\/2|H|HOLIDAY|OD|GP|GATEPASS|REST)$/;
function mpIsWorkingLegend(row) {
  const code=String(row?.code || '').trim().toUpperCase();
  return row?.kind!=='status' && /^[A-Z0-9][A-Z0-9/-]{0,5}$/.test(code) && !MP_NON_WORK_SHIFT.test(code);
}
function _canonicalizeShiftConfig(cfg){
  if(!cfg||typeof cfg!=="object")return _defaultShiftConfig();
  const STATUS=new Set(["O","L","C/O","CO","H","HLF","AB","OD","GP"]);
  const STD_WORK=["D","N","G","A","B","C"];
  const byCode={};
  Object.values(cfg.shifts || {}).forEach(function(s){
    if(!s) return;
    var code=String(s.code||"").trim();
    if(s.kind==="work" && mpIsWorkingLegend(s)) code=code.toUpperCase();
    else if(typeof normalizeShiftCode==="function") code=normalizeShiftCode(code,s.label);
    else {
      var u0=code.toUpperCase();
      code=(u0==="TO"||u0==="TE")?"A":u0||code;
    }
    code=String(code||"").trim();
    if(!code) return;
    var u=code.toUpperCase();
    if(STATUS.has(u) || !mpIsWorkingLegend({...s,code:u})){
      var sc=(u==="CO")?"C/O":(u==="AB"?"Ab":(u==="HLF"?"HLF":(u==="C/O"?"C/O":u)));
      byCode[sc]={...s,code:sc,label:(s.label&&String(s.label).trim())||sc,start:"",end:"",active:s.active!==false,kind:"status"};
      return;
    }
    var workCode=u;
    if(!/^[A-Za-z0-9][A-Za-z0-9\/\-]*$/.test(workCode)) return;
    byCode[workCode]={
      code:workCode,
      label:(s.label&&String(s.label).trim())||workCode,
      start:s.start||s.startTime||s.from||"",
      end:s.end||s.endTime||s.to||"",
      active:(s.active===true||s.active===false)?!!s.active:true,
      kind:"work",
      color:s.color||s.bg||"",
      bg:s.bg||s.color||"",
      fg:s.fg||s.fontColor||"",
      fontColor:s.fontColor||s.fg||""
    };
  });
  var defs={
    D:{label:"Day Shift",start:"07:00",end:"19:00",active:false},
    N:{label:"Night Shift",start:"19:00",end:"07:00",active:false},
    G:{label:"General Shift",start:"08:00",end:"20:00",active:true},
    A:{label:"A Shift",start:"06:00",end:"14:00",active:true},
    B:{label:"B Shift",start:"14:00",end:"22:00",active:true},
    C:{label:"C Shift",start:"22:00",end:"06:00",active:true}
  };
  const hasSavedWork=Object.values(byCode).some(mpIsWorkingLegend);
  STD_WORK.forEach(function(code){
    if(!byCode[code]) byCode[code]={code:code,label:defs[code].label,start:defs[code].start,end:defs[code].end,active:!hasSavedWork && !!defs[code].active,kind:"work"};
  });
  [{code:"O",label:"Weekly Off"},{code:"L",label:"Leave"},{code:"C/O",label:"Comp Off"},{code:"HLF",label:"Half Day"},{code:"Ab",label:"Absent"},{code:"H",label:"Holiday"},{code:"OD",label:"Other Dept"},{code:"GP",label:"Gate Pass"}].forEach(function(s){
    if(!byCode[s.code]) byCode[s.code]={code:s.code,label:s.label,start:"",end:"",active:true,kind:"status"};
  });
  var customWork=Object.keys(byCode).filter(function(k){return byCode[k]&&byCode[k].kind==="work"&&STD_WORK.indexOf(k)<0;}).sort();
  var shifts=[];
  STD_WORK.concat(customWork).forEach(function(code){
    var prev=byCode[code]; if(!prev) return;
    var active=prev.active;
    if(active!==true&&active!==false) active=true;
    shifts.push({code:prev.code,label:prev.label,start:prev.start||"",end:prev.end||"",active:!!active,kind:"work",color:prev.color||prev.bg||"",bg:prev.bg||prev.color||"",fg:prev.fg||prev.fontColor||"",fontColor:prev.fontColor||prev.fg||""});
  });
  ["O","L","C/O","HLF","Ab","H","OD","GP"].forEach(function(code){
    var prev=byCode[code]; if(!prev) return;
    shifts.push({...prev,start:"",end:"",active:prev.active!==false,kind:"status"});
  });
  Object.keys(byCode).forEach(function(k){
    if(shifts.some(function(s){return String(s.code).toUpperCase()===String(k).toUpperCase();})) return;
    var prev=byCode[k];
    shifts.push({...prev,start:prev.start||"",end:prev.end||"",active:prev.active!==false,kind:prev.kind||"work"});
  });
  return Object.assign({},cfg,{shifts:shifts});
}
function getActiveWorkShifts(){
  var cfg=(typeof getShiftConfigSync==="function"?getShiftConfigSync():null)||{};
  var list=(cfg.shifts||[]).filter(s=>s?.active!==false && mpIsWorkingLegend(s)).map(function(s){
    return {
      code:String(s.code).trim(),
      label:(s.label&&String(s.label).trim())||String(s.code),
      start:s.start||"",
      end:s.end||"",
      active:true,
      kind:"work",
      color:s.color||s.bg||"",
      bg:s.bg||s.color||"",
      fg:s.fg||s.fontColor||"",
      fontColor:s.fontColor||s.fg||""
    };
  });
  if(!list.length && !(cfg.shifts||[]).length) list=[{code:"D",label:"Day Shift",start:"07:00",end:"19:00"},{code:"N",label:"Night Shift",start:"19:00",end:"07:00"}];
  return list;
}
try{window.getActiveWorkShifts=getActiveWorkShifts;}catch(e){}
const storedShiftConfigs=new Set();
async function getShiftConfig(keyOverride, fresh=false) {
  const key=keyOverride || myShiftConfigKey();
  if (!key) return _defaultShiftConfig();
  if (!fresh && _shiftConfigCache[key]) return _shiftConfigCache[key];
  try {
    const saved=await fbGet('shiftConfigs/'+key.replace(/[:.#$\[\]]/g,'_'));
    if (saved) storedShiftConfigs.add(key);
    else storedShiftConfigs.delete(key);
    const legacyPhone=key.startsWith('mgruid:') && SESSION.mobile &&
      _normMobileKey(SESSION.role==='manager'?SESSION.mobile:SESSION.managerId);
    const legacy=!saved && legacyPhone ? await fbGet('shiftConfigs/mgr_'+legacyPhone) : null;
    return _shiftConfigCache[key]=_canonicalizeShiftConfig(saved || legacy || _defaultShiftConfig());
  } catch(error) {
    if (fresh) throw error;
    return _defaultShiftConfig();
  }
}
function shiftConfigChanges(current, baseline) {
  const patch={};
  const isMap=value=>value && typeof value==='object' && !Array.isArray(value);
  function diff(now,previous,path) {
    if (Object.is(now,previous)) return;
    if (isMap(now) && isMap(previous)) {
      for (const field of new Set([...Object.keys(now),...Object.keys(previous)])) diff(now[field],previous[field],path?path+'/'+field:field);
      return;
    }
    if (JSON.stringify(now)!==JSON.stringify(previous)) patch[path]=now ?? null;
  }
  diff(current,baseline,'');
  return patch;
}
async function saveShiftConfig(cfg,key,baseline,uid) {
  if (!key || key!==myShiftConfigKey() || SESSION.authUid!==uid || typeof window._fbSaveShiftSettings!=='function') {
    throw Error(L('सेटिंग सहेजने के लिए फिर से पेज खोलें।','Open the settings again before saving.'));
  }
  const patch=shiftConfigChanges(cfg,baseline);
  if (!Object.keys(patch).length) return false;
  const metadata={updatedAt:new Date().toISOString(),updatedBy:SESSION.name || ''};
  const isNew=!storedShiftConfigs.has(key);
  await window._fbSaveShiftSettings(key.replace(/[:.#$\[\]]/g,'_'),{...(isNew?cfg:patch),...metadata},isNew,uid);
  storedShiftConfigs.add(key);
  _shiftConfigCache[key]=_canonicalizeShiftConfig({...cfg,...metadata});
  return true;
}
function getSchedules(){return _cache.schedules||{}}function _normalizeLeavesSnap(v){return v&&"object"==typeof v?Object.entries(v).map(([k,l])=>l&&"object"==typeof l?{...l,_key:l._key||k,id:l.id||l._key||k}:null).filter(Boolean):[]}function _teamEmpIdSet(){
  const ids=new Set();
  try{
    (getEmps()||[]).forEach(e=>{
      if(!e)return;
      if(e.id)ids.add(e.id);
      if(e.empId)ids.add(String(e.empId));
      if(e.empObjId)ids.add(e.empObjId);
    });
  }catch(e){}
  return ids;
}
function _belongsToMyTeamEmp(empKey){
  if(!empKey)return false;
  if(typeof isAdmin==='function'&&isAdmin())return true;
  const ids=_teamEmpIdSet();
  if(ids.has(empKey)||ids.has(String(empKey)))return true;
  return false;
}
function getLeaves(){
  const all=_cache.leaves||[];
  if(typeof isAdmin==='function'&&isAdmin())return all.slice();
  const scopedIds=_teamEmpIdSet();
  return all.filter(l=>{
    if(!l)return false;
    if(scopedIds.has(l.empId)||scopedIds.has(String(l.empId||'')))return true;
    if(SESSION.empObjId&&(l.empId===SESSION.empObjId||l.submittedById===SESSION.empObjId))return true;
    // Manager own leave
    if(typeof isMgr==='function'&&isMgr()&&SESSION.empObjId&&l.empId===SESSION.empObjId)return true;
    return false;
  });
}
function getReports(){
  const all=_cache.reports||[];
  if(typeof isAdmin==='function'&&isAdmin())return all.filter(r=>!!r);
  const scopedIds=_teamEmpIdSet();
  const myKey=(typeof _normMobileKey==='function'?_normMobileKey(SESSION.mobile||SESSION.uid||''):String(SESSION.mobile||'').replace(/\D/g,'').slice(-10));
  const myEmpObjId=SESSION.empObjId||'';
  const myName=String(SESSION.name||'').toLowerCase().trim();
  return all.filter(r=>{
    if(!r)return false;
    // Created by me
    if(r.reportedById&&r.reportedById===myEmpObjId)return true;
    if(myName&&r.reportedByName&&String(r.reportedByName).toLowerCase().trim()===myName)return true;
    // Stamped to my manager phone
    if(r.managerId){
      const rm=(typeof _normMobileKey==='function'?_normMobileKey(r.managerId):String(r.managerId||'').replace(/\D/g,'').slice(-10));
      if(rm&&myKey&&rm===myKey)return true;
    }
    // About someone on my team (NCR/absent/warning etc.)
    if(scopedIds.has(r.aboutId)||scopedIds.has(String(r.aboutId||'')))return true;
    if(r.reportedById&&scopedIds.has(r.reportedById))return true;
    // Broadcast / Imp Info: ONLY if same manager (or legacy with no managerId → creator only, already handled)
    // Do NOT show other managers' imp_info / aboutId=all
    return false;
  });
}
try{window._teamEmpIdSet=_teamEmpIdSet;window._belongsToMyTeamEmp=_belongsToMyTeamEmp;}catch(e){}function getOverrides(){return _cache.overrides||{}}function getRegs(){return _cache.regRequests||[]}function getInst(){return _cache.instructions||DEFAULT_INSTRUCTIONS}let SESSION={role:"",name:"",empId:"",empObjId:"",dept:"",deviceId:""};function initTheme(){"dark"===localStorage.getItem("mp_theme")?(document.body.classList.remove("light"),document.body.classList.add("dark")):(document.body.classList.add("light"),document.body.classList.remove("dark")),updateThemeIcon()}function toggleTheme(){document.body.classList.contains("light")?(document.body.classList.remove("light"),document.body.classList.add("dark"),localStorage.setItem("mp_theme","dark")):(document.body.classList.remove("dark"),document.body.classList.add("light"),localStorage.setItem("mp_theme","light")),updateThemeIcon()}function updateThemeIcon(){const btn=document.getElementById("themeToggleBtn");btn&&(btn.textContent=document.body.classList.contains("light")?"🌙":"☀️")}initTheme();let _lang=localStorage.getItem("mp_lang")||"",_country=localStorage.getItem("mp_country")||"";
/** UI bilingual helper: L(hindi, english). Non-hi language → english (or second arg). */
function L(hi, en){
  try{
    var lang = (typeof _lang !== 'undefined' && _lang) ? String(_lang).toLowerCase() : '';
    if(!lang){ try{ lang = String(localStorage.getItem('mp_lang')||'').toLowerCase(); }catch(e){} }
    var isHi = (lang === 'hi' || lang === 'hindi' || lang === 'hin');
    if(isHi) return (hi != null && hi !== '') ? hi : (en != null ? en : '');
    if(en != null && en !== '') return en;
    if(typeof mlT === 'function'){
      var v = mlT(hi, lang || 'en');
      if(v && v !== hi) return v;
    }
    if(typeof t === 'function'){
      var v2 = t(hi);
      if(v2 && v2 !== hi) return v2;
    }
    return (hi != null && hi !== '') ? hi : '';
  }catch(e){ return (en != null && en !== '') ? en : (hi || ''); }
}
try{ window.L = L; }catch(e){}
function _detectBrowserLang(){try{var nav=navigator.languages&&navigator.languages[0]||navigator.language||"en",low=String(nav).toLowerCase(),map={hi:"hi","hi-in":"hi",en:"en","en-in":"en","en-us":"en","en-gb":"en",gu:"gu","gu-in":"gu",ta:"ta","ta-in":"ta",te:"te","te-in":"te",kn:"kn","kn-in":"kn",bn:"bn","bn-in":"bn","bn-bd":"bn",or:"or","or-in":"or",ar:"ar","ar-sa":"ar","ar-ae":"ar","ar-eg":"ar",ur:"ur","ur-pk":"ur","ur-in":"ur",zh:"zh","zh-cn":"zh","zh-tw":"zh",de:"de","de-de":"de",it:"it","it-it":"it",es:"es","es-es":"es","es-mx":"es",tr:"tr","tr-tr":"tr",pt:"pt","pt-br":"pt","pt-pt":"pt",th:"th","th-th":"th",id:"id","id-id":"id",vi:"vi","vi-vn":"vi"};return map[low]?map[low]:map[low.split("-")[0]]||"en"}catch(e){return"en"}}function _detectBrowserCountry(){try{var nav=navigator.languages&&navigator.languages[0]||navigator.language||"",low=String(nav).toLowerCase();return/ar|ur/.test(low)&&!/in/.test(low)?"GULF":/^zh/.test(low)?"CN":/de|it|es|tr|fr|nl|pl/.test(low.split("-")[0])?"EU":/pt|es-mx|es-ar|en-us|en-ca/.test(low)?"AM":/th|id|vi|ms/.test(low.split("-")[0])?"SEA":"IN"}catch(e){return"IN"}}if(!_lang){_lang=_detectBrowserLang();try{localStorage.setItem("mp_lang",_lang)}catch(e){}}if(!_country){_country=_detectBrowserCountry();try{localStorage.setItem("mp_country",_country)}catch(e){}}async function shareApp(){
  try{ if(typeof _loadShareAppLink==='function') await _loadShareAppLink(); }catch(e){}
  var iosUrl = 'https://manpower.vkstech.com';
  var androidUrl = 'https://play.google.com/store/apps/details?id=com.vkstech.manpower';
  try{
    var c = window._shareAppLinkCache;
    if(c && c.url && String(c.url).trim()) androidUrl = String(c.url).trim();
  }catch(e){}
  window._shareIosUrl = iosUrl;
  window._shareAndroidUrl = androidUrl;
  openModal('<div class="modal-handle"></div><div class="modal-title">📤 Share App</div><div style="font-size:12px;color:var(--muted2);margin:0 0 14px;line-height:1.45">Choose platform</div><button type="button" class="profile-action" style="width:100%;margin-bottom:10px;text-align:left;display:flex;align-items:center;gap:12px;padding:12px 14px" onclick="closeModal();_doPlatformShare && _doPlatformShare(\'ios\')"><div class="pa-icon" style="background:rgba(0,0,0,.06);display:flex;align-items:center;justify-content:center;width:44px;height:44px;min-width:44px;border-radius:12px;overflow:hidden"><svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="#1d1d1f"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 15 2.94 10.53 4.7 7.5c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg></div><div style="flex:1;min-width:0;text-align:left"><div class="pa-label" style="font-weight:800">iPhone / iPad</div><div class="pa-sub" style="font-size:11px;color:var(--muted2)">Apple · Web app · Add to Home Screen</div></div><div class="pa-arrow">›</div></button><button type="button" class="profile-action" style="width:100%;margin-bottom:10px;text-align:left;display:flex;align-items:center;gap:12px;padding:12px 14px" onclick="closeModal();_doPlatformShare && _doPlatformShare(\'android\')"><div class="pa-icon" style="background:rgba(1,135,95,.12);display:flex;align-items:center;justify-content:center;width:44px;height:44px;min-width:44px;border-radius:12px;overflow:hidden"><svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 512 512"><path fill="#00A0FF" d="M325.3 234.3L104.6 13l280.8 161.2-60.1 60.1z"/><path fill="#00F076" d="M325.3 277.7l60.1 60.1L104.6 499l220.7-221.3z"/><path fill="#FFD500" d="M104.6 13L325.3 234.3 385.4 174.2 465.3 128 104.6 13z"/><path fill="#FF3A44" d="M104.6 499l360.7-115.2-79.9-46.1-60.1 60.1L104.6 499z"/><path fill="#00D6FF" d="M104.6 13v486L325.3 256 104.6 13z"/></svg></div><div style="flex:1;min-width:0;text-align:left"><div class="pa-label" style="font-weight:800">Android</div><div class="pa-sub" style="font-size:11px;color:var(--muted2)">Google Play Store</div></div><div class="pa-arrow">›</div></button><button type="button" class="profile-action" style="width:100%;margin-bottom:10px;text-align:left;display:flex;align-items:center;gap:12px;padding:12px 14px" onclick="closeModal();_doPlatformShare && _doPlatformShare(\'desktop\')"><div class="pa-icon" style="background:rgba(0,120,212,.12);display:flex;align-items:center;justify-content:center;width:44px;height:44px;min-width:44px;border-radius:12px;overflow:hidden"><svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24"><path fill="#0078D4" d="M3 5.1L10.5 4v7.2H3V5.1zm0 13.8v-6.3h7.5V20L3 18.9zM11.4 4L21 2.7v8.5h-9.6V4zM21 21.3L11.4 20v-7.2H21v8.5z"/></svg></div><div style="flex:1;min-width:0;text-align:left"><div class="pa-label" style="font-weight:800">Windows / Desktop</div><div class="pa-sub" style="font-size:11px;color:var(--muted2)">Web app · Install as PWA</div></div><div class="pa-arrow">›</div></button><button type="button" class="cancel-btn" style="width:100%;margin-top:4px" onclick="closeModal()">Cancel</button>');
}
function _doPlatformShare(kind){
  var url, text;
  if(kind==='android'){
    url = window._shareAndroidUrl||'https://play.google.com/store/apps/details?id=com.vkstech.manpower';
    text = 'Man Power — Install from Play Store';
  } else if(kind==='desktop'){
    url = window._shareIosUrl||'https://manpower.vkstech.com';
    text = 'Man Power — Windows / Desktop Web App (PWA)';
  } else {
    url = window._shareIosUrl||'https://manpower.vkstech.com';
    text = 'Man Power — iPhone / iPad Web App';
  }
  try{
    if(navigator.share){
      navigator.share({ title: 'Man Power', text: text, url: url }).catch(function(){
        try{ window.open(url, '_blank', 'noopener'); }catch(e){ location.href = url; }
      });
      return;
    }
  }catch(e){}
  try{ window.open(url, '_blank', 'noopener'); }catch(e2){
    try{ navigator.clipboard.writeText(url); toast(L('✅ लिंक कॉपी हुआ','✅ Link copied')); }catch(e3){ prompt('Copy link:', url); }
  }
}function openLocalePicker(){const countries="undefined"!=typeof MT_COUNTRY_ORDER?MT_COUNTRY_ORDER:["IN","GULF","CN","EU","AM","SEA"],locales="undefined"!=typeof MT_LOCALES?MT_LOCALES:{IN:{name:"India",flag:"🇮🇳",langs:[{code:"hi",label:"हिं",title:"हिन्दी"},{code:"en",label:"EN",title:"English"}]}};let cHtml=countries.map(c=>{const L=locales[c];return L?`<button type="button" onclick="selectCountry('${c}')" style="padding:10px 8px;border-radius:12px;cursor:pointer;font-family:inherit;text-align:center;${_country===c?"border:2px solid #f97316;background:rgba(249,115,22,.12)":"border:1px solid var(--border2);background:var(--card)"}">\n      <div style="font-size:20px">${L.flag||""}</div>\n      <div style="font-size:11px;font-weight:800;color:var(--text);margin-top:4px">${escHtml(L.name||c)}</div>\n    </button>`:""}).join(""),lHtml=(locales[_country]&&locales[_country].langs?locales[_country].langs:[{code:"hi",label:"हिं",title:"हिन्दी"},{code:"en",label:"EN",title:"English"}]).map(L=>{const on=_lang===L.code?"border:2px solid #25d366;background:rgba(37,211,102,.15)":"border:1px solid var(--border2);background:var(--card)";return`<button type="button" onclick="selectLang('${L.code}')" style="padding:10px 12px;border-radius:12px;cursor:pointer;font-family:inherit;${on}">\n      <div style="font-size:16px;font-weight:900;color:var(--text)">${escHtml(L.label)}</div>\n      <div style="font-size:10px;color:var(--muted2)">${escHtml(L.title)}</div>\n    </button>`}).join("");openModal(`\n  <div class="modal-title">${L('🌐 देश और भाषा','🌐 Country & Language')}</div>\n  <div style="font-size:12px;color:var(--muted2);margin-bottom:12px">${L('डिफ़ॉल्ट: <b>भारत</b> → हिन्दी / अंग्रेज़ी।','Default: <b>India</b> → Hindi / English.')}</div>\n  <div style="font-size:12px;font-weight:800;color:var(--text);margin-bottom:8px">${L('1. देश','1. Country')}</div>\n  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px">${cHtml}</div>\n  <div style="font-size:12px;font-weight:800;color:var(--text);margin-bottom:8px">${L('2. भाषा','2. Language')}</div>\n  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px">${lHtml}</div>\n  <div style="font-size:11px;color:var(--muted2);margin-bottom:12px;line-height:1.4">${L('क्षेत्र के अनुसार उपलब्ध भाषाएँ:','Full UI languages by region:')} <b>India</b> (hi/en/gu/ta/te/kn/bn/or), <b>Gulf</b> (en/hi/ar/ur/bn), <b>China</b> (zh/en), <b>EU</b> (en/de/it/es/tr), <b>Americas</b> (en/es/pt), <b>SE Asia</b> (en/th/id/vi). ${L('अनुवाद उपलब्ध न होने पर अंग्रेज़ी दिखाई जाएगी।','Missing strings → English.')}</div>\n  <div class="modal-sticky-actions">\n    <button class="submit-btn" onclick="closeModal()">${L('✅ हो गया','✅ Done')}</button>\n  </div>`)}function selectCountry(c){_country=c||"IN";try{localStorage.setItem("mp_country",_country)}catch(e){}const locales="undefined"!=typeof MT_LOCALES?MT_LOCALES:{},langs=locales[_country]&&locales[_country].langs?locales[_country].langs:[];if(!langs.some(x=>x.code===_lang)){_lang=langs[0]&&langs[0].code||"en";try{localStorage.setItem("mp_lang",_lang)}catch(e){}}applyLang(),openLocalePicker()}function selectLang(code){_lang=code||"hi";try{localStorage.setItem("mp_lang",_lang)}catch(e){}applyLang();try{applyLoginLang()}catch(e){}try{void 0!==SESSION&&SESSION&&SESSION.role&&buildNav().then(()=>{goTab(_currentTab)})}catch(e){}openLocalePicker(),toast("🌐 "+String(_lang).toUpperCase()+" · "+(_country||"IN"))}function toggleLang(){_lang="hi"===_lang?"en":"hi";try{localStorage.setItem("mp_lang",_lang)}catch(e){}applyLang(),buildNav().then(()=>{goTab(_currentTab)})}function applyLoginLang(){
  const lang = (typeof _lang !== 'undefined' && _lang) ? _lang : 'hi';
  try{ if(typeof loadLangFont==='function') loadLangFont(lang); }catch(e){}
  const T = (hi,en)=>{
    if(typeof L==='function') return L(hi,en);
    if(typeof mlT==='function'){ const v=mlT(hi,lang); if(v&&v!==hi) return v; }
    return (lang==='hi') ? hi : (en||hi);
  };
  const setTxt = (id, hi, en)=>{ const el=document.getElementById(id); if(el) el.textContent=T(hi,en); };
  const setHtml = (id, hi, en)=>{ const el=document.getElementById(id); if(el) el.innerHTML=T(hi,en); };
  const setPh = (id, hi, en)=>{ const el=document.getElementById(id); if(el) el.placeholder=T(hi,en); };
  const hideIfEn = (id)=>{ const el=document.getElementById(id); if(el) el.style.display = (lang==='en'?'none':''); };

  window.MP_LAUNCH_ANALYTICS?.refreshSettingsControls();
  document.querySelectorAll('[data-login-hi]').forEach(el => {
    el.dataset.loginEn ??= el.textContent.trim();
    el.textContent = T(el.dataset.loginHi, el.dataset.loginEn);
  });
  if (typeof _loginConfirmResult !== 'undefined' && _loginConfirmResult)
    setTxt('otpSentTo', _loginMobile+' के लिए कोड का अनुरोध स्वीकार हुआ', 'Code requested for '+_loginMobile);
  // Language button
  const langBtn=document.getElementById('loginLangBtnLabel');
  if(langBtn){
    const name={hi:'हिन्दी',en:'English',gu:'ગુજરાતી',ta:'தமிழ்',te:'తెలుగు',kn:'ಕನ್ನಡ',bn:'বাংলা',or:'ଓଡ଼ିଆ',ar:'العربية',ur:'اردو',zh:'中文',de:'Deutsch',it:'Italiano',es:'Español',tr:'Türkçe',pt:'Português',th:'ไทย',id:'Indonesia',vi:'Tiếng Việt'}[lang]||String(lang).toUpperCase();
    langBtn.textContent = name;
  }

  for (const [id, hi, en] of [
    ['loginScreen', 'लॉगिन', 'Login'],
    ['loginMobile', 'मोबाइल नंबर', 'Mobile number'],
    ['loginSecondaryRow', 'ऐप इंस्टॉल करें', 'Install app'],
    ['loginStickyBar', 'त्वरित लॉगिन', 'Quick login']
  ]) {
    document.getElementById(id)?.setAttribute('aria-label', T(hi, en));
  }

  // Mobile step
  setTxt('loginMobileTitle','📱 मोबाइल नंबर','📱 Mobile Number');
  const titleHi=document.getElementById('loginMobileTitleHi');
  if(titleHi){ if(lang==='en') titleHi.style.display='none'; else { titleHi.style.display=''; titleHi.textContent=T('मोबाइल नंबर','Mobile Number'); } }
  const hint=document.getElementById('loginMobileHint');
  if(hint) if(hint){ hint.style.display='none'; hint.innerHTML=''; }
  setPh('loginMobile','भारतीय मोबाइल नंबर या +देश कोड','Indian mobile number or +country code');
  const otpBtn=document.getElementById('sendOtpBtn');
  if(otpBtn){ const dis=otpBtn.disabled; otpBtn.innerHTML=T('OTP भेजें','Send OTP')+' &#128172;'; otpBtn.disabled=dis; }

  // OTP step
  setTxt('loginOtpTitle','OTP डालें','Enter OTP');
  const verifyBtn=document.getElementById('verifyOtpBtn');
  if(verifyBtn) verifyBtn.innerHTML=T('सत्यापित करें','Verify')+' &#10003;';
  const resend=document.getElementById('otpResendBtn');
  if(resend) resend.innerHTML=T('OTP फिर भेजें','Resend OTP')+' &#8635;';
  setTxt('loginBackBtn2','← नंबर बदलें','← Change number');
  setTxt('loginBackBtn3','← वापस','← Back');

  // Role
  setTxt('loginRoleHeading','आप कौन हैं?','Who are you?');
  setTxt('loginRoleSub','अपनी भूमिका चुनें','Choose your role');
  setTxt('loginRoleMgrSub','मैं एक Manager हूं — अपनी team बनाना चाहता/चाहती हूं',"I am a Manager — I manage my team");
  setTxt('loginRoleMemLabel','सदस्य या व्यक्तिगत','Member or Individual');
  setTxt('loginRoleMemSub','मैनेजर की टीम में जुड़ें या व्यक्तिगत खाता इस्तेमाल करें',"Join a Manager’s team or use ManPower on your own");

  setTxt('mgr-reg-title','मैनेजर पंजीकरण','Manager registration');
  setTxt('mgr-reg-help','मोबाइल सत्यापन के बाद अपनी कंपनी और टीम बनाएँ।','Create your company and team after mobile verification.');
  setTxt('mgr-reg-name','पूरा नाम *','Full name *');
  setTxt('mgr-reg-company','कंपनी का नाम *','Company name *');
  setTxt('mgr-reg-designation','पद *','Designation *');
  setTxt('mgr-reg-department','विभाग *','Department *');
  setTxt('mgr-reg-submit','पंजीकरण पूरा करें','Complete registration');
  setTxt('mem-reg-title','सदस्य या व्यक्तिगत पंजीकरण','Member or Individual registration');
  setTxt('mem-reg-help','टीम में जुड़ने के लिए मैनेजर की मंज़ूरी आवश्यक है।','Joining a team requires your Manager’s approval.');
  setTxt('mem-reg-name','पूरा नाम *','Full name *');
  setTxt('mem-reg-manager','मैनेजर का पंजीकृत मोबाइल (वैकल्पिक)','Manager’s registered mobile (optional)');
  setTxt('mem-reg-independent','व्यक्तिगत खाते के लिए यह फ़ील्ड खाली रखें।','Leave blank to continue independently.');
  setTxt('mem-reg-code','कर्मचारी कोड (वैकल्पिक)','Employee code (optional)');
  setTxt('mem-reg-code-help','कोड पता हो तो दर्ज करें। मैनेजर मंज़ूरी के समय इसे जोड़ सकते हैं।','Enter your code if you know it. Your Manager can provide it when approving your request.');
  setTxt('mem-reg-submit','पंजीकरण पूरा करें','Complete registration');
  setPh('mgrName','आपका पूरा नाम','Your full name');
  setPh('mgrCompany','कंपनी का नाम','Company name');
  setPh('memName','आपका पूरा नाम','Your full name');
  setPh('memManagerPhone','10 अंकों का भारतीय नंबर या +देश कोड','10-digit Indian number or +country code');
  setTxt('loginPwaLabel','App Install करें / Download App','Install App / Download App');
  const pwaBtn=document.getElementById('loginPwaBtn');
  if(pwaBtn) pwaBtn.title=T('App Install करें','Install App');

  // Unlock screen
  document.querySelectorAll('#unlockScreen .big-btn').forEach(b=>{
    if(b && /अनलॉक|Unlock/i.test(b.textContent||'')) b.textContent='🔓 '+T('अनलॉक करें','Unlock');
  });
  const unlockInp=document.getElementById('unlockKey');
  if(unlockInp) unlockInp.placeholder=T('UNLOCK KEY डालें','Enter UNLOCK KEY');
  document.querySelectorAll('#unlockScreen div').forEach(d=>{
    if(d && d.textContent && d.textContent.includes('संपर्क')) d.innerHTML=T('संपर्क करें','Contact')+'<br>CareMP@vkstech.com';
  });

  // Admin login
  document.querySelectorAll('#loginStepAdmin .big-btn, button[onclick="tryAdminLogin()"]').forEach(b=>{
    if(b) b.innerHTML='🔐 '+T('लॉगिन करें','Login');
  });
  document.querySelectorAll('#adminLoginPanel .back-btn').forEach(b=>{
    if(b) b.innerHTML=T('← वापस','← Back');
  });

  // Fingerprint
  const fpSub=document.getElementById('fpSub');
  if(fpSub) fpSub.textContent=T('अपना fingerprint लगाएं','Place your fingerprint');

  // Pending approval screens — generic Hindi blocks
  document.querySelectorAll('[id*="pending"], [id*="Pending"]').forEach(el=>{
    // leave structure; text set where ids exist
  });

  // Registration selects: -- चुनें --
  document.querySelectorAll('select option[value=""]').forEach(opt=>{
    if(opt.textContent && (/चुनें|-- Select|-- चुनें/i.test(opt.textContent))) opt.textContent=T('-- चुनें --','-- Select --');
  });
  document.querySelectorAll('option[value="Others"]').forEach(opt=>{
    if(/लिखें|Others/i.test(opt.textContent||'')) opt.textContent=T('Others (लिखें)','Others (type)');
  });
  setPh('mgrDesignationOther','अपनी Designation लिखें','Type your designation');
  setPh('mgrDepartmentOther','अपना Department लिखें','Type your department');

  // Manager pick label
  document.querySelectorAll('label.inp-label').forEach(lab=>{
    const tx=lab.textContent||'';
    if(/Manager चुनें|अपना Manager/i.test(tx)) lab.innerHTML='&#128100; '+T('अपना Manager चुनें *','Select your Manager *');
  });

  // SMS save button
  document.querySelectorAll('button[onclick="saveSmsSettings()"]').forEach(b=>{
    if(b) b.textContent='💾 '+T('Settings Save करें','Save Settings');
  });

  // Import drop zone hints if present
  document.querySelectorAll('#teamImportDrop .empty-text, #teamImportDrop div').forEach(d=>{
    // skip bulk
  });
}
function applyLang(){
  document.querySelectorAll('[data-ui-hi]').forEach(label => {
    label.textContent = L(label.dataset.uiHi, label.dataset.uiEn);
  });
  const help=document.getElementById('mp-login-help');
  if(help)help.textContent=L('सहायता और डेमो वीडियो','Help and demo videos');
  for(const [selector,hi,en] of [
    ['#tab-schedule .sched-nav button:first-child','पिछला सप्ताह','Previous week'],
    ['#tab-schedule .sched-nav button:last-child','अगला सप्ताह','Next week'],
    ['#customRangeBtn','तारीखें चुनें','Choose date range'],
    ['#resetRangeBtn','चुनी गई तारीखें हटाएँ','Reset date range'],
    ['.user-chip-profile','प्रोफ़ाइल','Profile'],['#notifBtn','सूचनाएँ','Notifications'],['#mp-header-more','और विकल्प','More header actions']
  ])document.querySelector(selector)?.setAttribute('aria-label',L(hi,en));
  if(typeof renderRegistrationTrial==='function')renderRegistrationTrial();
  try{
    var _Lchip = (typeof L==='function')?L:function(h,e){return e||h;};
    var chipMap = {
      'schedChipAll': _Lchip('सभी','All'),
      'schedChipDept': _Lchip('विभाग','Department'),
      'schedChipMachine': _Lchip('मशीन','Machine'),
      'schedChipDesig': _Lchip('पदनाम','Designation'),
      'schedChipResp': _Lchip('जिम्मेदारी','Responsibility')
    };
    Object.keys(chipMap).forEach(function(id){
      var el=document.getElementById(id); if(el) el.textContent=chipMap[id];
    });
    // also match by visible text on filter chips
    document.querySelectorAll('.sched-filter-chip, [data-sched-chip], #schedFilterChips button, #schedSecChips button, #schedFilter .chip, #schedFilterSecondary .chip').forEach(function(btn){
      var v=(btn.textContent||'').trim().toLowerCase();
      if(v==='all'||v==='सभी') btn.textContent=_Lchip('सभी','All');
      else if(v==='department'||v==='section'||v==='विभाग'||v==='सेक्शन') btn.textContent=_Lchip('विभाग','Department');
      else if(v==='machines'||v==='machine'||v==='मशीन') btn.textContent=_Lchip('मशीन','Machine');
      else if(v==='designation'||v==='पदनाम') btn.textContent=_Lchip('पदनाम','Designation');
      else if(v==='responsibility'||v==='जिम्मेदारी') btn.textContent=_Lchip('जिम्मेदारी','Responsibility');
    });
    var mm=document.getElementById('minManpowerBtn');
    if(mm){
      var lab=_Lchip('न्यूनतम मैनपावर','Min Manpower');
      if(mm.querySelector('span')) mm.querySelector('span').textContent=lab;
      else {
        // keep icon prefix if any
        var ic=mm.textContent.match(/^[^\wऀ-ॿ]+/);
        mm.textContent=(ic?ic[0]+' ':'')+lab;
      }
    }
  }catch(_chipErr){}
try{applyLoginLang()}catch(e){}
try{
  if(typeof openCustomRange==='function' && document.getElementById('customRangeOverlay')&&document.getElementById('customRangeOverlay').classList.contains('open')){
    /* labels only — don't reopen */
    const _L=(typeof L==='function')?L:(hi,en)=>(_lang&&_lang!=='hi'?(en||hi):hi);
    const t=document.getElementById('customRangeTitle'); if(t) t.textContent='🗓️ '+_L('कस्टम तारीख सीमा','Custom Date Range');
    const a=document.getElementById('qr_30'); if(a) a.textContent=_L('30 दिन','30 days');
    const b=document.getElementById('qr_90'); if(b) b.textContent=_L('3 महीने','3 months');
    const c=document.getElementById('qr_180'); if(c) c.textContent=_L('6 महीने','6 months');
    const d=document.getElementById('qr_365'); if(d) d.textContent=_L('1 साल','1 year');
    const fl=document.getElementById('customRangeFromLabel'); if(fl) fl.textContent=_L('शुरू की तारीख (Date A)','START DATE (DATE A)');
    const tl=document.getElementById('customRangeToLabel'); if(tl) tl.textContent=_L('अंत की तारीख (Date B)','END DATE (DATE B)');
    const ab=document.getElementById('customRangeApplyBtn'); if(ab) ab.textContent='✅ '+_L('लागू करें','Apply');
    const cb=document.getElementById('customRangeCancelBtn'); if(cb) cb.textContent=_L('रद्द करें','Cancel');
  }
}catch(ex){}const isEn="hi"!==_lang,lang=_lang||"hi";try{var rtl="ar"===lang||"ur"===lang;document.documentElement.setAttribute("lang",lang||"en"),document.documentElement.setAttribute("dir",rtl?"rtl":"ltr"),document.body&&document.body.setAttribute("data-lang",lang||"en"),"function"==typeof loadLangFont&&loadLangFont(lang)}catch(e){}try{"1"===localStorage.getItem("mp_i18n_debug")&&"function"==typeof _translateDOM&&setTimeout(function(){document.querySelectorAll("[data-i18n]").forEach(function(el){var k=el.getAttribute("data-i18n");("function"==typeof t?t(k):k)===k&&"hi"!==lang?el.classList.add("i18n-miss"):el.classList.remove("i18n-miss")})},100)}catch(e){}const btn=document.getElementById("langToggleBtn");if(btn){const flag={IN:"🇮🇳",GULF:"🌴",CN:"🇨🇳",EU:"🇪🇺",AM:"🌎",SEA:"🌏"}[_country]||"🌐";btn.textContent=flag+("hi"===_lang?" हिं":" "+String(_lang).toUpperCase().slice(0,2)),btn.title="Country / Language"}const syncLbl=document.getElementById("syncLabel");syncLbl&&(syncLbl.textContent="function"==typeof mlT?mlT("लाइव",lang):L("लाइव","Live"));const secTitle=document.getElementById("homeSectionTitle");secTitle&&(secTitle.textContent="hi"===lang?"आज की स्थिति — विभाग वार":"Today's Status — By Section");Object.entries({dayStatLbl:{hi:"दिन शिफ्ट",en:"Day Shift"},nightStatLbl:{hi:"रात शिफ्ट",en:"Night Shift"},leaveStatLbl:{hi:"छुट्टी पर",en:"On Leave"}}).forEach(([id,txt])=>{const el=document.getElementById(id);el&&(el.textContent="function"==typeof mlLabel?mlLabel(txt,lang):"hi"===_lang?txt.hi:txt.en)}),Object.entries({pageTitleMyShift:{hi:"मेरी शिफ्ट",en:"My Shift"},pageTitleLeaves:{hi:"अवकाश (Leaves)",en:"Leaves"},pageTitleReports:{hi:"रिपोर्ट",en:"Reports"},pageTitlePending:{hi:"अनुमोदन पेंडिंग",en:"Approval Pending"},pageTitleTeam:{hi:"टीम",en:"Team"},pageTitleInstructions:{hi:"महत्वपूर्ण निर्देश",en:"Important Instructions"},pageTitleTodo:{hi:"कार्य सूची",en:"To-Do"},pageTitleResign:{hi:"त्यागपत्र",en:"Resign"},pageTitleSchedule:{hi:"शिफ्ट शेड्यूल",en:"Schedule"},pageTitleHome:{hi:"होम",en:"Home"}}).forEach(([id,txt])=>{const el=document.getElementById(id);el&&(el.textContent="function"==typeof mlLabel?mlLabel(txt,lang):"hi"===_lang?txt.hi:txt.en)});try{"hi"!==lang&&document.querySelectorAll("#mainNav .nb, #sideNav .nb, #navMoreSheet button").forEach(function(btn){var id=(btn.id||"").replace(/^nb-/,""),map={home:"Home",myshift:"My Shift",schedule:"Schedule",leave:"Leave",reports:"Reports",resign:"Resign",todo:"To-Do",pending:"Pending",team:"Team",more:"More"};if(map[id]){var span=btn.querySelector("span:last-child");if(span&&"nb-ico"!==span.className)span.textContent=map[id];else{var spans=btn.querySelectorAll("span");spans.length>=2&&(spans[spans.length-1].textContent=map[id])}}})}catch(e){}Object.entries({schedBuildBtn:{hi:"📋 ऑटो शेड्यूल बनाएं",en:"📋 Auto Create Schedule"},minManpowerBtn:{hi:"🧮 न्यूनतम मैनपावर",en:"🧮 Min Manpower"},printBtn:{hi:"🖨️ प्रिंट",en:"🖨️ Print"},excelBtn:{hi:"📥 शेड्यूल एक्सेल डाउनलोड",en:"📥 Download Schedule Excel"},uploadSchedBtn:{hi:"📤 शेड्यूल अपलोड",en:"📤 Upload Schedule"},empUploadBtn:{hi:"📤 Shift Upload",en:"📤 Shift Upload"},empUploadWizardBtn:{hi:"👤 Emp Upload",en:"👤 Emp Upload"},empReorderBtn:{hi:"↕️ क्रम बदलें",en:"↕️ Reorder"},customRangeBtn:{hi:"🗓️ कस्टम तारीख",en:"🗓️ Custom dates"}}).forEach(([id,txt])=>{const el=document.getElementById(id);el&&(el.textContent="function"==typeof mlLabel?mlLabel(txt,lang):"hi"===_lang?txt.hi:txt.en)});try{if(window._mpCalcState&&typeof _mpCalcRender==="function"){const ov=document.getElementById("overlay");if(ov&&ov.classList.contains("open")&&ov.querySelector(".mp-guide-steps")){_mpCalcReadStep();_mpCalcRender()}}}catch(_mpE){}try{const cr=document.getElementById("customRangeBtn");cr&&(cr.textContent="🗓️",cr.setAttribute("title",L("कस्टम तारीख चुनें","Pick custom dates")))}catch(e){}const msBtn=document.getElementById("msToggleBtn");!msBtn||"undefined"!=typeof _msActive&&_msActive||(msBtn.textContent=L("☑️ Multi-Select","☑️ Multi-Select")),Object.entries({pageTitleLeaves:{hi:"अवकाश (Leaves)",en:"Leaves"},pageTitleTeam:{hi:"टीम",en:"Team"}}).forEach(([id,txt])=>{const el=document.getElementById(id);el&&(el.textContent="function"==typeof mlLabel?mlLabel(txt,lang):"hi"===_lang?txt.hi:txt.en)}),document.querySelectorAll('#tab-leave .chip, [onclick*="setLF"]').forEach(el=>{const raw=(el.textContent||"").trim();if(raw&&isEn&&!el.children.length){const tr="function"==typeof t?t(raw):raw;tr!==raw&&(el.textContent=tr)}});const saveTitle=document.getElementById("saveBarTitle");saveTitle&&(saveTitle.textContent=L("📝 बदलाव pending हैं","📝 Changes pending")),document.querySelectorAll("#schedSaveBar button").forEach(el=>{const raw=(el.textContent||"").trim();if(isEn&&"function"==typeof t){const tr=t(raw);tr!==raw&&(el.textContent=tr)}}),document.querySelectorAll(".ms-cancel").forEach(el=>{el.textContent=L("✕ रद्द करें · Cancel","✕ Cancel")}),document.querySelectorAll("[data-i18n-all]").forEach(el=>{el.textContent="function"==typeof mlT?mlT("सभी",lang):L("सभी","All")});const sbLegend=document.getElementById("sbCellLegend");if(sbLegend&&(sbLegend.textContent=L("Cell tap करें: D → N → O → L → G → CO → ½ → Ab → साफ","Cell tap: D → N → O → L → G → CO → ½ → Ab → clear")),"undefined"!=typeof _currentTab&&"home"===_currentTab)try{const r=renderHome();r&&"function"==typeof r.then&&r.then(()=>{try{_translateDOM()}catch(e){}})}catch(e){}if("function"==typeof _translateDOM)try{_translateDOM()}catch(e){console.warn("[i18n] DOM walk failed:",e)}}let _i18n_EN_HI=null;function _buildReverseDict(){if(_i18n_EN_HI)return _i18n_EN_HI;_i18n_EN_HI={};for(const[hi,en]of Object.entries(_i18n_HI_EN))_i18n_EN_HI[en]||(_i18n_EN_HI[en]=hi);return _i18n_EN_HI}function _translateDOM(){if("object"!=typeof _i18n_HI_EN&&"object"!=typeof _i18n_ML)return;const lang=void 0!==_lang?_lang:"hi",enToHi="function"==typeof _buildReverseDict?_buildReverseDict():{},mlReverse={};function resolveHi(text){return text?"object"==typeof _i18n_HI_EN&&_i18n_HI_EN[text]||"object"==typeof _i18n_ML&&_i18n_ML[text]?text:enToHi[text]?enToHi[text]:mlReverse[text]?mlReverse[text]:null:null}function translateKey(hiKey){if(!hiKey)return hiKey;if("hi"===lang)return hiKey;if("function"==typeof mlT){const v=mlT(hiKey,lang);if(v!==hiKey)return v}return"object"==typeof _i18n_HI_EN&&_i18n_HI_EN[hiKey]?_i18n_HI_EN[hiKey]:hiKey}"object"==typeof _i18n_ML&&Object.keys(_i18n_ML).forEach(hi=>{const m=_i18n_ML[hi];m&&Object.keys(m).forEach(l=>{const val=m[l];!val||String(val).trim().length<3||mlReverse[val]||(mlReverse[val]=hi)})});const diary=document.getElementById("tab-diary"),nodes=document.querySelectorAll("button, .chip, .nb, .submit-btn, .act-btn, .sched-admin-btn, .big-btn, .back-btn, label, h1, h2, h3, h4, .modal-title, .page-title, .empty-text, .stat-lbl, .sec-name, .lc-title, .lc-sub, .pc-nav-lbl, span, div, p, td, th, option"),SHIFT_TOKEN=/^(A|B|C|D|N|O|L|G|GP|Ab|H|OD|HLF|½|CO|C\/O)$/;nodes.forEach(el=>{if(diary?.contains(el)||el.children.length>0)return;if(el.classList&&(el.classList.contains("shc")||el.classList.contains("ms-day-sh")))return;if(el.dataset&&("1"===el.dataset.noI18n||el.dataset.shift))return;const current=(el.textContent||"").trim();if(!current)return;if(SHIFT_TOKEN.test(current))return;let hiOrig=el.dataset.i18nOrig;if(hiOrig){const healed=resolveHi(hiOrig);healed&&healed!==hiOrig&&(hiOrig=healed,el.dataset.i18nOrig=hiOrig)}if(!hiOrig){if(hiOrig=resolveHi(current),!hiOrig)return;el.dataset.i18nOrig=hiOrig}const target=translateKey(hiOrig);current!==target&&(el.textContent=el.textContent.replace(current,target))}),document.querySelectorAll("input[placeholder], textarea[placeholder]").forEach(el=>{if(diary?.contains(el))return;const current=el.getAttribute("placeholder")||"";if(!current)return;let hiOrig=el.dataset.i18nPh;if(hiOrig){const healed=resolveHi(hiOrig);healed&&healed!==hiOrig&&(hiOrig=healed,el.dataset.i18nPh=hiOrig)}if(!hiOrig){if(hiOrig=resolveHi(current),!hiOrig)return;el.dataset.i18nPh=hiOrig}const target=translateKey(hiOrig);current!==target&&el.setAttribute("placeholder",target)});if(document.body.classList.contains("wd-active"))window.wdApplyLanguage?.()}function isAdmin(){if("admin"===SESSION.role)return!0;try{const c=window.__mpIdTokenClaims;if(c&&!0===c.admin)return!0}catch(e){}return!(!SESSION.mobile||"function"!=typeof _isHardAdminPhone||!_isHardAdminPhone(SESSION.mobile))||!(!SESSION.uid||"function"!=typeof _isHardAdminPhone||!_isHardAdminPhone(SESSION.uid))}async function _refreshIdTokenClaims(){try{const u=window._fbAuth&&window._fbAuth.currentUser;if(!u||u.isAnonymous)return window.__mpIdTokenClaims=null,null;const res=await u.getIdTokenResult(!1);return window.__mpIdTokenClaims=res&&res.claims?res.claims:null,window.__mpIdTokenClaims}catch(e){return console.warn("[claims] refresh",e&&e.message),null}}function _isHardAdminPhone(mobile){if("undefined"!=typeof MP_UTILS&&MP_UTILS.isHardAdminPhone)return MP_UTILS.isHardAdminPhone(mobile,CFG.hardAdminPhones||[]);const key="function"==typeof _normMobileKey?_normMobileKey(mobile):String(mobile||"").replace("+91","").replace(/[^0-9]/g,"");if(!key)return!1;const list=(CFG.hardAdminPhones||[]).map(p=>"function"==typeof _normMobileKey?_normMobileKey(p):String(p||"").replace("+91","").replace(/[^0-9]/g,"")),runtime="undefined"!=typeof window&&window.__mpHardAdminPhones?window.__mpHardAdminPhones:[];return list.concat(runtime.map(p=>"function"==typeof _normMobileKey?_normMobileKey(p):String(p||"").replace(/[^0-9]/g,""))).includes(key)}async function _loadHardAdminPhonesFromFb(){try{if("function"!=typeof fbGet)return;const remote=await fbGet("settings/hardAdminPhones");if(!remote)return;const keys=(Array.isArray(remote)?remote:"object"==typeof remote?Object.values(remote):[remote]).map(p=>_normMobileKey(p)).filter(k=>k&&10===k.length);if(keys.length){window.__mpHardAdminPhones=keys;const boot=(CFG.hardAdminPhones||[]).map(_normMobileKey);CFG.hardAdminPhones=Array.from(new Set(boot.concat(keys)))}}catch(e){console.warn("[security] hardAdminPhones remote load",e&&e.message)}}function isMgr(){if("admin"===SESSION.role)return!1;
  // v6.0.8: session member/worker is never manager (stops Auto Create / Upload for members)
  var _sr="";
  try{ _sr=String(SESSION.role||"").toLowerCase(); }catch(e){}
  if(_sr==="member"||_sr==="worker"||_sr==="pending_member") return!1;
  try{const c=window.__mpIdTokenClaims;if(c&&(!0===c.manager||!0===c.admin))return!0}catch(e){}
  try{
    const emp=typeof myEmp==="function"?myEmp():null;
    if(emp){
      const selfMob=_normMobileKey(SESSION.mobile||SESSION.uid||"");
      const mgrOfEmp=_normMobileKey(emp.managerId||emp.managerMobile||"");
      const al=String(emp.accessLevel||"").toLowerCase();
      const rl=String(emp.role||"").toLowerCase();
      const isWorkerish=(al==="worker"||al==="member"||rl==="member"||rl==="worker");
      if(isWorkerish&&mgrOfEmp&&selfMob&&mgrOfEmp!==selfMob) return!1;
      if(isWorkerish&&_sr!=="manager") return!1;
    }
  }catch(e){}
  if("manager"===String(SESSION.role||"").toLowerCase())return!0;
  // Do not treat designation/accessLevel alone as manager when session role is missing/unknown
  // (prevents schedule Upload tools leaking to members)
  return!1;
}function isSupervisor(){if("admin"===SESSION.role)return!1;const emp=myEmp();return emp&&("supervisor"===emp.accessLevel||"Supervisor"===emp.designation)}function isAdminOrMgr(){return isAdmin()||isMgr()}function _managerEmptyTeamHtml(){if(!("manager"===SESSION.role||"function"==typeof isMgr&&isMgr()))return"";if(("function"==typeof getEmps?getEmps():[]).filter(e=>"resigned"!==e.status&&"left"!==e.status).length>0)return"";const en=void 0!==_lang&&"hi"!==_lang;return`<div class="hm-empty" style="margin:10px 12px;padding:14px;border-radius:12px;border:1px dashed rgba(249,115,22,.45);background:rgba(249,115,22,.08);text-align:left">\n    <div style="font-weight:900;color:var(--text);margin-bottom:4px">${en?"Your team is empty":"आपकी Team अभी खाली है"}</div>\n    <div style="font-size:12px;color:var(--muted2);line-height:1.5">${en?"Managers only see staff they add. Open <b>Team</b> → <b>Add employee</b>. This is not a data loss bug.":"Manager को सिर्फ वही कर्मचारी दिखते हैं जिन्हें वे खुद जोड़ते हैं। <b>Team</b> → <b>नया कर्मचारी जोड़ें</b>। यह data loss नहीं है।"}</div>\n  </div>`}function isGuest(){return"guest"===SESSION.role}function isPendingMember(){
  if(SESSION.role!=="member")return!1;
  // Manager granted rights → full app access (Home + Schedule + Leave + Reports)
  try{
    const e=_myEmployeeRecord(), raw=(e&&e.perms)||{};
    if(raw.schedule||raw.leave||raw.reports||raw.pending)return!1;
  }catch(ex){}
  return!0===SESSION.pendingApproval||"pending"===SESSION.status
}function _myEmployeeRecord(){try{if(SESSION.empObjId){const e=(_cache.employees||[]).find(x=>x.id===SESSION.empObjId);if(e)return e}const mob=_normMobileKey(SESSION.mobile||SESSION.uid||"");if(mob)return(_cache.employees||[]).find(x=>_normMobileKey(x.phone||x.mobile||"")===mob)||null}catch(e){}return null}function myTeamPerms(){
  // v6.0.44: members/workers NEVER inherit full manager perms via isMgr() side-paths
  try{
    var sr=String(SESSION.role||"").toLowerCase();
    if(sr==="member"||sr==="worker"||sr==="pending_member"){
      var eM=_myEmployeeRecord(),pM=(eM&&eM.perms)||{};
      return{schedule:!!pM.schedule,leave:!!pM.leave,reports:!!pM.reports,pending:!(!pM.pending&&!pM.leave),team:!1,full:!1};
    }
  }catch(e){}
  if(isAdmin())return{schedule:!0,leave:!0,reports:!0,team:!0,pending:!0,full:!0};
  // True session manager only (not designation/accessLevel heuristics alone)
  if(String(SESSION.role||"").toLowerCase()==="manager"&&isMgr())return{schedule:!0,leave:!0,reports:!0,team:!0,pending:!0,full:!0};
  const e=_myEmployeeRecord(),p=e&&e.perms||{};
  return{schedule:!!p.schedule,leave:!!p.leave,reports:!!p.reports,pending:!(!p.pending&&!p.leave),team:!1,full:!1};
}function canEditSchedule(){
  if(isPendingMember()) return!1;
  if(isAdmin()) return!0;
  var sr="";
  try{ sr=String(SESSION.role||"").toLowerCase(); }catch(e){}
  // Session member/worker: ONLY explicit perms.schedule from employee record (manager tick box)
  if(sr==="member"||sr==="worker"||sr==="pending_member"){
    try{
      var e=_myEmployeeRecord(),p=(e&&e.perms)||{};
      return!!p.schedule;
    }catch(e){ return!1; }
  }
  // True managers only
  if(sr==="manager" && isMgr()) return!0;
  // Unknown role: deny schedule write tools (safer default)
  try{
    var e2=_myEmployeeRecord(),p2=(e2&&e2.perms)||{};
    return!!p2.schedule;
  }catch(e){}
  return!1;
}
/** v6.0.44: per-employee edit — nested manager can always edit direct reports;
 *  parent-team rows only if parent granted schedule perm (existing tick boxes). */
function _canEditEmpSchedule(emp){
  try{
    if(!emp) return false;
    if(typeof isAdmin==="function" && isAdmin()) return true;
    if(typeof isPendingMember==="function" && isPendingMember()) return false;
    if(SESSION.rosterLinked){
      return emp.id === SESSION.empObjId ? !!canEditSchedule() :
        SESSION.role === 'manager' && emp.managerUid === SESSION.authUid;
    }
    const myKey=(typeof _normMobileKey==="function")
      ? _normMobileKey(SESSION.mobile||SESSION.phone||"")
      : String(SESSION.mobile||"").replace(/\D/g,"").slice(-10);
    const empMgr=(typeof _normMobileKey==="function")
      ? _normMobileKey(emp.managerId||emp.managerMobile||emp.mgrId||"")
      : String(emp.managerId||"").replace(/\D/g,"").slice(-10);
    const empPhone=(typeof _normMobileKey==="function")
      ? _normMobileKey(emp.phone||emp.mobile||"")
      : String(emp.phone||emp.mobile||"").replace(/\D/g,"").slice(-10);
    // Own row — existing self-edit rules elsewhere
    if(myKey && empPhone && myKey===empPhone) return !!canEditSchedule();
    // Direct report of this manager → full edit
    if(myKey && empMgr && myKey===empMgr && typeof isMgr==="function" && isMgr()
       && String(SESSION.role||"").toLowerCase()==="manager") return true;
    // Parent team or delegated: only with explicit schedule tick
    if(typeof myTeamPerms==="function" && myTeamPerms().schedule) return true;
    return false;
  }catch(e){ return !!canEditSchedule(); }
}
try{ window._canEditEmpSchedule = _canEditEmpSchedule; }catch(e){}
function canApproveLeave(){return isAdmin()||isMgr()||myTeamPerms().leave}function canManageReports(){return isAdmin()||isMgr()||myTeamPerms().reports}function isTeamOperator(){return isAdmin()||isMgr()||myTeamPerms().schedule||myTeamPerms().leave||myTeamPerms().reports}function canEditInst(){return isAdmin()||SESSION.name===CFG.supervisorInstructor||isMgr()}function isManagerSelfRecord(emp){if(!emp||!isMgr())return!1;const mine=_normMobileKey(SESSION.mobile||SESSION.uid||""),theirs=_normMobileKey(emp.phone||emp.mobile||"");return!(!mine||!theirs||mine!==theirs)||!(!SESSION.empObjId||emp.id!==SESSION.empObjId)}function myEmp(){return("function"==typeof _findOwnEmployeeRecord?_findOwnEmployeeRecord():null)||SESSION.empObjId&&(_cache.employees||[]).find(e=>e.id===SESSION.empObjId)||null}async function _unlinkMobileUserOnLeave(emp){
try{
  if(!emp) return;
  const mob = _normMobileKey(emp.phone || emp.mobile || "");
  if(!mob || mob.length < 10) return;
  const now = (new Date).toISOString();
  const tomb = {
    status: "removed",
    role: "removed",
    forceFreshLogin: true,
    managerId: null,
    managerMobile: null,
    leftAt: now,
    removedAt: now,
    leftReason: emp.status || "removed",
    name: null,
    displayName: null,
    empId: null,
    empCode: null,
    empObjId: null,
    employeeId: null,
    pendingApproval: false,
    updatedAt: now
  };
  const keys = [mob, "+91" + mob, "91" + mob];
  for (const k of keys) {
    try { await fbSet("mobileUsers/" + k, tomb); }
    catch (e1) {
      try { await fbUpdate("mobileUsers/" + k, tomb); }
      catch (e2) {
        try { await fbRemove("mobileUsers/" + k); }
        catch (e3) { console.warn("[unlinkMobile] Profile unlink failed"); }
      }
    }
  }
  try { if (emp.id) await fbRemove("deviceApprovals/" + emp.id); } catch (e) {}
  try { await fbRemove("deviceApprovals/" + mob); } catch (e) {}
} catch (e) {
  console.warn("[unlinkMobile] Cleanup failed");
}
}
function getDeviceId(){try{let did=localStorage.getItem("mp_device_id");if(!did){const nav=window.navigator,screen=window.screen,fp=[nav.userAgent,nav.language,screen.width,screen.height,screen.colorDepth,(new Date).getTimezoneOffset(),nav.hardwareConcurrency||"",nav.platform||""].join("|");let hash=0;for(let i=0;i<fp.length;i++)hash=(hash<<5)-hash+fp.charCodeAt(i),hash|=0;did="dev_"+Math.abs(hash).toString(36)+"_"+Date.now().toString(36);try{localStorage.setItem("mp_device_id",did)}catch(e){}}return did}catch(e){const nav=window.navigator,screen=window.screen,fp=[nav.userAgent||"",nav.language||"",screen.width||0,screen.height||0,Date.now()].join("|");let hash=0;for(let i=0;i<fp.length;i++)hash=(hash<<5)-hash+fp.charCodeAt(i),hash|=0;return"dev_"+Math.abs(hash).toString(36)+"_"+Date.now().toString(36)}}setTimeout(applyLang,200);const INTEGRITY_CACHE_NAME="mp-integrity",INTEGRITY_TOKEN_URL="/integrity-token";async function writeIntegrityToken(){if("caches"in window)try{const cache=await caches.open("mp-integrity");await cache.put("/integrity-token",new Response("1",{headers:{"Content-Type":"text/plain"}}))}catch(e){console.warn("[integrity] write failed:",e)}}async function checkIntegrityToken(){if(!("caches"in window))return!0;try{const cache=await caches.open("mp-integrity");return!!await cache.match("/integrity-token")}catch(e){return!0}}async function enforceIntegrityOnBoot(){try{if(!(localStorage.getItem("mp_session")||sessionStorage.getItem("mp_session_bak")||document.cookie.match(/mp_sess=([^;]+)/))){try{localStorage.removeItem("mp_int_ok")}catch(e){}return}if(!await checkIntegrityToken())return console.warn("[integrity] Token missing — re-binding session (no logout)"),await writeIntegrityToken(),void localStorage.setItem("mp_int_ok","1");localStorage.setItem("mp_int_ok","1")}catch(e){if("INTEGRITY_FAIL"===e.message)throw e;console.warn("[integrity] check error (allowing boot):",e)}}function _clearAllSessionData(){window.MP_OFFLINE_MY_SHIFT?.invalidate();try{localStorage.removeItem("mp_session")}catch(e){}try{localStorage.removeItem("mp_int_ok")}catch(e){}try{localStorage.removeItem("fp_registered")}catch(e){}try{sessionStorage.removeItem("mp_session_bak")}catch(e){}try{sessionStorage.removeItem("expiry_warned")}catch(e){}document.cookie="mp_sess=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/",SESSION={role:"",name:"",empId:"",empObjId:"",dept:"",deviceId:""};try{indexedDB.open("mp_db",1).onsuccess=ev=>{try{const db=ev.target.result;Array.from(db.objectStoreNames).includes("sess")&&db.transaction("sess","readwrite").objectStore("sess").delete("mp_session"),db.close()}catch(x){}}}catch(e){}}function _showLoginScreenSafely() {
  for (const id of ['loadingScreen','pendingBox','fingerprintScreen','mainHdr','mainContent']) {
    const element = document.getElementById(id);
    element?.classList.remove('show');
    if (id === 'loadingScreen') element?.style.setProperty('display','none','important');
    else if (element) element.style.display = 'none';
  }
  document.getElementById('hardExpiryWall')?.remove();
  showStep(1);
}async function checkUserExpiry(){const empId=SESSION.empObjId||SESSION.empId;if(!empId)return{valid:!0,daysLeft:365};try{const approval=await fbGet("deviceApprovals/"+empId);if(!approval)return{valid:!0,daysLeft:365};const validTill=new Date(approval.validTill),now=new Date,daysLeft=Math.ceil((validTill-now)/864e5);return{valid:daysLeft>0,daysLeft:Math.max(0,daysLeft),expiry:approval.validTill}}catch(e){return{valid:!0,daysLeft:365}}}function showHardExpiry(){
  window.MP_OFFLINE_MY_SHIFT?.invalidate();
  try{
    try{ document.getElementById("mainHdr").style.display="none"; }catch(e){}
    try{ document.getElementById("mainContent").style.display="none"; }catch(e){}
    var old=document.getElementById("hardExpiryWall");
    if(old) try{ old.remove(); }catch(e){}
    var mgrName="Manager";
    try{ if(typeof CFG!=="undefined"&&CFG&&CFG.contactManagerName) mgrName=String(CFG.contactManagerName); }catch(e){}
    try{
      if(typeof SESSION!=="undefined"&&SESSION){
        if(SESSION.managerName) mgrName=String(SESSION.managerName);
        else if(SESSION.managerId&&window._cache&&_cache.mobileUsers){
          var mid=String(SESSION.managerId).replace(/\D/g,"").slice(-10);
          var mu=_cache.mobileUsers[mid]||_cache.mobileUsers[SESSION.managerId];
          if(mu&&mu.name) mgrName=String(mu.name);
        }
      }
    }catch(e){}
    var mgrPhone=String(CFG.contactVivek||"");
    try{
      if(typeof CFG!=="undefined"&&CFG&&CFG.contactVivek){
        var p=String(CFG.contactVivek).replace(/\D/g,"");
        if(p.length>=10) mgrPhone="+91 "+p.slice(-10);
      }
    }catch(e){}
    try{
      if(typeof SESSION!=="undefined"&&SESSION&&SESSION.managerId){
        var mp=String(SESSION.managerId).replace(/\D/g,"");
        if(mp.length>=10) mgrPhone="+91 "+mp.slice(-10);
      }
    }catch(e){}
    var telHref="tel:"+mgrPhone.replace(/\s/g,"");
    var daysNote="";
    try{
      if(typeof L==="function"){
        daysNote=L("Access validity समाप्त हो गई","Access validity expired");
      } else daysNote="Access validity expired";
    }catch(e){ daysNote="Access validity expired"; }
    var expiryWall=document.createElement("div");
    expiryWall.id="hardExpiryWall";
    expiryWall.innerHTML=
      '<div style="position:fixed;inset:0;background:var(--bg);z-index:9998;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:30px;text-align:center">'+
      '<div style="font-size:64px;margin-bottom:14px">🔒</div>'+
      '<div style="font-family:Barlow Condensed,sans-serif;font-size:30px;font-weight:900;background:linear-gradient(135deg,#f97316,#a855f7);-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin-bottom:6px">ACCESS EXPIRED</div>'+
      '<div style="font-size:16px;font-weight:800;color:#fff;margin-bottom:8px">'+daysNote+'</div>'+
      '<div style="font-size:13px;color:var(--muted2);margin-bottom:20px;line-height:1.7">'+
      (typeof L==="function"?L("आपकी App access समाप्त हो गई है।<br>दोबारा access के लिए Manager से<br>संपर्क करें।","Your app access has ended.<br>Contact your Manager to restore access."):"Your app access has ended.<br>Contact your Manager to restore access.")+
      '</div>'+
      '<div style="background:var(--lvbg);border:1px solid rgba(244,63,94,.3);border-radius:14px;padding:16px 20px;margin-bottom:20px;width:100%;max-width:300px">'+
      '<div style="font-size:13px;font-weight:800;color:var(--lv)">'+String(mgrName).replace(/</g,"")+'</div>'+
      '<a href="'+telHref+'" style="text-decoration:none"><div style="font-family:Barlow Condensed,sans-serif;font-size:22px;font-weight:900;color:#fff;letter-spacing:1px;margin-top:4px">'+mgrPhone+'</div></a>'+
      '</div>'+
      '<a href="'+telHref+'" style="text-decoration:none;width:100%;max-width:300px">'+
      '<button type="button" class="big-btn" style="width:100%;background:linear-gradient(135deg,#f97316,#ea580c);margin-bottom:10px">📞 '+(typeof L==="function"?L("Manager को कॉल करें","Call Manager"):"Call Manager")+'</button></a>'+
      '<button type="button" class="cancel-btn" style="width:100%;max-width:300px" onclick="try{var w=document.getElementById(\'hardExpiryWall\');if(w)w.remove();if(typeof doLogout===\'function\')doLogout();else location.reload();}catch(e){location.reload();}">🔄 '+(typeof L==="function"?L("दूसरे Account से लॉगिन करें","Login with Different Account"):"Login with Different Account")+'</button>'+
      '</div>';
    document.body.appendChild(expiryWall);
  }catch(ex){
    console.error("showHardExpiry error:",ex);
    try{ location.reload(); }catch(e){}
  }
}
async function extendUserExpiry(empId,daysOrDate){let validTill;if("string"==typeof daysOrDate&&daysOrDate.length>=8&&/\d{4}-\d{2}-\d{2}/.test(daysOrDate)){const d=new Date(daysOrDate);d.setHours(23,59,59,999),validTill=d.toISOString()}else{const days=parseInt(daysOrDate,10)||365;validTill=new Date(Date.now()+864e5*days).toISOString()}try{"function"==typeof _ensureWriteAuth&&await _ensureWriteAuth(),await fbUpdate("deviceApprovals/"+empId,{validTill:validTill,extendedBy:SESSION.name||"admin",extendedAt:(new Date).toISOString(),daysGranted:daysOrDate});try{const emp=(_cache.employees||[]).find(e=>e.id===empId)||(getEmps()||[]).find(e=>e.id===empId),mob=_normMobileKey(emp&&(emp.phone||emp.mobile));mob&&await fbUpdate("mobileUsers/"+mob,{validTill:validTill,accessExtendedAt:(new Date).toISOString(),extendedBy:SESSION.name||"admin"})}catch(e2){}return toast(L("✅ वैधता सेट: ","✅ Validity set to ")+new Date(validTill).toLocaleDateString("en-IN")),!0}catch(e){return console.error("[extendUserExpiry]",e),toast(L("❌ Extend failed: ","❌ Extend failed: ")+(e.message||e)+L(" — Admin re-login (OTP/password) try करें"," — try Admin re-login (OTP/password)")),!1}}async function checkDeviceApproval(empId){try{const approval=await fbGet("deviceApprovals/"+empId);if(!approval)return{status:"new"};const thisDevice=getDeviceId();return approval.approvedDeviceId===thisDevice?new Date(approval.validTill)>new Date?{status:"approved",approval:approval}:{status:"expired"}:{status:"different_device",approval:approval}}catch(e){return{status:"new"}}}function encodeSession(obj){return btoa(unescape(encodeURIComponent(JSON.stringify(obj))))}function decodeSession(str){try{return JSON.parse(decodeURIComponent(escape(atob(str))))}catch(e){return null}}function saveSession(){SESSION.loginAt||(SESSION.loginAt=(new Date).toISOString());const encoded=encodeSession(SESSION);try{localStorage.setItem("mp_session",encoded)}catch(e){}try{sessionStorage.setItem("mp_session_bak",encoded)}catch(e){}try{const exp=new Date;exp.setDate(exp.getDate()+45),document.cookie="mp_sess="+encoded+";expires="+exp.toUTCString()+";path=/;SameSite=Lax"}catch(e){}try{const req=indexedDB.open("mp_db",1);req.onupgradeneeded=e=>e.target.result.createObjectStore("sess"),req.onsuccess=e=>{try{e.target.result.transaction("sess","readwrite").objectStore("sess").put(encoded,"mp_session")}catch(ex){}}}catch(e){}}function loadSession(){try{let s=localStorage.getItem("mp_session");if(s||(s=sessionStorage.getItem("mp_session_bak")),!s){const match=document.cookie.match(/mp_sess=([^;]+)/);match&&(s=match[1])}if(s){const d=decodeSession(s);if(d&&d.role){SESSION=d;try{localStorage.setItem("mp_session",s)}catch(e){}return!0}}}catch(e){}return!1}function loadSessionFromIDB(){return new Promise(resolve=>{try{const req=indexedDB.open("mp_db",1);req.onupgradeneeded=e=>e.target.result.createObjectStore("sess"),req.onsuccess=e=>{try{const getReq=e.target.result.transaction("sess","readonly").objectStore("sess").get("mp_session");getReq.onsuccess=()=>{const s=getReq.result;if(s){const d=decodeSession(s);if(d&&d.role){SESSION=d;try{localStorage.setItem("mp_session",s)}catch(ex){}return void resolve(!0)}}resolve(!1)},getReq.onerror=()=>resolve(!1)}catch(ex){resolve(!1)}},req.onerror=()=>resolve(!1)}catch(e){resolve(!1)}})}function check45DayLogout(){try{const s=localStorage.getItem("mp_session");if(!s)return;const sess=decodeSession(s);if(!sess||!sess.loginAt||"admin"===sess.role)return;const loginDate=new Date(sess.loginAt),now=new Date,daysDiff=Math.floor((now-loginDate)/864e5);if(daysDiff>=45)return _clearAllSessionData(),void _showLoginScreenSafely();daysDiff>=40&&!sessionStorage.getItem("expiry_warned")&&(sessionStorage.setItem("expiry_warned","1"),setTimeout(()=>toast(L("⚠️ Session ","⚠️ Session ")+(45-daysDiff)+L(" दिन में expire होगा"," days until session expires")),3e3))}catch(e){console.log("45day check error:",e)}}function showExpiryWarning(daysLeft){daysLeft<=7&&daysLeft>0&&setTimeout(()=>{toast(L("⚠️ आपकी App access ","⚠️ Your app access expires in ")+daysLeft+L(" दिनों में expire होगी!"," days!"))},2e3)}let _licenseFbCache=null,_licenseFbCheckedAt=0;async function _loadLicenseFromFirebase(force){const now=Date.now();if(!force&&_licenseFbCache&&now-_licenseFbCheckedAt<6e4)return _licenseFbCache;try{const lic=await fbGet("settings/license");return _licenseFbCache=lic||null,_licenseFbCheckedAt=now,_licenseFbCache}catch(e){return console.warn("[license] Firebase read failed",e&&e.message),_licenseFbCache}}function checkLicense(){try{const unlock=localStorage.getItem("mp_license_unlock")||"",verified="1"===localStorage.getItem("mp_license_verified");if(unlock&&verified)return"1"===localStorage.getItem("mp_license_extend")&&(CFG.license.expiry=CFG.license.extendTo),!0}catch(e){}const now=new Date;now.setHours(0,0,0,0);const exp=new Date(CFG.license.expiry);if(exp.setHours(0,0,0,0),Math.floor((exp-now)/864e5)<0){const el=document.getElementById("expiryScreen");return el&&el.classList.add("show"),!1}return!0}async function refreshLicenseFromServer(){const lic=await _loadLicenseFromFirebase(!0);if(!lic)return checkLicense();try{if(lic.validTill){const vt=new Date(lic.validTill);isNaN(vt.getTime())||(CFG.license.expiry=vt)}if(lic.extendTo){const et=new Date(lic.extendTo);isNaN(et.getTime())||(CFG.license.extendTo=et)}const unlock=localStorage.getItem("mp_license_unlock")||"",hashes=lic.unlockHashes||{},masterH=hashes.master||hashes.masterKey||"",extendH=hashes.extend||hashes.extendKey||"";if(unlock&&(unlock===masterH||unlock===extendH)){localStorage.setItem("mp_license_verified","1"),unlock===extendH&&(localStorage.setItem("mp_license_extend","1"),CFG.license.expiry=CFG.license.extendTo);const el=document.getElementById("expiryScreen");return el&&el.classList.remove("show"),!0}const now=new Date;now.setHours(0,0,0,0);const exp=new Date(CFG.license.expiry);if(exp.setHours(0,0,0,0),exp>=now){const el=document.getElementById("expiryScreen");return el&&el.classList.remove("show"),!0}const el=document.getElementById("expiryScreen");return el&&el.classList.add("show"),!1}catch(e){return console.warn("[license] refresh error",e),checkLicense()}}async function tryUnlock(){const k=(document.getElementById("unlockKey").value||"").trim();if(!k)return void toast(L("❌ Key डालें","❌ Enter key"));const kh=await hashPass(k);let lic=await _loadLicenseFromFirebase(!0);const hashes=lic&&lic.unlockHashes||{},masterH=hashes.master||hashes.masterKey||"",extendH=hashes.extend||hashes.extendKey||"";if(masterH||extendH)if(kh===masterH||kh===extendH){if(kh===extendH){CFG.license.expiry=CFG.license.extendTo;try{localStorage.setItem("mp_license_extend","1")}catch(e){}if(lic&&lic.extendTo)try{await fbUpdate("settings/license",{validTill:new Date(lic.extendTo).toISOString()})}catch(e){}}try{localStorage.setItem("mp_license_unlock",kh),localStorage.setItem("mp_license_verified","1")}catch(e){}const el=document.getElementById("expiryScreen");el&&el.classList.remove("show"),toast(L("✅ अनलॉक हो गया","✅ Unlocked"))}else toast(L("❌ गलत Key","❌ Wrong key"));else toast(L("❌ License server config missing — Admin Firebase में settings/license सेट करें","❌ License server config missing — Admin must set settings/license in Firebase"))}

async function _loadShareAppLink(){try{const s=await fbGet("settings/shareAppLink");window._shareAppLinkCache=s&&typeof s==="object"?s:{url:s?String(s):""};}catch(e){window._shareAppLinkCache={url:""};}}
function openShareAppLinkAdmin(){if(typeof isAdmin!=="function"||!isAdmin()){toast(L('❌ केवल व्यवस्थापक','❌ Admin only'));return;}const cur=(window._shareAppLinkCache&&window._shareAppLinkCache.url)||"https://play.google.com/store/apps/details?id=com.vkstech.manpower";openModal('<div class="modal-handle"></div><div class="modal-title">🔗 Share App Link</div><div style="font-size:12px;color:var(--muted2);margin-bottom:12px;line-height:1.5">This link is used when anyone taps <b>Share App</b>. Default is Play Store.</div><label style="font-size:11px;font-weight:700;color:var(--muted2)">URL</label><input id="ss_shareAppUrl" type="url" value="'+String(cur).replace(/"/g,"&quot;")+'" placeholder="https://play.google.com/store/apps/details?id=com.vkstech.manpower" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--border2);background:var(--card);color:var(--text);font-size:13px;margin:6px 0 14px;box-sizing:border-box"><button class="submit-btn" onclick="saveShareAppLinkAdmin()">💾 Save</button><button class="cancel-btn" onclick="closeModal()" style="margin-top:8px">Cancel</button>');}
async function saveShareAppLinkAdmin(){const el=document.getElementById("ss_shareAppUrl");let url=(el&&el.value||"").trim();if(!url)url="https://play.google.com/store/apps/details?id=com.vkstech.manpower";try{await fbSet("settings/shareAppLink",{url:url,updatedAt:new Date().toISOString()});window._shareAppLinkCache={url:url};toast(L('✅ ऐप साझा लिंक सहेजा गया','✅ Share App link saved'));closeModal()}catch(e){toast(L("❌ ","❌ ")+(e&&e.message||L("सहेजना विफल","Save failed")))}}

/* v3.1.4: never WhatsApp yourself when editing own shift */
(function(){
  var _orig = typeof openWA === 'function' ? openWA : null;
  if(!_orig) return;
  window.openWA = function(phone, text){
    try{
      var ph = String(phone||'').replace(/\D/g,'').slice(-10);
      var mine = '';
      if(typeof SESSION!=='undefined' && SESSION){
        mine = String(SESSION.mobile||SESSION.phone||'').replace(/\D/g,'').slice(-10);
      }
      if(ph && mine && ph === mine){
        console.log('[WA] skip self', ph);
        return; // no WA to self
      }
    }catch(e){}
    return _orig.apply(this, arguments);
  };
})();

try{
  window.__mpBindFbHelpers = function(){
    try{ if(typeof fbGet==="function") window.fbGet=fbGet; }catch(e){}
    try{ if(typeof fbSet==="function") window.fbSet=fbSet; }catch(e){}
    try{ if(typeof fbPush==="function") window.fbPush=fbPush; }catch(e){}
    try{ if(typeof fbUpdate==="function") window.fbUpdate=fbUpdate; }catch(e){}
    try{ if(typeof fbRemove==="function") window.fbRemove=fbRemove; }catch(e){}
    try{ if(typeof fbListen==="function") window.fbListen=fbListen; }catch(e){}
  };
  window.__mpBindFbHelpers();
  document.addEventListener("firebase-ready", function(){ try{ window.__mpBindFbHelpers(); }catch(e){} });
}catch(_e){}
