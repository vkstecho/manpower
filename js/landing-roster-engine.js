/* ManPower pre-sign-in roster trial. Pure, in-memory spreadsheet and draft logic. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MPRosterDemoEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const limits = Object.freeze({ rows: 550, columns: 512, dates: 370, employees: 500, headerSearch: 60 });
  const DAY = 86400000;
  const MIN_YEAR = 1990, MAX_YEAR = 2199;
  const monthWords = [
    ['jan','january','जनवरी'], ['feb','february','फ़रवरी','फरवरी'], ['mar','march','मार्च'],
    ['apr','april','अप्रैल'], ['may','मई'], ['jun','june','जून'], ['jul','july','जुलाई'],
    ['aug','august','अगस्त'], ['sep','sept','september','सितंबर','सितम्बर'],
    ['oct','october','अक्टूबर'], ['nov','november','नवंबर','नवम्बर'], ['dec','december','दिसंबर','दिसम्बर']
  ];
  const months = new Map(monthWords.flatMap((values,i) => values.map(x=>[x.normalize('NFC'),i+1])));
  // Canonical codes match ManPower's normal roster display; no shift is inferred
  // from an unrecognized workbook abbreviation or a (possibly Excel-formatted) number.
  const ordinary = new Set(['A','B','C','D','G','N']);
  const nonWorking = new Set(['L','CL','SL','EL','EML','AB','C/O','H','HLF','GP','OD','TR']);
  const aliases = new Map(Object.entries({
    DAY:'D','DAY SHIFT':'D',NIGHT:'N','NIGHT SHIFT':'N',GENERAL:'G','GENERAL SHIFT':'G',
    'A SHIFT':'A','B SHIFT':'B','C SHIFT':'C',
    'SHIFT A':'A','SHIFT B':'B','SHIFT C':'C','SHIFT D':'D','SHIFT N':'N','SHIFT G':'G',
    O:'O',OFF:'O',WO:'O','W/O':'O','WEEK OFF':'O','WEEKLY OFF':'O','REST DAY':'O','REST':'O',
    L:'L',LEAVE:'L','ON LEAVE':'L',CL:'CL',SL:'SL',EL:'EL',EML:'EML',
    AB:'AB',ABS:'AB',ABSENT:'AB','A/B':'AB','C/O':'C/O',CO:'C/O','C-OFF':'C/O','COMP OFF':'C/O',
    H:'H',HOLIDAY:'H','PUBLIC HOLIDAY':'H',HLF:'HLF','HALF DAY':'HLF',
    GP:'GP','GATE PASS':'GP',OD:'OD',TR:'TR',TRAINING:'TR'
  }));
  const exactNames = new Set([
    'name','employee','employee name','employees name','emp name','full name','staff name','worker name',
    'operator name','member name','person name','associate name','team member','name of employee',
    'name of staff','name of worker','employees','staff','workman name','manpower name','worker',
    'स्टाफ नाम','नाम','कर्मचारी का नाम','कर्मचारी नाम','ऑपरेटर का नाम'
  ]);
  const headerExclusion = /\b(?:id|code|no|number|phone|mobile|email|dept|department|designation|machine|area|section|line|supervisor|manager|company|remarks|hours|total|designation|gender|age|contact|location|serial|reference|category)\b/i;
  const terminal = /^(?:(?:grand |sub\s*)?total(?:\s+.*)?|head\s*count|shift\s*count(?:\s+.*)?|manpower\s*count|summary|remarks|notes?|legend|coverage|staffing|prepared by|approved by|signature)$/i;
  const pad = n => String(n).padStart(2,'0');
  const monthKey = (y,m) => y+'-'+pad(m);
  const trim = v => (typeof v === 'string' || typeof v === 'number')
    ? String(v).replace(/[\x00-\x1F\x7F]/g,' ').trim() : '';
  const shortText = (v, n=120) => trim(v).slice(0,n);
  const words = s => trim(s).normalize('NFC').toLowerCase().replace(/['’]/g,'').replace(/[._:/()\[\]-]+/g,' ').replace(/\s+/g,' ').trim();

  function fail(code) {
    const error = new Error(code);
    error.code = code;
    throw error;
  }

  function verifyGrid(rows) {
    if (!Array.isArray(rows) || rows.some(row=>!Array.isArray(row))) fail('invalid_grid');
    if (rows.length > limits.rows || rows.some(row=>row.length > limits.columns)) fail('grid_too_large');
  }

  function parseMonth(v) {
    const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(String(v||''));
    return m && +m[1]>=MIN_YEAR && +m[1]<=MAX_YEAR ? { y:+m[1],m:+m[2] } : null;
  }

  function dateKey(y,m,d) {
    if (y < MIN_YEAR || y > MAX_YEAR || m < 1 || m > 12 || d < 1 || d > 31) return null;
    const dt = new Date(Date.UTC(y,m-1,d));
    if (dt.getUTCMonth() !== m-1 || dt.getUTCDate() !== d) return null;
    return monthKey(y,m)+'-'+pad(d);
  }

  function parseKnownKey(key) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof key==='string'?key:'');
    return m && dateKey(+m[1],+m[2],+m[3]) === key ? key : null;
  }

  function excelDate(serial, is1904) {
    // Modern positive dates only. The 1900 epoch deliberately skips Excel's fake
    // 1900-02-29; modern date conversion therefore uses 1899-12-30.
    if (!Number.isFinite(serial) || serial < 1 || serial > 110000) return null;
    const start = is1904 ? Date.UTC(1904,0,1) : Date.UTC(1899,11,30);
    const dt = new Date(start + Math.floor(serial)*DAY);
    return dateKey(dt.getUTCFullYear(),dt.getUTCMonth()+1,dt.getUTCDate());
  }

  function nearestYear(m, reference) {
    const shift=(m-reference.m+12)%12;
    if (shift===6) return null; // Neither adjacent year is a safe inference.
    return reference.y + (shift<6 && m<reference.m ? 1 : shift>6 && m>reference.m ? -1 : 0);
  }

  function parseDate(value, options={}) {
    const anchor = parseMonth(options.baseMonth);
    if (value instanceof Date) {
      return {key:dateKey(value.getUTCFullYear(),value.getUTCMonth()+1,value.getUTCDate())};
    }
    if (typeof value === 'number' && value > 31) {
      return {key:excelDate(value, options.date1904===true || options.date1904===1)};
    }
    const v = shortText(value,150).replace(/\u00a0/g,' ');
    if (!v) return {};
    let match;
    if ((match=/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:T\d\d:\d\d(?::\d\d(?:\.\d+)?)?Z?)?$/.exec(v))) {
      return {key:dateKey(+match[1],+match[2],+match[3])};
    }
    if ((match=/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/.exec(v))) {
      const a=+match[1], b=+match[2], y=match[3].length===2 ? 2000+Number(match[3]) : +match[3];
      const dmy=dateKey(y,b,a), mdy=dateKey(y,a,b);
      if (dmy && mdy && dmy!==mdy) {
        if (options.dateOrder==='DMY') return {key:dmy};
        if (options.dateOrder==='MDY') return {key:mdy};
        return {need:'date_order_required'};
      }
      if (options.dateOrder==='DMY') return {key:dmy};
      if (options.dateOrder==='MDY') return {key:mdy};
      return {key:dmy||mdy,order:dmy&&!mdy?'DMY':mdy&&!dmy?'MDY':null};
    }
    if ((match=/^(\d{1,2})[-/.](\d{1,2})$/.exec(v))) {
      const a=+match[1], b=+match[2];
      if (!anchor) return (a>=1&&b>=1&&(a<=12&&b<=31||b<=12&&a<=31))
        ? {need:'base_month_required'} : {};
      const dmyYear=b>=1&&b<=12&&nearestYear(b,anchor);
      const mdyYear=a>=1&&a<=12&&nearestYear(a,anchor);
      const dmy=dmyYear&&dateKey(dmyYear,b,a), mdy=mdyYear&&dateKey(mdyYear,a,b);
      if (options.dateOrder==='DMY') return {key:dmy};
      if (options.dateOrder==='MDY') return {key:mdy};
      if (dmy && mdy && dmy!==mdy) {
        if (b===anchor.m && a!==anchor.m) return {key:dmy,order:'DMY'};
        if (a===anchor.m && b!==anchor.m) return {key:mdy,order:'MDY'};
        return {need:'date_order_required'};
      }
      return {key:dmy||mdy,order:dmy&&!mdy?'DMY':mdy&&!dmy?'MDY':null};
    }
    const clean = v.toLowerCase().normalize('NFC')
      .replace(/^(?:mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\s*[, ]\s*/,'')
      .replace(/(\d)(?:st|nd|rd|th)\b/g,'$1')
      .replace(/[,./-]+/g,' ').replace(/\s+/g,' ').trim();
    const tokens = clean.split(' ');
    if (tokens.length === 2 || tokens.length === 3) {
      const startMonth = months.get(tokens[0]), nextMonth = months.get(tokens[1]);
      const m=startMonth||nextMonth, d=+(startMonth?tokens[1]:tokens[0]);
      if (m && Number.isInteger(d) && d>=1 && d<=31) {
        if (tokens.length===3 && /^\d{2}(?:\d{2})?$/.test(tokens[2])) {
          const y=tokens[2].length===2 ? 2000+Number(tokens[2]) : Number(tokens[2]);
          return {key:dateKey(y,m,d)};
        }
        if (tokens.length===2) {
          const y=anchor && nearestYear(m,anchor);
          return y ? {key:dateKey(y,m,d)} : {need:'base_month_required'};
        }
      }
    }
    if ((match=/^(?:day\s*)?(0?[1-9]|[12]\d|3[01])(?:\s*(?:mon|tue|wed|thu|fri|sat|sun))?$/i.exec(v))) {
      return anchor ? {key:dateKey(anchor.y,anchor.m,+match[1])} : {need:'base_month_required'};
    }
    return {};
  }

  function candidateDates(row, options) {
    let order = options.dateOrder;
    if (!order) {
      const orders = new Set(row.map(v=>parseDate(v, options).order).filter(Boolean));
      if (orders.size === 1) order = orders.values().next().value;
    }
    const visited = new Map(), missing = new Map();
    row.forEach((value,column)=>{
      const {key,need} = parseDate(value,{...options,dateOrder:order});
      if (need) {
        if (!missing.has(need)) missing.set(need,[]);
        missing.get(need).push(column);
      }
      if (!key) return;
      if (!visited.has(key)) visited.set(key,[]);
      // The result needs only the column label (a date, not employee metadata).
      visited.get(key).push({column,date:key,label:shortText(value,70)||key});
    });
    const dateColumns=[], warnings=[];
    for (const [date, entries] of visited) {
      if (entries.length!==1) warnings.push({code:'duplicate_dates',date,columns:entries.map(e=>e.column)});
      else dateColumns.push(entries[0]);
    }
    for (const [code,columns] of missing) warnings.push({code,columns});
    return {dateColumns:dateColumns.sort((a,b)=>a.date.localeCompare(b.date)),warnings};
  }

  function isPersonName(name) {
    return name.length >= 1 && name.length <= 120 && /\p{L}/u.test(name) &&
      !/^(?:\d+[\d .(/)\-]*|https?:|mailto:|@)/i.test(name) &&
      !/[@=]/.test(name) && !terminal.test(name);
  }

  function getNames(rows, headerRow, excluded) {
    const header=rows[headerRow]||[], lookahead=rows.slice(headerRow+1,headerRow+21);
    const possible=[];
    for (let column=0; column<header.length; column++) {
      if (excluded.has(column)) continue;
      const label=shortText(header[column],70), normalized=words(label);
      if (headerExclusion.test(normalized) && !exactNames.has(normalized)) continue;
      const data=lookahead.map(row=>shortText(row[column],121)).filter(Boolean);
      const person=data.filter(s=>isPersonName(s)&&!ordinary.has(s.toUpperCase())&&!aliases.has(s.toUpperCase()));
      const distinct=new Set(person.map(s=>s.toLowerCase())).size;
      const exact=exactNames.has(normalized);
      const matches=/(?:^|\s)name(?:\s|$)/.test(normalized) || normalized.includes('नाम');
      if (!exact && !matches && (!label || person.length<2 || distinct<2 || person.length/data.length<0.65)) continue;
      if (!exact && !matches && !person.some(x=>/\p{L}\s+\p{L}/u.test(x))) continue;
      const score=(exact?100:matches?82:20) +
        Math.min(15,person.length) + Math.min(8,distinct) +
        (person.length&&person.length===data.length?7:0);
      possible.push({column,label,score,headerMatch:exact||matches});
    }
    return possible.sort((a,b)=>b.score-a.score||a.column-b.column);
  }

  function titleMonth(rows,headerRow) {
    const anchors=new Set();
    for (let i=Math.max(0,headerRow-5);i<headerRow;i++) {
      for (const value of rows[i]||[]) {
        const label=shortText(value,70).toLowerCase().normalize('NFC').replace(/[,:–—-]+/g,' ').replace(/\s+/g,' ').trim();
        const m=/^(?:(?:month|period|roster|schedule)(?:\s+(?:for|of))?\s+)?([^\d\s]+)\s+(\d{4})$/.exec(label);
        const rev=/^(\d{4})\s+([^\d\s]+)$/.exec(label);
        const num=m&&months.get(m[1])||rev&&months.get(rev[2]), year=m&&+m[2]||rev&&+rev[1];
        if (num&&year>=MIN_YEAR&&year<=MAX_YEAR) anchors.add(monthKey(year,num));
      }
    }
    return anchors.size===1 ? anchors.values().next().value : null;
  }

  function scanRow(rows, headerRow, options) {
    const inferredBaseMonth=options.baseMonth?null:titleMonth(rows,headerRow);
    const info=candidateDates(rows[headerRow]||[],{...options,baseMonth:options.baseMonth||inferredBaseMonth});
    const excluded=new Set(info.dateColumns.map(d=>d.column));
    for (const warning of info.warnings) for (const col of warning.columns||[]) excluded.add(col);
    const names=getNames(rows,headerRow,excluded);
    const top=names[0], other=names[1];
    const autoName=top && (top.headerMatch
      ? !other || top.score-other.score>=18
      : !other || top.score-other.score>=14);
    // An explicit name beats a free-text title row, but many date headers are
    // a much stronger signal than a lone serial number or a "Name" legend.
    const score=info.dateColumns.length*20 + (top?.headerMatch?45:top?10:0) +
      (info.warnings.some(x=>x.code==='base_month_required'||x.code==='date_order_required')?8:0);
    return {headerRow,nameColumn:autoName?top.column:null,nameCandidates:names,
      dateColumns:info.dateColumns,warnings:info.warnings,inferredBaseMonth,score};
  }

  function detect(rows, options={}) {
    verifyGrid(rows);
    if (options.headerRow!=null && (!Number.isInteger(options.headerRow)||options.headerRow<0||options.headerRow>=rows.length)) fail('invalid_header');
    const indexes=options.headerRow==null
      ? Array.from({length:Math.min(Math.max(0,rows.length-1),limits.headerSearch)},(_,i)=>i)
      : [options.headerRow];
    const ordered=indexes.map(i=>scanRow(rows,i,options)).sort((a,b)=>b.score-a.score||a.headerRow-b.headerRow);
    const pick=ordered[0]||{headerRow:0,nameColumn:null,nameCandidates:[],dateColumns:[],warnings:[],score:0};
    const warnings=[...pick.warnings];
    if (!pick.dateColumns.length) warnings.push({code:'no_dates'});
    if (pick.nameColumn==null) warnings.push({code:pick.nameCandidates.length?'ambiguous_name':'name_not_found'});
    if (options.headerRow==null && ordered[1] && ordered[1].score>=Math.max(45,pick.score*.9)) warnings.push({code:'header_ambiguous'});
    return {headerRow:pick.headerRow,nameColumn:pick.nameColumn,dateColumns:pick.dateColumns,
      nameCandidates:pick.nameCandidates,inferredBaseMonth:pick.inferredBaseMonth||null,candidates:ordered.slice(0,12).map(x=>({
        headerRow:x.headerRow,nameColumn:x.nameColumn,dateCount:x.dateColumns.length
      })),warnings};
  }

  function normalizeShift(value) {
    const raw=shortText(value,36);
    if (!raw || /^(?:[–—-]+|n\/?a|\.)$/i.test(raw)) return {value:'',known:true};
    const key=raw.toUpperCase().replace(/\s+/g,' ');
    const normalized=aliases.get(key)||key;
    if (ordinary.has(normalized)||nonWorking.has(normalized)||normalized==='O') return {value:normalized,known:true};
    return {value:raw,known:false};
  }

  const isEvidence = code => ordinary.has(code) || code === 'O';

  function importRoster(rows, options={}) {
    verifyGrid(rows);
    const detection=detect(rows,options);
    const r=options.headerRow??detection.headerRow;
    if (!Number.isInteger(r)||r<0||r>=rows.length-1) fail('invalid_header');
    const name=options.nameColumn??detection.nameColumn;
    if (!Number.isInteger(name)||name<0||name>=limits.columns||name>=Math.max(...rows.map(x=>x.length))) fail('invalid_name');
    if (options.idColumn!=null && (!Number.isInteger(options.idColumn)||options.idColumn<0||options.idColumn>=limits.columns||options.idColumn===name)) fail('invalid_name');
    let cols=options.dateColumns??detection.dateColumns;
    if (!Array.isArray(cols)||cols.length>limits.dates) fail('invalid_dates');
    if (!cols.length) fail('no_dates');
    const seenColumn=new Set(), seenDate=new Set();
    cols=cols.map(col=>{
      if (!col || !Number.isInteger(col.column)||col.column<0||col.column>=rows[r].length||
          col.column===name||col.column===options.idColumn||!parseKnownKey(col.date)||
          seenColumn.has(col.column)||seenDate.has(col.date)) fail('invalid_dates');
      seenColumn.add(col.column);seenDate.add(col.date);
      return {column:col.column,date:col.date};
    }).sort((a,b)=>a.date.localeCompare(b.date));
    const dates=cols.map(col=>col.date);
    const employees=[], warnings=detection.warnings.filter(x=>!['ambiguous_name','name_not_found','no_dates','header_ambiguous'].includes(x.code));
    let skipped=0, unknown=0, observed=0, lastPopulated=-1, lastEvidence=-1;
    for (let i=r+1;i<rows.length;i++) {
      const row=rows[i], person=shortText(row[name],121);
      if (!isPersonName(person) || exactNames.has(words(person))) {
        if (person || cols.some(d=>trim(row[d.column]))) skipped++;
        continue;
      }
      const shifts=cols.map((col,index)=>{
        const normalized=normalizeShift(row[col.column]);
        if (!normalized.known) unknown++;
        if (normalized.value) {observed++;lastPopulated=Math.max(lastPopulated,index);}
        if (isEvidence(normalized.value)) lastEvidence=Math.max(lastEvidence,index);
        return normalized.value;
      });
      if (employees.length>=limits.employees) fail('too_many_employees');
      // Neither a non-unique imported ID nor a duplicate full name merges two people.
      const id=options.idColumn==null ? '' : shortText(row[options.idColumn],45);
      employees.push({name:person,id,shifts});
    }
    if (!employees.length) fail('no_employees');
    if (skipped) warnings.push({code:'ignored_rows',count:skipped});
    if (unknown) warnings.push({code:'unknown_shift_codes',count:unknown});
    if (!observed) warnings.push({code:'no_shift_values'});
    return {dates,employees,warnings,latestMonth:dates[lastEvidence>=0?lastEvidence:lastPopulated>=0?lastPopulated:dates.length-1].slice(0,7)};
  }

  const absoluteDay = key=>Math.floor(Date.parse(key+'T00:00:00Z')/DAY);
  const mod=(n,p)=>((n%p)+p)%p;

  function historyPlan(history, cutoff) {
    const recent=history.filter(row=>row.day>=cutoff-55);
    const byWeekday=Array.from({length:7},()=>[]);
    const knownOff=new Set(), uncertainDays=new Set();
    for (const {day,code} of recent) {
      const dow=mod(day+4,7); // 1970-01-01 was Thursday.
      byWeekday[dow].push(code);
      if (code && !isEvidence(code) && !nonWorking.has(code)) uncertainDays.add(dow);
    }
    byWeekday.forEach((codes,dow)=>{
      if (codes.filter(c=>c==='O').length>=3&&!codes.some(code=>ordinary.has(code))&&!uncertainDays.has(dow)) knownOff.add(dow);
    });

    // Prove a cycle from consistent observations in *each* phase, not just
    // two adjacent weeks resembling each other. Earliest viable period wins.
    const evidence=recent.filter(x=>isEvidence(x.code));
    let rotation=null;
    for (let p=2;p<=14;p++) {
      if (evidence.length<Math.max(12,2*p)) continue;
      const phases=Array.from({length:p},()=>[]);
      for (const row of evidence) phases[mod(row.day,p)].push(row.code);
      if (phases.some(values=>values.length<2||values.some(c=>c!==values[0])||
          (values[0]==='O'&&values.length<3))) continue;
      rotation=phases.map(values=>values[0]);
      break;
    }

    // If there's no proven cycle, only continue a demonstrably stable recent
    // working assignment. Don't treat leave, absence, holidays or blanks as off.
    const stable=recent.filter(x=>x.day>=cutoff-20 && ordinary.has(x.code));
    const last=stable.at(-1)?.code;
    const last3=stable.slice(-3);
    const fallback=last3.length===3&&last3.every(x=>x.code===last)&&
      stable.filter(x=>x.code===last).length/stable.length>=.8 ? last : '';
    return {knownOff,uncertainDays,rotation,fallback};
  }

  function nextMonth(current) {
    const source=parseMonth(current);
    if (!source) fail('invalid_month');
    const year=source.y+Number(source.m===12), m=source.m%12+1;
    if (year > MAX_YEAR) fail('invalid_month');
    return monthKey(year,m);
  }

  function generateNext(roster, current=roster?.latestMonth) {
    if (!roster || !Array.isArray(roster.dates)||!Array.isArray(roster.employees)||!roster.dates.length||
        roster.dates.length>limits.dates||!roster.employees.length||roster.employees.length>limits.employees||
        roster.dates.some(d=>!parseKnownKey(d))||new Set(roster.dates).size!==roster.dates.length||
        roster.employees.some(e=>!e||!Array.isArray(e.shifts)||e.shifts.length!==roster.dates.length)) fail('invalid_roster');
    const month=nextMonth(current);
    const sourceDates=roster.dates.filter(d=>d.startsWith(current+'-'));
    if (!sourceDates.length) fail('invalid_month');
    const filled=roster.dates.filter((d,i)=>d.startsWith(current+'-') && roster.employees.some(e=>normalizeShift(e.shifts[i]).value));
    const cutoff=absoluteDay((filled.length?filled:sourceDates).reduce((a,b)=>a>b?a:b));
    const firstSourceDay=absoluteDay(current+'-01');
    const {y:year,m}=parseMonth(month);
    const size=new Date(Date.UTC(year,m,0)).getUTCDate();
    const dates=Array.from({length:size},(_,i)=>month+'-'+pad(i+1));
    const summary={employees:roster.employees.length,generated:0,blank:0,weeklyOff:0,patterns:0,fallbacks:0};
    const historyDays=roster.dates.map(absoluteDay), targetDays=dates.map(absoluteDay);
    let none=0;
    const employees=roster.employees.map(employee=>{
      const history=historyDays.map((day,i)=>({day,code:normalizeShift(employee.shifts[i]).value})).filter(row=>row.day<=cutoff).sort((a,b)=>a.day-b.day);
      const plan=historyPlan(history,cutoff);
      const hasHistory=history.some(row=>row.day>=firstSourceDay && isEvidence(row.code));
      if (!hasHistory) none++;
      const shifts=targetDays.map(day=>{
        const weekday=mod(day+4,7);
        if (!hasHistory || plan.uncertainDays.has(weekday)) {summary.blank++;return '';}
        if (plan.knownOff.has(weekday)) { summary.weeklyOff++;summary.generated++;return 'O'; }
        if (plan.rotation) {
          summary.patterns++;summary.generated++;
          const code=plan.rotation[mod(day,plan.rotation.length)];
          if (code==='O') summary.weeklyOff++;
          return code;
        }
        if (plan.fallback) {summary.fallbacks++;summary.generated++;return plan.fallback;}
        summary.blank++;return '';
      });
      return {name:shortText(employee.name), id:shortText(employee.id,45),shifts};
    });
    const warnings=[];
    if (summary.blank) warnings.push({code:'draft_unassigned',count:summary.blank});
    if (none) warnings.push({code:'draft_no_history',count:none});
    return {dates,employees,warnings,latestMonth:month,month,sourceMonth:current,summary};
  }

  return Object.freeze({limits,detect,importRoster,nextMonth,generateNext});
});
