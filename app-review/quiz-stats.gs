/**
 * Duit Je Bro quiz counter (Google Apps Script web app).
 *
 * Counts how many people START a quiz, reach the RESULT, and SUBMIT their details.
 * It stores no names or phone numbers: only the quiz, the step, the gap level,
 * the source (?src=) and the language. Rows go to the "Quiz Stats" tab of the
 * DuitJeBro CRM sheet.
 *
 * Setup (once, about 5 minutes):
 * 1. Open the DuitJeBro CRM sheet > Extensions > Apps Script.
 * 2. Click + next to Files > Script, name it quiz-stats, paste this whole file, Save.
 * 3. Deploy > New deployment > type: Web app.
 *    Execute as: Me. Who has access: Anyone. Click Deploy and allow access.
 * 4. Copy the Web app URL (ends in /exec) and send it to Claude, who puts it
 *    in STATS_URL in the three quiz pages.
 */
function doPost(e) {
  var p = (e && e.parameter) || {};
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Quiz Stats');
  if (!sheet) return ContentService.createTextOutput('no Quiz Stats tab');
  var allowed = { start: 1, result: 1, submit: 1 };
  if (!allowed[p.event]) return ContentService.createTextOutput('ignored');
  var when = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  sheet.appendRow([
    when,
    String(p.quiz || '').slice(0, 30),
    p.event,
    String(p.gap || '').slice(0, 20),
    String(p.score || '').slice(0, 5),
    String(p.src || '').slice(0, 30),
    String(p.lang || '').slice(0, 5),
  ]);
  return ContentService.createTextOutput('ok');
}
