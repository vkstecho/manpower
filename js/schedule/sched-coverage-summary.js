/* A read-only view of the saved schedule and configured machine minima. */
(function (global) {
  'use strict';

  const t = (hi, en) => typeof L === 'function' ? L(hi, en) : en;
  const norm = value => String(value ?? '').trim().toLowerCase();
  const isDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value);
  const hasSession = () => {
    const user = global._fbAuth?.currentUser;
    if (typeof SESSION === 'undefined' || !user?.uid || user.isAnonymous || SESSION.authUid !== user.uid) return false;
    if (isAdmin()) return !!SESSION.viewCompanyId && String(SESSION.viewCompanyId).toUpperCase() !== 'ALL';
    return isMgr() && !!SESSION.rosterLinked && !(typeof isPendingMember === 'function' && isPendingMember());
  };
  const scopeKey = () => hasSession() ? [SESSION.authUid, SESSION.role, SESSION.viewCompanyId || SESSION.companyId].join('|') : '';
  const knownNonWork = /^(?:O|OFF|WO|W\/OFF|WEEKLYOFF|W|L|LV|LEAVE|CL|SL|EL|CO|C\/O|C-OFF|COFF|COMPOFF|COMP|AB|ABS|ABSENT|HLF|HALF|½|1\/2|H|HOLIDAY|OD|GP|GATEPASS|REST)$/i;

  function getRows(date) {
    if (!isDate(date) || !hasSession()) return [];
    const cfg = getShiftConfigSync();
    const codes = getActiveWorkShifts();
    const codeSet = new Set(codes.map(shift => String(shift.code).toUpperCase()));
    const groups = new Map();

    // Deliberately use the entire authorized roster for counts, not the
    // currently filtered grid. A department filter must not turn otherwise
    // valid coverage on a shared machine into a shortage.
    for (const emp of getEmps()) {
      if (!emp?.id) continue;
      const machine = getEmpMachine(emp);
      const key = norm(machine);
      if (!key || ['all', '-', '—', 'n/a', 'na', 'सभी'].includes(key)) continue;
      if (!groups.has(key)) groups.set(key, { machine, employees: new Map() });
      groups.get(key).employees.set(String(emp.id), emp);
    }

    const rows = [];
    for (const { machine, employees } of groups.values()) {
      const minimums = codes.map(shift => ({
        code: String(shift.code).toUpperCase(),
        label: shift.label || shift.code,
        required: machineShiftMinimum(cfg, machine, shift.code)
      })).filter(item => Number.isFinite(item.required) && item.required > 0);
      if (!minimums.length) continue;

      const counts = new Map();
      let unfilled = 0;
      let known = 0;
      for (const emp of employees.values()) {
        // Match the confirmed-shift tallies below the roster; unsaved edits
        // are not part of the saved coverage result.
        const value = String(getShift(emp, date) || '').trim();
        const work = parseShiftWorkCodes(value, codeSet);
        if (work.length || knownNonWork.test(value.replace(/\s+/g, ''))) known++;
        else unfilled++;
        for (const code of work) counts.set(code, (counts.get(code) || 0) + 1);
      }
      for (const item of minimums) {
        const assigned = counts.get(item.code) || 0;
        const gap = Math.max(0, item.required - assigned);
        rows.push({
          machine, ...item, unfilled,
          assigned: known ? assigned : null,
          gap: known ? gap : null,
          status: !known ? 'unplanned' : !gap ? 'met' : unfilled ? 'partial' : 'short'
        });
      }
    }
    return rows.sort((a, b) => a.machine.localeCompare(b.machine) || a.code.localeCompare(b.code));
  }

  function el(tag, id, text) {
    const node = document.createElement(tag);
    if (id) node.id = id;
    if (text != null) node.textContent = text;
    return node;
  }

  let selection = null;
  let lastScope = '';
  let visibleDates = [];
  let currentView = '';
  let selectedFilters = [];

  function ensurePanel() {
    const schedule = document.getElementById('tab-schedule');
    const grid = schedule?.querySelector('#schedWrap');
    if (!grid) return null;
    let panel = schedule.querySelector('#schedCoverageSummary');
    if (panel) return panel;

    panel = el('details', 'schedCoverageSummary');
    panel.className = 'mp-sched-coverage';
    panel.hidden = true;
    const summary = el('summary', 'schedCoverageLabel');
    const status = el('span', 'schedCoverageStatus');
    const body = el('div', 'schedCoverageBody');
    const label = el('label', 'schedCoverageDateLabel');
    const select = el('select', 'schedCoverageDate');
    label.htmlFor = select.id;
    const dateBar = el('div', 'schedCoverageDateBar');
    dateBar.append(label, select);
    const note = el('p', 'schedCoverageNote');
    const list = el('ul', 'schedCoverageRows');
    list.setAttribute('aria-label', t('मशीन और शिफ्ट की स्टाफिंग', 'Machine and shift staffing'));
    summary.append(el('span', 'schedCoverageTitle'), status);
    body.append(dateBar, note, list);
    panel.append(summary, body);
    grid.before(panel);
    select.addEventListener('change', () => {
      const date = select.value;
      if (!visibleDates.includes(date)) return;
      selection = date;
      showPanel(panel);
    });
    return panel;
  }

  function showPanel(panel) {
    panel.hidden = !hasSession() || !selection;
    if (panel.hidden) return;
    const machines = new Set([currentView, ...selectedFilters]
      .filter(value => value.startsWith('MC:')).map(value => norm(value.slice(3))));
    const rows = getRows(selection).filter(row => !machines.size || machines.has(norm(row.machine)));
    const counts = {
      short: rows.filter(row => row.status === 'short').length,
      review: rows.filter(row => row.status === 'unplanned' || row.status === 'partial').length
    };
    const title = panel.querySelector('#schedCoverageTitle');
    const note = panel.querySelector('#schedCoverageNote');
    const status = panel.querySelector('#schedCoverageStatus');
    const list = panel.querySelector('#schedCoverageRows');
    title.textContent = t('मशीन कवरेज', 'Machine coverage');
    panel.querySelector('#schedCoverageDateLabel').textContent = t('तारीख', 'Date');
    list.setAttribute('aria-label', t('मशीन और शिफ्ट की स्टाफिंग', 'Machine and shift staffing'));
    const issues = [];
    if (counts.short) issues.push(t('कम स्टाफ वाली शिफ्ट: ', 'Short shifts: ') + counts.short);
    if (counts.review) issues.push(t('समीक्षा आवश्यक: ', 'Needs review: ') + counts.review);
    status.textContent = !rows.length ? t('कोई न्यूनतम तय नहीं', 'No minimums set') :
      issues.length ? issues.join(' · ') : t('तय न्यूनतम पूरे हैं', 'Set minimums met');
    status.dataset.status = counts.short ? 'short' : counts.review ? 'partial' : '';

    note.textContent = !rows.length
      ? t('इस दृश्य में रोस्टर की मशीनों के लिए कोई न्यूनतम तय नहीं है।',
          'No minimum is configured for roster machines in this view.')
      : t('सहेजा गया रोस्टर · शिफ्ट में तय लोग / आवश्यक न्यूनतम। न भरे गए सेल शून्य नहीं माने गए हैं।',
          'Saved roster · assigned / required minimum. Unfilled cells are not treated as confirmed zero staffing.');
    list.replaceChildren(...rows.map(row => {
      const line = el('li');
      line.dataset.status = row.status;
      const who = el('span');
      who.append(el('strong', null, row.machine), el('small', null, row.label));
      const ratio = el('strong', null, (row.assigned ?? '—') + ' / ' + row.required);
      ratio.setAttribute('aria-label', (row.assigned == null ? t('तय नहीं', 'Not confirmed') : String(row.assigned)) +
        ' ' + t('तय लोग', 'assigned') + ', ' + row.required + ' ' + t('आवश्यक', 'required'));
      const badge = el('span', null, row.status === 'short' ? t('कमी: ', 'Short by ') + row.gap :
        row.status === 'partial' ? t('खाली सेल जाँचें', 'Review unfilled cells') :
        row.status === 'unplanned' ? t('शिफ्ट तय नहीं', 'No confirmed shifts') : t('न्यूनतम पूरा', 'Minimum met'));
      badge.className = 'mp-sched-coverage-state';
      line.append(who, ratio, badge);
      return line;
    }));
  }

  function render(dates, scheduleScope, filters) {
    const panel = ensurePanel();
    if (!panel) return;
    if (!hasSession()) {
      selection = null;
      lastScope = '';
      panel.hidden = true;
      panel.open = false;
      panel.querySelector('#schedCoverageRows').replaceChildren();
      return;
    }
    const nextScope = scopeKey();
    if (nextScope !== lastScope) { selection = null; panel.open = false; }
    lastScope = nextScope;
    visibleDates = Array.isArray(dates) ? dates.filter(isDate) : [];
    currentView = String(scheduleScope || '');
    selectedFilters = Array.isArray(filters) ? filters.map(String) : [];
    const today = typeof TODAY_STR === 'string' ? TODAY_STR : '';
    if (!visibleDates.includes(selection)) selection = visibleDates.includes(today) ? today : visibleDates[0];
    const select = panel.querySelector('#schedCoverageDate');
    const formatter = new Intl.DateTimeFormat(typeof mpLocale === 'function' ? mpLocale() : 'en-IN',
      { day: 'numeric', month: 'short', year: 'numeric' });
    const values = visibleDates.map(value => [value, formatter.format(new Date(value + 'T12:00:00'))]);
    if (JSON.stringify(values) !== select._mpDateOptions) {
      select._mpDateOptions = JSON.stringify(values);
      select.replaceChildren(...values.map(([value, label]) => new Option(label, value)));
    }
    select.value = selection || '';
    showPanel(panel);
  }

  document.addEventListener('mp-firebase-auth', () => {
    if (hasSession()) return;
    const panel = document.getElementById('schedCoverageSummary');
    if (panel) render([]);
  });

  global.MPScheduleCoverage = Object.freeze({ getRows, render });
})(window);
