/* Browser-only workbook reader. No workbook data is sent to a service. */
'use strict';
importScripts('../assets/vendor/xlsx-0.20.3.full.min.js');

let workbookBytes;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 550;
const MAX_COLUMNS = 512;
const MAX_SHEETS = 80;

self.onmessage = ({data: request}) => {
  const id = request?.id;
  try {
    if (request?.type === 'open') {
      if (!(request.bytes instanceof ArrayBuffer) || request.bytes.byteLength === 0 || request.bytes.byteLength > MAX_FILE_BYTES) {
        throw new Error('size');
      }
      workbookBytes = request.bytes;
      const book = XLSX.read(workbookBytes, {type:'array', bookSheets:true, bookProps:true, bookVBA:false});
      if (!book.SheetNames?.length || book.SheetNames.length > MAX_SHEETS) throw new Error('sheets');
      postMessage({id, names:book.SheetNames.map(String)});
      return;
    }
    if (request?.type !== 'sheet' || !workbookBytes || typeof request.name !== 'string') throw new Error('invalid');
    const book = XLSX.read(workbookBytes, {
      type:'array', sheets:[request.name], sheetRows:MAX_ROWS, dense:true,
      cellDates:false, cellFormula:false, cellHTML:false, cellStyles:false, bookVBA:false
    });
    const sheet = book.Sheets?.[request.name];
    if (!sheet?.['!ref']) throw new Error('empty');
    const range = XLSX.utils.decode_range(sheet['!ref']);
    const fullRange = XLSX.utils.decode_range(sheet['!fullref'] || sheet['!ref']);
    if (range.e.c >= MAX_COLUMNS || fullRange.e.r >= MAX_ROWS) throw new Error('bounds');
    // Keep physical row/column numbers, including title rows and leading blank columns.
    range.s.r = 0;
    range.s.c = 0;
    const rows = XLSX.utils.sheet_to_json(sheet, {range, header:1, defval:null, raw:true, blankrows:true});
    const date1904 = /^(?:true|1)$/i.test(String(book.Workbook?.WBProps?.date1904));
    postMessage({id, rows, date1904});
  } catch (error) {
    const code = error instanceof Error && ['size','sheets','empty','bounds'].includes(error.message) ? error.message : 'workbook';
    postMessage({id,error:code});
  }
};
