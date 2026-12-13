/* Public roster demo: all workbook data stays in this page and its local worker. */
(() => {
  'use strict';
  const workerURL = new URL('./landing-roster-reader.js', document.currentScript.src);
  const E = window.MPRosterDemoEngine;
  const $ = id => document.getElementById(id);
  const by = (select, fn) => document.querySelectorAll(select).forEach(fn);
  const newEl = (tag, text) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    return node;
  };
  const en = {
    back:'Product home', eyebrow:'No sign-in · Excel roster demo', title:'See your roster in ManPower',
    lead:'Open an Excel schedule or try our fictional sample. Review the names and dates we detect, see your roster, then draft the next month.',
    stepFile:'1. Choose a roster', stepMap:'2. Confirm columns', stepShow:'3. Review and draft',
    choose:'Choose a roster', formats:'Excel .xlsx or .xls, up to 5 MB. Use one row per employee, with shift codes under date columns.',
    file:'Choose Excel file', sample:'Try a sample roster', sampleSheet:'Fictional sample roster',
    privacy:'Your workbook stays in this browser. Nothing is uploaded, saved to an account, or sent to ManPower.',
    mapping:'Confirm names and dates', reset:'Start over',
    mappingHelp:'Choose the sheet, header row and employee-name column. The date preview below updates as you make changes.',
    worksheet:'Worksheet', headerRow:'Header row', nameColumn:'Employee-name column',
    dateSettings:'Adjust date interpretation',
    dateHelp:'Set the roster month if the headings show only day numbers or omit the year. Set date order only for ambiguous dates such as 04/05/2026.',
    baseMonth:'Roster month (if needed)', dateOrder:'Numeric date order', auto:'Detect automatically',
    dmy:'Day / month / year', mdy:'Month / day / year', review:'Check before continuing', matchedDates:'View detected date columns',
    skipDuplicates:'Continue without the duplicate date columns',
    show:'Show my roster', imported:'Imported roster', draft:'Next-month draft', editMapping:'Edit column choices', generate:'Draft next month',
    showImported:'Back to imported roster', viewMonth:'Source month',
    draftPeriod:(source,target)=>`Use ${source} to draft ${target}.`,
    draftNoAssignments:'No shifts could be drafted from this month. Try another source month or a roster with more consistent shift history. The imported roster is unchanged.', draftLabel:'Draft only. Check it before use.',
    draftLimits:'This demo uses patterns in the workbook. It does not check machine staffing, labour rules, or future leave. Nothing is published or shared.',
    gridTip:'Scroll sideways for more dates. A dash is an empty or unassigned shift.',
    previous:'Previous employees', next:'Next employees',
    setupTitle:'Set up your team', getStarted:'Get started with ManPower',
    setupImport:'After signing in as a Manager, go to Team → Import Team from Excel. Use the Schedule template or add an Emp ID column with a unique, stable ID for each employee.',
    setupKeep:'Keep your Excel file. Neither the workbook nor the demo draft carries over to your account.',
    setupTemplate:'Download the Schedule template',
    pickName:'Choose a name column', unnamed:'No heading', name:'Employee', loading:'Reading your workbook in this browser…',
    dateFound:(n,a,b)=>n===1?'1 date column detected: '+a:`${n} date columns detected: ${a} to ${b}.`,
    noFound:'No date columns detected. Check the header row or adjust date interpretation.',
    nameDate:'The employee-name column cannot also be a date column.',
    importedInfo:(n,d,m)=>`${m} · ${n} employees · ${d} date columns`,
    draftInfo:(n,b,o)=>`${n} cells filled, including ${o} inferred weekly offs. ${b} cells left unassigned.`,
    pageInfo:(s,e,n)=>`Employees ${s}–${e} of ${n}`,
    badFormat:'Choose an Excel .xlsx or .xls workbook.',
    size:'Choose an Excel file between 1 byte and 5 MB.',
    bounds:'This sheet is too large. Use a sheet with no more than 550 rows and 512 columns.',
    empty:'This worksheet is empty. Try another worksheet.',
    sheets:'Choose a workbook with between 1 and 80 worksheets.',
    workbook:'Could not open this workbook. It may be damaged, encrypted or in an unsupported format.',
    timeout:'Reading took too long. Try a smaller workbook or the sample roster.',
    ambiguous_name:'More than one column looks like a name column. Choose the right one.',
    name_not_found:'Could not confidently detect a name column. Choose it yourself.',
    no_dates:'Choose a header row with dates. For day numbers only, set the roster month.',
    duplicate_dates:'Duplicate dates were not selected. Check the date list.',
    unresolvedDates:n=>`Resolve ${n} uncertain date columns before importing.`,
    duplicateCount:n=>`${n} columns have duplicate dates and will be skipped.`,
    date_order_required:'Some numeric dates are ambiguous. Select their day/month order.',
    base_month_required:'Some date headings need a roster month to determine the calendar date.',
    header_ambiguous:'Multiple rows look like date headers. Check the header row before continuing.',
    ignored_rows:'Rows without a usable employee name were skipped.',
    unknown_shift_codes:'Some cells contain unfamiliar codes. They stay visible in the imported roster. The draft leaves affected weekdays unassigned.',
    no_shift_values:'No shift values were found under the selected dates.',
    draft_unassigned:'Some draft shifts were left blank because there was not enough usable history.',
    draft_no_history:'Some employees have no usable pattern in the selected source month.',
    invalid_header:'Enter a header row within this worksheet.',
    invalid_name:'Select a usable employee-name column.',
    invalid_dates:'Review the date columns and try again.',
    no_employees:'No employee names were found below the selected header.',
    too_many_employees:'This demo supports at most 500 employees. Try a smaller worksheet.',
    grid_too_large:'This sheet is too large for the demo. Try a smaller worksheet.',
    invalid_grid:'Could not read the worksheet. Try another sheet.',
    invalid_roster:'Could not generate a draft from this roster.',
    invalid_month:'A next month could not be determined.',
    unexpected:'This step could not be completed. Check your choices and try again.'
  };
  const hi = {
    back:'उत्पाद होम', eyebrow:'बिना लॉग इन · Excel रोस्टर डेमो', title:'अपना रोस्टर ManPower में देखें',
    lead:'Excel शेड्यूल खोलें या काल्पनिक नमूना आज़माएँ। पहचाने गए नाम और तारीखें जाँचें, अपना रोस्टर देखें और अगले महीने का ड्राफ्ट बनाएँ।',
    stepFile:'1. रोस्टर चुनें', stepMap:'2. कॉलम जाँचें', stepShow:'3. देखें और ड्राफ्ट बनाएँ',
    choose:'रोस्टर चुनें', formats:'Excel .xlsx या .xls, अधिकतम 5 MB। हर कर्मचारी के लिए एक पंक्ति रखें और तारीखों के नीचे शिफ्ट कोड लिखें।',
    file:'Excel फ़ाइल चुनें', sample:'नमूना रोस्टर आज़माएँ', sampleSheet:'काल्पनिक नमूना रोस्टर',
    privacy:'आपकी फ़ाइल इसी ब्राउज़र में रहती है। यह अपलोड नहीं होती, किसी खाते में नहीं सहेजी जाती और ManPower को नहीं भेजी जाती।',
    mapping:'नाम और तारीखें जाँचें', reset:'फिर से शुरू करें',
    mappingHelp:'शीट, शीर्षक पंक्ति और कर्मचारी के नाम का कॉलम चुनें। बदलाव करते ही नीचे तारीखों का प्रीव्यू अपडेट होगा।',
    worksheet:'वर्कशीट', headerRow:'शीर्षक पंक्ति', nameColumn:'कर्मचारी के नाम का कॉलम',
    dateSettings:'तारीख पढ़ने का तरीका बदलें',
    dateHelp:'अगर शीर्षक में केवल दिन की संख्या है या वर्ष नहीं है, तो रोस्टर का महीना चुनें। 04/05/2026 जैसी अस्पष्ट तारीखों के लिए क्रम चुनें।',
    baseMonth:'रोस्टर का महीना (अगर ज़रूरी हो)', dateOrder:'अंकों वाली तारीख का क्रम', auto:'अपने आप पहचानें',
    dmy:'दिन / महीना / वर्ष', mdy:'महीना / दिन / वर्ष', review:'आगे बढ़ने से पहले जाँचें', matchedDates:'पहचाने गए तारीख कॉलम देखें',
    skipDuplicates:'दोहराए गए तारीख कॉलम के बिना आगे बढ़ें',
    show:'मेरा रोस्टर दिखाएँ', imported:'इम्पोर्ट किया गया रोस्टर', draft:'अगले महीने का ड्राफ्ट', editMapping:'कॉलम बदलें', generate:'अगले महीने का ड्राफ्ट बनाएँ',
    showImported:'इम्पोर्ट किया रोस्टर देखें', viewMonth:'स्रोत महीना',
    draftPeriod:(source,target)=>`${source} की शिफ्ट से ${target} का ड्राफ्ट बनाएँ।`,
    draftNoAssignments:'इस महीने से कोई शिफ्ट तय नहीं हो सकी। दूसरा महीना या अधिक नियमित शिफ्ट वाला रोस्टर आज़माएँ। इम्पोर्ट किया गया रोस्टर नहीं बदला है।', draftLabel:'यह ड्राफ्ट है। इस्तेमाल से पहले जाँचें।',
    draftLimits:'यह डेमो फ़ाइल में दिखे पैटर्न इस्तेमाल करता है। यह मशीन की स्टाफिंग, श्रम नियम या भविष्य की छुट्टियाँ नहीं जाँचता। कुछ भी प्रकाशित या साझा नहीं किया जाता।',
    gridTip:'और तारीखें देखने के लिए बगल में स्क्रॉल करें। डैश का मतलब शिफ्ट खाली है या तय नहीं है।',
    previous:'पिछले कर्मचारी', next:'अगले कर्मचारी',
    setupTitle:'अपनी टीम सेट करें', getStarted:'ManPower शुरू करें',
    setupImport:'मैनेजर के रूप में लॉग इन करने के बाद टीम → एक्सेल से टीम आयात खोलें। शेड्यूल टेम्पलेट इस्तेमाल करें या Emp ID कॉलम जोड़ें। हर कर्मचारी की ID अलग होनी चाहिए और बदलनी नहीं चाहिए।',
    setupKeep:'अपनी Excel फ़ाइल अपने पास रखें। फ़ाइल और डेमो का ड्राफ्ट आपके खाते में नहीं जाते।',
    setupTemplate:'शेड्यूल टेम्पलेट डाउनलोड करें',
    pickName:'नाम का कॉलम चुनें', unnamed:'शीर्षक नहीं', name:'कर्मचारी', loading:'आपकी फ़ाइल इसी ब्राउज़र में पढ़ रहे हैं…',
    dateFound:(n,a,b)=>n===1?'तारीख का 1 कॉलम मिला: '+a:`तारीख के ${n} कॉलम मिले: ${a} से ${b} तक।`,
    noFound:'तारीख का कोई कॉलम नहीं मिला। शीर्षक पंक्ति या तारीख की सेटिंग जाँचें।',
    nameDate:'कर्मचारी के नाम वाला कॉलम तारीख का कॉलम नहीं हो सकता।',
    importedInfo:(n,d,m)=>`${m} · ${n} कर्मचारी · ${d} तारीख कॉलम`,
    draftInfo:(n,b,o)=>`${n} शिफ्ट सेल भरे, जिनमें ${o} अनुमानित साप्ताहिक छुट्टियाँ हैं। ${b} सेल खाली छोड़े।`,
    pageInfo:(s,e,n)=>`कर्मचारी ${s}–${e}, कुल ${n}`,
    badFormat:'Excel .xlsx या .xls फ़ाइल चुनें।',
    size:'1 बाइट से 5 MB तक की Excel फ़ाइल चुनें।',
    bounds:'शीट बहुत बड़ी है। अधिकतम 550 पंक्तियों और 512 कॉलम वाली शीट इस्तेमाल करें।',
    empty:'यह वर्कशीट खाली है। दूसरी वर्कशीट आज़माएँ।',
    sheets:'1 से 80 वर्कशीट वाली Excel फ़ाइल चुनें।',
    workbook:'फ़ाइल नहीं खुली। यह खराब, पासवर्ड से सुरक्षित या असमर्थित फ़ॉर्मैट में हो सकती है।',
    timeout:'फ़ाइल पढ़ने में बहुत देर लगी। छोटी फ़ाइल या नमूना रोस्टर आज़माएँ।',
    ambiguous_name:'एक से अधिक कॉलम नाम जैसे लगते हैं। सही कॉलम चुनें।',
    name_not_found:'नाम का कॉलम पक्का नहीं मिला। उसे खुद चुनें।',
    no_dates:'तारीखों वाली शीर्षक पंक्ति चुनें। केवल दिन की संख्या हो तो रोस्टर का महीना चुनें।',
    duplicate_dates:'दोहराई गई तारीखें नहीं चुनी गईं। तारीख की सूची जाँचें।',
    unresolvedDates:n=>`इम्पोर्ट करने से पहले तारीख के ${n} अस्पष्ट कॉलम ठीक करें।`,
    duplicateCount:n=>`दोहराई गई तारीखों के ${n} कॉलम छोड़े जाएँगे।`,
    date_order_required:'कुछ अंकों वाली तारीखें अस्पष्ट हैं। दिन और महीने का क्रम चुनें।',
    base_month_required:'कुछ शीर्षकों की पूरी तारीख तय करने के लिए रोस्टर का महीना ज़रूरी है।',
    header_ambiguous:'एक से अधिक पंक्तियाँ तारीख का शीर्षक लगती हैं। आगे बढ़ने से पहले जाँचें।',
    ignored_rows:'जिन पंक्तियों में उपयोग योग्य नाम नहीं था, उन्हें छोड़ दिया गया।',
    unknown_shift_codes:'कुछ शिफ्ट कोड पहचाने नहीं गए। वे इम्पोर्ट किए गए रोस्टर में दिखेंगे। ड्राफ्ट में उनसे जुड़े सप्ताह के दिन खाली रहेंगे।',
    no_shift_values:'चुनी हुई तारीखों के नीचे शिफ्ट नहीं मिली।',
    draft_unassigned:'पर्याप्त उपयोग योग्य इतिहास न होने से ड्राफ्ट में कुछ शिफ्ट खाली रखी गईं।',
    draft_no_history:'कुछ कर्मचारियों के लिए चुने गए स्रोत महीने में उपयोग योग्य पैटर्न नहीं मिला।',
    invalid_header:'वर्कशीट के अंदर की शीर्षक पंक्ति डालें।',
    invalid_name:'कर्मचारी के नाम का सही कॉलम चुनें।',
    invalid_dates:'तारीख के कॉलम जाँचें और फिर कोशिश करें।',
    no_employees:'चुने हुए शीर्षक के नीचे कर्मचारी के नाम नहीं मिले।',
    too_many_employees:'डेमो में अधिकतम 500 कर्मचारी हो सकते हैं। छोटी वर्कशीट आज़माएँ।',
    grid_too_large:'डेमो के लिए शीट बहुत बड़ी है। छोटी वर्कशीट आज़माएँ।',
    invalid_grid:'वर्कशीट नहीं पढ़ सके। दूसरी शीट आज़माएँ।',
    invalid_roster:'इस रोस्टर से ड्राफ्ट नहीं बन सका।',
    invalid_month:'अगला महीना तय नहीं हो सका।',
    unexpected:'यह कदम पूरा नहीं हो सका। चयन जाँचकर फिर से कोशिश करें।'
  };
  const enTitle = 'Try a shift roster – ManPower', hiTitle = 'शिफ्ट रोस्टर आज़माएँ – ManPower';
  let lang = new URLSearchParams(location.search).get('lang') === 'hi' ? 'hi' : 'en';
  let stage = 'file';
  let worker = null;
  let requestId = 0;
  let epoch = 0;
  let pending = null;
  let rows = [];
  let date1904 = false;
  let mapping = null;
  let roster = null;
  let draft = null;
  let draftActive = false;
  let month = '';
  let page = 0;
  let sampleActive = false;
  let errorCode = '';
  let generationCode = '';
  let busy = false;
  const PAGE_SIZE = 30;

  const t = key => (lang === 'hi' ? hi : en)[key] ?? en[key] ?? en.unexpected;
  const locale = () => lang === 'hi' ? 'hi-IN' : 'en-IN';
  const when = (iso, options) => new Intl.DateTimeFormat(locale(), {timeZone:'UTC', ...options}).format(new Date(iso + 'T00:00:00Z'));
  const monthLabel = m => when(m + '-01', {month:'long',year:'numeric'});
  const dayLabel = d => when(d, {day:'numeric',month:'short',year:'numeric'});
  const column = index => {
    let n = Number(index) + 1, result = '';
    while (n > 0) {
      n--;
      result = String.fromCharCode(65 + (n % 26)) + result;
      n = Math.floor(n / 26);
    }
    return result;
  };
  function shortLabel(value) {
    const s = String(value ?? '').trim();
    return s.length > 90 ? s.slice(0, 89) + '…' : s;
  }
  const appendOption = (select, value, label) => {
    const el = newEl('option', label);
    el.value = value;
    select.appendChild(el);
  };

  function setStage(value, focus = true) {
    stage = value;
    ['file','mapping','result'].forEach(name => {
      $(name === 'file' ? 'choose-panel' : name + '-panel').hidden = name !== value;
      const step = document.querySelector('[data-stage="' + name + '"]');
      if (name === value) step.setAttribute('aria-current','step');
      else step.removeAttribute('aria-current');
    });
    if (focus) (value === 'file' ? $('roster-file') : $(value + '-title')).focus();
  }
  function setError(code = '') {
    errorCode = code;
    $('error').hidden = !code;
    $('error').textContent = code ? t(code) : '';
  }
  function setGenerationStatus(code = '') {
    generationCode = code;
    $('generation-status').hidden = !code;
    $('generation-status').textContent = code ? t(code) : '';
  }
  function setBusy(value) {
    busy = value;
    $('busy').hidden = !value;
    $('busy').textContent = value ? t('loading') : '';
    $('roster-file').disabled = value;
    $('roster-sheet').disabled = value;
    if (value) $('show-roster').disabled = true;
  }
  function killWorker() {
    if (pending) {
      const req = pending;
      pending = null;
      clearTimeout(req.timer);
      req.reject({code:'cancelled'});
    }
    worker?.terminate();
    worker = null;
  }
  function task(message, transfer = []) {
    return new Promise((resolve, reject) => {
      if (!worker) {
        try { worker = new Worker(workerURL); }
        catch { reject({code:'workbook'}); return; }
        worker.onmessage = ({data}) => {
          if (pending?.id !== data.id) return;
          const req = pending;
          pending = null;
          clearTimeout(req.timer);
          if (data.error) req.reject({code:data.error});
          else req.resolve(data);
        };
        worker.onerror = () => {
          const req = pending;
          if (!req) return;
          pending = null;
          clearTimeout(req.timer);
          killWorker();
          req.reject({code:'workbook'});
        };
      }
      const id = ++requestId;
      const timer = setTimeout(() => {
        if (pending?.id !== id) return;
        pending = null;
        killWorker();
        reject({code:'timeout'});
      }, 10000);
      pending = {id,timer,resolve,reject};
      try { worker.postMessage({...message,id},transfer); }
      catch {
        pending = null;
        clearTimeout(timer);
        reject({code:'workbook'});
      }
    });
  }
  function reset(focus = true) {
    epoch++;
    killWorker();
    rows = [];
    mapping = roster = draft = null;
    date1904 = draftActive = sampleActive = false;
    month = '';
    page = 0;
    $('roster-file').value = $('header-row').value = $('base-month').value = $('date-order').value = '';
    ['roster-grid','roster-sheet','name-column','month-picker','date-list'].forEach(id => $(id).replaceChildren());
    ['map-summary','grid-summary','draft-summary','draft-period','page-summary'].forEach(id => $(id).textContent = '');
    ['map-warnings','import-warnings'].forEach(id => {
      $(id).hidden = true;
      $(id).querySelector('ul').replaceChildren();
    });
    $('show-roster').disabled = true;
    $('allow-duplicates').checked = false;
    $('duplicate-confirm').hidden = true;
    $('date-settings').open = $('date-preview').open = false;
    setError();
    setGenerationStatus();
    setBusy(false);
    setStage('file',focus);
  }
  const options = () => ({
    date1904,
    baseMonth:$('base-month').value || undefined,
    dateOrder:$('date-order').value || undefined
  });
  function fillNameColumns(suggestion, keep) {
    const input = $('name-column');
    const rowNumber = Number($('header-row').value);
    const idx = Math.min(549, Math.max(0, rowNumber - 1));
    const block = rows.slice(idx, idx + 9);
    const max = Math.max(0,...block.map(r=>r?.length||0));
    input.replaceChildren();
    appendOption(input,'',t('pickName'));
    for (let c = 0; c < max; c++) {
      if (!block.some(r => shortLabel(r?.[c]))) continue;
      appendOption(input,String(c),column(c)+' · '+(shortLabel(rows[idx]?.[c]) || t('unnamed')));
    }
    const wanted = keep !== '' && keep != null ? keep : suggestion;
    if (wanted != null && [...input.options].some(o=>o.value===String(wanted))) input.value = String(wanted);
  }
  function warnings(target, items) {
    const wrap = $(target);
    const list = wrap.querySelector('ul');
    const codes = [...new Set((items || []).map(x=>x?.code).filter(code=>typeof en[code]==='string'))];
    list.replaceChildren(...codes.map(code=>newEl('li', t(code))));
    wrap.hidden = codes.length === 0;
  }
  function renderMapping() {
    if (!mapping) return;
    const dates = [...(mapping.dateColumns || [])].sort((a,b)=>a.date.localeCompare(b.date));
    const selected = $('name-column').value;
    const clash = selected !== '' && dates.some(d=>d.column === Number(selected));
    const countColumns = codes => new Set(mapping.warnings
      .filter(x=>codes.includes(x.code)).flatMap(x=>x.columns || [])).size;
    const unresolved = countColumns(['date_order_required','base_month_required']);
    const duplicates = countColumns(['duplicate_dates']);
    $('duplicate-confirm').hidden = !duplicates || !dates.length || !!unresolved;
    $('map-summary').textContent = [
      dates.length ? t('dateFound')(dates.length, dayLabel(dates[0].date), dayLabel(dates.at(-1).date)) : t('noFound'),
      clash ? t('nameDate') : '',
      unresolved ? t('unresolvedDates')(unresolved) : '',
      duplicates ? t('duplicateCount')(duplicates) : ''
    ].filter(Boolean).join(' ');
    $('date-preview').hidden = !dates.length;
    $('date-list').replaceChildren(...dates.map(({column:c,date,label})=>newEl('li', column(c)+' · '+dayLabel(date)+(label && label!==date?' ('+shortLabel(label)+')':''))));
    warnings('map-warnings', mapping.warnings.filter(x=>selected==='' || !['ambiguous_name','name_not_found'].includes(x.code)));
    $('show-roster').disabled = busy || !dates.length || selected === '' || clash ||
      !!unresolved || (!!duplicates && !$('allow-duplicates').checked) || !Number.isInteger(mapping.headerRow);
  }
  function detect({auto = false, keep = ''} = {}) {
    mapping = null;
    $('show-roster').disabled = true;
    $('allow-duplicates').checked = false;
    $('duplicate-confirm').hidden = true;
    if (!rows.length) return;
    try {
      const n = Number($('header-row').value);
      if (!auto && (!Number.isInteger(n) || n < 1 || n > rows.length)) {
        $('map-summary').textContent = t('invalid_header');
        $('date-preview').hidden = true;
        warnings('map-warnings', []);
        return;
      }
      const result = E.detect(rows, auto ? options() : {...options(), headerRow:n-1});
      mapping = {...result,warnings:result.warnings || []};
      if (auto) $('header-row').value = Number.isInteger(result.headerRow) ? result.headerRow + 1 : 1;
      fillNameColumns(result.nameColumn, keep);
      renderMapping();
      if (mapping.warnings.some(x=>x.code==='base_month_required'||x.code==='date_order_required')) $('date-settings').open = true;
    } catch (e) { setError(e?.code || 'unexpected'); }
  }
  async function readSheet(name, ticket) {
    // Clear the previous mapping before awaiting, so a rejected sheet cannot show stale data.
    rows = [];
    mapping = roster = draft = null;
    date1904 = false;
    $('header-row').value = '';
    $('name-column').replaceChildren();
    $('map-summary').textContent = '';
    $('date-preview').hidden = true;
    $('duplicate-confirm').hidden = true;
    warnings('map-warnings', []);
    setError();
    setBusy(true);
    try {
      const result = await task({type:'sheet',name});
      if (ticket !== epoch) return;
      rows = result.rows;
      date1904 = result.date1904;
      $('header-row').max = rows.length;
      setBusy(false);
      detect({auto:true});
    } catch (e) {
      if (ticket === epoch) { setBusy(false); setError(e?.code || 'workbook'); }
    }
  }
  function sampleRows() {
    const names = lang === 'hi'
      ? ['आशा वर्मा','करीम अंसारी','मीरा जोशी','रवि राव','लीना पटेल','समीर दास','निशा सिंह','अरुण शाह']
      : ['Asha Varma','Karim Ansari','Meera Joshi','Ravi Rao','Leena Patel','Sameer Das','Nisha Singh','Arun Shah'];
    const date = d => '2026-12-' + String(d).padStart(2,'0');
    return [
      [lang === 'hi' ? 'काल्पनिक रोस्टर · दिसंबर 2026' : 'Fictional roster · December 2026'],
      ['Department','Employee name','Employee ID',...Array.from({length:31},(_,i)=>date(i+1))],
      ...names.map((n,i)=>['Packing',n,'S'+(i+1),...Array.from({length:31},(_,d)=>{
        if (d===15 && i===4) return 'L';
        const weekday = (d + i) % 7;
        if (weekday === 1) return 'O';
        // Seven workers have a visible weekly rotation. One deliberately has
        // irregular history, showing that uncertain assignments stay blank.
        const phase = i===names.length-1 ? (d+i)%3 : (i+Math.floor(weekday/3))%3;
        return ['A','B','C'][phase];
      })])
    ];
  }

  function shiftClass(s) {
    const key = s.toUpperCase().trim();
    if (!key || key === '—') return 'empty';
    if (['A','D','DAY','M','MORNING'].includes(key)) return 'day';
    if (['B','E','EVENING','S','SWING'].includes(key)) return 'evening';
    if (['C','N','NIGHT'].includes(key)) return 'night';
    if (['G','GENERAL'].includes(key)) return 'general';
    if (['O','OFF','WO','W/O','WEEKLY OFF','REST','R'].includes(key)) return 'off';
    if (['L','LEAVE','PL','SL','CL','EL','C-OFF','C/O','CO','A/L','AB','ABS','ABSENT','PH','HOL'].includes(key)) return 'leave';
    return 'other';
  }
  function renderRoster({preserveScroll = false} = {}) {
    if (!roster) return;
    const active = draftActive ? draft : roster;
    if (!active) return;
    const grid = $('roster-grid');
    const left = preserveScroll ? grid.scrollLeft : 0;
    const top = preserveScroll ? grid.scrollTop : 0;
    const title = t(draftActive ? 'draft' : 'imported');
    $('result-title').textContent = title;
    $('make-draft').hidden = draftActive;
    $('show-imported').hidden = !draftActive;
    $('edit-map').hidden = draftActive;
    $('month-filter').hidden = draftActive;
    $('draft-note').hidden = !draftActive;
    const selected = draftActive ? draft.month || draft.latestMonth : month || roster.latestMonth;
    const indices = active.dates.flatMap((date,i)=>date.startsWith(selected+'-')?[i]:[]);
    const dates = indices.map(i=>active.dates[i]);
    if (!draftActive) {
      $('month-picker').replaceChildren();
      [...new Set(roster.dates.map(d=>d.slice(0,7)))].sort().reverse().forEach(value => appendOption($('month-picker'),value,monthLabel(value)));
      $('month-picker').value = selected;
    }
    let target = draftActive ? draft.month : '';
    if (!draftActive) {
      try { target = E.nextMonth(selected); } catch {}
    }
    $('draft-period').textContent = target
      ? t('draftPeriod')(monthLabel(draftActive ? draft.sourceMonth : selected),monthLabel(target)) : t('invalid_month');
    $('make-draft').disabled = !target;
    $('grid-summary').textContent = t('importedInfo')(active.employees.length, dates.length, monthLabel(selected));
    warnings('import-warnings', active.warnings);
    if (draftActive) {
      const summary = draft.summary || {};
      $('draft-summary').textContent = t('draftInfo')(summary.generated ?? 0, summary.blank ?? 0, summary.weeklyOff ?? 0);
    } else $('draft-summary').textContent = '';
    const start = PAGE_SIZE * page;
    const end = Math.min(start + PAGE_SIZE, active.employees.length);
    const table = newEl('table');
    table.className = 'roster';
    table.append(newEl('caption', title + ' · ' + monthLabel(selected)));
    const head = table.createTHead().insertRow();
    const employee = newEl('th',t('name'));
    employee.scope = 'col';
    head.append(employee);
    dates.forEach(date=>{
      const cell = newEl('th', when(date,{day:'numeric'}));
      cell.scope = 'col';
      cell.setAttribute('aria-label',dayLabel(date));
      cell.append(newEl('small',when(date,{weekday:'short'})));
      head.append(cell);
    });
    const body = table.createTBody();
    active.employees.slice(start,end).forEach(person=>{
      const line = body.insertRow();
      const name = newEl('th', String(person.name || '').slice(0,160));
      name.scope = 'row';
      line.append(name);
      indices.forEach(i=>{
        const value = String(person.shifts[i] ?? '').trim().slice(0,40);
        const cell = line.insertCell();
        cell.textContent = value || '—';
        cell.dataset.shift = shiftClass(value);
        if (!value) cell.setAttribute('aria-label',lang==='hi'?'खाली शिफ्ट':'Unassigned shift');
      });
    });
    grid.replaceChildren(table);
    grid.scrollLeft = left;
    grid.scrollTop = top;
    $('roster-pager').hidden = active.employees.length <= PAGE_SIZE;
    $('prev-page').disabled = page === 0;
    $('next-page').disabled = end >= active.employees.length;
    $('page-summary').textContent = t('pageInfo')(start+1,end,active.employees.length);
  }

  $('roster-file').addEventListener('change', async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    // Read the File object once, then clear the native picker on a reset.
    reset(false);
    if (!/\.(xlsx|xls)$/i.test(file.name)) { setError('badFormat'); return; }
    if (!file.size || file.size > 5*1024*1024) { setError('size'); return; }
    const ticket = epoch;
    setBusy(true);
    try {
      const bytes = await file.arrayBuffer();
      if (ticket !== epoch) return;
      const result = await task({type:'open',bytes},[bytes]);
      if (ticket !== epoch) return;
      result.names.forEach(name => appendOption($('roster-sheet'),name,shortLabel(name)));
      setStage('mapping');
      await readSheet($('roster-sheet').value,ticket);
    } catch (e) {
      if (ticket === epoch) { killWorker(); setBusy(false); setError(e?.code || 'workbook'); }
    }
  });
  $('roster-sample').addEventListener('click',()=>{
    reset(false);
    sampleActive = true;
    rows = sampleRows();
    $('header-row').max = rows.length;
    appendOption($('roster-sheet'),'sample',t('sampleSheet'));
    setStage('mapping');
    detect({auto:true});
  });
  $('roster-sheet').addEventListener('change',()=>{
    if (!worker || sampleActive) return;
    $('base-month').value = $('date-order').value = '';
    readSheet($('roster-sheet').value,epoch);
  });
  $('header-row').addEventListener('change',()=>{setError();detect();});
  ['base-month','date-order'].forEach(id=>$(id).addEventListener('change',()=>{
    setError();
    detect({keep:$('name-column').value});
  }));
  $('name-column').addEventListener('change',()=>{setError();renderMapping();});
  $('allow-duplicates').addEventListener('change',renderMapping);
  $('show-roster').addEventListener('click',()=>{
    if (!mapping || $('show-roster').disabled) return;
    setError();
    setGenerationStatus();
    try {
      roster = E.importRoster(rows, {...options(), headerRow:mapping.headerRow, nameColumn:Number($('name-column').value), dateColumns:mapping.dateColumns});
      draft = null;
      draftActive = false;
      page = 0;
      month = roster.latestMonth;
      setStage('result',false);
      renderRoster();
      $('result-title').focus();
    } catch(e) { setError(e?.code || 'unexpected'); }
  });
  $('make-draft').addEventListener('click',()=>{
    if (!roster || $('make-draft').disabled) return;
    setGenerationStatus();
    try {
      const result = E.generateNext(roster,month);
      if (!result.summary.generated) {
        setGenerationStatus('draftNoAssignments');
        return;
      }
      draft = result;
      draftActive = true;
      page = 0;
      renderRoster();
      $('result-title').focus();
    } catch (e) { setGenerationStatus(e?.code || 'invalid_roster'); }
  });
  $('show-imported').addEventListener('click',()=>{
    draftActive = false;
    page = 0;
    setError();
    setGenerationStatus();
    renderRoster();
    $('result-title').focus();
  });
  $('edit-map').addEventListener('click',()=>{setError();setStage('mapping');});
  $('month-picker').addEventListener('change',()=>{month=$('month-picker').value; page=0; setGenerationStatus(); renderRoster();});
  $('prev-page').addEventListener('click',()=>{if (page) {page--; renderRoster();}});
  $('next-page').addEventListener('click',()=>{page++;renderRoster();});
  ['reset-mapping','reset-result'].forEach(id=>$(id).addEventListener('click',()=>reset()));
  function translate() {
    document.documentElement.lang = lang;
    document.title = lang === 'hi' ? hiTitle : enTitle;
    $('language').textContent = lang === 'hi' ? 'English' : 'हिन्दी';
    $('language').setAttribute('aria-label',lang === 'hi' ? 'अंग्रेज़ी चुनें' : 'Switch to Hindi');
    $('steps').setAttribute('aria-label',lang==='hi'?'डेमो के चरण':'Demo steps');
    by('[data-text]', el=>{el.textContent=t(el.dataset.text);});
    if (sampleActive && $('roster-sheet').options.length) $('roster-sheet').options[0].textContent = t('sampleSheet');
    if ($('name-column').options.length) $('name-column').options[0].textContent = t('pickName');
    setError(errorCode);
    setGenerationStatus(generationCode);
    setBusy(busy);
    if (stage === 'mapping') {
      if (!mapping && !busy && rows.length) $('map-summary').textContent = t('invalid_header');
      else renderMapping();
    }
    if (stage === 'result') renderRoster({preserveScroll:true});
  }
  $('language').addEventListener('click',()=>{
    lang = lang === 'hi' ? 'en' : 'hi';
    translate();
  });
  window.addEventListener('pagehide',()=>reset(false));
  if (!E) { setError('unexpected'); $('roster-file').disabled = $('roster-sample').disabled = true; }
  else translate();
})();
