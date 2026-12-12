// Stock Count – shared storage in this Google Sheet.
// 1) Change the password below. 2) Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone.
// Everyone who opens the app needs this password. The data stays in the sheet "data" (one row per count).
const PASSWORD = "CHANGE-ME";

function doGet() {
  return out_({ ok: true, app: "Stock Count storage" });
}

function doPost(e) {
  let req = {};
  try { req = JSON.parse((e && e.postData && e.postData.contents) || "{}"); } catch (err) { return out_({ ok: false, error: "bad request" }); }
  if (PASSWORD === "CHANGE-ME" || req.pw !== PASSWORD) return out_({ ok: false, error: "password" });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_();
    if (req.op === "load") {
      const data = {};
      sh.getDataRange().getValues().slice(1).forEach(r => { if (r[0]) { try { data[r[0]] = JSON.parse(r[1]); } catch (err) {} } });
      return out_({ ok: true, data: data });
    }
    if (req.op === "put") {
      (req.items || []).forEach(it => put_(sh, String(it.key), it.value));
      return out_({ ok: true });
    }
    return out_({ ok: false, error: "unknown op" });
  } finally {
    lock.releaseLock();
  }
}

function put_(sh, key, value) {
  const keys = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues().map(r => r[0]);
  const i = keys.indexOf(key);
  if (value === null || value === undefined) { if (i > 0) sh.deleteRow(i + 1); return; }
  const row = [key, JSON.stringify(value), new Date()];
  if (i > 0) sh.getRange(i + 1, 1, 1, 3).setValues([row]);
  else sh.appendRow(row);
}

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName("data");
  if (!sh) { sh = ss.insertSheet("data"); sh.appendRow(["key", "json", "updated"]); }
  return sh;
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- Daily backup ----------
// Every night between 3 and 4 a.m. a copy of the sheet "data" is saved as a hidden tab "backup YYYY-MM-DD".
// The last 14 days are kept; older copies are removed. The app itself does not change.
//
// Set up once: save, choose "setupBackup" in the list next to "Run",
// click Run and allow access. That's all. (No new deployment is needed.)
//
// Restore: View > Hidden sheets > pick a backup. Rename the tab "data" to "data old",
// then rename the backup tab to "data". All phones load it the next time they sync.

const BACKUP_DAYS = 14;

function setupBackup() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === "dailyBackup")
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("dailyBackup").timeBased().everyDays(1).atHour(3).create();
  dailyBackup();
}

function dailyBackup() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = SpreadsheetApp.getActive();
    const src = ss.getSheetByName("data");
    if (!src || src.getLastRow() < 2) return;
    const name = "backup " + Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone() || "Europe/Zurich", "yyyy-MM-dd");
    const old = ss.getSheetByName(name);
    if (old) ss.deleteSheet(old);
    const copy = src.copyTo(ss).setName(name);
    copy.hideSheet();
    const backups = ss.getSheets().map(s => s.getName()).filter(n => /^backup \d{4}-\d{2}-\d{2}$/.test(n)).sort();
    while (backups.length > BACKUP_DAYS) ss.deleteSheet(ss.getSheetByName(backups.shift()));
  } finally {
    lock.releaseLock();
  }
}
