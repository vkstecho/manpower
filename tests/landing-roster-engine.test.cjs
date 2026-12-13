'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const demo = require('../js/landing-roster-engine.js');
const XLSX = require('../assets/vendor/xlsx-0.20.3.full.min.js');
const codes = (result) => result.warnings.map(x=>x.code);

test('finds the header and employee names among shuffled columns and title rows', () => {
  const rows = [
    ['Plant X — packaging operations'],
    ['Printed latest roster'],
    ['17 Dec 2026','Line','Notes','Employee Name','2026-12-14','Staff Code','2026/12/16','15 December 2026'],
    ['Day shift','Slitter','floater','Fixture Operator 1','A','EMP-1','G','N'],
    ['Off','Film','primary','Fixture Operator 2','C','EMP-2','','SL']
  ];
  const found = demo.detect(rows);
  assert.equal(found.headerRow,2);
  assert.equal(found.nameColumn,3);
  assert.deepEqual(found.dateColumns.map(d=>d.column),[4,7,6,0]);
  const result = demo.importRoster(rows,{...found,idColumn:5});
  assert.deepEqual(result.dates,['2026-12-14','2026-12-15','2026-12-16','2026-12-17']);
  assert.deepEqual(result.employees,[{name:'Fixture Operator 1',id:'EMP-1',shifts:['A','N','G','D']},
    {name:'Fixture Operator 2',id:'EMP-2',shifts:['C','SL','','O']}]);
});

test('handles raw serial dates from real XLSX bytes using either Excel epoch', () => {
  const millis = Date.UTC(2026,11,17), DAY = 86400000;
  for (const date1904 of [false,true]) {
    const epoch = date1904 ? Date.UTC(1904,0,1) : Date.UTC(1899,11,30);
    const number = (millis - epoch)/DAY;
    const ws = XLSX.utils.aoa_to_sheet([['Machine',number,'Full Name',number+1],['Slitter','A','Fixture Person','B']]);
    ws.B1.z = 'ddd, m/d/yy';
    ws.D1.z = 'dd-mmm-yyyy';
    const book = XLSX.utils.book_new();
    book.Workbook = {WBProps:{date1904}};
    XLSX.utils.book_append_sheet(book,ws,'Operator Shifts');
    const bytes = XLSX.write(book,{bookType:'xlsx',type:'buffer'});
    const parsed = XLSX.read(bytes,{type:'buffer',cellDates:false,cellFormula:false,cellHTML:false});
    const rows = XLSX.utils.sheet_to_json(parsed.Sheets['Operator Shifts'],{header:1,raw:true,defval:null});
    const actual = demo.importRoster(rows,{date1904:parsed.Workbook.WBProps.date1904});
    assert.deepEqual(actual.dates,['2026-12-17','2026-12-18']);
    assert.deepEqual(actual.employees[0].shifts,['A','B']);
  }
});

test('requires confirmation for ambiguous date orders and competing name columns', () => {
  const rows = [['Employee Name','Worker Name','02/03/2026','04/05/2026'],['Operator One','Helper One','A','N']];
  const provisional=demo.detect(rows);
  assert.equal(provisional.nameColumn,null);
  assert.ok(codes(provisional).includes('date_order_required'));
  assert.ok(codes(provisional).includes('ambiguous_name'));
  const config={headerRow:0,nameColumn:0,dateOrder:'DMY'};
  assert.deepEqual(demo.importRoster(rows,config).dates,['2026-03-02','2026-05-04']);
  assert.deepEqual(demo.importRoster(rows,{...config,dateOrder:'MDY'}).dates,['2026-02-03','2026-04-05']);
});

test('dates infer a consistent order from unambiguous neighbors; a bare date still needs a month', () => {
  const rows=[['Employee Name','02/03/2026','13/03/2026'],['Fixture Operator','G','N']];
  assert.deepEqual(demo.importRoster(rows).dates,['2026-03-02','2026-03-13']);
  const days = [['Name',1,'03 Wed','02/12','1 Jan'],['Fixture Operator','G','G','G','N']];
  assert.ok(codes(demo.detect(days)).includes('base_month_required'));
  assert.deepEqual(demo.importRoster(days,{baseMonth:'2026-12'}).dates,[
    '2026-12-01','2026-12-02','2026-12-03','2027-01-01'
  ]);
});

test('uses an unambiguous nearby month banner when a roster has only day numbers',()=>{
  const rows=[['Shift register'],['Roster: December 2026'],['Name',2,'Line',1],['Demo Operator','A','Slitter','B']];
  const found=demo.detect(rows);
  assert.equal(found.inferredBaseMonth,'2026-12');
  assert.deepEqual(demo.importRoster(rows,found).dates,['2026-12-01','2026-12-02']);
  const conflicting=[['January 2027'],...rows];
  const ambiguous=demo.detect(conflicting);
  assert.equal(ambiguous.inferredBaseMonth,null);
  assert.ok(codes(ambiguous).includes('base_month_required'));
});

test('drops colliding dates with an explicit warning instead of selecting either column', () => {
  const rows=[['Staff Name','2026-12-02','02-Dec-2026','2026-12-03'],['Fixture Operator','A','G','B']];
  const found=demo.detect(rows);
  assert.ok(codes(found).includes('duplicate_dates'));
  assert.deepEqual(found.dateColumns.map(d=>d.column),[3]);
  const roster=demo.importRoster(rows,found);
  assert.ok(codes(roster).includes('duplicate_dates'));
  assert.deepEqual(roster.employees[0].shifts,['B']);
});

test('preserves duplicate people and unknown shift labels without using them to make a draft',()=>{
  const rows=[['Staff Name','2026-12-25','2026-12-26'],['Fixture Operator','Purple squad','SL'],['Fixture Operator','O','AB'],['Total',2,2]];
  const roster=demo.importRoster(rows);
  assert.equal(roster.employees.length,2);
  assert.deepEqual(roster.employees.map(e=>e.shifts),[['Purple squad','SL'],['O','AB']]);
  assert.equal(roster.warnings.find(x=>x.code==='unknown_shift_codes').count,1);
  assert.equal(roster.warnings.find(x=>x.code==='ignored_rows').count,1);
  const draft=demo.generateNext(roster);
  assert.equal(draft.summary.blank,62);
  assert.equal(draft.summary.generated,0);
  assert.equal(draft.month,'2027-01');
});

const daysIn = (year,month,count) => Array.from({length:count},(_,i)=>new Date(Date.UTC(year,month-1,i+1)).toISOString().slice(0,10));
test('extends a proved rotation and weekly off; skips leave and absences instead of copying them',()=>{
  const days=daysIn(2026,12,31);
  const pattern=days.map((d,i)=>i%2===0?'A':'B');
  pattern[12]='SL';
  pattern[19]='AB';
  const fixed=days.map(d=>new Date(d).getUTCDay()===0?'O':'G');
  fixed[7]='H';
  const rows=[['Name',...days,'2027-01-01'],
    ['Operator Alpha',...pattern,''],['Operator Beta',...fixed,null],['Operator Gamma',...days.map(()=>''),'']];
  const imported=demo.importRoster(rows);
  assert.equal(imported.latestMonth,'2026-12','an empty future column must not skip a month');
  const d=demo.generateNext(imported);
  assert.equal(d.month,'2027-01');
  assert.deepEqual(d.employees[0].shifts.slice(0,6),['B','A','B','A','B','A']);
  assert.deepEqual(d.employees[1].shifts.slice(0,7),['G','G','O','G','G','G','G']);
  assert.ok(d.employees[2].shifts.every(v=>!v));
  assert.equal(d.summary.blank,31);
  assert.equal(d.summary.weeklyOff,5);
  assert.equal(d.summary.patterns+d.summary.fallbacks+d.summary.weeklyOff>=d.summary.generated,true);
  assert.ok(d.employees.every(e=>!e.shifts.some(x=>['SL','AB','H'].includes(x))));
});

test('handles leap February, and refuses one isolated shift as evidence of a repeating roster',()=>{
  const a=demo.importRoster([['Name','2028-01-31'],['Fixture One','A']]);
  const b=demo.generateNext(a);
  assert.equal(b.dates.length,29);
  assert.equal(b.dates.at(-1),'2028-02-29');
  assert.equal(b.summary.blank,29);
});

test('bounds raw grids and employee counts, rejects invalid manual mappings',()=>{
  assert.throws(()=>demo.detect(Array.from({length:551},()=>[])),{code:'grid_too_large'});
  assert.throws(()=>demo.detect([Array(513).fill('')]),{code:'grid_too_large'});
  assert.throws(()=>demo.detect([null]),{code:'invalid_grid'});
  assert.throws(()=>demo.detect([[]],{headerRow:1}),{code:'invalid_header'});
  assert.throws(()=>demo.importRoster([['Name','2026-12-01'],['Fixture Person','A']],
    {nameColumn:1,dateColumns:[{column:1,date:'2026-12-01'}]}),{code:'invalid_dates'});
  const bulk=[['Name','2026-12-01'],...Array.from({length:501},(_,i)=>['Fixture Operator '+i,'A'])];
  assert.throws(()=>demo.importRoster(bulk),{code:'too_many_employees'});
});

test('a future placeholder never advances the default source or borrows older shifts for an empty chosen month',()=>{
  const dec=daysIn(2026,12,31).slice(11);
  const roster=demo.importRoster([['Name',...dec,'2027-01-01'],['Fixture Operator',...dec.map(()=> 'A'),'TBD']]);
  assert.equal(roster.latestMonth,'2026-12');
  assert.equal(roster.employees[0].shifts.at(-1),'TBD');
  const proposed=demo.generateNext(roster);
  assert.equal(proposed.sourceMonth,'2026-12');
  assert.equal(proposed.month,'2027-01');
  assert.equal(proposed.summary.generated,31);
  const explicit=demo.generateNext(roster,'2027-01');
  assert.equal(explicit.month,'2027-02');
  assert.equal(explicit.summary.generated,0);
  assert.throws(()=>demo.generateNext(roster,'2026-11'),{code:'invalid_month'});
});

test('an unfamiliar weekday code prevents both rotation and stable fallback from filling that weekday',()=>{
  const dec=daysIn(2026,12,31);
  const roster=demo.importRoster([['Name',...dec],['Fixture Operator',...dec.map(d=>{
    if (d==='2026-12-26') return 'A2';
    return new Date(d).getUTCDay()===6?'O':'A';
  })]]);
  const proposed=demo.generateNext(roster);
  assert.equal(roster.employees[0].shifts[25],'A2');
  assert.equal(proposed.summary.weeklyOff,0);
  assert.equal(proposed.summary.blank,5);
  assert.ok(proposed.dates.every((d,i)=>proposed.employees[0].shifts[i]===(new Date(d).getUTCDay()===6?'':'A')));
});

test('a shuffled demo workbook needs a stable Emp ID before Manager import can preview it',()=>{
  const setup=require('../js/team/roster-excel.js');
  const dates=daysIn(2026,12,31).slice(10);
  const shuffled=[...dates.slice(9),...dates.slice(0,9)];
  const header=['Department',...shuffled.slice(0,9),'Employee Name',...shuffled.slice(9)];
  const person=['Packing',...Array(9).fill('A'),'Synthetic Operator',...Array(12).fill('A')];
  const workbook=(rows)=>{
    const book=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(rows),'Schedule');
    return XLSX.read(XLSX.write(book,{type:'buffer',bookType:'xlsx'}),{type:'buffer'});
  };
  const noIds=workbook([header,person]);
  const raw=XLSX.utils.sheet_to_json(noIds.Sheets.Schedule,{header:1,raw:true,defval:null});
  const result=demo.generateNext(demo.importRoster(raw));
  assert.equal(result.month,'2027-01');
  assert.equal(result.summary.generated,31);
  assert.throws(()=>setup.parseWorkbook(XLSX,noIds),/No Emp ID header found/);
  const [ready]=setup.parseWorkbook(XLSX,workbook([[...header,'Emp ID'],[...person,'PX01']]));
  assert.equal(ready.status,'ready');
  assert.equal(ready.fields.empId,'PX01');
  assert.deepEqual(Object.keys(ready.shifts).sort(),dates);
});
