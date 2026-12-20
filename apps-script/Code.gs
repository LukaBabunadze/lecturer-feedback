/**
 * ლექტორის შეფასების კითხვარი → Google Sheets
 *
 * როგორ გამოვიყენოთ (დეტალურად იხ. README.md):
 *   1. შექმენი Google ცხრილი → Extensions → Apps Script
 *   2. ჩასვი ეს კოდი, შეინახე
 *   3. Deploy → New deployment → Web app
 *        Execute as: Me   ·   Who has access: Anyone
 *   4. მიღებული /exec მისამართი ჩაწერე config.js-ში (endpoint)
 *
 * ყოველი პასუხი ცხრილში ახალ ხაზად ემატება. სვეტების სათაურები
 * ავტომატურად იქმნება config.js-ის "column" ველებიდან.
 */

const SHEET_NAME = 'პასუხები';
const TIME_COLUMN = 'მიღების დრო';
const MAX_LEN = 2000;

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const answers = data && typeof data.answers === 'object' ? data.answers : null;
    if (!answers) return json_({ ok: false, error: 'პასუხები ვერ მოიძებნა' });

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);

    // სათაურების ხაზი: არსებულს ვინახავთ, ახალ სვეტებს ბოლოში ვამატებთ
    const headers = sheet.getLastRow() > 0
      ? sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String)
      : [TIME_COLUMN];
    const keys = Object.keys(answers).slice(0, 50);
    keys.forEach(function (k) { if (headers.indexOf(k) === -1) headers.push(k); });
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sheet.setFrozenRows(1);

    const row = headers.map(function (h) {
      if (h === TIME_COLUMN) return new Date();
      return clean_(answers[h]);
    });
    sheet.appendRow(row);

    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// ბრაუზერში /exec მისამართის გახსნისას — მარტივი შემოწმება, რომ სკრიპტი მუშაობს
function doGet() {
  return json_({ ok: true, message: 'კითხვარის მიმღები მუშაობს.' });
}

function clean_(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return value;
  let s = String(value).slice(0, MAX_LEN);
  // ფორმულის ჩასმისგან დაცვა: = + - @ -ით დაწყებული ტექსტი ცხრილმა ფორმულად არ უნდა აღიქვას
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
