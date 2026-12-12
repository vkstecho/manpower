/* Schedule template and one preview/confirmation flow for every roster workbook. */
(function(root){
  'use strict';
  const fileName='ManPower_Schedule_Template_30Emp.xlsx';
  const headers=['Name','Emp ID','Weekly Off','Mobile','Department','Machine','Designation','Responsibility','Salary(₹/Month)','Joining Date','Date of Birth'];
  const names=['name','empId','woff','phone','sec','mc','designation','resp','monthlySalary','joiningDate','dob'];
  const normalizeHeader=value=>String(value ?? '').trim().toLowerCase().replace(/[^a-z0-9]/g,'');
  const aliases=new Map(headers.map((header,i)=>[normalizeHeader(header),names[i]]));
  for(const [key,options] of Object.entries({
    name:['employee name','emp name','member name','staff name'],empId:['employee id','emp code','e code','employee code','code','staff id','emp no'],
    woff:['woff','weekly holiday','week off','off day'],phone:['mobile number','mobile no','phone','phone number','phone no','contact'],
    sec:['section','dept','section/department'],mc:['mc','machine name'],resp:['work','duty','role','responsibilities'],
    monthlySalary:['salary','monthly salary','salary per month','salary rs month'],joiningDate:['doj','date of joining','joining'],
    dob:['dob','birth date']
  })) for(const alias of options) aliases.set(normalizeHeader(alias),key);
  const title='MP-DEMO-';
  const monthNames=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const week=['SUN','MON','TUE','WED','THU','FRI','SAT'];
  const shiftAliases={DAY:'D',NIGHT:'N',OFF:'O',WO:'O',WEEKLYOFF:'O',LEAVE:'L',SL:'L',CL:'L',EL:'L',CO:'C/O',
    'C-OFF':'C/O',COMPOFF:'C/O',GENERAL:'G',GEN:'G',AB:'Ab',ABS:'Ab',ABSENT:'Ab',HOLIDAY:'H',GATEPASS:'GP',HALF:'HLF','1/2':'HLF','½':'HLF'};
  const missing=value=>value==null || (typeof value==='string' && !value.trim());
  const codeText=cell=>cell?.t==='n' && /^0\d+$/.test(cell.w || '')?cell.w:String(cell?.v ?? '').trim();
  const shiftText=value=>String(value).trim().split('+').map(value=>{
    const part=value.trim().toUpperCase().replace(/\s+/g,'');
    return shiftAliases[part] || part;
  }).join('+');
  const isLegacyDemo=fields=>fields.empId?.toUpperCase().startsWith(title);
  const isDemoPhone=value=>/^DEMO-PHONE-[A-F0-9]{10}-\d{2}$/i.test(String(value||''));
  const demoWorkbookId=()=>Math.floor(Math.random()*0xffffffffff).toString(16).padStart(10,'0').toUpperCase();
  const monthTitle=value=>{
    const words=String(value ?? '').toLowerCase();
    const year=words.match(/\b(20\d{2})\b/)?.[1];
    const month=words.match(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/)?.[1];
    return year && month ? [Number(year),monthNames.findIndex(name=>name.toLowerCase()===month.slice(0,3))+1]:null;
  };

  function parseDateRows(xlsx,range,cell,date1904){
    if(!['date','shiftdate'].includes(normalizeHeader(cell(range.s.r,range.s.c)?.v))) return [];
    const rows=[];
    const seen=new Set();
    for(let col=range.s.c+1;col<=range.e.c;col++){
      const empId=codeText(cell(range.s.r,col));
      if(!empId) continue;
      const fields={empId},shifts={},errors=[];
      if(seen.has(empId.toUpperCase())) errors.push('Duplicate employee code in column '+(col+1));
      seen.add(empId.toUpperCase());
      for(let r=range.s.r+1;r<=range.e.r;r++){
        const value=cell(r,col)?.v;
        if(missing(value)) continue;
        const date=parseDate(cell(r,range.s.c)?.v,xlsx,date1904);
        const shift=shiftText(value);
        if(!date || date<'2000-01-01') errors.push('Invalid shift date on row '+(r+1));
        else if(shifts[date] && shifts[date]!==shift) errors.push('Conflicting shifts on row '+(r+1)+' for '+date);
        else shifts[date]=shift;
      }
      if(Object.keys(shifts).length || errors.length) rows.push({row:col+1,fields,shifts,
        status:isLegacyDemo(fields)?'skipped':errors.length?'failed':'ready',message:errors.join(' · ')});
    }
    return rows;
  }

  function calendarDate(year,month,day){
    if(!Number.isInteger(year) || year<1900 || year>2199 || !Number.isInteger(month) || month<1 || month>12 ||
        !Number.isInteger(day) || day<1 || day>31) return '';
    const date=new Date(Date.UTC(year,month-1,day));
    return date.getUTCMonth()+1===month && date.getUTCDate()===day ? date.toISOString().slice(0,10):'';
  }
  function parseDate(value,xlsx,date1904=false){
    if(Object.prototype.toString.call(value)==='[object Date]'){
      return calendarDate(value.getUTCFullYear(),value.getUTCMonth()+1,value.getUTCDate());
    }
    if(typeof value==='number' || (typeof value==='string' && /^\d{5}(?:\.\d+)?$/.test(value.trim()))){
      const time=xlsx.SSF.parse_date_code(Number(value),{date1904});
      return time ? calendarDate(time.y,time.m,time.d):'';
    }
    const text=String(value ?? '').trim();
    let match=/^(\d{4})-(\d{1,2})-(\d{1,2})(?:T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/.exec(text);
    if(match) return calendarDate(+match[1],+match[2],+match[3]);
    match=/^(\d{1,2})[-/ .](\d{1,2}|[A-Za-z]{3,9})[-/ .](\d{4}|\d{2})$/.exec(text);
    if(!match) return '';
    const month=/^\d+$/.test(match[2])?+match[2]:monthNames.findIndex(name=>name.toLowerCase()===match[2].slice(0,3).toLowerCase())+1;
    return calendarDate(+match[3]+(match[3].length===2?2000:0),month,+match[1]);
  }
  function mobile(value){
    const text=String(value).trim();
    if(!/^[+0-9 ()-]+$/.test(text)) return '';
    let digits=text.replace(/[ ()-]/g,'');
    if(digits.startsWith('00')) digits='+'+digits.slice(2);
    if(/^[6-9]\d{9}$/.test(digits)) return digits;
    if(/^91[6-9]\d{9}$/.test(digits)) return digits.slice(2);
    if(/^\+91[6-9]\d{9}$/.test(digits)) return digits.slice(3);
    return /^\+(?!91)\d{8,15}$/.test(digits) && digits[1]!=='0'?digits:'';
  }

  function template(xlsx,now=new Date()){
    const iso=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
    const start=new Date(iso+'T00:00:00Z');
    const dates=Array.from({length:7},(_,i)=>{
      const date=new Date(start.getTime()+i*86400000);
      return date.toISOString().slice(0,10);
    });
      const demoId=demoWorkbookId();
      const departments=['Production','Quality','Maintenance','Warehouse','Utilities','Safety'];
      const responsibilities=['Line operation','Quality inspection','Equipment maintenance','Material handling','Utilities monitoring','Safety coordination'];
      const people=Array.from({length:30},(_,i)=>{
      const n=String(i+1).padStart(2,'0');
        const off=week[i%7], department=departments[i%departments.length];
      return ['Demo Employee '+n,'SAMPLE-'+demoId+'-'+n,off,'DEMO-PHONE-'+demoId+'-'+n,department,'Unit '+(i%5+1),
        'Team Member',responsibilities[i%responsibilities.length],0,'','',
        ...dates.map(date=>week[new Date(date+'T00:00:00Z').getUTCDay()]===off?'O':i%2?'N':'D')];
    });
    const sheet=xlsx.utils.aoa_to_sheet([[...headers,...dates],...people]);
    sheet['!cols']=[{wch:23},{wch:17},{wch:12},{wch:21},{wch:18},{wch:12},{wch:16},{wch:20},{wch:19},{wch:14},{wch:15},
      ...dates.map(()=>({wch:13}))];
    const wb=xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb,sheet,'Schedule');
    xlsx.utils.book_append_sheet(wb,xlsx.utils.aoa_to_sheet([
      ['ManPower import instructions / आयात निर्देश'],
      ['This workbook contains 30 fictional demo employees, six departments, Team Member designations and seven days of sample shifts.'],
      ['DEMO-PHONE placeholders are never saved as phone numbers and cannot receive OTP, SMS or WhatsApp. Replace with a real unique mobile when ready.'],
      ['Sample employee codes are unique per downloaded workbook. Import creates a demo roster within the selected Manager team.'],
      ['Enter employee codes as text or use a zero-padded cell format to retain leading zeros.'],
      ['Use DD-MM-YYYY or YYYY-MM-DD for personal dates. Excel date cells are supported.'],
      ['Blank optional cells keep existing values. Enter 0 to record a zero salary.'],
      ['Shift values may include your team’s current custom legends. Blank shift cells leave the date untouched.'],
      ['Import from Team or Schedule. Imported shifts are planned schedule values; existing overrides and C-Off records retain precedence.']
    ]),'Instructions');
    return wb;
  }

  function parseWorkbook(xlsx,wb){
    const dates1904=!!wb.Workbook?.WBProps?.date1904;
    const ordered=[...wb.SheetNames].sort((a,b)=>Number(/schedule|team|roster|employees/i.test(b))-Number(/schedule|team|roster|employees/i.test(a)));
    for(const name of ordered){
      const sheet=wb.Sheets[name];
      if(!sheet?.['!ref']) continue;
      const range=xlsx.utils.decode_range(sheet['!ref']);
      if(range.e.r-range.s.r>5200 || range.e.c-range.s.c>1500) throw Error('Workbook is too large. Split it into smaller imports.');
      const cell=(r,c)=>sheet[xlsx.utils.encode_cell({r,c})];
      let head, columns, dataStart;
      for(let r=range.s.r;r<=Math.min(range.e.r,range.s.r+16);r++){
        const list=[];
        for(let c=range.s.c;c<=range.e.c;c++){
          const value=cell(r,c)?.v;
          const key=aliases.get(normalizeHeader(value));
          if(key){list.push({key,c});continue;}
          const date=parseDate(value,xlsx,dates1904);
          if(date && date>='2000-01-01') list.push({date,c});
          else if(typeof value==='string' && /^\s*(?:\d{4}-|\d{1,2}[-/]\d{1,2}[-/])/.test(value)) list.push({invalidDate:String(value),c});
        }
        if(list.some(entry=>entry.key==='empId')){
          head=r;columns=list;dataStart=r+1;
          if(!list.some(entry=>entry.date)){
            const monthStarts=[];
            for(let prev=Math.max(range.s.r,r-4);prev<r;prev++){
              for(let col=range.s.c;col<=range.e.c;col++){
                const parts=monthTitle(cell(prev,col)?.v);
                if(parts) monthStarts.push({col,parts});
              }
            }
            monthStarts.sort((a,b)=>a.col-b.col);
            if(monthStarts.length){
              for(const line of [r,r+1,r+2]){
                const found=[];
                for(let col=range.s.c;col<=range.e.c;col++){
                  if(list.some(entry=>entry.c===col))continue;
                  const day=String(cell(line,col)?.v ?? '').trim();
                  const month=monthStarts.findLast(item=>item.col<=col);
                  if(!month || !/^\d{1,2}$/.test(day))continue;
                  const date=calendarDate(...month.parts,Number(day));
                  if(date)found.push({date,c:col});
                }
                if(found.length){columns.push(...found);dataStart=line+1;break;}
              }
            }
          }
          break;
        }
      }
      if(head===undefined){
        const dateRows=parseDateRows(xlsx,range,cell,dates1904);
        if(dateRows.length)return dateRows;
        continue;
      }
      const keys=columns.map(entry=>entry.key || entry.date).filter(Boolean);
      if(new Set(keys).size!==keys.length) throw Error('Workbook has duplicate field or date columns.');
      const invalidHeader=columns.find(entry=>entry.invalidDate);
      if(invalidHeader) throw Error('Invalid shift column date '+invalidHeader.invalidDate+'. Use an actual calendar date.');
      const rows=[], seen=new Set();
      for(let r=dataStart;r<=range.e.r;r++){
        const fields={},shifts={},errors=[];
        let populated=false;
        for(const entry of columns){
          const entryCell=cell(r,entry.c), value=entryCell?.v;
          if(missing(value)) continue;
          populated=true;
          const shown=String(value).trim();
          if(entry.date){
            shifts[entry.date]=shiftText(shown);
            if(!shifts[entry.date] || shifts[entry.date].length>30) errors.push('Invalid shift on '+entry.date);
          }else if(entry.key==='empId'){
            fields.empId=codeText(entryCell);
          }else if(entry.key==='monthlySalary'){
            const stripped=shown.replace(/^₹\s*/,'').replace(/,/g,'');
            if(!/^\d+(?:\.\d{1,2})?$/.test(stripped)) errors.push('Invalid monthly salary');
            else fields.monthlySalary=Number(stripped);
          }else if(entry.key==='joiningDate' || entry.key==='dob'){
            const date=parseDate(value,xlsx,dates1904);
            if(date) fields[entry.key]=date;
            else errors.push('Invalid '+(entry.key==='dob'?'date of birth':'joining date')+'; use DD-MM-YYYY');
          }else if(entry.key==='woff'){
            const day=shown.toUpperCase();
            const short=day.slice(0,3);
            if(week.includes(short) && /^[A-Z]+$/.test(day) && (day.length===3 || ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'].includes(day))) fields.woff=short;
            else errors.push('Invalid Weekly Off');
          }else if(entry.key==='phone'){
            const number=mobile(value);
            if(number) fields.phone=number;
            else if(isDemoPhone(shown)) fields.phone=shown;
            else errors.push('Invalid mobile number');
          }else fields[entry.key]=shown;
        }
        if(!populated) continue;
        // Schedule exports include one weekday-label row immediately below their date headers.
        if(r===dataStart && !Object.keys(fields).length && Object.keys(shifts).length &&
            Object.entries(shifts).every(([date,shift])=>week[new Date(date+'T00:00:00Z').getUTCDay()]===shift)) continue;
        const id=fields.empId?.toUpperCase();
        if(!id && Object.keys(fields).length===1 && fields.name && !Object.keys(shifts).length && /^(?:---|notes?\b|salary\b|department\b|date columns\b|upload via\b|weekly off\b|instructions\b)/i.test(fields.name)) continue;
        if(!id) errors.push('Emp ID is required');
        const legacyDemo=isLegacyDemo(fields), safeDemo=isDemoPhone(fields.phone);
        if(id && seen.has(id) && !legacyDemo) errors.push('Duplicate Emp ID in this workbook');
        if(id) seen.add(id);
        rows.push({row:r+1,fields,shifts,status:legacyDemo?'skipped':errors.length?'failed':'ready',message:legacyDemo?'Legacy example row is skipped':safeDemo?'Safe demo placeholder; no phone number will be stored':errors.join(' · ')});
      }
      if(!rows.length) throw Error('No import rows found.');
      return rows;
    }
    throw Error('No Emp ID header found. Use the Schedule template or an older roster template.');
  }
  function loadXlsx(){
    if(root.XLSX) return Promise.resolve(root.XLSX);
    if(root.ensureXlsx) return root.ensureXlsx().then(()=>root.XLSX);
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src='/assets/vendor/xlsx-0.20.3.full.min.js';
      script.onload=()=>resolve(root.XLSX);script.onerror=()=>reject(Error('Could not load Excel support. Check your connection.'));
      document.head.append(script);
    });
  }
  let download;
  function saveTemplate(){
    if(download) return download;
    download=loadXlsx().then(xlsx=>xlsx.writeFile(template(xlsx),fileName)).catch(()=>{
      const fallback=document.createElement('a');
      fallback.href='assets/launch/ManPower-Sample-Roster.xlsx';
      fallback.download=fileName;
      fallback.click();
    }).finally(()=>{download=null;});
    return download;
  }
  const api={fileName,headers,template,parseWorkbook,parseDate,mobile,saveTemplate};
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.MP_ROSTER_EXCEL=Object.freeze(api);
  if(typeof document==='undefined') return;

  function showResults(rows){
    const counts={created:0,updated:0,skipped:0,failed:0,shiftsSaved:0};
    for(const row of rows){counts[row.status]++;counts.shiftsSaved+=row.shiftsSaved || 0;}
    const list=rows.filter(row=>row.status==='failed' || row.status==='skipped').map(row=>
      '<li>'+L('पंक्ति','Row')+' '+row.row+' · '+escHtml(row.message || L('कोई बदलाव नहीं','No change'))+'</li>').join('');
    openModal('<h2 class="modal-title">'+L('Excel आयात परिणाम','Excel import results')+'</h2>'+
      '<p id="mp-excel-results">'+L('बनाए','Created')+' '+counts.created+' · '+L('अपडेट','Updated')+' '+counts.updated+
      ' · '+L('छोड़े','Skipped')+' '+counts.skipped+' · '+L('विफल','Failed')+' '+counts.failed+
      ' · '+L('सहेजी गई शिफ्टें','Shift entries saved')+' '+counts.shiftsSaved+'</p><ul>'+list+'</ul>'+
      '<button class="cancel-btn" onclick="closeModal()">'+L('बंद करें','Close')+'</button>');
  }
  async function importConfirmed(rows,uid,request){
    let response,error;
    for(let attempt=0;attempt<2;attempt++){
      if(uid!==root._fbAuth?.currentUser?.uid) return;
      try{response=await root._fbCall('writeEmployee',{importRoster:request});break;}
      catch(e){error=e;if(!/unavailable|deadline-exceeded|internal/i.test(e.code || '')) break;}
    }
    if(uid!==root._fbAuth?.currentUser?.uid) return;
    const local=rows.filter(row=>row.status!=='ready');
    if(response?.results?.length===request.rows.length){
      if(SESSION.role==='manager' && response.results.some(row=>['created','updated'].includes(row.status)))
        void root.MP_LAUNCH_ANALYTICS?.trackOnce('first_excel_import',uid);
      showResults(local.concat(response.results));
      if(response.results.some(row=>['created','updated'].includes(row.status))){
        try{await loadVerifiedRoster(uid);}catch(_){}
        if(typeof renderTeam==='function') renderTeam();
        if(typeof renderSchedule==='function') renderSchedule();
        if(isAdmin() && typeof renderAdminTeamHierarchy==='function') void renderAdminTeamHierarchy();
      }
    }else showResults(local.concat(request.rows.map(item=>({row:item.row,status:'failed',
      message:error?.message || 'Save not confirmed. Reopen the workbook and preview it again.'}))));
  }
  root.openRosterWorkbook=async function(file){
    if(!file) return;
    if(!isAdminOrMgr()){toast(L('आयात की अनुमति नहीं है','Roster import permission required'));return;}
    const uid=root._fbAuth?.currentUser?.uid,admin=isAdmin();
    if(!uid){toast(L('पहले साइन इन करें','Sign in before importing'));return;}
    try{
      const xlsx=await loadXlsx();
      const wb=xlsx.read(await file.arrayBuffer(),{type:'array',cellDates:false,cellNF:true,cellText:true});
      const rows=parseWorkbook(xlsx,wb);
      const teams=admin?(await root._fbCall('readRosterData',{adminRoster:true})).teams:[];
      if(uid!==root._fbAuth?.currentUser?.uid) return;
      document.getElementById('excelUploadOverlay')?.classList.remove('open');
      document.getElementById('teamExcelOverlay')?.classList.remove('open');
      openModal('<h2 class="modal-title">'+L('Excel आयात पूर्वावलोकन','Excel import preview')+'</h2>'+
        (admin?'<label>'+L('सत्यापित मैनेजर टीम','Verified Manager team')+'<select id="mp-import-manager" class="inp-field"><option value="">—</option>'+
          teams.map(team=>'<option value="'+escHtml(team.uid)+'">'+escHtml(team.name)+' · '+escHtml(team.companyId)+'</option>').join('')+
          '</select></label>':'')+
        '<p>'+L('केवल भरी गई तारीखों की नियोजित शिफ्ट बदलेगी। खाली सेल, ओवरराइड, छुट्टी और C-Off सुरक्षित हैं।',
          'Only populated dates will change in the planned schedule. Blank cells, overrides, leave and C-Off are preserved.')+'</p>'+
        '<p id="mp-excel-scope" role="status" aria-live="polite"></p><p id="mp-excel-disabled-reason" class="mp-excel-disabled-reason" role="note">'+L('जाँच पूरी होने और हर पंक्ति की त्रुटि ठीक होने तक आयात बंद रहेगा। मोबाइल नंबर का टकराव हो तो नंबर सुधारें या स्थानांतरण प्रक्रिया से सत्यापन करें।','Import is disabled until validation finishes and every row error is resolved. Conflicting mobile numbers must be corrected or verified through the transfer workflow.')+'</p><ul tabindex="0" aria-label="'+L('पंक्ति सत्यापन','Row validation')+'" id="mp-excel-preview" style="max-height:40dvh;overflow:auto"></ul>'+
        '<button type="button" id="mp-confirm-excel" aria-describedby="mp-excel-disabled-reason" class="submit-btn" disabled>'+L('आयात की पुष्टि करें','Confirm Import')+'</button>'+
        '<button type="button" class="cancel-btn" onclick="closeModal()">'+L('रद्द करें','Cancel')+'</button>');
      const button=document.getElementById('mp-confirm-excel'), select=document.getElementById('mp-import-manager');
      const list=document.getElementById('mp-excel-preview'),summary=document.getElementById('mp-excel-scope');
      const disabledReason=document.getElementById('mp-excel-disabled-reason');
      const ready=rows.filter(row=>row.status==='ready').map(({row,fields,shifts})=>({row,fields,shifts}));
      const allDates=[...new Set(ready.flatMap(row=>Object.keys(row.shifts)))].sort();
      let version=0,request;
      function render(validation){
        const results=new Map((validation || []).map(row=>[row.row,row]));
        list.replaceChildren(...rows.map(row=>{
          const entry=results.get(row.row),li=document.createElement('li');
          const label={created:L('नया','New'),updated:L('मौजूदा','Existing'),skipped:L('छोड़ा','Skipped'),
            failed:L('विफल','Failed'),ready:L('जाँच बाकी','Awaiting validation')}[entry?.status || row.status];
          li.dataset.status=entry?.status || row.status;
          li.textContent=L('पंक्ति','Row')+' '+row.row+' · '+[entry?.name || row.fields.name,row.fields.empId,label,
            entry?.message || row.message].filter(Boolean).join(' · ');
          return li;
        }));
        if(!validation) return;
        const totals=validation.reduce((count,row)=>{
          if(row.status==='created')count.created++;
          if(row.status==='updated' || row.status==='skipped')count.existing++;
          if(row.status==='failed')count.failed++;
          count.shifts+=row.shiftsSaved || 0;return count;
        },{created:0,existing:0,failed:0,shifts:0});
        summary.textContent=[
          L('नए कर्मचारी','New employees')+' '+totals.created,
          L('मौजूदा कर्मचारी','Existing employees')+' '+totals.existing,
          L('बदलने वाली शिफ्टें','Shift entries to create/update')+' '+totals.shifts,
          L('तारीख सीमा','Date range')+' '+(allDates.length?allDates[0]+' – '+allDates.at(-1):'—'),
          L('विफल पंक्तियाँ','Invalid or conflicting rows')+' '+(totals.failed+rows.filter(row=>row.status==='failed').length)
        ].join(' · ');
        if(totals.failed || rows.some(row=>row.status==='failed')) summary.textContent+=' · '+
          L('फ़ाइल ठीक करें और फिर खोलें।','Correct the workbook and reopen it before saving.');
      }
      async function validate(){
        const current=++version;
        const managerUid=admin?select.value:uid;
        request=null;button.disabled=true;render();
        if(!managerUid){summary.textContent=L('मैनेजर टीम चुनें','Select a Manager team');return;}
        if(!ready.length){render([]);return;}
        const input={requestId:crypto.randomUUID().replace(/-/g,''),managerUid,rows:ready};
        summary.textContent=L('सर्वर पर पंक्तियाँ जाँची जा रही हैं…','Validating all rows against the live roster…');
        try{
          const result=await root._fbCall('writeEmployee',{importRoster:{...input,preview:true}});
          if(current!==version || !button.isConnected || uid!==root._fbAuth?.currentUser?.uid) return;
          if(!result?.fingerprint || result.results?.length!==ready.length) throw Error('Validation could not be confirmed');
          render(result.results);
          const canImport=!([...rows,...result.results].some(row=>row.status==='failed') ||
            !result.results.some(row=>['created','updated'].includes(row.status)));
          disabledReason.textContent=canImport?L('जाँच पूरी हुई। पुष्टि करने पर केवल सूचीबद्ध पंक्तियाँ और भरी हुई शिफ्ट की तारीखें सहेजी जाएँगी।','Validation passed. Confirm Import will save only the listed rows and populated schedule dates.'):
            L('आयात बंद है। ऊपर दिखाई गई पंक्तियाँ सुधारें। मोबाइल नंबर का टकराव हो तो दूसरा उपलब्ध नंबर दें या सत्यापित स्थानांतरण करें।','Import is blocked. Fix the row errors shown above; mobile conflicts require a different available number or a verified transfer.');
          disabledReason.classList.toggle('is-blocked',!canImport);
          button.title=canImport?L('जाँचा हुआ आयात सहेजें','Save the validated import'):L('आयात से पहले पंक्तियों की त्रुटियाँ सुधारें','Resolve row errors before importing');
          if(canImport){
            request={...input,fingerprint:result.fingerprint};
            button.disabled=false;
          }
        }catch(error){
          if(current===version && button.isConnected){summary.textContent=error.message;disabledReason.textContent=L('सर्वर जाँच पूरी नहीं हुई। कनेक्शन जाँचकर फिर प्रयास करें। कोई पंक्ति सहेजी नहीं गई है।','Server validation did not finish. Check the connection and retry; no rows have been saved.');disabledReason.classList.add('is-blocked');}
        }
      }
      if(select) select.onchange=()=>void validate();
      button.onclick=async()=>{
        if(!request) return;
        button.disabled=true;
        if(select) select.disabled=true;
        summary.textContent=L('आयात सहेजा जा रहा है…','Saving the confirmed import…');
        await importConfirmed(rows,uid,request);
      };
      void validate();
    }catch(error){toast(error.message || L('फ़ाइल नहीं पढ़ी गई','Unable to read the workbook'));}
  };
  document.addEventListener('click',event=>{
    if(!event.target.closest('[data-roster-template]')) return;
    event.preventDefault();
    saveTemplate().catch(error=>{if(typeof root.toast==='function') root.toast(error.message);else root.alert(error.message);});
  });
})(globalThis);
