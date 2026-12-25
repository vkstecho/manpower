/**
 * Man Power v6.0 — Work-time legend + mobile-primary identity helpers
 *
 * 1) Mobile is the durable person key for schedule continuity across companies.
 *    EmpId / company can change; phone stays. Meta stored under scheduleMeta by phone.
 * 2) Optional time segments on a day (e.g. 09:00–12:00 + 14:00–18:00 → 7h).
 *    When only a shift code is set, hours come from legend start/end.
 * 3) Manager enables time legend from Shift & Min Staff settings (timeLegendEnabled).
 */
(function (global) {
  'use strict';

  var META_PATH = 'scheduleMeta';
  var STATUS_CODES = {
    O: 1, L: 1, 'C/O': 1, CO: 1, H: 1, HLF: 1, Ab: 1, AB: 1, OD: 1, GP: 1, '½': 1
  };

  function _L(hi, en) {
    try {
      if (typeof L === 'function') return L(hi, en);
    } catch (e) {}
    return en || hi;
  }

  function normPhone(p) {
    var d = String(p || '').replace(/\D/g, '');
    if (d.length >= 10) return d.slice(-10);
    return d || '';
  }

  function empPhone(emp) {
    if (!emp) return '';
    return normPhone(emp.phone || emp.mobile || emp.phoneNumber || '');
  }

  function empById(empId) {
    try {
      var list = typeof getEmps === 'function' ? getEmps() : (global._cache && global._cache.employees) || [];
      return (list || []).find(function (e) {
        return e && (String(e.id) === String(empId) || String(e.empId) === String(empId));
      }) || null;
    } catch (e) {
      return null;
    }
  }

  function monthKeyFromDate(dateStr) {
    var d = String(dateStr || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
    return d.slice(0, 4) + '_' + d.slice(5, 7);
  }

  function dayIdxFromDate(dateStr) {
    var d = String(dateStr || '').slice(0, 10);
    var n = parseInt(d.slice(8, 10), 10);
    return isNaN(n) ? -1 : n - 1;
  }

  function parseHHMM(t) {
    if (t == null || t === '') return null;
    var s = String(t).trim();
    if (/^\d{3,4}$/.test(s)) {
      s = s.padStart(4, '0');
      s = s.slice(0, 2) + ':' + s.slice(2);
    }
    var m = s.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
    if (!m) return null;
    return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
  }

  function formatHHMM(mins) {
    if (mins == null || isNaN(mins)) return '';
    var h = Math.floor(((mins % 1440) + 1440) % 1440 / 60);
    var m = ((mins % 1440) + 1440) % 1440 % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }

  /** Minutes between from-to; overnight supported (end < start → +24h). */
  function segmentMinutes(from, to) {
    var a = parseHHMM(from);
    var b = parseHHMM(to);
    if (a == null || b == null) return 0;
    var diff = b - a;
    if (diff <= 0) diff += 24 * 60;
    return diff;
  }

  function segmentsHours(segments) {
    if (!Array.isArray(segments) || !segments.length) return 0;
    var total = 0;
    segments.forEach(function (seg) {
      if (!seg) return;
      total += segmentMinutes(seg.from || seg.start, seg.to || seg.end);
    });
    return Math.round((total / 60) * 100) / 100;
  }

  function legendHoursForCode(code) {
    try {
      var c0 = String(code || '').trim();
      var mh = c0.match(/^T[:\-_]?(\d+(?:\.\d+)?)$/i) || c0.match(/^(\d+(?:\.\d+)?)H$/i);
      if (mh) return parseFloat(mh[1]) || 0;
    } catch (e) {}
    if (!code) return 0;
    var raw = String(code).trim();
    if (raw.indexOf('+') >= 0) {
      return raw.split('+').reduce(function (sum, part) {
        return sum + legendHoursForCode(part.trim());
      }, 0);
    }
    var up = raw.toUpperCase();
    if (STATUS_CODES[raw] || STATUS_CODES[up]) {
      if (up === 'HLF' || raw === '½') return 4;
      return 0;
    }
    try {
      var cfg = typeof getShiftConfigSync === 'function' ? getShiftConfigSync() : null;
      var list = (cfg && cfg.shifts) || [];
      for (var i = 0; i < list.length; i++) {
        var s = list[i];
        if (!s || !s.code) continue;
        if (String(s.code).toUpperCase() === up) {
          if (typeof mpIsWorkingLegend==='function' && !mpIsWorkingLegend(s)) return 0;
          if (s.start && s.end) return Math.round((segmentMinutes(s.start, s.end) / 60) * 100) / 100;
          break;
        }
      }
    } catch (e) {}
    // Defaults
    if (up === 'D' || up === 'N' || up === 'G') return 12;
    if (up === 'A' || up === 'B' || up === 'C') return 8;
    return 0;
  }

  function isTimeLegendEnabled() {
    try {
      var cfg = typeof getShiftConfigSync === 'function' ? getShiftConfigSync() : null;
      if (cfg && cfg.timeLegendEnabled === true) return true;
      if (cfg && cfg.timeLegendEnabled === false) return false;
    } catch (e) {}
    return false;
  }

  function metaCache() {
    if (!global._cache) global._cache = {};
    if (!global._cache.scheduleMeta) global._cache.scheduleMeta = {};
    return global._cache.scheduleMeta;
  }

  function getDayMeta(empId, dateStr) {
    var mk=monthKeyFromDate(dateStr);
    var di=dayIdxFromDate(dateStr);
    if(!mk || di<0) return null;
    var committed=global._cache?.shiftCellMeta?.[empId+'_'+dateStr];
    if (committed?.segments || typeof committed?.hours==='number') return committed;
    return metaCache()[mk]?.[empId]?.[di] || null;
  }

  function setDayMetaLocal(empId, dateStr, meta) {
    const mk=monthKeyFromDate(dateStr), di=dayIdxFromDate(dateStr);
    if (!mk || di<0) return;
    const store=metaCache();
    store[mk] ||= {};
    store[mk][empId] ||= {};
    store[mk][empId][di]=meta;
  }

  const monthLoads=new Map();
  let monthGeneration=0;
  async function loadMonthMeta(mk,visibleIds) {
    if (!mk || typeof global._fbCall!=='function') return;
    const uid=global._fbAuth?.currentUser?.uid;
    if (!uid) return;
    const own=SESSION.empObjId;
    const generation=monthGeneration;
    const ids=[...new Set([own,...(visibleIds || (typeof getEmps==='function'?getEmps():[]).map(row=>row.id))].filter(Boolean))].sort();
    if (!ids.length) return;
    const key=JSON.stringify([uid,mk,ids]);
    const active=monthLoads.get(key);
    if (active && Date.now()-active.started<45_000) return active.promise;
    const promise=(async()=>{
      const values={};
      for (let i=0;i<ids.length;i+=48) {
        const batches=[ids.slice(i,i+24),ids.slice(i+24,i+48)].filter(batch=>batch.length);
        const replies=await Promise.all(batches.map(employeeIds=>global._fbCall('getScheduleMonthMeta',{month:mk,employeeIds})));
        for (const reply of replies) Object.assign(values,reply?.rows);
      }
      if(generation===monthGeneration && uid===global._fbAuth?.currentUser?.uid && uid===SESSION.authUid) {
        const store=metaCache();
        store[mk] ||= {};
        ids.forEach(id=>delete store[mk][id]);
        Object.assign(store[mk],values);
      }
    })().catch(error=>{
      monthLoads.delete(key);
      if (uid===SESSION.authUid && typeof toast==='function' && String(error?.code)!=='functions/unauthenticated')
        toast(_L('पुराने कार्य-घंटे लोड नहीं हुए।','Historical work hours could not be loaded.'));
    });
    monthLoads.set(key,{started:Date.now(),promise});
    for (const [name,cached] of monthLoads) if(Date.now()-cached.started>45_000) monthLoads.delete(name);
    return promise;
  }
  function clearMonthMeta() {
    monthGeneration++;
    monthLoads.clear();
    if(global._cache) delete global._cache.scheduleMeta;
  }
  document.addEventListener('mp-firebase-auth',clearMonthMeta);
  document.addEventListener('mp-firebase-revoked',clearMonthMeta);

  function computeDayHours(empId, dateStr, shiftCode) {
    var meta = getDayMeta(empId, dateStr);
    if (meta && Array.isArray(meta.segments) && meta.segments.length) {
      return segmentsHours(meta.segments);
    }
    if (meta && typeof meta.hours === 'number' && !isNaN(meta.hours)) return meta.hours;
    return legendHoursForCode(shiftCode || '');
  }

  function sumMonthHours(empId, monthKey, dayShifts) {
    // dayShifts: array index 0 = day 1
    var total = 0;
    var arr = dayShifts || [];
    for (var i = 0; i < arr.length; i++) {
      var code = arr[i];
      if (!code) continue;
      var y = monthKey.slice(0, 4);
      var m = monthKey.slice(5);
      var ds = y + '-' + m + '-' + String(i + 1).padStart(2, '0');
      total += computeDayHours(empId, ds, code);
    }
    return Math.round(total * 100) / 100;
  }

  /** Identity chip for schedule month row: Company + Emp Code (history-aware). */
  function identityChipHtml(emp) {
    if (!emp) return '';
    var company = emp.company || emp.companyName || emp.companyId || '';
    var code = emp.empId || emp.empCode || emp.code || '';
    var phone = empPhone(emp);
    var bits = [];
    if (company) bits.push('Company-' + String(company));
    if (code) bits.push('Emp Code-' + String(code));
    if (!bits.length && phone) bits.push('📱' + phone);
    if (!bits.length) return '';
    return (
      '<span class="mp-id-chip" title="' +
      (phone ? 'Primary ID: ' + phone : '') +
      '" style="display:inline-block;margin-left:6px;padding:2px 8px;border-radius:999px;background:rgba(56,189,248,.12);border:1px solid rgba(56,189,248,.35);color:#38bdf8;font-size:10px;font-weight:700;white-space:nowrap;max-width:220px;overflow:hidden;text-overflow:ellipsis;vertical-align:middle">' +
      bits.join(', ') +
      '</span>'
    );
  }

  function monthRowAnnotation(emp, monthKey) {
    // Prefer live emp fields; could later merge historical meta from scheduleMeta
    var company = emp && (emp.company || emp.companyName || emp.companyId) || '';
    var code = emp && (emp.empId || emp.empCode || emp.code) || '';
    var label = '';
    try {
      var parts = String(monthKey || '').split('_');
      if (parts.length === 2) {
        var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        var mi = parseInt(parts[1], 10) - 1;
        label = (months[mi] || parts[1]) + '-' + parts[0];
      }
    } catch (e) {}
    var extra = [];
    if (company) extra.push('Company-' + company);
    if (code) extra.push('Emp Code-' + code);
    if (!extra.length) return label || monthKey || '';
    return (label || monthKey || '') + (extra.length ? ', ' + extra.join(', ') : '');
  }

  /** Build time-segment UI HTML for shift edit modal. */
  function timeSegmentsFormHtml(existingMeta) {
    var segs = (existingMeta && existingMeta.segments) || [{ from: '', to: '' }];
    if (!segs.length) segs = [{ from: '', to: '' }];
    var rows = segs
      .map(function (s, i) {
        return (
          '<div class="mp-time-seg" data-i="' +
          i +
          '" style="display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap">' +
          '<input type="text" inputmode="numeric" class="mp-time-from" placeholder="HHMM" aria-label="' + _L('शुरू समय', 'Start time') + '" maxlength="5" value="' +
          esc(s.from || s.start || '') +
          '" style="width:72px;padding:10px 8px;border-radius:8px;border:1px solid var(--border2);background:var(--card);color:var(--text);font-weight:800;text-align:center">' +
          '<span style="color:#94a3b8;font-weight:700">→</span>' +
          '<input type="text" inputmode="numeric" class="mp-time-to" placeholder="HHMM" aria-label="' + _L('समाप्ति समय', 'End time') + '" maxlength="5" value="' +
          esc(s.to || s.end || '') +
          '" style="width:72px;padding:10px 8px;border-radius:8px;border:1px solid var(--border2);background:var(--card);color:var(--text);font-weight:800;text-align:center">' +
          (i > 0
            ? '<button type="button" class="mp-time-del" style="padding:6px 10px;border-radius:8px;border:1px solid #ef4444;background:transparent;color:#ef4444;font-weight:700;cursor:pointer">✕</button>'
            : '') +
          '</div>'
        );
      })
      .join('');
    return (
      '<div id="mpTimeLegendBox" style="margin-top:12px;padding:12px;border-radius:12px;border:1.5px dashed rgba(249,115,22,.45);background:rgba(249,115,22,.06)">' +
      '<div style="font-size:12px;font-weight:800;color:#f97316;margin-bottom:6px">⏱️ ' +
      _L('कार्य समय (24-घंटे)', 'Work time (24-hour clock)') +
      '</div>' +
      '<div style="font-size:11px;color:#64748b;margin-bottom:8px;line-height:1.4">' +
      _L(
        'दोनों समय दर्ज करें। 09:00–04:00 (अगले दिन) = 19 घंटे। अलग समय जोड़ सकते हैं। खाली छोड़ें तो शिफ्ट लेजेंड समय लगेगा।',
        'Enter both times (HHMM or HH:MM). 09:00–04:00 the next day = 19 hrs. Add ranges for breaks. Leave both fields empty to use legend shift times.'
      ) +
      '</div>' +
      '<div id="mpTimeSegList">' +
      rows +
      '</div>' +
      '<button type="button" id="mpTimeAddSeg" style="margin-top:4px;padding:8px 12px;border-radius:10px;border:none;background:#f97316;color:#fff;font-weight:800;cursor:pointer;font-size:12px">+ ' +
      _L('समय जोड़ें', 'Add time range') +
      '</button>' +
      '<div id="mpTimeHoursPreview" role="status" aria-live="polite" style="margin-top:8px;font-size:12px;font-weight:800;color:#22c55e"></div>' +
      '</div>'
    );
  }

  function _normTimeInput(t) {
    if (t == null) return '';
    var s = String(t).trim().replace(/\./g, ':');
    if (/^\d{3,4}$/.test(s)) {
      s = s.padStart(4, '0');
      s = s.slice(0, 2) + ':' + s.slice(2);
    }
    if (typeof formatHHMM === 'function' && typeof parseHHMM === 'function') {
      var m = parseHHMM(s);
      if (m != null) return formatHHMM(m);
    }
    if (/^([01]?\d|2[0-3]):[0-5]\d$/.test(s)) {
      var p = s.split(':');
      return String(p[0]).padStart(2, '0') + ':' + p[1];
    }
    return s;
  }

  // Empty rows may use the configured legend, but a partially entered row
  // must never silently disappear from the preview or saved work hours.
  function inspectTimeSegments() {
    var box = document.getElementById('mpTimeSegList') || document.getElementById('mpTimeLegendBox');
    var result = {segments: [], invalid: [], overnight: false};
    if (!box) return result;
    box.querySelectorAll('.mp-time-seg').forEach(function (row) {
      var fromInput = row.querySelector('.mp-time-from');
      var toInput = row.querySelector('.mp-time-to');
      var from = _normTimeInput(fromInput.value);
      var to = _normTimeInput(toInput.value);
      var a = parseHHMM(from), b = parseHHMM(to);
      var nonempty = Boolean(from || to);
      [[fromInput, a], [toInput, b]].forEach(function (pair) {
        if (nonempty && pair[1] == null) {
          pair[0].setAttribute('aria-invalid', 'true');
          result.invalid.push(pair[0]);
        } else pair[0].removeAttribute('aria-invalid');
      });
      if (a != null && b != null) {
        result.segments.push({from: from, to: to});
        if (b <= a) result.overnight = true;
      }
    });
    return result;
  }

  function readTimeSegmentsFromDom() {
    return inspectTimeSegments().segments;
  }

  function refreshTimePreview(result, requireRange) {
    var el = document.getElementById('mpTimeHoursPreview');
    if (!el) return;
    var invalid = result.invalid.length || (requireRange && !result.segments.length);
    el.style.color = invalid ? '#dc2626' : '#22c55e';
    if (invalid) {
      el.textContent = _L('हर समय रेंज में शुरू और समाप्ति का सही समय (00:00–23:59) दर्ज करें।', 'Enter valid start and end times (00:00–23:59) in each range.');
    } else if (result.segments.length) {
      el.textContent = _L('कुल कार्य घंटे: ', 'Total worked hours: ') + segmentsHours(result.segments) + ' HR' +
        (result.overnight ? _L(' · अगले दिन समाप्त', ' · ends next day') : '');
    } else el.textContent = _L('लेजेंड समय उपयोग होगा', 'Legend times will be used');
  }

  function validateTimeSegments(requireRange) {
    var result = inspectTimeSegments();
    refreshTimePreview(result, requireRange);
    if (result.invalid.length || (requireRange && !result.segments.length)) {
      var first = result.invalid[0] || document.querySelector('#mpTimeSegList .mp-time-from');
      if (first) first.focus();
      return null;
    }
    return result.segments;
  }

  function bindTimeSegmentsUi() {
    var list = document.getElementById('mpTimeSegList');
    var addBtn = document.getElementById('mpTimeAddSeg');
    function refreshPreview() { refreshTimePreview(inspectTimeSegments(), false); }
    if (addBtn) {
      addBtn.onclick = function () {
        if (!list) return;
        var div = document.createElement('div');
        div.className = 'mp-time-seg';
        div.style.cssText = 'display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap';
        div.innerHTML =
          '<input type="text" inputmode="numeric" class="mp-time-from" placeholder="HHMM" aria-label="' + _L('शुरू समय', 'Start time') + '" maxlength="5" style="width:72px;padding:10px 8px;border-radius:8px;border:1px solid var(--border2);background:var(--card);color:var(--text);font-weight:800;text-align:center">' +
          '<span style="color:#94a3b8;font-weight:700">→</span>' +
          '<input type="text" inputmode="numeric" class="mp-time-to" placeholder="HHMM" aria-label="' + _L('समाप्ति समय', 'End time') + '" maxlength="5" style="width:72px;padding:10px 8px;border-radius:8px;border:1px solid var(--border2);background:var(--card);color:var(--text);font-weight:800;text-align:center">' +
          '<button type="button" class="mp-time-del" style="padding:6px 10px;border-radius:8px;border:1px solid #ef4444;background:transparent;color:#ef4444;font-weight:700;cursor:pointer">✕</button>';
        list.appendChild(div);
        div.querySelector('.mp-time-del').onclick = function () {
          div.remove();
          refreshPreview();
        };
        div.querySelectorAll('input').forEach(function (inp) {
          inp.addEventListener('input', refreshPreview);
          inp.addEventListener('blur', refreshPreview);
        });
        refreshPreview();
      };
    }
    if (list) {
      list.querySelectorAll('.mp-time-del').forEach(function (btn) {
        btn.onclick = function () {
          var row = btn.closest('.mp-time-seg');
          if (row) row.remove();
          refreshPreview();
        };
      });
      list.querySelectorAll('input').forEach(function (inp) {
        inp.addEventListener('input', refreshPreview);
        inp.addEventListener('blur', refreshPreview);
      });
    }
    refreshPreview();
  }

  function isTimeOnlyShiftCode(code) {
    var s = String(code || '').trim();
    if (!s) return false;
    if (/^T([:\-_].*)?$/i.test(s)) return true;
    if (/^HR$/i.test(s)) return true;
    if (/^\d+(\.\d+)?H$/i.test(s)) return true;
    return false;
  }

  function detailHoursHtml(empId, dateStr, shiftCode) {
    var meta = getDayMeta(empId, dateStr);
    var hrs = computeDayHours(empId, dateStr, shiftCode);
    var lines = [];
    var isCustom = false;
    if (meta && Array.isArray(meta.segments) && meta.segments.length) {
      isCustom = true;
      meta.segments.forEach(function (s) {
        var a = s.from || s.start || '';
        var b = s.to || s.end || '';
        if (a && b) lines.push(_L('काम किया ', 'Worked ') + a + _L(' से ', ' to ') + b);
        else if (a || b) lines.push(a || b);
      });
    } else {
      try {
        var cfg = typeof getShiftConfigSync === 'function' ? getShiftConfigSync() : null;
        var up = String(shiftCode || '').toUpperCase();
        var base = up.split(/[:\-_]/)[0];
        ((cfg && cfg.shifts) || []).forEach(function (s) {
          if (!s || !s.start || !s.end) return;
          var sc = String(s.code).toUpperCase();
          if (sc === up || sc === base) {
            lines.push(s.start + _L(' से ', ' to ') + s.end + ' (' + _L('लेजेंड', 'legend') + ')');
          }
        });
      } catch (e) {}
    }
    if (!hrs && !lines.length) return '';
    var useOrange = isCustom || isTimeOnlyShiftCode(shiftCode);
    var bg = useOrange
      ? 'rgba(249,115,22,.1);border-left:3px solid #f97316'
      : 'rgba(34,197,94,.08);border-left:3px solid #22c55e';
    var col = useOrange ? '#f97316' : '#22c55e';
    return (
      '<div style="margin-top:12px;padding:12px 14px;background:' + bg + ';border-radius:0 10px 10px 0">' +
      '<div style="font-size:11px;color:' + col + ';font-weight:800;margin-bottom:6px">⏱️ ' +
      _L('कार्य समय विवरण', 'Work time details') +
      '</div>' +
      (lines.length
        ? '<div style="font-size:15px;color:var(--text);font-weight:700;line-height:1.6">' +
          lines.map(function (x) { return esc(x); }).join('<br>') +
          '</div>'
        : '<div style="font-size:13px;color:var(--muted2)">' +
          _L('समय सेगमेंट उपलब्ध नहीं', 'No time segments saved') +
          '</div>') +
      '<div style="margin-top:8px;font-size:16px;font-weight:900;color:' + col + '">' +
      hrs + ' HR</div></div>'
    );
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/"/g, '&quot;');
  }

  // Colour palette (12 presets — includes +4 beyond classic 8)
  var MP_COLOR_PRESETS = [
    '#ef4444', // red
    '#06b6d4', // cyan
    '#2563eb', // blue
    '#22c55e', // green
    '#ec4899', // magenta/pink
    '#eab308', // yellow
    '#0f172a', // black
    '#f8fafc', // white
    '#f97316', // orange (new)
    '#a855f7', // purple (new)
    '#14b8a6', // teal (new)
    '#78716c'  // stone/brown (new)
  ];

  function colorSwatchPickerHtml(current, onPickExpr) {
    var cur = current || '#334155';
    var swatches = MP_COLOR_PRESETS.map(function (c) {
      var sel = String(c).toLowerCase() === String(cur).toLowerCase();
      return (
        '<button type="button" class="mp-swatch" data-c="' +
        c +
        '" style="width:36px;height:36px;border-radius:10px;border:2px solid ' +
        (sel ? '#38bdf8' : 'rgba(148,163,184,.4)') +
        ';background:' +
        c +
        ';cursor:pointer;box-shadow:' +
        (sel ? '0 0 0 2px rgba(56,189,248,.35)' : 'none') +
        '"></button>'
      );
    }).join('');
    return (
      '<div class="mp-color-picker" style="padding:8px 0">' +
      '<div style="font-size:13px;font-weight:800;margin-bottom:8px">' +
      _L('रंग चुनें', 'Select colour') +
      '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(4,36px);gap:10px;justify-content:start;margin-bottom:10px">' +
      swatches +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
      '<label style="font-size:12px;color:#64748b">' +
      _L('कस्टम', 'Customise') +
      '</label>' +
      '<input type="color" class="mp-swatch-custom" value="' +
      cur +
      '" style="width:40px;height:32px;padding:0;border:1px solid var(--border2);border-radius:8px;background:transparent;cursor:pointer">' +
      '<span style="font-size:12px;color:#64748b">' +
      _L('चुना रंग', 'Chosen colour') +
      '</span>' +
      '<span class="mp-swatch-chosen" style="display:inline-block;width:36px;height:28px;border-radius:8px;border:1px solid var(--border2);background:' +
      cur +
      '"></span>' +
      '</div></div>'
    );
  }

  // Exports
  global.MPWorkHours = {
    normPhone: normPhone,
    empPhone: empPhone,
    parseHHMM: parseHHMM,
    formatHHMM: formatHHMM,
    segmentMinutes: segmentMinutes,
    segmentsHours: segmentsHours,
    legendHoursForCode: legendHoursForCode,
    isTimeLegendEnabled: isTimeLegendEnabled,
    getDayMeta: getDayMeta,
    setDayMetaLocal: setDayMetaLocal,
    loadMonthMeta: loadMonthMeta,
    computeDayHours: computeDayHours,
    isTimeOnlyShiftCode: isTimeOnlyShiftCode,
    sumMonthHours: sumMonthHours,
    identityChipHtml: identityChipHtml,
    getCareerHistory: getCareerHistory,
    careerHistoryHtml: careerHistoryHtml,
    monthRowAnnotation: monthRowAnnotation,
    timeSegmentsFormHtml: timeSegmentsFormHtml,
    readTimeSegmentsFromDom: readTimeSegmentsFromDom,
    bindTimeSegmentsUi: bindTimeSegmentsUi,
    detailHoursHtml: detailHoursHtml,
    MP_COLOR_PRESETS: MP_COLOR_PRESETS,
    colorSwatchPickerHtml: colorSwatchPickerHtml
  };

  // Global shortcuts used by HTML onclick / other modules

  /** If segments exactly match a configured work shift start/end, return that code; else ''. */
  function matchShiftFromSegments(segs) {
    if (!segs || !segs.length) return '';
    try {
      var cfg = typeof getShiftConfigSync === 'function' ? getShiftConfigSync() : null;
      var list = (cfg && cfg.shifts) || [];
      // Single contiguous segment required for exact match
      if (segs.length === 1) {
        var from = _normTimeInput ? _normTimeInput(segs[0].from) : segs[0].from;
        var to = _normTimeInput ? _normTimeInput(segs[0].to) : segs[0].to;
        for (var i = 0; i < list.length; i++) {
          var s = list[i];
          if (!s || s.active === false) continue;
          var code = String(s.code || '').toUpperCase();
          if (!code || code === 'O' || code === 'L' || code === 'H' || code === 'T') continue;
          var st = String(s.start || s.from || '').trim();
          var en = String(s.end || s.to || '').trim();
          if (!st || !en) continue;
          if (_normTimeInput) {
            st = _normTimeInput(st);
            en = _normTimeInput(en);
          }
          if (st === from && en === to) return code;
        }
      }
    } catch (e) {}
    return '';
  }

  global.mpMatchShiftFromSegments = matchShiftFromSegments;
  global.mpComputeDayHours = computeDayHours;
  global.mpSumMonthHours = sumMonthHours;
  global.mpIdentityChipHtml = identityChipHtml;
  global.mpCareerHistoryHtml = careerHistoryHtml;
  try{ global.mpAddCareerEntry = mpAddCareerEntry; global.mpRemoveCareerEntry = mpRemoveCareerEntry; }catch(e){}
  try{ window.mpAddCareerEntry = mpAddCareerEntry; window.mpRemoveCareerEntry = mpRemoveCareerEntry; }catch(e){}
  global.mpGetCareerHistory = getCareerHistory;
  global.mpMonthRowAnnotation = monthRowAnnotation;
  global.mpIsTimeLegendEnabled = isTimeLegendEnabled;
  global.mpDetailHoursHtml = detailHoursHtml;
  global.mpIsTimeOnlyShiftCode = isTimeOnlyShiftCode;

  global.mpLoadMonthMeta = loadMonthMeta;
  global.mpBindTimeSegmentsUi = bindTimeSegmentsUi;
  global.mpReadTimeSegmentsFromDom = readTimeSegmentsFromDom;
  global.mpValidateTimeSegments = validateTimeSegments;
  global.mpTimeSegmentsFormHtml = timeSegmentsFormHtml;
  global.MP_COLOR_PRESETS = MP_COLOR_PRESETS;


  /** After schedule renders, annotate name cells with company/emp code chip. */

  /** Career periods: company + emp code ranges (from emp.companyHistory or current).
   *  Each row tagged _source: 'history' | 'meta' | 'live' and _histIndex when from companyHistory.
   *  emp.careerHidden: string[] of "company|empCode" keys the user dismissed.
   */
  function getCareerHistory(emp) {
    if (!emp) return [];
    var hist = [];
    var hidden = {};
    try {
      (Array.isArray(emp.careerHidden) ? emp.careerHidden : []).forEach(function (k) {
        if (k) hidden[String(k)] = true;
      });
    } catch (e) {}
    function keyOf(co, code) {
      // Case-insensitive so "Telecom Police UK" and "telecom police uk" merge
      return String(co || '').trim().toLowerCase() + '|' + String(code || '').trim().toLowerCase();
    }
    function pickCanonicalCompany(candidates) {
      // Prefer non-empty with most title-like casing (has uppercase)
      var best = '';
      candidates.forEach(function (s) {
        s = String(s || '').trim();
        if (!s) return;
        if (!best) { best = s; return; }
        var upperBest = (best.match(/[A-Z]/g) || []).length;
        var upperS = (s.match(/[A-Z]/g) || []).length;
        if (upperS > upperBest) best = s;
        else if (upperS === upperBest && s.length > best.length) best = s;
      });
      return best;
    }
    try {
      if (Array.isArray(emp.companyHistory) && emp.companyHistory.length) {
        emp.companyHistory.forEach(function (h, i) {
          if (!h || h.displayHidden===true) return;
          var co = h.company || h.companyName || h.companyId || '';
          var code = h.empCode || h.empId || h.code || '';
          if (hidden[keyOf(co, code)]) return;
          hist.push({
            company: co,
            empCode: code,
            from: h.from || h.start || h.joiningDate || '',
            to: h.to || h.end || '',
            _source: 'history',
            _histIndex: i
          });
        });
      }
    } catch (e) {}
    if (!hist.length) {
      var co = pickCanonicalCompany([emp.company, emp.companyName, emp.companyId, emp.companyLabel]);
      try {
        if (!co && typeof SESSION !== 'undefined' && SESSION) {
          // Fallback only when emp has no company — keeps Member/Manager in sync
          if (SESSION.companyLabel) co = SESSION.companyLabel || SESSION.company || co;
          else if (SESSION.company) co = SESSION.company;
        }
        if (!co && typeof getEmps === 'function') {
          var mgrId = emp.managerId || '';
          var mgr = (getEmps() || []).find(function (x) {
            return x && (String(x.phone || x.mobile || '').replace(/\D/g, '').slice(-10) === String(mgrId).replace(/\D/g, '').slice(-10));
          });
          if (mgr) co = mgr.company || mgr.companyName || mgr.companyLabel || co;
        }
      } catch (e) {}
      var liveCode0 = emp.empId || emp.empCode || emp.code || '';
      if (!hidden[keyOf(co, liveCode0)]) {
        hist.push({
          company: co,
          empCode: liveCode0,
          from: emp.joiningDate || emp.doj || '',
          to: '',
          _source: 'live',
          _histIndex: -1
        });
      }
    } else {
      try {
        var last = hist[hist.length - 1];
        if (last && !last.company && typeof SESSION !== 'undefined' && SESSION.companyLabel)
          last.company = SESSION.companyLabel;
      } catch (e) {}
    }
    try {
      var phone = empPhone(emp);
      var meta = metaCache();
      var found = {};
      Object.keys(meta || {}).forEach(function (mk) {
        var month = meta[mk] || {};
        var row = month[emp.id] || null;
        if (!row || typeof row !== 'object') return;
        Object.keys(row).forEach(function (di) {
          var node = row[di];
          if (!node || typeof node !== 'object') return;
          var coM = node.company || node.companyName || '';
          var codeM = node.empCode || node.empId || '';
          if (!coM && !codeM) return;
          var key = keyOf(coM, codeM);
          if (hidden[key]) return;
          var parts = String(mk).split('_');
          var y = parts[0], m = parts[1];
          var day = parseInt(di, 10);
          if (isNaN(day)) day = parseInt(di, 10) + 1;
          else day = day + 1;
          var ds = y + '-' + String(m).padStart(2, '0') + '-' + String(day).padStart(2, '0');
          if (!found[key]) found[key] = { company: coM, empCode: codeM, from: ds, to: ds };
          else {
            if (ds < found[key].from) found[key].from = ds;
            if (ds > found[key].to) found[key].to = ds;
          }
        });
      });
      Object.keys(found).forEach(function (k) {
        var f = found[k];
        var exists = hist.some(function (h) {
          return String(h.company) === String(f.company) && String(h.empCode) === String(f.empCode);
        });
        if (!exists) {
          hist.push({
            company: f.company,
            empCode: f.empCode,
            from: f.from,
            to: f.to,
            _source: 'meta',
            _histIndex: -1
          });
        }
      });
    } catch (e) {}
    try {
      // v6.0.44: same current company for Member and Manager — prefer emp record, then manager label only as fallback
      var liveCo = pickCanonicalCompany([
        emp.company,
        emp.companyName,
        emp.companyLabel
      ]);
      var liveCode = emp.empId || emp.empCode || emp.code || '';
      try {
        if (!liveCo && typeof SESSION !== 'undefined' && SESSION && (SESSION.companyLabel || SESSION.company)) {
          var mgrKey = (typeof _normMobileKey === 'function') ? _normMobileKey(SESSION.mobile || '') : '';
          var empMgr = (typeof _normMobileKey === 'function') ? _normMobileKey(emp.managerId || emp.managerMobile || '') : '';
          // Only use SESSION company when emp has no company set (avoid Member vs Manager mismatch)
          if (SESSION.role === 'manager' && mgrKey && empMgr && mgrKey === empMgr) {
            liveCo = SESSION.companyLabel || SESSION.company || liveCo;
          } else if (SESSION.role === 'member' || SESSION.role === 'worker') {
            liveCo = liveCo || SESSION.companyLabel || SESSION.company || '';
          }
        }
      } catch (e) {}
      if (liveCo || liveCode) {
        var kLive = keyOf(liveCo, liveCode);
        if (!hidden[kLive]) {
          var last2 = hist.length ? hist[hist.length - 1] : null;
          if (!last2 || String(last2.company) !== String(liveCo) || String(last2.empCode) !== String(liveCode)) {
            hist.push({
              company: liveCo,
              empCode: liveCode,
              from: (emp.joiningDate || emp.doj || ''),
              to: '',
              _source: 'live',
              _histIndex: -1
            });
          } else if (last2 && !last2.to) {
            last2.company = liveCo || last2.company;
            last2.empCode = liveCode || last2.empCode;
            if (!last2.from) last2.from = (emp.joiningDate || emp.doj || last2.from || '');
            if (!last2._source) last2._source = last2._source || 'history';
          }
        }
      }
    } catch (e) {}
    return hist;
  }

  function careerHistoryHtml(emp) {
    if (!emp) return '';
    var rows = getCareerHistory(emp);
    var jd = '';
    try {
      if (typeof getJoiningDate === 'function') jd = getJoiningDate(emp) || '';
      else jd = emp.joiningDate || emp.doj || '';
    } catch (e) {}
    var eid = emp.id || '';
    var body = '';
    if (rows && rows.length) {
      body = rows
        .map(function (h, idx) {
          var entry = h._source==='history' && emp.companyHistory?.[h._histIndex];
          var co = String(entry?.displayCompany || h.company || '—');
          var code = String(entry?.displayEmpCode || h.empCode || '—');
          var from = entry?.displayFrom || h.from || '—';
          var to = entry?.displayTo || h.to || _L('अब तक','Present');
          return (
            '<div style="display:grid;grid-template-columns:1fr 1fr auto;gap:6px 12px;padding:10px 12px;border-radius:10px;background:var(--card);border:1px solid var(--border);margin-bottom:8px;align-items:center">' +
            '<div><div style="font-size:11px;color:var(--muted2)">🏢 Company</div><div style="font-size:13px;font-weight:800;color:var(--text)">' +
            esc(co) +
            '</div></div>' +
            '<div><div style="font-size:11px;color:var(--muted2)">🪪 Emp Code</div><div style="font-size:13px;font-weight:800;color:var(--text)">' +
            esc(code) +
            '</div></div>' +
            (function(){
              var src = h._source || 'history';
              if (src==='live') return '<span title="'+esc(_L('वर्तमान टीम','Current team'))+'">•</span>';
              var edit = entry ? '<button type="button" data-eid="'+esc(eid)+'" data-index="'+Number(h._histIndex)+
                '" onclick="mpEditCareerEntry(this.dataset.eid,Number(this.dataset.index))">'+_L('संपादित करें','Edit')+'</button>' : '';
              const remove=entry ? 'mpHideCareerEntry(this.dataset.eid,Number(this.dataset.index),this)' :
                'mpRemoveCareerEntry(this.dataset.eid,this.dataset.company,this.dataset.code,this.dataset.from,this.dataset.source)';
              return '<div class="mp-history-actions">'+edit+'<button type="button" data-destructive class="mp-danger-text" data-eid="'+esc(eid)+
                '" data-index="'+Number(h._histIndex)+'" data-company="'+esc(h.company)+'" data-code="'+esc(h.empCode)+'" data-from="'+esc(h.from)+
                '" data-source="'+esc(src)+'" onclick="'+remove+'">'+_L('हटाएँ','Remove')+'</button></div>';
            })() +
            '<div style="grid-column:1/-1;font-size:12px;color:var(--muted2)">📅 ' +
            esc(from) +
            ' → ' +
            esc(to) +
            (jd && from && from < jd
              ? ' · <span style="color:#ea580c;font-weight:700">' +
                _L('joining से पहले', 'before joining') +
                '</span>'
              : '') +
            '</div></div>'
          );
        })
        .join('');
    } else {
      body =
        '<div style="padding:10px;border-radius:10px;border:1px dashed var(--border2);color:var(--muted2);font-size:12px;margin-bottom:8px">' +
        _L('अभी इतिहास नहीं — नीचे पुरानी company जोड़ें', 'No history yet — add past company below') +
        '</div>';
    }
    var form =
      '<div style="margin-top:10px;padding:12px;border-radius:12px;border:1.5px dashed rgba(37,99,235,.4);background:rgba(37,99,235,.06)">' +
      '<div style="font-size:12px;font-weight:800;color:#2563eb;margin-bottom:8px">＋ ' +
      _L('पुरानी Company / Emp Code जोड़ें', 'Add past Company / Emp Code') +
      '</div>' +
      (jd
        ? '<div style="font-size:11px;color:var(--muted2);margin-bottom:8px">' +
          _L('Current team joining: ', 'Current team joining: ') +
          esc(jd) +
          ' — ' +
          _L('us se pehle ki company yahan add karein', 'add companies before this date here') +
          '</div>'
        : '') +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
      '<div><label style="font-size:10px;font-weight:700;color:var(--muted2)">Company</label>' +
      '<input id="mpCareerCo_' +
      eid +
      '" type="text" placeholder="Company name" style="width:100%;padding:8px 10px;border-radius:10px;border:1.5px solid var(--border2);background:var(--card);color:var(--text);font-weight:700;box-sizing:border-box"></div>' +
      '<div><label style="font-size:10px;font-weight:700;color:var(--muted2)">Emp Code</label>' +
      '<input id="mpCareerCode_' +
      eid +
      '" type="text" placeholder="E-code" style="width:100%;padding:8px 10px;border-radius:10px;border:1.5px solid var(--border2);background:var(--card);color:var(--text);font-weight:700;box-sizing:border-box"></div>' +
      '<div><label style="font-size:10px;font-weight:700;color:var(--muted2)">From</label>' +
      '<input id="mpCareerFrom_' +
      eid +
      '" type="date" style="width:100%;padding:8px 10px;border-radius:10px;border:1.5px solid var(--border2);background:var(--card);color:var(--text);font-weight:700;box-sizing:border-box"></div>' +
      '<div><label style="font-size:10px;font-weight:700;color:var(--muted2)">To</label>' +
      '<input id="mpCareerTo_' +
      eid +
      '" type="date" style="width:100%;padding:8px 10px;border-radius:10px;border:1.5px solid var(--border2);background:var(--card);color:var(--text);font-weight:700;box-sizing:border-box"></div>' +
      '</div>' +
      '<button type="button" onclick="mpAddCareerEntry(\'' +
      String(eid).replace(/'/g, '') +
      '\')" style="margin-top:10px;width:100%;padding:10px;border-radius:10px;border:none;background:#2563eb;color:#fff;font-weight:800;cursor:pointer">' +
      _L('💾 Save past company', '💾 Save past company') +
      '</button></div>';
    return (
      '<div class="mp-career-hist" style="margin-top:16px">' +
      '<div style="font-size:14px;font-weight:900;color:var(--text);margin-bottom:8px">🏢 ' +
      _L('Company / Emp Code इतिहास', 'Company / Emp Code history') +
      '</div>' +
      '<div style="font-size:11px;color:var(--muted2);margin-bottom:10px;line-height:1.4">' +
      _L(
        'Current team joining date Manager set karta hai. Purani company / E-code / dates yahan member bhi add/edit kar sakta hai. Excel history member + Manager dono ko dikhti hai — joining date se hide nahi hoti.',
        'Current team joining date is set by Manager only. Past company / E-code / dates can be added here by the member. Excel history stays visible to the member and Manager — joining date does not hide it.'
      ) +
      '</div>' +
      body +
      form +
      '</div>'
    );
  }

  async function mpAddCareerEntry(empId) {
    try {
      if (!empId) return;
      var coEl = document.getElementById('mpCareerCo_' + empId);
      var codeEl = document.getElementById('mpCareerCode_' + empId);
      var fromEl = document.getElementById('mpCareerFrom_' + empId);
      var toEl = document.getElementById('mpCareerTo_' + empId);
      var company = (coEl && coEl.value) || '';
      var empCode = (codeEl && codeEl.value) || '';
      var from = (fromEl && fromEl.value) || '';
      var to = (toEl && toEl.value) || '';
      company = String(company).trim();
      empCode = String(empCode).trim();
      if (!company && !empCode) {
        if (typeof toast === 'function') toast(L('कंपनी या कर्मचारी कोड आवश्यक','Company or Emp Code required'));
        return;
      }
      if (from && to && from > to) {
        if (typeof toast === 'function') toast(L('प्रारंभ तिथि समाप्ति से पहले होनी चाहिए','From date must be before To'));
        return;
      }
      var emp = null;
      try {
        emp = (typeof getEmps === 'function' ? getEmps() : []).find(function (e) {
          return e && e.id === empId;
        });
      } catch (e) {}
      if (!emp && typeof _cache !== 'undefined') {
        emp = (_cache.employees || []).find(function (e) {
          return e && e.id === empId;
        });
      }
      if (!emp) {
        if (typeof toast === 'function') toast(L('कर्मचारी नहीं मिला','Employee not found'));
        return;
      }
      var hist = Array.isArray(emp.companyHistory) ? emp.companyHistory.slice() : [];
      hist.push({
        company: company,
        empCode: empCode,
        from: from,
        to: to,
        addedAt: new Date().toISOString(),
        addedBy: (typeof SESSION !== 'undefined' && SESSION && SESSION.name) || ''
      });
      // sort by from date
      hist.sort(function (a, b) {
        return String(a.from || '').localeCompare(String(b.from || ''));
      });
      if (typeof fbUpdate === 'function') {
        await fbUpdate('employees/' + empId, { companyHistory: hist });
      }
      emp.companyHistory = hist;
      try {
        if (_cache && Array.isArray(_cache.employees)) {
          var ix = _cache.employees.findIndex(function (e) {
            return e && e.id === empId;
          });
          if (ix >= 0) _cache.employees[ix].companyHistory = hist;
        }
      } catch (e) {}
      if (typeof toast === 'function') toast(L('✅ पिछली कंपनी सहेजी गई','✅ Past company saved'));
      try {
        var hid = Array.isArray(emp.careerHidden) ? emp.careerHidden.slice() : [];
        var kAdd = company + '|' + empCode;
        var hi = hid.indexOf(kAdd);
        if (hi >= 0) {
          hid.splice(hi, 1);
          emp.careerHidden = hid;
          if (typeof fbUpdate === 'function') {
            try { await fbUpdate('employees/' + empId, { careerHidden: hid }); } catch (eH) {}
          }
        }
      } catch (eH2) {}
      try {
        if (typeof _mpPatchEmpCache === 'function') {
          _mpPatchEmpCache(empId, { companyHistory: hist, careerHidden: emp.careerHidden });
        } else if (_cache && Array.isArray(_cache.employees)) {
          var ix2 = _cache.employees.findIndex(function (e) { return e && e.id === empId; });
          if (ix2 >= 0) _cache.employees[ix2].companyHistory = hist;
        }
      } catch (e) {}
      try { if (typeof _mpRefreshCareerBlocks === 'function') _mpRefreshCareerBlocks(empId); } catch (e) {}
      try {
        if (typeof renderMyShift === 'function') renderMyShift();
      } catch (e) {}
    } catch (e) {
      console.warn('[mpAddCareerEntry]', e);
      if (typeof toast === 'function') toast(L('❌ ','❌ ')+(e.message || L('सहेजना विफल','Save failed')));
    }
  }

  function _mpFindEmpById(empId) {
    var emp = null;
    try {
      emp = (typeof getEmps === 'function' ? getEmps() : []).find(function (e) {
        return e && e.id === empId;
      });
    } catch (e) {}
    if (!emp) {
      try {
        emp = ((_cache && _cache.employees) || []).find(function (e) {
          return e && e.id === empId;
        });
      } catch (e) {}
    }
    return emp || null;
  }

  function _mpPatchEmpCache(empId, patch) {
    try {
      if (_cache && Array.isArray(_cache.employees)) {
        var ix = _cache.employees.findIndex(function (e) {
          return e && e.id === empId;
        });
        if (ix >= 0) {
          Object.keys(patch || {}).forEach(function (k) {
            _cache.employees[ix][k] = patch[k];
          });
        }
      }
    } catch (e) {}
  }

  /** Re-render any visible career history blocks (My Shift + open Team edit modal). */
  function _mpRefreshCareerBlocks(empId) {
    try {
      var emp = _mpFindEmpById(empId);
      if (!emp || typeof careerHistoryHtml !== 'function') return;
      var html = careerHistoryHtml(emp);
      var nodes = document.querySelectorAll('.mp-career-hist');
      nodes.forEach(function (el) {
        try {
          var formProbe = el.querySelector('#mpCareerCo_' + empId);
          if (formProbe || nodes.length === 1) {
            el.outerHTML = html;
          }
        } catch (e) {}
      });
    } catch (e) {
      console.warn('[career refresh]', e);
    }
  }

  /**
   * Remove a career row. New signature: (empId, company, empCode, from, source)
   * Back-compat: (empId, idx) still works.
   */
  function mpEditCareerEntry(id,index) {
    const empirical=_mpFindEmpById(id);
    const row=empirical?.companyHistory?.[index];
    if (!row) return;
    const fields=[
      ['company',_L('कंपनी','Company'),row.displayCompany || row.company || row.companyName || '', 'text'],
      ['empCode',_L('कर्मचारी कोड','Employee code'),row.displayEmpCode || row.empCode || row.empId || '', 'text'],
      ['from',_L('से','From'),row.displayFrom || row.from || row.start || '', 'date'],
      ['to',_L('तक','To'),row.displayTo || row.to || row.end || '', 'date']
    ];
    const reopen=()=>typeof openEditEmpForm==='function' && (isAdmin() || isMgr()) ? openEditEmpForm(id) : showProfile();
    openModal('<div class="modal-handle"></div><div class="modal-title">'+_L('पुरानी कंपनी संपादित करें','Edit past company')+'</div>'+
      fields.map(([key,label,value,type])=>'<div class="field"><label for="career_edit_'+key+'">'+esc(label)+'</label><input required id="career_edit_'+key+
        '" class="inp-field" type="'+type+'" value="'+esc(value)+'"></div>').join('')+
      '<p id="career_edit_error" role="status"></p><button type="button" id="career_edit_save" class="submit-btn" data-enter-action>'+
      _L('बदलाव सहेजें','Save changes')+'</button><button type="button" id="career_edit_cancel" class="cancel-btn">'+_L('रद्द करें','Cancel')+'</button>');
    document.getElementById('career_edit_cancel').onclick=reopen;
    const button=document.getElementById('career_edit_save');
    button.onclick=async()=>{
      if(button.disabled) return;
      const inputs=fields.map(([key])=>[key,document.getElementById('career_edit_'+key)]);
      if (inputs.some(([,node])=>!node.reportValidity())) return;
      const change=Object.fromEntries(inputs.map(([key,node])=>[key,node.value.trim()]));
      const uid=SESSION.authUid;
      button.disabled=true;
      try {
        const result=await global._fbCall('writeEmployee',{career:{id,index,expected:row,change}});
        if (uid!==SESSION.authUid || uid!==global._fbAuth?.currentUser?.uid) return;
        if(!result?.ok) throw Error('Could not confirm history');
        _mpPatchEmpCache(id,{companyHistory:result.history});
        if(button.isConnected) reopen();
      } catch (error) {
        if (!button.isConnected) return;
        const text=String(error.message);
        document.getElementById('career_edit_error').textContent=/overlap/i.test(text) ?
          _L('रोज़गार की तारीखें एक-दूसरे से मिलती हैं।','Employment dates overlap.') : /joining/i.test(text) ?
          _L('पुरानी अवधि टीम की जॉइनिंग से पहले समाप्त होनी चाहिए।','The past period must end before the team joining date.') :
          _L('बदलाव सहेजे नहीं गए। तारीखें जाँचें और रिकॉर्ड दोबारा खोलें।','Changes were not saved. Check dates and reopen the record.');
      } finally { button.disabled=false; }
    };
  }
  async function mpHideCareerEntry(id,index,button) {
    const employee=_mpFindEmpById(id), row=employee?.companyHistory?.[index];
    if(!row || !await mpConfirmDelete(_L('कंपनी इतिहास छिपाएँ','Hide company history'),
        row.displayCompany || row.company || '',_L('रिकॉर्ड और शिफ्ट इतिहास सुरक्षित रहेंगे।','The underlying record and shift history are retained.'))) return;
    if (!button.isConnected) return;
    const uid=SESSION.authUid;
    button.disabled=true;
    try {
      const result=await global._fbCall('writeEmployee',{career:{id,index,expected:row,change:{hide:true}}});
      if(uid!==SESSION.authUid || uid!==global._fbAuth?.currentUser?.uid) return;
      if(!result?.ok) throw Error('History change not confirmed');
      _mpPatchEmpCache(id,{companyHistory:result.history});
      _mpRefreshCareerBlocks(id);
    } catch(error) {
      toast(_L('इतिहास नहीं छिपाया गया। रिकॉर्ड दोबारा खोलें।','History was not hidden. Reopen the record.'));
    } finally {button.disabled=false;}
  }
  global.mpHideCareerEntry=mpHideCareerEntry;
  global.mpEditCareerEntry=mpEditCareerEntry;

  async function mpRemoveCareerEntry(empId, company, empCode, from, source) {
    try {
      if (arguments.length === 2 && typeof company === 'number') {
        var idxOnly = company;
        var emp0 = _mpFindEmpById(empId);
        if (!emp0) return;
        var hist0 = Array.isArray(emp0.companyHistory) ? emp0.companyHistory.slice() : [];
        if (idxOnly < 0 || idxOnly >= hist0.length) {
          if (typeof toast === 'function') toast(L('हटाने के लिए कुछ नहीं','Nothing to remove'));
          return;
        }
        company = hist0[idxOnly].company || hist0[idxOnly].companyName || '';
        empCode = hist0[idxOnly].empCode || hist0[idxOnly].empId || '';
        from = hist0[idxOnly].from || '';
        source = 'history';
      }
      var emp = _mpFindEmpById(empId);
      if (!emp) {
        if (typeof toast === 'function') toast(L('कर्मचारी नहीं मिला','Employee not found'));
        return;
      }
      company = String(company || '').trim();
      empCode = String(empCode || '').trim();
      from = String(from || '').trim();
      source = String(source || 'history');
      if (from === '—') from = '';
      if (!await mpConfirmDelete(_L('कंपनी इतिहास हटाएँ','Remove company history'),company+' · '+empCode,
          _L('यह केवल दिखाई देने वाला रोज़गार रिकॉर्ड हटाता है। शिफ्ट और C-Off इतिहास सुरक्षित रहता है।',
            'This removes the employment entry from view. Shift and C-Off history is retained.'))) return;
      var key = company + '|' + empCode;

      var hist = Array.isArray(emp.companyHistory) ? emp.companyHistory.slice() : [];
      var hidden = Array.isArray(emp.careerHidden) ? emp.careerHidden.slice() : [];
      var changed = false;

      var next = [];
      hist.forEach(function (h) {
        if (!h) return;
        var hc = String(h.company || h.companyName || h.companyId || '').trim();
        var he = String(h.empCode || h.empId || h.code || '').trim();
        var hf = String(h.from || h.start || h.joiningDate || '').trim();
        var match = hc === company && he === empCode;
        if (match && from && hf && hf !== from) {
          match = false;
        }
        if (match) {
          changed = true;
          return;
        }
        next.push(h);
      });
      hist = next;

      // Meta/live rows (or history row already gone but still shown via enrichment): hide by key
      if (source === 'meta' || source === 'live' || !changed) {
        if (key !== '|' && hidden.indexOf(key) < 0) {
          hidden.push(key);
          changed = true;
        }
      }

      if (!changed) {
        if (typeof toast === 'function') toast(L('हटाने के लिए कुछ नहीं','Nothing to remove'));
        return;
      }

      var patch = { companyHistory: hist, careerHidden: hidden };
      if (typeof fbUpdate === 'function') {
        await fbUpdate('employees/' + empId, patch);
      }
      emp.companyHistory = hist;
      emp.careerHidden = hidden;
      _mpPatchEmpCache(empId, patch);

      if (typeof toast === 'function') toast(L('✅ हटाया गया','✅ Removed'));
      try {
        if (typeof invalidateShiftCache === 'function') invalidateShiftCache();
      } catch (e) {}
      _mpRefreshCareerBlocks(empId);
      try {
        if (typeof renderMyShift === 'function') renderMyShift();
      } catch (e) {}
    } catch (e) {
      console.warn('[mpRemoveCareerEntry]', e);
      if (typeof toast === 'function') toast(L('❌ ','❌ ')+(e.message || L('हटाना विफल','Remove failed')));
    }
  }

  try {
    global.mpAddCareerEntry = mpAddCareerEntry;
    global.mpRemoveCareerEntry = mpRemoveCareerEntry;
    global.mpRefreshCareerBlocks = _mpRefreshCareerBlocks;
    window.mpAddCareerEntry = mpAddCareerEntry;
    window.mpRemoveCareerEntry = mpRemoveCareerEntry;
    window.mpRefreshCareerBlocks = _mpRefreshCareerBlocks;
  } catch (e) {}

  function annotateScheduleIdentity() {
    try {
      var tbl = document.getElementById('schedTbl');
      if (!tbl) return;
      var emps = typeof getEmps === 'function' ? getEmps() : [];
      var byId = {};
      (emps || []).forEach(function (e) {
        if (e && e.id) byId[String(e.id)] = e;
      });
      tbl.querySelectorAll('td[data-empid], th[data-empid], .sched-emp-name, [data-empname]').forEach(function (el) {
        var id = el.getAttribute('data-empid');
        if (!id) return;
        if (el.querySelector('.mp-id-chip')) return;
        var emp = byId[String(id)];
        if (!emp) return;
        var chip = identityChipHtml(emp);
        if (!chip) return;
        // Only on first column-ish name cells
        var text = (el.textContent || '').trim();
        if (text.length > 40) return;
        el.insertAdjacentHTML('beforeend', chip);
      });
    } catch (e) {}
  }

  function hookScheduleRender() {
    try {
      if (global._mpSchedIdHooked) return;
      global._mpSchedIdHooked = true;
      var orig = global.renderSchedule;
      if (typeof orig === 'function') {
        global.renderSchedule = function () {
          var r = orig.apply(this, arguments);
          try {
            const months=new Map();
            for(const cell of document.querySelectorAll('#schedTbl td[data-date][data-empid]')) {
              const month=monthKeyFromDate(cell.dataset.date);
              if(!month || !cell.dataset.empid) continue;
              if(!months.has(month)) months.set(month,new Set());
              months.get(month).add(cell.dataset.empid);
            }
            for(const [month,ids] of months) void loadMonthMeta(month,[...ids]);
            /* v6.0.5: do not inject Company/Emp chips into schedule grid (overspill) */
          } catch (e) {}
          return r;
        };
      }
    } catch (e) {}
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', hookScheduleRender);
    } else {
      setTimeout(hookScheduleRender, 0);
    }
  }

  global.mpAnnotateScheduleIdentity = annotateScheduleIdentity;

})(typeof window !== 'undefined' ? window : this);
