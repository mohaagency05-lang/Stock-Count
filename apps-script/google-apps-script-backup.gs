// ---------- Daily backup (add this below the existing code) ----------
// Every night between 3 and 4 a.m. a copy of the sheet "data" is saved as a hidden tab "backup YYYY-MM-DD".
// The last 14 days are kept; older copies are removed. The app itself does not change.
//
// Set up once: paste this at the end of the script, save, choose "setupBackup" in the list next to "Run",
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
