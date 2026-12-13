const {test,expect} = require('@playwright/test');
const XLSX = require('../../../assets/vendor/xlsx-0.20.3.full.min.js');

const route = '/landing/roster-demo.html';
function workbook(sheets, type='xlsx', date1904=false) {
  const book = XLSX.utils.book_new();
  if (date1904) book.Workbook = {WBProps:{date1904:true}};
  for (const [name,rows] of sheets) XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(rows),name);
  return {name:'local-roster.'+(type==='biff8'?'xls':type),mimeType:'application/vnd.ms-excel',buffer:Buffer.from(XLSX.write(book,{type:'buffer',bookType:type}))};
}

test('landing CTA opens independent browser-only sample and next-month draft without horizontal page overflow', async({page})=>{
  await page.goto('/');
  await expect(page.locator('.hero a[data-roster-demo]')).toHaveText('Try your roster');
  await page.locator('.hero a[data-roster-demo]').click();
  await expect(page).toHaveURL(/\/landing\/roster-demo\.html$/);
  await expect(page.getByText('Your workbook stays in this browser.',{exact:false})).toBeVisible();
  await page.getByRole('button',{name:'Try a sample roster'}).click();
  await expect(page.getByLabel('Header row')).toHaveValue('2');
  await expect(page.getByLabel('Employee-name column')).toHaveValue('1');
  await expect(page.locator('#map-summary')).toContainText('31 date columns');
  await page.getByRole('button',{name:'Show my roster'}).click();
  await expect(page.getByRole('rowheader',{name:'Asha Varma'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Imported roster'})).toBeFocused();
  const size = await page.evaluate(()=>{
    const grid=document.getElementById('roster-grid');
    return {body:document.documentElement.scrollWidth,viewport:window.innerWidth,grid:grid.clientWidth,contents:grid.scrollWidth};
  });
  expect(size.body).toBeLessThanOrEqual(size.viewport);
  expect(size.grid).toBeLessThan(size.contents);
  await page.getByRole('button',{name:'Draft next month'}).click();
  await expect(page.getByRole('heading',{name:'Next-month draft'})).toBeFocused();
  await expect(page.locator('#grid-summary')).toContainText('January 2027');
  await expect(page.locator('#draft-summary')).toContainText(/[1-9]\d* cells left unassigned/);
  expect(await page.locator('#roster-grid [data-shift=day]').count()).toBeGreaterThan(20);
  await expect(page.getByText('Draft only. Check it before use.')).toBeVisible();
  await page.getByRole('button',{name:'Back to imported roster'}).click();
  await expect(page.locator('#grid-summary')).toContainText('December 2026');
  await page.getByRole('button',{name:'Start over'}).click();
  await expect(page.getByLabel('Choose Excel file')).toBeFocused();
  await expect(page.locator('#roster-grid')).toBeEmpty();
});

test('local workbook worksheet selection and shuffled Excel serial dates do not transmit workbook data', async({page,context})=>{
  const traffic=[];
  context.on('request',request=>traffic.push({url:request.url(),method:request.method()}));
  await page.goto(route);
  const headers=['Department',46355,'Manager note','Operator name',46353,'Badge ID',46354,'2026-11-30'];
  const file=workbook([
    ['Read Me',[['Instructions'],['No assignments on this worksheet']]],
    ['Plant roster',[['November assignment data'],['Week 48'],headers,[
      'Packing','A','Spare column','Anaya Local','D','E001','C','<img src=x onerror=alert(1)>'
    ],['Packing','B','Ignore','Dev Local','G','E002','O','D']]]
  ]);
  await page.getByLabel('Choose Excel file').setInputFiles(file);
  await expect(page.getByLabel('Worksheet')).toHaveValue('Read Me');
  await page.getByLabel('Worksheet').selectOption('Plant roster');
  await expect(page.getByLabel('Header row')).toHaveValue('3');
  await expect(page.getByLabel('Employee-name column')).toHaveValue('3');
  await expect(page.locator('#map-summary')).toContainText('4 date columns');
  await page.getByRole('button',{name:'Show my roster'}).click();
  await expect(page.getByRole('rowheader',{name:'Anaya Local'})).toBeVisible();
  const code = page.getByText('<img src=x onerror=alert(1)>',{exact:true});
  await expect(code).toHaveCount(1);
  await expect(page.locator('#roster-grid img')).toHaveCount(0);
  await page.getByRole('button',{name:'Draft next month'}).click();
  await expect(page.locator('#draft-period')).toContainText('draft December 2026');
  await expect(page.locator('#generation-status')).toContainText('No shifts could be drafted');
  await expect(code).toBeVisible();
  await expect(page.locator('#roster-grid table')).toHaveCount(1);
  await expect(page.evaluate(()=>[localStorage.length,sessionStorage.length])).resolves.toEqual([0,0]);
  const origin = new URL(page.url()).origin;
  expect(traffic.filter(req=>!req.url.startsWith(origin+'/') || req.method!=='GET')).toEqual([]);
});

test('mixed ambiguous dates must be resolved and duplicate dates require explicit acknowledgement', async({page})=>{
  await page.goto(route);
  const headers = ['Full Name','2026-12-01','2026-12-01','12/02/2026','2026-12-31'];
  await page.getByLabel('Choose Excel file').setInputFiles(workbook([['Roster',[headers,['Asha','A','B','C','D']]]],'biff8'));
  const submit = page.getByRole('button',{name:'Show my roster'});
  await expect(page.locator('#map-summary')).toContainText('Resolve 1 uncertain date columns');
  await expect(submit).toBeDisabled();
  await page.getByLabel('Numeric date order').selectOption('MDY');
  await expect(page.locator('#map-summary')).toContainText('2 columns have duplicate dates');
  await expect(submit).toBeDisabled();
  await page.getByLabel('Continue without the duplicate date columns').check();
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.locator('#grid-summary')).toContainText('2 date columns');
});

test('Hindi landing link reaches a Hindi-first standalone demo and toggles back',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'Switch to Hindi'}).click();
  await expect(page.locator('.hero a[data-roster-demo]')).toHaveAttribute('href','landing/roster-demo.html?lang=hi');
  await page.locator('.hero a[data-roster-demo]').click();
  await expect(page.getByRole('heading',{name:'अपना रोस्टर ManPower में देखें'})).toBeVisible();
  await page.getByRole('button',{name:'अंग्रेज़ी चुनें'}).click();
  await expect(page.getByRole('heading',{name:'See your roster in ManPower'})).toBeVisible();
});

test('local 1904-style sheets and mobile layout are handled without guessing',async({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.goto(route);
  // 46353 in the 1900 workbook date system is 27 November 2026.
  const headers=['Personnel number',46353-1462,'Staff Name',46355-1462];
  await page.getByLabel('Choose Excel file').setInputFiles(workbook([['Roster',[headers,['E001','A','Ravi Local','B']]]],'xlsx',true));
  await expect(page.locator('#map-summary')).toContainText('27 Nov 2026 to 29 Nov 2026');
  await page.getByRole('button',{name:'Show my roster'}).click();
  await expect(page.getByRole('rowheader',{name:'Ravi Local'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('button',{name:'Edit column choices'}).click();
  await page.getByLabel('Header row').fill('7');
  await page.getByLabel('Header row').press('Tab');
  await expect(page.locator('#map-summary')).toContainText('within this worksheet');
  await expect(page.getByRole('button',{name:'Show my roster'})).toBeDisabled();
});

test('shows the exact source and target, preserves placeholders, and leaves unknown Saturdays blank',async({page})=>{
  await page.goto(route);
  const days=Array.from({length:31},(_,i)=>'2026-12-'+String(i+1).padStart(2,'0'));
  const assignments=days.map(d=>d==='2026-12-26'?'A2':new Date(d).getUTCDay()===6?'O':'A');
  await page.getByLabel('Choose Excel file').setInputFiles(workbook([['Roster',[
    ['Operator Name',...days,'2027-01-01'],['Synthetic Operator',...assignments,'TBD']
  ]]]));
  await page.getByRole('button',{name:'Show my roster'}).click();
  const month=page.getByLabel('Source month');
  const generate=page.getByRole('button',{name:'Draft next month'});
  await expect(month).toHaveValue('2026-12');
  await expect(page.locator('#draft-period')).toHaveText('Use December 2026 to draft January 2027.');
  await expect(page.getByText('A2',{exact:true})).toBeVisible();
  await month.selectOption('2027-01');
  await expect(page.getByText('TBD',{exact:true})).toBeVisible();
  await expect(page.locator('#draft-period')).toHaveText('Use January 2027 to draft February 2027.');
  await generate.click();
  await expect(page.locator('#generation-status')).toContainText('No shifts could be drafted');
  await expect(page.getByRole('heading',{name:'Imported roster'})).toBeVisible();
  await month.selectOption('2026-12');
  await generate.click();
  await expect(page.locator('#grid-summary')).toContainText('January 2027');
  await expect(page.locator('#roster-grid td[data-shift=empty]')).toHaveCount(5);
  await expect(page.locator('#roster-grid td[data-shift=off]')).toHaveCount(0);
});

test('setup tells visitors what carries over and downloads the original import template',async({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.goto(route);
  const setup=page.getByRole('region',{name:'Set up your team'});
  await expect(setup).toContainText('Team → Import Team from Excel');
  await expect(setup).toContainText('unique, stable ID');
  await expect(setup).toContainText('Neither the workbook nor the demo draft carries over');
  await expect(setup.getByRole('link',{name:'Get started with ManPower'})).toHaveAttribute('href','../app.html?setup=1');
  const link=setup.getByRole('link',{name:'Download the Schedule template'});
  const [download]=await Promise.all([page.waitForEvent('download'),link.click()]);
  expect(download.suggestedFilename()).toBe('ManPower_Schedule_Template_30Emp.xlsx');
  const bytes=require('node:fs').readFileSync(await download.path());
  const book=XLSX.read(bytes,{type:'buffer'});
  const parser=require('../../../js/team/roster-excel.js');
  const rows=parser.parseWorkbook(XLSX,book);
  expect(rows).toHaveLength(30);
  expect(rows.every(row=>row.status==='ready'&&row.fields.empId)).toBe(true);
  await page.getByRole('button',{name:'Switch to Hindi'}).click();
  const hindi=page.getByRole('region',{name:'अपनी टीम सेट करें'});
  await expect(hindi).toContainText('एक्सेल से टीम आयात');
  await expect(hindi).toContainText('डेमो का ड्राफ्ट आपके खाते में नहीं जाते');
  await expect(hindi.getByRole('link',{name:'शेड्यूल टेम्पलेट डाउनलोड करें'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
