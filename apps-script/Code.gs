const RSVP_TAB = 'RSVPs';
const RSVP_HEADERS = ['Submitted at', 'Email', 'Full name', 'Attendance', 'Dietary notes'];

function doPost(event) {
  const body = event && event.postData && event.postData.contents;
  if (typeof body !== 'string' || body.length > 4096) return reply_('invalid');

  let values;
  try {
    values = JSON.parse(body);
  } catch (error) {
    return reply_('invalid');
  }
  if (!values || typeof values !== 'object' || Array.isArray(values)) return reply_('invalid');
  if (typeof values.website !== 'string' || values.website !== '') return reply_('invalid');

  const name = clean_(values.name, 100);
  const email = clean_(values.email, 254);
  const notes = clean_(values.notes, 500, true);
  const attendance = values.attendance;
  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      notes === null || !['yes', 'no'].includes(attendance)) {
    return reply_('invalid');
  }

  try {
    const properties = PropertiesService.getScriptProperties();
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(5000)) return reply_('unavailable');
    try {
      const sheet = SpreadsheetApp.openById(properties.getProperty('RSVP_SHEET_ID')).getSheetByName(RSVP_TAB);
      if (!sheet || !hasHeaders_(sheet)) return reply_('unavailable');

      const normalizedEmail = email.toLowerCase();
      const lastRow = sheet.getLastRow();
      const existing = lastRow > 1 && sheet.getRange(2, 2, lastRow - 1, 1)
        .createTextFinder(normalizedEmail)
        .matchEntireCell(true)
        .matchCase(false)
        .useRegularExpression(false)
        .findNext();
      if (!existing) {
        sheet.appendRow([
          new Date(), literal_(normalizedEmail), literal_(name),
          attendance === 'yes' ? 'Attending' : 'Declined',
          attendance === 'yes' ? literal_(notes) : ''
        ]);
        SpreadsheetApp.flush();
      }
      return reply_('saved');
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    return reply_('unavailable');
  }
}

// Run from the Apps Script editor to authorize Sheets access and prepare the tab.
function setupRsvpSheet() {
  const properties = PropertiesService.getScriptProperties();
  const spreadsheet = SpreadsheetApp.openById(properties.getProperty('RSVP_SHEET_ID'));
  const sheet = spreadsheet.getSheetByName(RSVP_TAB) || spreadsheet.insertSheet(RSVP_TAB);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(RSVP_HEADERS);
    sheet.setFrozenRows(1);
  } else if (!hasHeaders_(sheet)) {
    throw new Error('Use an empty RSVPs tab or restore the original header row.');
  }
}

function hasHeaders_(sheet) {
  const headers = sheet.getRange(1, 1, 1, RSVP_HEADERS.length).getValues()[0];
  return RSVP_HEADERS.every((header, index) => header === headers[index]);
}

function clean_(value, maxLength, multiline = false) {
  if (typeof value !== 'string' || value.length > maxLength) return null;
  const text = value.replace(/\r\n?/g, '\n').trim();
  const controls = multiline ? /[\x00-\x09\x0b-\x1f\x7f]/ : /[\x00-\x1f\x7f]/;
  return controls.test(text) ? null : text;
}

function literal_(text) {
  return text ? "'" + text : '';
}

function reply_(status) {
  return ContentService.createTextOutput(JSON.stringify({ status })).setMimeType(ContentService.MimeType.JSON);
}
